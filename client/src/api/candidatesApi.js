import axiosInstance from './axiosInstance';

export const candidatesApi = {
  getMyProfile: () => axiosInstance.get('/candidates/me/profile').then((r) => r.data),
  updateMyProfile: (payload) => axiosInstance.patch('/candidates/me/profile', payload).then((r) => r.data),
  uploadMyCv: (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('cv', file);
    return axiosInstance
      .post('/candidates/me/cv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      })
      .then((r) => r.data);
  },
  getMyCvDownloadUrl: () => axiosInstance.get('/candidates/me/cv/download-url').then((r) => r.data),
  deleteMyCv: () => axiosInstance.delete('/candidates/me/cv').then((r) => r.data),
  getCandidateProfile: (candidateId) =>
    axiosInstance.get(`/candidates/${candidateId}/profile`).then((r) => r.data),
  getCvDownloadUrl: (fileKey) =>
    axiosInstance.post('/candidates/cv/download-url', { fileKey }).then((r) => r.data),
};
