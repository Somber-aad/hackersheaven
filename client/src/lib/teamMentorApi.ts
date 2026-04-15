import axios from 'axios';

const api = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor for team token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hh_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const mentorMarketplace = {
  // Public marketplace (team-facing)
  // Server: GET /api/mentors and GET /api/mentors/:mentorId
  list: (params: any) => api.get('/mentors', { params }),
  getById: (id: string) => api.get(`/mentors/${id}`),
};

export const teamEngagements = {
  // Server: POST /api/mentor/engage/:mentorId/request
  request: (mentorId: string, data: any) => api.post(`/mentor/engage/${mentorId}/request`, data),
  listMy: () => api.get('/mentor/engage/my-requests'),
  getHistory: () => api.get('/payment/my-history'),
};

export default api;
