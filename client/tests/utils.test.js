import { describe, it, expect } from 'vitest';
import { formatBytes, formatValue, getApiErrorMessage } from '../src/utils/formatters.js';
import { SEVERITY_META, FINDING_STATUS_META } from '../src/utils/severity.js';

describe('formatBytes', () => {
  it('formats 0 as "0 B"', () => {
    expect(formatBytes(0)).toBe('0 B');
  });

  it('formats values < 1024 as bytes', () => {
    expect(formatBytes(1)).toBe('1 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1023)).toBe('1023 B');
  });

  it('formats KB with one decimal', () => {
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 512)).toBe('512.0 KB');
  });

  it('formats MB with two decimals', () => {
    expect(formatBytes(1024 * 1024)).toBe('1.00 MB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB');
    expect(formatBytes(Math.round(1.5 * 1024 * 1024))).toBe('1.50 MB');
  });

  it('returns em dash for null/undefined', () => {
    expect(formatBytes(null)).toBe('—');
    expect(formatBytes(undefined)).toBe('—');
  });
});

describe('formatValue', () => {
  it('returns "null" for null', () => {
    expect(formatValue(null)).toBe('null');
  });

  it('returns em dash for undefined', () => {
    expect(formatValue(undefined)).toBe('—');
  });

  it("renders unknown drift expressions as Unknown (raw)", () => {
    expect(formatValue({ __driftType: 'unknown', raw: '${var.vpc_id}' })).toBe(
      'Unknown (${var.vpc_id})'
    );
    expect(formatValue({ __driftType: 'unknown' })).toBe('Unknown (expression)');
  });

  it('pretty-prints plain objects as JSON', () => {
    const value = { name: 'vpc', tags: { env: 'prod' } };
    expect(formatValue(value)).toBe(JSON.stringify(value, null, 2));
    expect(formatValue(value)).toContain('"name": "vpc"');
  });

  it('stringifies primitive string/number values', () => {
    expect(formatValue('hello')).toBe('hello');
    expect(formatValue(42)).toBe('42');
    expect(formatValue(0)).toBe('0');
  });
});

describe('getApiErrorMessage', () => {
  it('includes first detail path and message when details exist', () => {
    const err = {
      response: {
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: [{ path: 'email', message: 'Valid email is required' }],
          },
        },
      },
      message: 'Request failed with status code 400',
    };
    expect(getApiErrorMessage(err)).toBe('Validation failed: email — Valid email is required');
  });

  it('omits path prefix when first detail has no path', () => {
    const err = {
      response: {
        data: {
          error: {
            message: 'Validation failed',
            details: [{ message: 'Name is required' }],
          },
        },
      },
    };
    expect(getApiErrorMessage(err)).toBe('Validation failed: Name is required');
  });

  it('returns api error message when there are no details', () => {
    const err = {
      response: {
        data: {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password',
          },
        },
      },
      message: 'Request failed with status code 401',
    };
    expect(getApiErrorMessage(err)).toBe('Invalid email or password');
  });

  it('falls back to err.message when there is no api error', () => {
    expect(getApiErrorMessage(new Error('Network Error'))).toBe('Network Error');
    expect(getApiErrorMessage({ message: 'boom' })).toBe('boom');
  });

  it('returns generic fallback when nothing is available', () => {
    expect(getApiErrorMessage(null)).toBe('An unexpected error occurred.');
    expect(getApiErrorMessage(undefined)).toBe('An unexpected error occurred.');
    expect(getApiErrorMessage({}, 'Custom fallback')).toBe('Custom fallback');
  });
});

describe('SEVERITY_META', () => {
  it('defines all 5 severities', () => {
    expect(Object.keys(SEVERITY_META)).toEqual(
      expect.arrayContaining(['critical', 'high', 'medium', 'low', 'info'])
    );
    expect(Object.keys(SEVERITY_META)).toHaveLength(5);
  });

  it('each severity has label, badgeClass, dotClass, and color', () => {
    for (const severity of ['critical', 'high', 'medium', 'low', 'info']) {
      expect(SEVERITY_META[severity]).toBeDefined();
      expect(SEVERITY_META[severity].label).toBeTruthy();
      expect(SEVERITY_META[severity].badgeClass).toBeTruthy();
      expect(SEVERITY_META[severity].dotClass).toBeTruthy();
      expect(SEVERITY_META[severity].color).toBeTruthy();
    }
    expect(SEVERITY_META.critical.label).toBe('Critical');
    expect(SEVERITY_META.info.label).toBe('Info');
  });
});

describe('FINDING_STATUS_META', () => {
  it('defines all 4 finding statuses', () => {
    expect(Object.keys(FINDING_STATUS_META)).toEqual(
      expect.arrayContaining(['open', 'acknowledged', 'resolved', 'ignored'])
    );
    expect(Object.keys(FINDING_STATUS_META)).toHaveLength(4);
  });

  it('each finding status maps to a non-empty class string', () => {
    for (const status of ['open', 'acknowledged', 'resolved', 'ignored']) {
      expect(FINDING_STATUS_META[status]).toBeDefined();
      expect(typeof FINDING_STATUS_META[status]).toBe('string');
      expect(FINDING_STATUS_META[status].length).toBeGreaterThan(0);
    }
  });
});
