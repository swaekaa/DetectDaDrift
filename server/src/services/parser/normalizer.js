import { AppError } from '../../utils/AppError.js';

const MAX_RESOURCES = 1000;

// Set-like Terraform attributes whose element order does not alter infrastructure semantics
const UNORDERED_ARRAY_KEYS = new Set([
  'cidr_blocks',
  'ipv6_cidr_blocks',
  'security_groups',
  'availability_zones',
  'subnets',
  'vpc_security_group_ids',
  'subnet_ids',
  'ingress',
  'egress',
]);

const INTERPOLATION_REGEX = /\$\{[^}]+\}/;
const UNKNOWN_SENTINELS = new Set(['(known after apply)', '__UNKNOWN__', 'known after apply']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isUnknownMarker(value) {
  return isPlainObject(value) && value.__driftType === 'unknown';
}

function isUnknownString(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return INTERPOLATION_REGEX.test(trimmed) || UNKNOWN_SENTINELS.has(trimmed);
}

function normalizeValue(value, path, keyName, warnings) {
  if (value === null || value === undefined) {
    return null;
  }

  if (isUnknownMarker(value)) {
    const raw = String(value.raw ?? '');
    warnings.push(`Unresolved/unknown value at ${path}: ${raw}`);
    return { __driftType: 'unknown', raw };
  }

  if (typeof value === 'string') {
    if (isUnknownString(value)) {
      warnings.push(`Unresolved/unknown expression at ${path}: ${value}`);
      return { __driftType: 'unknown', raw: value };
    }
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (Array.isArray(value)) {
    const normalizedItems = value.map((item, idx) =>
      normalizeValue(item, `${path}[${idx}]`, '', warnings)
    );

    if (keyName && UNORDERED_ARRAY_KEYS.has(keyName)) {
      return [...normalizedItems].sort((a, b) =>
        JSON.stringify(a).localeCompare(JSON.stringify(b))
      );
    }
    return normalizedItems;
  }

  if (isPlainObject(value)) {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      const childPath = path ? `${path}.${key}` : key;
      sorted[key] = normalizeValue(value[key], childPath, key, warnings);
    }
    return sorted;
  }

  return String(value);
}

function extractFromCanonicalResources(rawResources) {
  return rawResources.map((res, index) => {
    if (!isPlainObject(res)) {
      throw new AppError(`Resource at index ${index} must be an object`, 422, 'PARSE_ERROR');
    }

    let id = typeof res.id === 'string' ? res.id.trim() : '';
    let type = typeof res.type === 'string' ? res.type.trim() : '';
    let name = typeof res.name === 'string' ? res.name.trim() : '';

    if (!id && type && name) {
      id = `${type}.${name}`;
    } else if (id && (!type || !name)) {
      const parts = id.split('.');
      if (parts.length >= 2) {
        type = type || parts[0];
        name = name || parts.slice(1).join('.');
      }
    }

    if (!id || !type || !name) {
      throw new AppError(
        `Resource at index ${index} must define "id" (e.g. "aws_instance.web") or both "type" and "name"`,
        422,
        'PARSE_ERROR'
      );
    }

    const attributes = res.attributes ?? {};
    if (!isPlainObject(attributes)) {
      throw new AppError(`Resource "${id}" attributes must be an object`, 422, 'PARSE_ERROR');
    }

    return { id, type, name, attributes };
  });
}

function extractFromTerraformAst(ast) {
  const resources = [];
  const resourceMap = ast?.resource;

  if (!resourceMap) {
    return resources;
  }

  if (!isPlainObject(resourceMap)) {
    throw new AppError('Terraform "resource" block must be an object', 422, 'PARSE_ERROR');
  }

  for (const type of Object.keys(resourceMap).sort()) {
    const byName = resourceMap[type];
    if (!isPlainObject(byName)) {
      throw new AppError(`Resource group "${type}" must be an object`, 422, 'PARSE_ERROR');
    }

    for (const name of Object.keys(byName).sort()) {
      const rawBlock = byName[name];
      const blockList = Array.isArray(rawBlock) ? rawBlock : [rawBlock];

      blockList.forEach((attrs, idx) => {
        if (!isPlainObject(attrs)) {
          throw new AppError(
            `Resource "${type}.${name}" definition must be an object`,
            422,
            'PARSE_ERROR'
          );
        }
        const id = blockList.length > 1 ? `${type}.${name}[${idx}]` : `${type}.${name}`;
        resources.push({ id, type, name, attributes: attrs });
      });
    }
  }

  return resources;
}

/**
 * Normalize parsed HCL2 or JSON infrastructure configuration into canonical DriftDetect format.
 */
export function normalizeConfiguration(parsed) {
  const warnings = [];
  const rawResources = Array.isArray(parsed?.resources)
    ? extractFromCanonicalResources(parsed.resources)
    : extractFromTerraformAst(parsed);

  if (rawResources.length > MAX_RESOURCES) {
    throw new AppError(
      `Configuration exceeds maximum supported resource limit of ${MAX_RESOURCES}`,
      422,
      'RESOURCE_LIMIT_EXCEEDED'
    );
  }

  const seenIds = new Set();
  const normalizedResources = rawResources.map((res) => {
    if (seenIds.has(res.id)) {
      throw new AppError(`Duplicate resource identifier "${res.id}"`, 422, 'PARSE_ERROR');
    }
    seenIds.add(res.id);

    return {
      id: res.id,
      type: res.type,
      name: res.name,
      attributes: normalizeValue(res.attributes, res.id, '', warnings),
    };
  });

  normalizedResources.sort((a, b) => a.id.localeCompare(b.id));

  return {
    normalizedConfiguration: {
      schemaVersion: '1.0',
      resources: normalizedResources,
    },
    parseWarnings: warnings,
  };
}

