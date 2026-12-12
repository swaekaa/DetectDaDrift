import api from './api.js';

export async function listProjectSnapshots(projectId, params = {}) {
  const { data } = await api.get(`/projects/${projectId}/snapshots`, { params });
  return data;
}

export async function getSnapshot(snapshotId) {
  const { data } = await api.get(`/snapshots/${snapshotId}`);
  return data.data;
}

export async function uploadSnapshotFile(projectId, formData) {
  const { data } = await api.post(`/projects/${projectId}/snapshots`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function createSnapshotFromContent(projectId, payload) {
  const { data } = await api.post(`/projects/${projectId}/snapshots`, payload);
  return data.data;
}

