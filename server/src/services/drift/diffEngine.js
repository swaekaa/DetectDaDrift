import { AppError } from '../../utils/AppError.js';

const UNORDERED_PRIMITIVE_SET_KEYS = new Set([
  'cidr_blocks',
  'ipv6_cidr_blocks',
  'security_groups',
  'availability_zones',
  'subnets',
  'vpc_security_group_ids',
  'subnet_ids',
]);

const UNORDERED_OBJECT_ARRAY_KEYS = new Set(['ingress', 'egress']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isUnknownMarker(value) {
  return isPlainObject(value) && value.__driftType === 'unknown';
}

function canonicalSortArray(arr) {
  return [...arr].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

function diffValues({
  resourceId,
  resourceType,
  path,
  keyName,
  desiredVal,
  observedVal,
  findings,
}) {
  // 1. Unknown / unresolved Terraform expression check
  if (isUnknownMarker(desiredVal) || isUnknownMarker(observedVal)) {
    if (
      isUnknownMarker(desiredVal) &&
      isUnknownMarker(observedVal) &&
      desiredVal.raw === observedVal.raw
    ) {
      return;
    }

    findings.push({
      resourceId,
      resourceType,
      attributePath: path,
      changeType: 'unknown_value',
      oldValue: desiredVal,
      newValue: observedVal,
    });
    return;
  }

  // 2. Null equality
  if (desiredVal === null && observedVal === null) {
    return;
  }

  // 3. Type mismatch (including null vs non-null, array vs object, string vs number)
  const desiredIsArray = Array.isArray(desiredVal);
  const observedIsArray = Array.isArray(observedVal);

  if (
    desiredVal === null ||
    observedVal === null ||
    desiredIsArray !== observedIsArray ||
    typeof desiredVal !== typeof observedVal
  ) {
    findings.push({
      resourceId,
      resourceType,
      attributePath: path,
      changeType: 'type_mismatch',
      oldValue: desiredVal,
      newValue: observedVal,
    });
    return;
  }

  // 4. Plain objects: recurse on sorted union of keys
  if (isPlainObject(desiredVal) && isPlainObject(observedVal)) {
    const keys = Array.from(
      new Set([...Object.keys(desiredVal), ...Object.keys(observedVal)])
    ).sort();

    for (const key of keys) {
      const childPath = path ? `${path}.${key}` : key;
      const inDesired = Object.prototype.hasOwnProperty.call(desiredVal, key);
      const inObserved = Object.prototype.hasOwnProperty.call(observedVal, key);

      if (inDesired && !inObserved) {
        findings.push({
          resourceId,
          resourceType,
          attributePath: childPath,
          changeType: 'attribute_removed',
          oldValue: desiredVal[key],
          newValue: null,
        });
        continue;
      }

      if (!inDesired && inObserved) {
        findings.push({
          resourceId,
          resourceType,
          attributePath: childPath,
          changeType: 'attribute_added',
          oldValue: null,
          newValue: observedVal[key],
        });
        continue;
      }

      diffValues({
        resourceId,
        resourceType,
        path: childPath,
        keyName: key,
        desiredVal: desiredVal[key],
        observedVal: observedVal[key],
        findings,
      });
    }
    return;
  }

  // 5. Arrays
  if (desiredIsArray && observedIsArray) {
    // Unordered primitive sets (e.g., cidr_blocks, security_groups)
    if (UNORDERED_PRIMITIVE_SET_KEYS.has(keyName)) {
      const sortedA = canonicalSortArray(desiredVal);
      const sortedB = canonicalSortArray(observedVal);
      if (JSON.stringify(sortedA) !== JSON.stringify(sortedB)) {
        findings.push({
          resourceId,
          resourceType,
          attributePath: path,
          changeType: 'attribute_modified',
          oldValue: sortedA,
          newValue: sortedB,
        });
      }
      return;
    }

    const listA = UNORDERED_OBJECT_ARRAY_KEYS.has(keyName)
      ? canonicalSortArray(desiredVal)
      : desiredVal;
    const listB = UNORDERED_OBJECT_ARRAY_KEYS.has(keyName)
      ? canonicalSortArray(observedVal)
      : observedVal;

    const maxLen = Math.max(listA.length, listB.length);
    for (let i = 0; i < maxLen; i++) {
      const itemPath = `${path}[${i}]`;
      if (i >= listA.length) {
        findings.push({
          resourceId,
          resourceType,
          attributePath: itemPath,
          changeType: 'attribute_added',
          oldValue: null,
          newValue: listB[i],
        });
      } else if (i >= listB.length) {
        findings.push({
          resourceId,
          resourceType,
          attributePath: itemPath,
          changeType: 'attribute_removed',
          oldValue: listA[i],
          newValue: null,
        });
      } else {
        diffValues({
          resourceId,
          resourceType,
          path: itemPath,
          keyName: '',
          desiredVal: listA[i],
          observedVal: listB[i],
          findings,
        });
      }
    }
    return;
  }

  // 6. Primitives (string, number, boolean)
  if (desiredVal !== observedVal) {
    findings.push({
      resourceId,
      resourceType,
      attributePath: path,
      changeType: 'attribute_modified',
      oldValue: desiredVal,
      newValue: observedVal,
    });
  }
}

/**
 * Pure deterministic comparison between normalized Desired and Observed configurations.
 * Zero Express or Mongoose dependencies.
 */
export function compareConfigurations(desiredConfig, observedConfig) {
  if (!desiredConfig || !Array.isArray(desiredConfig.resources)) {
    throw new AppError('Desired configuration must include a resources array', 400, 'BAD_REQUEST');
  }
  if (!observedConfig || !Array.isArray(observedConfig.resources)) {
    throw new AppError('Observed configuration must include a resources array', 400, 'BAD_REQUEST');
  }

  const desiredMap = new Map(desiredConfig.resources.map((r) => [r.id, r]));
  const observedMap = new Map(observedConfig.resources.map((r) => [r.id, r]));

  const allIds = Array.from(new Set([...desiredMap.keys(), ...observedMap.keys()])).sort();
  const findings = [];

  let addedResources = 0;
  let removedResources = 0;
  let modifiedResources = 0;
  let unchangedResources = 0;

  for (const id of allIds) {
    const desired = desiredMap.get(id);
    const observed = observedMap.get(id);

    if (!desired && observed) {
      addedResources++;
      findings.push({
        resourceId: id,
        resourceType: observed.type,
        attributePath: '$resource',
        changeType: 'resource_added',
        oldValue: null,
        newValue: observed,
      });
      continue;
    }

    if (desired && !observed) {
      removedResources++;
      findings.push({
        resourceId: id,
        resourceType: desired.type,
        attributePath: '$resource',
        changeType: 'resource_removed',
        oldValue: desired,
        newValue: null,
      });
      continue;
    }

    if (desired.type !== observed.type) {
      modifiedResources++;
      findings.push({
        resourceId: id,
        resourceType: desired.type,
        attributePath: '$type',
        changeType: 'type_mismatch',
        oldValue: desired.type,
        newValue: observed.type,
      });
      continue;
    }

    const beforeCount = findings.length;
    diffValues({
      resourceId: id,
      resourceType: desired.type,
      path: '',
      keyName: '',
      desiredVal: desired.attributes || {},
      observedVal: observed.attributes || {},
      findings,
    });

    if (findings.length > beforeCount) {
      modifiedResources++;
    } else {
      unchangedResources++;
    }
  }

  return {
    findings,
    summary: {
      totalFindings: findings.length,
      resourcesCompared: allIds.length,
      addedResources,
      removedResources,
      modifiedResources,
      unchangedResources,
    },
  };
}
