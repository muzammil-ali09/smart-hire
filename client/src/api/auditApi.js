import axiosInstance from './axiosInstance';

export const auditApi = {
  listLogs: (params) => axiosInstance.get('/audit/logs', { params }).then((r) => r.data),
};
