import { AppError } from '../../utils/AppError.js';

/**
 * Parse Terraform JSON (.tf.json) or canonical DriftDetect JSON configuration.
 * Pure function with no Express or Mongoose dependencies.
 */
export function parseJsonConfig(content, format = 'tf_json') {
  let parsed;

  if (typeof content === 'string') {
    const trimmed = content.trim();
    if (!trimmed) {
      return format === 'canonical_json' ? { resources: [] } : {};
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      throw new AppError(`Invalid JSON syntax: ${err.message}`, 422, 'PARSE_ERROR', [
        { field: 'content', message: err.message },
      ]);
    }
  } else if (content && typeof content === 'object' && !Array.isArray(content)) {
    parsed = content;
  } else {
    throw new AppError('JSON configuration must be a valid JSON object', 422, 'PARSE_ERROR');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AppError('Configuration root must be a JSON object', 422, 'PARSE_ERROR');
  }

  if (format === 'canonical_json') {
    if (!Array.isArray(parsed.resources)) {
      throw new AppError(
        'Canonical JSON configuration must contain a "resources" array',
        422,
        'PARSE_ERROR'
      );
    }
    return parsed;
  }

  // tf_json may also pass canonical { resources: [...] } if user uploaded canonical JSON under generic .json
  if (Array.isArray(parsed.resources) && !parsed.resource) {
    return parsed;
  }

  if (
    parsed.resource !== undefined &&
    (typeof parsed.resource !== 'object' || parsed.resource === null || Array.isArray(parsed.resource))
  ) {
    throw new AppError(
      'Terraform JSON "resource" block must be an object keyed by resource type',
      422,
      'PARSE_ERROR'
    );
  }

  return parsed;
}

