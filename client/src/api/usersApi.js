import axiosInstance from './axiosInstance';

export const usersApi = {
  getMe: () => axiosInstance.get('/users/me').then((r) => r.data),
  updateMe: (payload) => axiosInstance.patch('/users/me', payload).then((r) => r.data),
  list: (params) => axiosInstance.get('/users', { params }).then((r) => r.data),
  staffOptions: (params) => axiosInstance.get('/users/staff-options', { params }).then((r) => r.data),
  getById: (id) => axiosInstance.get(`/users/${id}`).then((r) => r.data),
  updateRole: (id, role) => axiosInstance.patch(`/users/${id}/role`, { role }).then((r) => r.data),
  updateStatus: (id, status) => axiosInstance.patch(`/users/${id}/status`, { status }).then((r) => r.data),
};
