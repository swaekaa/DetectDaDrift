import crypto from 'crypto';

/**
 * Compute deterministic SHA-256 hex digest for a string or JSON-serializable object.
 */
export function sha256(input) {
  const serialized = typeof input === 'string' ? input : JSON.stringify(input);
  return crypto.createHash('sha256').update(serialized, 'utf8').digest('hex');
}

