import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';
import { MOCK_USERS } from '@/mocks/data/users';

interface AuthState {
  currentUserId: string;
  currentUser: User;
  switchUser: (userId: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      currentUserId: 'user-1',
      currentUser: MOCK_USERS[0],

      switchUser: (userId) => {
        const user = MOCK_USERS.find((u) => u.id === userId);
        if (user) {
          set({ currentUserId: userId, currentUser: user });
        }
      },
    }),
    { name: 'pf-auth' },
  ),
);
