import axiosInstance from './axiosInstance';

export const authApi = {
  register: (payload) => axiosInstance.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => axiosInstance.post('/auth/login', payload).then((r) => r.data),
  refresh: () => axiosInstance.post('/auth/refresh').then((r) => r.data),
  logout: () => axiosInstance.post('/auth/logout').then((r) => r.data),
  me: () => axiosInstance.get('/auth/me').then((r) => r.data),
  verifyEmail: (token) => axiosInstance.post('/auth/verify-email', { token }).then((r) => r.data),
  resendVerification: () => axiosInstance.post('/auth/resend-verification').then((r) => r.data),
  forgotPassword: (email) => axiosInstance.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => axiosInstance.post('/auth/reset-password', payload).then((r) => r.data),
  createInvitation: (payload) => axiosInstance.post('/auth/invitations', payload).then((r) => r.data),
  listInvitations: (params) => axiosInstance.get('/auth/invitations', { params }).then((r) => r.data),
  revokeInvitation: (id) => axiosInstance.post(`/auth/invitations/${id}/revoke`).then((r) => r.data),
  acceptInvitation: (payload) => axiosInstance.post('/auth/invitations/accept', payload).then((r) => r.data),
};
