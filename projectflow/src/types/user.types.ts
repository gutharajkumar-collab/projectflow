export type WorkspaceRole = 'admin' | 'member' | 'guest';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  avatarColor: string;
  role: WorkspaceRole;
  createdAt: string;
}

export interface Session {
  userId: string;
  user: User;
}
