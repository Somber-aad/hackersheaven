import { create } from 'zustand';
import { User } from '@/types';
import { disconnectSocket } from '@/lib/socket';
import { api } from '@/lib/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User, token: string) => void;
  logout: () => void;
  initFromStorage: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user, token) => {
    localStorage.setItem('hh_token', token);
    localStorage.setItem('hh_user', JSON.stringify(user));
    document.cookie = `hh_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
    set({ user, token, isAuthenticated: true, isLoading: false });
  },

  logout: () => {
    localStorage.removeItem('hh_token');
    localStorage.removeItem('hh_user');
    document.cookie = 'hh_token=; path=/; max-age=0';
    disconnectSocket();
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },

  initFromStorage: async () => {
    const token = localStorage.getItem('hh_token');
    const cachedUser = localStorage.getItem('hh_user');

    if (!token) {
      set({ isAuthenticated: false, isLoading: false });
      return;
    }

    // Instantly hydrate from cache — zero flicker
    if (cachedUser) {
      try {
        const user = JSON.parse(cachedUser) as User;
        set({ user, token, isAuthenticated: true, isLoading: false });
      } catch {
        // corrupt cache — fall through to network
      }
    }

    // Verify token with backend in the background
    try {
      const res = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const user = res.data.user;
      localStorage.setItem('hh_user', JSON.stringify(user));
      set({ user, token, isAuthenticated: true, isLoading: false });
    } catch (err: unknown) {
      // Only clear session if the token is genuinely invalid (401)
      // Don't log out on network errors or server errors
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        localStorage.removeItem('hh_token');
        localStorage.removeItem('hh_user');
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      } else {
        // Keep cached user on network errors — they can retry
        // Make sure isAuthenticated is true if we already hydrated from cache
        set((state) => ({ isLoading: false, isAuthenticated: !!state.user }));
      }
    }
  },
}));
