import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  login: (credentials: any) => api.post('/auth/login', new URLSearchParams(credentials)),
  register: (userData: any) => api.post('/auth/register', userData),
};

export const complaintService = {
  getComplaints: () => api.get('/complaints/'),
  getAll: () => api.get('/complaints/'),
  getContractors: () => api.get('/complaints/contractors'),
  createComplaint: (complaintData: any) => api.post('/complaints/', complaintData),
  assignContractor: (complaintId: string, contractorId: string) => 
    api.post(`/complaints/${complaintId}/assign`, new URLSearchParams({ contractor_id: contractorId })),
  updateProgress: (complaintId: string, progress: string, notes?: string) => 
    api.post(`/complaints/${complaintId}/progress`, new URLSearchParams({ progress, notes: notes || '' })),
  approveCompletion: (complaintId: string) => 
    api.post(`/complaints/${complaintId}/approve`),
};

export default api;
