import axiosInstance from './axiosInstance';

export const aiApi = {
  parseResume: (payload) => axiosInstance.post('/ai/resume/parse', payload).then((r) => r.data),
  confirmResume: (payload) => axiosInstance.post('/ai/resume/confirm', payload).then((r) => r.data),
  matchApplication: (payload) => axiosInstance.post('/ai/match', payload).then((r) => r.data),
};
