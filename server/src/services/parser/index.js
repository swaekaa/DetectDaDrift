import { parseHcl } from './hclParser.js';
import { parseJsonConfig } from './jsonParser.js';
import { normalizeConfiguration } from './normalizer.js';
import { sha256 } from '../../utils/hash.js';
import { AppError } from '../../utils/AppError.js';

export const SUPPORTED_FORMATS = ['hcl', 'tf_json', 'canonical_json'];

/**
 * Parse raw configuration text/object and return deterministic canonical snapshot payload.
 */
export async function parseAndNormalizeConfiguration({ content, format, filename }) {
  if (!SUPPORTED_FORMATS.includes(format)) {
    throw new AppError(`Unsupported configuration format: ${format}`, 400, 'BAD_REQUEST');
  }

  const parsed =
    format === 'hcl'
      ? await parseHcl(content, filename)
      : parseJsonConfig(content, format);

  const { normalizedConfiguration, parseWarnings } = normalizeConfiguration(parsed);
  const contentHash = sha256(normalizedConfiguration);

  return {
    normalizedConfiguration,
    contentHash,
    resourceCount: normalizedConfiguration.resources.length,
    parseWarnings,
  };
}

export { parseHcl, parseJsonConfig, normalizeConfiguration };

