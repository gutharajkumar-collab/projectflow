export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'in'
  | 'nin'
  | 'contains'
  | 'not_contains'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'is_empty'
  | 'is_not_empty'
  | 'before'
  | 'after';

export interface FilterCondition {
  id: string;
  kind: 'condition';
  field: string;
  operator: FilterOperator;
  value: unknown;
}

export interface FilterGroup {
  id: string;
  kind: 'group';
  operator: 'AND' | 'OR';
  conditions: Array<FilterCondition | FilterGroup>;
}

export const EMPTY_FILTER_GROUP: FilterGroup = {
  id: 'root',
  kind: 'group',
  operator: 'AND',
  conditions: [],
};
