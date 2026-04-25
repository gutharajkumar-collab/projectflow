import type { Priority } from '@/types';

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; order: number }> = {
  urgent: { label: 'Urgent', color: '#ef4444', order: 0 },
  high: { label: 'High', color: '#f97316', order: 1 },
  medium: { label: 'Medium', color: '#f59e0b', order: 2 },
  low: { label: 'Low', color: '#3b82f6', order: 3 },
  none: { label: 'None', color: '#94a3b8', order: 4 },
};

export const STATUS_CATEGORY_CONFIG = {
  backlog: { label: 'Backlog', icon: '○' },
  unstarted: { label: 'Not Started', icon: '◌' },
  started: { label: 'In Progress', icon: '◑' },
  completed: { label: 'Done', icon: '●' },
  cancelled: { label: 'Cancelled', icon: '✕' },
};

export const SYSTEM_FIELD_LABELS: Record<string, string> = {
  title: 'Title',
  status: 'Status',
  assignees: 'Assignees',
  priority: 'Priority',
  labels: 'Labels',
  cycle: 'Cycle',
  startDate: 'Start Date',
  dueDate: 'Due Date',
  estimate: 'Estimate',
  createdAt: 'Created',
  updatedAt: 'Updated',
  identifier: 'ID',
  parentId: 'Parent',
};

export const KEYBOARD_SHORTCUTS = {
  COMMAND_PALETTE: ['Meta+k', 'Control+k'],
  CREATE_ISSUE: ['c'],
  ESCAPE: ['Escape'],
  SELECT_ALL: ['Meta+a', 'Control+a'],
  DELETE: ['Backspace', 'Delete'],
  LAYOUT_TABLE: ['1'],
  LAYOUT_BOARD: ['2'],
  LAYOUT_TIMELINE: ['3'],
};

export const QUERY_KEYS = {
  projects: () => ['projects'] as const,
  project: (id: string) => ['projects', id] as const,
  issues: (projectId: string) => ['issues', projectId] as const,
  issue: (id: string) => ['issues', 'detail', id] as const,
  views: (projectId: string) => ['views', projectId] as const,
  view: (id: string) => ['views', 'detail', id] as const,
  triage: (projectId?: string) => ['triage', projectId] as const,
  workflows: () => ['workflows'] as const,
  workflow: (id: string) => ['workflows', id] as const,
  labels: () => ['labels'] as const,
  users: () => ['users'] as const,
};
