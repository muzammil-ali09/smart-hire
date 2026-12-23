import axiosInstance from './axiosInstance';

export const interviewsApi = {
  listMine: (params) => axiosInstance.get('/interviews/me', { params }).then((r) => r.data),
  listStaff: (params) => axiosInstance.get('/interviews', { params }).then((r) => r.data),
  create: (payload) => axiosInstance.post('/interviews', payload).then((r) => r.data),
  getById: (id) => axiosInstance.get(`/interviews/${id}`).then((r) => r.data),
  reschedule: (id, payload) =>
    axiosInstance.patch(`/interviews/${id}/reschedule`, payload).then((r) => r.data),
  cancel: (id, reason) =>
    axiosInstance.post(`/interviews/${id}/cancel`, reason ? { reason } : {}).then((r) => r.data),
  complete: (id) => axiosInstance.post(`/interviews/${id}/complete`).then((r) => r.data),
  submitFeedback: (id, payload) =>
    axiosInstance.post(`/interviews/${id}/feedback`, payload).then((r) => r.data),
};
