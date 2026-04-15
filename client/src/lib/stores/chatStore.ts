import { create } from 'zustand';
import { Message } from '@/types';

interface ChatState {
  messages: Record<string, Message[]>;
  activeChannelId: string | null;
  setActiveChannel: (channelId: string | null) => void;
  addMessage: (channelId: string, message: Message) => void;
  setMessages: (channelId: string, messages: Message[]) => void;
  updateMessage: (channelId: string, messageId: string, updates: Partial<Message>) => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: {},
  activeChannelId: null,

  setActiveChannel: (channelId) => set({ activeChannelId: channelId }),

  addMessage: (channelId, message) =>
    set((state) => {
      const current = state.messages[channelId] || [];
      // Prevent duplicate messages
      if (current.some((m) => m._id === message._id)) {
        return state;
      }
      return {
        messages: {
          ...state.messages,
          [channelId]: [...current, message],
        },
      };
    }),

  setMessages: (channelId, messages) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [channelId]: messages,
      },
    })),

  updateMessage: (channelId, messageId, updates) =>
    set((state) => {
      const current = state.messages[channelId] || [];
      return {
        messages: {
          ...state.messages,
          [channelId]: current.map((m) =>
            m._id === messageId ? { ...m, ...updates } : m
          ),
        },
      };
    }),

  reset: () => set({ messages: {}, activeChannelId: null }),
}));
