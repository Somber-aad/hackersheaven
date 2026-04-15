import axios from 'axios';

const api = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor for mentor token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hh_mentor_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor for authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('hh_mentor_token');
      if (typeof window !== 'undefined') {
        window.location.href = '/mentor/login';
      }
    }
    return Promise.reject(error);
  }
);

export const mentorAuth = {
  register: (data: any) => api.post('/mentor/auth/register', data),
  login: (data: any) => api.post('/mentor/auth/login', data),
  me: () => api.get('/mentor/auth/me'),
  workspaceToken: (engagementId: string) => api.post('/mentor/auth/workspace-token', { engagementId }),
};

export const mentorProfile = {
  get: () => api.get('/mentor/profile'),
  update: (data: any) => {
    // Only send editable fields. Avoid sending server-managed fields like `_id`,
    // `isPublished`, `isProfileComplete`, etc., which can break updates or
    // accidentally revert publish state.
    const allowedKeys = [
      'headline',
      'bio',
      'skills',
      'expertise',
      'experience',
      'hackathonsWon',
      'socialLinks',
      'hourlyRate',
      'sessionRate',
      'isAvailable',
    ] as const;

    const payload: Record<string, any> = {};
    for (const key of allowedKeys) {
      if (data?.[key] !== undefined) payload[key] = data[key];
    }

    return api.patch('/mentor/profile', payload);
  },
  publish: () => api.post('/mentor/profile/publish'),
  unpublish: () => api.post('/mentor/profile/unpublish'),
  uploadAvatar: (formData: FormData) => 
    api.post('/mentor/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
};

export const mentorEngagements = {
  getAll: () => api.get('/mentor/engage/requests/all'),
  getById: (id: string) => api.get(`/mentor/engage/requests/${id}`),
  respond: (id: string, action: 'accept' | 'decline', response: string) => 
    api.patch(`/mentor/engage/requests/${id}/respond`, { action, mentorResponse: response }),
};

export const mentorNotifications = {
  getAll: () => api.get('/mentor/notifications'),
  markAllRead: () => api.patch('/mentor/notifications/read-all'),
  markRead: (id: string) => api.patch(`/mentor/notifications/${id}/read`),
};

export const mentorPayments = {
  getHistory: () => api.get('/payment/history'),
};

export default api;
