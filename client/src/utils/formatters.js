export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatBytes(bytes) {
  if (bytes === undefined || bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatValue(value) {
  if (value === null) return 'null';
  if (value === undefined) return '—';
  if (typeof value === 'object') {
    if (value.__driftType === 'unknown') {
      return `Unknown (${value.raw || 'expression'})`;
    }
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

export function getApiErrorMessage(err, fallback = 'An unexpected error occurred.') {
  const apiError = err?.response?.data?.error;
  if (apiError?.details?.length) {
    const first = apiError.details[0];
    return `${apiError.message}: ${first.path ? `${first.path} — ` : ''}${first.message}`;
  }
  return apiError?.message || err?.message || fallback;
}

