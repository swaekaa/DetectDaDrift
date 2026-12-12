import { parse } from '@cdktf/hcl2json';
import { AppError } from '../../utils/AppError.js';

/**
 * Parse an HCL2 (.tf) configuration string into a raw Terraform JSON AST.
 * Pure function with no Express or Mongoose dependencies.
 */
export async function parseHcl(content, filename = 'main.tf') {
  if (typeof content !== 'string') {
    throw new AppError('HCL configuration content must be a string', 422, 'PARSE_ERROR');
  }

  const safeFilename = filename && filename.endsWith('.tf') ? filename : 'main.tf';

  try {
    const parsed = await parse(safeFilename, content);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    const detail = err?.message ? err.message.replace(/^parse config:\s*/i, '') : 'Invalid HCL syntax';
    throw new AppError(`Invalid HCL syntax: ${detail}`, 422, 'PARSE_ERROR', [
      { field: 'content', message: detail },
    ]);
  }
}

