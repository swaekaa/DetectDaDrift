import api from './api.js';

export async function createScan(projectId, payload) {
  const { data } = await api.post(`/projects/${projectId}/scans`, payload);
  return data.data;
}

export async function listProjectScans(projectId, params = {}) {
  const { data } = await api.get(`/projects/${projectId}/scans`, { params });
  return data;
}

export async function listAllScans(params = {}) {
  const { data } = await api.get('/scans', { params });
  return data;
}

export async function getScan(scanId) {
  const { data } = await api.get(`/scans/${scanId}`);
  return data.data;
}

export async function listScanFindings(scanId, params = {}) {
  const { data } = await api.get(`/scans/${scanId}/findings`, { params });
  return data;
}

export async function updateFindingStatus(findingId, status) {
  const { data } = await api.patch(`/findings/${findingId}`, { status });
  return data.data;
}

export async function downloadScanReport(scanId, format = 'json') {
  const response = await api.get(`/scans/${scanId}/export`, {
    params: { format },
    responseType: 'blob',
  });
  const ext = format === 'markdown' ? 'md' : 'json';
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `driftdetect-scan-${scanId}.${ext}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

