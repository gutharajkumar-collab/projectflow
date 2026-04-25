import { create } from 'zustand';
import type { SavedView, LayoutType, FilterGroup, SortConfig, ColumnConfig } from '@/types';

// Tracks the "live" (possibly unsaved) view config per viewId
interface ViewConfigEntry {
  base: SavedView;     // last persisted state
  draft: SavedView;    // local in-flight edits
  isDirty: boolean;
}

interface ViewConfigState {
  configs: Record<string, ViewConfigEntry>;

  initView: (view: SavedView) => void;
  setLayout: (viewId: string, layout: LayoutType) => void;
  setFilters: (viewId: string, filters: FilterGroup) => void;
  setSort: (viewId: string, sort: SortConfig[]) => void;
  setGroupBy: (viewId: string, groupBy: string | null) => void;
  setColumns: (viewId: string, columns: ColumnConfig[]) => void;
  setItemOrder: (viewId: string, order: string[]) => void;
  markSaved: (viewId: string, saved: SavedView) => void;
  discardChanges: (viewId: string) => void;
  getDraft: (viewId: string) => SavedView | null;
  isDirty: (viewId: string) => boolean;
}

function patchDraft(
  configs: Record<string, ViewConfigEntry>,
  viewId: string,
  updater: (draft: SavedView) => SavedView,
): Record<string, ViewConfigEntry> {
  const entry = configs[viewId];
  if (!entry) return configs;
  const newDraft = updater({ ...entry.draft });
  return {
    ...configs,
    [viewId]: {
      ...entry,
      draft: newDraft,
      isDirty: JSON.stringify(newDraft) !== JSON.stringify(entry.base),
    },
  };
}

export const useViewConfigStore = create<ViewConfigState>()((set, get) => ({
  configs: {},

  initView: (view) =>
    set((s) => {
      if (s.configs[view.id]) return s;
      return {
        configs: {
          ...s.configs,
          [view.id]: { base: view, draft: view, isDirty: false },
        },
      };
    }),

  setLayout: (viewId, layout) =>
    set((s) => ({
      configs: patchDraft(s.configs, viewId, (d) => ({ ...d, layout })),
    })),

  setFilters: (viewId, filters) =>
    set((s) => ({
      configs: patchDraft(s.configs, viewId, (d) => ({ ...d, filters })),
    })),

  setSort: (viewId, sort) =>
    set((s) => ({
      configs: patchDraft(s.configs, viewId, (d) => ({ ...d, sort })),
    })),

  setGroupBy: (viewId, groupBy) =>
    set((s) => ({
      configs: patchDraft(s.configs, viewId, (d) => ({ ...d, groupBy })),
    })),

  setColumns: (viewId, columns) =>
    set((s) => ({
      configs: patchDraft(s.configs, viewId, (d) => ({ ...d, columns })),
    })),

  setItemOrder: (viewId, itemOrder) =>
    set((s) => ({
      configs: patchDraft(s.configs, viewId, (d) => ({ ...d, itemOrder })),
    })),

  markSaved: (viewId, saved) =>
    set((s) => ({
      configs: {
        ...s.configs,
        [viewId]: { base: saved, draft: saved, isDirty: false },
      },
    })),

  discardChanges: (viewId) =>
    set((s) => {
      const entry = s.configs[viewId];
      if (!entry) return s;
      return {
        configs: {
          ...s.configs,
          [viewId]: { ...entry, draft: entry.base, isDirty: false },
        },
      };
    }),

  getDraft: (viewId) => get().configs[viewId]?.draft ?? null,

  isDirty: (viewId) => get().configs[viewId]?.isDirty ?? false,
}));
