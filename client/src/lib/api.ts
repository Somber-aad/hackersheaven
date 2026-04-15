import axios from 'axios';

export const api = axios.create({
  baseURL: (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('hh_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 globally — carefully to avoid redirect loops
let isRedirecting = false;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthCheck = url.includes('/auth/me') || url.includes('/auth/login') || url.includes('/auth/register');

    if (
      error.response?.status === 401 &&
      typeof window !== 'undefined' &&
      !isAuthCheck &&
      !isRedirecting
    ) {
      // Only redirect if we're on a protected page (workspace, dashboard, etc.)
      const currentPath = window.location.pathname;
      const protectedPrefixes = ['/workspace', '/dashboard'];
      const isOnProtectedPage = protectedPrefixes.some((p) => currentPath.startsWith(p));

      if (isOnProtectedPage) {
        isRedirecting = true;
        localStorage.removeItem('hh_token');
        localStorage.removeItem('hh_user');
        // Use router push instead of hard reload when possible
        window.location.href = '/login';
        // Reset flag after a delay to allow the redirect to begin
        setTimeout(() => { isRedirecting = false; }, 3000);
      }
    }
    return Promise.reject(error);
  }
);

// ---- Auth ----
export const auth = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

// ---- Teams ----
export const teams = {
  create: (data: { name: string; hackathonName?: string }) =>
    api.post('/teams', data),
  join: (inviteCode: string) =>
    api.post('/teams/join', { inviteCode }),
  get: (id: string) =>
    api.get(`/teams/${id}`),
  addKanbanColumn: (teamId: string, label: string) =>
    api.post(`/teams/${teamId}/kanban-columns`, { label }),
  renameKanbanColumn: (teamId: string, columnId: string, label: string) =>
    api.patch(`/teams/${teamId}/kanban-columns/${columnId}`, { label }),
  deleteKanbanColumn: (teamId: string, columnId: string) =>
    api.delete(`/teams/${teamId}/kanban-columns/${columnId}`),
  leave: () =>
    api.delete('/teams/leave'),
};

// ---- Channels ----
export const channels = {
  create: (data: { name: string; type: 'chat' | 'doc'; isPrivate?: boolean; allowedMembers?: string[] }) =>
    api.post('/channels', data),
  rename: (id: string, name: string) =>
    api.patch(`/channels/${id}`, { name }),
  publicLink: (id: string) =>
    api.post(`/channels/${id}/public-link`),
  updateDoc: (id: string, docContent: string) =>
    api.patch(`/channels/${id}/doc`, { docContent }),
  remove: (id: string) =>
    api.delete(`/channels/${id}`),
};

// ---- Tasks ----
export const tasks = {
  list: (teamId: string) =>
    api.get(`/tasks/${teamId}`),
  create: (data: { title: string; status?: string; priority?: string; assignee?: string }) =>
    api.post('/tasks', data),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/tasks/${id}`, data),
};

// ---- AI ----
export const ai = {
  listChats: (teamId: string) =>
    api.get('/ai/chats', { params: { teamId } }),
  createChat: (teamId: string) =>
    api.post('/ai/chats', { teamId }),
  getChat: (chatId: string) =>
    api.get(`/ai/chats/${chatId}`),
  chat: async (
    message: string,
    context: { projectTitle?: string; problemStatement?: string },
    history?: { role: 'user' | 'assistant'; content: string }[]
  ) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('hh_token') : '';
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/ai/chat`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message, context, history }),
      }
    );
    return response;
  },
  chatStream: async (data: {
    teamId: string;
    chatId?: string;
    message: string;
    context?: { projectTitle?: string; problemStatement?: string };
  }) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('hh_token') : '';
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/ai/chat`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );
    return response;
  },
};

// ---- Files ----
export const files = {
  upload: (file: File, channelId: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('channelId', channelId);
    return api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  list: (teamId: string) =>
    api.get(`/files/${teamId}`),
  move: (messageId: string, targetChannelId: string) =>
    api.patch(`/files/move/${messageId}`, { targetChannelId }),
};

// ---- Submission ----
export const submission = {
  get: (teamId: string) =>
    api.get(`/submission/${teamId}`),
  update: (teamId: string, data: Record<string, unknown>) =>
    api.patch(`/submission/${teamId}`, data),
  publish: (teamId: string) =>
    api.post(`/submission/${teamId}/publish`),
};

// ---- Vault ----
export const vault = {
  list: (teamId: string) =>
    api.get(`/vault/${teamId}`),
  create: (teamId: string, data: { label: string; value: string }) =>
    api.post(`/vault/${teamId}`, data),
  reveal: (teamId: string, entryId: string) =>
    api.get(`/vault/${teamId}/${entryId}/reveal`),
  remove: (teamId: string, entryId: string) =>
    api.delete(`/vault/${teamId}/${entryId}`),
};

// ---- Judge (public) ----
export const judge = {
  get: (slug: string) =>
    axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/submission/judge/${slug}`),
};
