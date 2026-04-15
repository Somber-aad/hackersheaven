import { create } from 'zustand';

interface UIState {
  isAIPanelOpen: boolean;
  activeView: 'channel' | 'kanban';
  toggleAIPanel: () => void;
  setAIPanelOpen: (open: boolean) => void;
  setActiveView: (view: 'channel' | 'kanban') => void;
}

export const useUIStore = create<UIState>((set) => ({
  isAIPanelOpen: true,
  activeView: 'channel',

  toggleAIPanel: () => set((s) => ({ isAIPanelOpen: !s.isAIPanelOpen })),
  setAIPanelOpen: (open) => set({ isAIPanelOpen: open }),
  setActiveView: (view) => set({ activeView: view }),
}));
