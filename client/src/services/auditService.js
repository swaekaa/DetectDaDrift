import api from './api.js';

export async function listProjectAuditLogs(projectId, params = {}) {
  const { data } = await api.get(`/projects/${projectId}/audit-logs`, { params });
  return data;
}

export async function listUserAuditLogs(params = {}) {
  const { data } = await api.get('/audit-logs', { params });
  return data;
}

