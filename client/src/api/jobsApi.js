import axiosInstance from './axiosInstance';

export const jobsApi = {
  listPublic: (params) => axiosInstance.get('/jobs/public', { params }).then((r) => r.data),
  getPublicByIdOrSlug: (idOrSlug) => axiosInstance.get(`/jobs/public/${idOrSlug}`).then((r) => r.data),
  listInternal: (params) => axiosInstance.get('/jobs', { params }).then((r) => r.data),
  getById: (id) => axiosInstance.get(`/jobs/${id}`).then((r) => r.data),
  create: (payload) => axiosInstance.post('/jobs', payload).then((r) => r.data),
  update: (id, payload) => axiosInstance.patch(`/jobs/${id}`, payload).then((r) => r.data),
  publish: (id) => axiosInstance.post(`/jobs/${id}/publish`).then((r) => r.data),
  close: (id) => axiosInstance.post(`/jobs/${id}/close`).then((r) => r.data),
  archive: (id) => axiosInstance.post(`/jobs/${id}/archive`).then((r) => r.data),
  remove: (id) => axiosInstance.delete(`/jobs/${id}`).then((r) => r.data),
};
