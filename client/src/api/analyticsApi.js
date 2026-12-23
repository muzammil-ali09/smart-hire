import axiosInstance from './axiosInstance';

export const analyticsApi = {
  overview: (params) => axiosInstance.get('/analytics/overview', { params }).then((r) => r.data),
};
