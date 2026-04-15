import { create } from 'zustand';
import { Team, Channel, User } from '@/types';

interface TeamState {
  team: Team | null;
  channels: Channel[];
  members: User[];
  onlineUsers: Set<string>;
  setTeam: (team: Team) => void;
  setChannels: (channels: Channel[]) => void;
  addChannel: (channel: Channel) => void;
  updateChannel: (channel: Channel) => void;
  removeChannel: (channelId: string) => void;
  updateChannelDoc: (channelId: string, docContent: string) => void;
  setMemberOnline: (userId: string, isOnline: boolean) => void;
  reset: () => void;
}

export const useTeamStore = create<TeamState>((set) => ({
  team: null,
  channels: [],
  members: [],
  onlineUsers: new Set(),

  setTeam: (team) => {
    set({
      team,
      members: Array.isArray(team.members) ? team.members : [],
    });
  },

  setChannels: (channels) => set({ channels }),

  addChannel: (channel) =>
    set((state) => ({ channels: [...state.channels, channel] })),

  updateChannel: (channel) =>
    set((state) => ({
      channels: state.channels.map((ch) => (ch._id === channel._id ? channel : ch)),
    })),

  removeChannel: (channelId) =>
    set((state) => ({
      channels: state.channels.filter((ch) => ch._id !== channelId),
    })),

  updateChannelDoc: (channelId, docContent) =>
    set((state) => ({
      channels: state.channels.map((ch) =>
        ch._id === channelId ? { ...ch, docContent } : ch
      ),
    })),

  setMemberOnline: (userId, isOnline) =>
    set((state) => {
      const next = new Set(state.onlineUsers);
      if (isOnline) {
        next.add(userId);
      } else {
        next.delete(userId);
      }
      return { onlineUsers: next };
    }),

  reset: () =>
    set({
      team: null,
      channels: [],
      members: [],
      onlineUsers: new Set(),
    }),
}));
