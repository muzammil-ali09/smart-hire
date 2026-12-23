import axiosInstance from './axiosInstance';

export const applicationsApi = {
  apply: (payload) => axiosInstance.post('/applications', payload).then((r) => r.data),
  listMine: (params) => axiosInstance.get('/applications/me', { params }).then((r) => r.data),
  getMineById: (id) => axiosInstance.get(`/applications/me/${id}`).then((r) => r.data),
  withdraw: (id, reason) =>
    axiosInstance.post(`/applications/${id}/withdraw`, reason ? { reason } : {}).then((r) => r.data),
  listStaff: (params) => axiosInstance.get('/applications', { params }).then((r) => r.data),
  getById: (id) => axiosInstance.get(`/applications/${id}`).then((r) => r.data),
  transitionStage: (id, payload) =>
    axiosInstance.patch(`/applications/${id}/stage`, payload).then((r) => r.data),
  assignRecruiter: (id, recruiterId) =>
    axiosInstance.patch(`/applications/${id}/assign-recruiter`, { recruiterId }).then((r) => r.data),
};
