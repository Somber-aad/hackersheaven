import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Mentor } from '@/types';

interface MentorAuthState {
  mentor: Mentor | null;
  mentorToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setMentor: (mentor: Mentor | null, token: string | null) => void;
  mentorLogout: () => void;
  updateMentor: (updates: Partial<Mentor>) => void;
  setUnreadCount: (count: number) => void;
  initFromStorage: () => Promise<void>;
}

export const useMentorAuthStore = create<MentorAuthState>()(
  persist(
    (set) => ({
      mentor: null,
      mentorToken: null,
      isAuthenticated: false,
      isLoading: true,

      setMentor: (mentor, token) => {
        set({
          mentor,
          mentorToken: token,
          isAuthenticated: !!token,
          isLoading: false,
        });
      },

      mentorLogout: () => {
        set({
          mentor: null,
          mentorToken: null,
          isAuthenticated: false,
          isLoading: false,
        });
        localStorage.removeItem('hh_mentor_token');
      },

      updateMentor: (updates) => {
        set((state) => ({
          mentor: state.mentor ? { ...state.mentor, ...updates } : null,
        }));
      },

      setUnreadCount: (count) => {
        set((state) => ({
          mentor: state.mentor ? { ...state.mentor, unreadCount: count } : null,
        }));
      },

      initFromStorage: async () => {
        const token = localStorage.getItem('hh_mentor_token');
        if (!token) {
          set({ isAuthenticated: false, isLoading: false });
          return;
        }

        try {
          const { mentorAuth } = await import('@/lib/mentorApi');
          const res = await mentorAuth.me();
          set({ mentor: res.data, mentorToken: token, isAuthenticated: true, isLoading: false });
        } catch (err: any) {
          if (err.response?.status === 401) {
            localStorage.removeItem('hh_mentor_token');
            set({ mentor: null, mentorToken: null, isAuthenticated: false, isLoading: false });
          } else {
            set({ isLoading: false });
          }
        }
      },
    }),
    {
      name: 'hh_mentor_session',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
