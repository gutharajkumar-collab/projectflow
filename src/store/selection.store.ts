import { create } from 'zustand';

interface SelectionState {
  selectedIds: Set<string>;
  isSelectMode: boolean;

  toggleItem: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  enterSelectMode: () => void;
  exitSelectMode: () => void;
  isSelected: (id: string) => boolean;
}

export const useSelectionStore = create<SelectionState>()((set, get) => ({
  selectedIds: new Set(),
  isSelectMode: false,

  toggleItem: (id) =>
    set((s) => {
      const next = new Set(s.selectedIds);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return { selectedIds: next, isSelectMode: next.size > 0 };
    }),

  selectAll: (ids) =>
    set({ selectedIds: new Set(ids), isSelectMode: ids.length > 0 }),

  clearSelection: () => set({ selectedIds: new Set(), isSelectMode: false }),

  enterSelectMode: () => set({ isSelectMode: true }),

  exitSelectMode: () => set({ selectedIds: new Set(), isSelectMode: false }),

  isSelected: (id) => get().selectedIds.has(id),
}));
