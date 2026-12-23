import axiosInstance from './axiosInstance';

export const notificationsApi = {
  list: (params) => axiosInstance.get('/notifications', { params }).then((r) => r.data),
  unreadCount: () => axiosInstance.get('/notifications/unread-count').then((r) => r.data),
  markRead: (id) => axiosInstance.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => axiosInstance.post('/notifications/read-all').then((r) => r.data),
};
