import { create } from 'zustand';
import type { LayoutType } from '@/types';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface UIState {
  // Navigation
  selectedProjectId: string | null;
  activeViewId: string | null;
  sidebarCollapsed: boolean;

  // Issue panel
  activeIssueId: string | null;

  // Create issue dialog
  createIssueDialogOpen: boolean;

  // Project settings
  projectSettingsOpen: boolean;
  projectSettingsTab: 'workflow' | 'fields' | 'members';

  // Command palette
  commandPaletteOpen: boolean;

  // Layout (per-project cache, falls back to view's layout)
  layoutOverride: LayoutType | null;

  // Toasts
  toasts: Toast[];

  // Dev tools
  devToolsOpen: boolean;

  // Actions
  selectProject: (id: string | null) => void;
  selectView: (id: string | null) => void;
  setLayoutOverride: (layout: LayoutType | null) => void;
  toggleSidebar: () => void;
  openIssueDetail: (issueId: string) => void;
  closeIssueDetail: () => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  openCreateIssueDialog: () => void;
  closeCreateIssueDialog: () => void;
  openProjectSettings: (tab?: 'workflow' | 'fields' | 'members') => void;
  closeProjectSettings: () => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  toggleDevTools: () => void;
}

export const useUIStore = create<UIState>()((set) => ({
  selectedProjectId: null,
  activeViewId: null,
  sidebarCollapsed: false,
  activeIssueId: null,
  createIssueDialogOpen: false,
  projectSettingsOpen: false,
  projectSettingsTab: 'workflow',
  commandPaletteOpen: false,
  layoutOverride: null,
  toasts: [],
  devToolsOpen: false,

  selectProject: (id) =>
    set({ selectedProjectId: id, activeViewId: null, activeIssueId: null, layoutOverride: null }),

  selectView: (id) => set({ activeViewId: id, activeIssueId: null, layoutOverride: null }),

  setLayoutOverride: (layout) => set({ layoutOverride: layout }),

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  openIssueDetail: (issueId) => set({ activeIssueId: issueId }),

  closeIssueDetail: () => set({ activeIssueId: null }),

  openCommandPalette: () => set({ commandPaletteOpen: true }),

  closeCommandPalette: () => set({ commandPaletteOpen: false }),

  openCreateIssueDialog: () => set({ createIssueDialogOpen: true, commandPaletteOpen: false }),

  closeCreateIssueDialog: () => set({ createIssueDialogOpen: false }),

  openProjectSettings: (tab = 'workflow') =>
    set({ projectSettingsOpen: true, projectSettingsTab: tab }),

  closeProjectSettings: () => set({ projectSettingsOpen: false }),

  addToast: (toast) =>
    set((s) => ({
      toasts: [...s.toasts, { ...toast, id: `toast-${Date.now()}` }],
    })),

  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  toggleDevTools: () => set((s) => ({ devToolsOpen: !s.devToolsOpen })),
}));
