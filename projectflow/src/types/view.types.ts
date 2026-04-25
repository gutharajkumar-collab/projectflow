import type { FilterGroup } from './filter.types';

export type LayoutType = 'table' | 'board' | 'timeline';

export interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

export interface ColumnConfig {
  id: string;
  visible: boolean;
  width?: number;
  order: number;
}

export type ViewAccess = 'personal' | 'shared';

export interface SavedView {
  id: string;
  name: string;
  projectId: string;
  creatorId: string;
  access: ViewAccess;
  isDefault: boolean;
  layout: LayoutType;
  filters: FilterGroup;
  sort: SortConfig[];
  groupBy: string | null;
  columns: ColumnConfig[];
  itemOrder: string[];
  createdAt: string;
  updatedAt: string;
}

export type ViewPatch = Partial<
  Pick<SavedView, 'name' | 'layout' | 'filters' | 'sort' | 'groupBy' | 'columns' | 'itemOrder' | 'access'>
>;
