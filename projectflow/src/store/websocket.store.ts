import { create } from 'zustand';
import type { PresenceInfo } from '@/types';

type WsStatus = 'connected' | 'connecting' | 'disconnected';

interface WebSocketState {
  status: WsStatus;
  presence: Record<string, PresenceInfo>; // userId -> info

  setStatus: (status: WsStatus) => void;
  upsertPresence: (userId: string, info: Partial<PresenceInfo>) => void;
  removePresence: (userId: string) => void;
}

export const useWebSocketStore = create<WebSocketState>()((set) => ({
  status: 'disconnected',
  presence: {},

  setStatus: (status) => set({ status }),

  upsertPresence: (userId, info) =>
    set((s) => {
      const existing = s.presence[userId];
      return {
        presence: {
          ...s.presence,
          [userId]: {
            userId,
            editingIssueId: existing?.editingIssueId ?? null,
            lastSeen: existing?.lastSeen ?? new Date().toISOString(),
            ...info,
          },
        },
      };
    }),

  removePresence: (userId) =>
    set((s) => {
      const next = { ...s.presence };
      delete next[userId];
      return { presence: next };
    }),
}));
