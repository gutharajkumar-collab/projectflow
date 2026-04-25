import type { Issue } from '@/types';
import type { FilterCondition, FilterGroup, FilterOperator } from '@/types';
import { isAfter, isBefore, parseISO } from 'date-fns';

function evaluateOperator(
  fieldValue: unknown,
  operator: FilterOperator,
  filterValue: unknown,
): boolean {
  switch (operator) {
    case 'eq':
      return fieldValue === filterValue;
    case 'neq':
      return fieldValue !== filterValue;
    case 'in': {
      const arr = filterValue as unknown[];
      if (Array.isArray(fieldValue)) {
        return (fieldValue as unknown[]).some((v) => arr.includes(v));
      }
      return arr.includes(fieldValue);
    }
    case 'nin': {
      const arr = filterValue as unknown[];
      if (Array.isArray(fieldValue)) {
        return !(fieldValue as unknown[]).some((v) => arr.includes(v));
      }
      return !arr.includes(fieldValue);
    }
    case 'contains':
      return String(fieldValue ?? '').toLowerCase().includes(String(filterValue).toLowerCase());
    case 'not_contains':
      return !String(fieldValue ?? '').toLowerCase().includes(String(filterValue).toLowerCase());
    case 'gt':
      return Number(fieldValue) > Number(filterValue);
    case 'gte':
      return Number(fieldValue) >= Number(filterValue);
    case 'lt':
      return Number(fieldValue) < Number(filterValue);
    case 'lte':
      return Number(fieldValue) <= Number(filterValue);
    case 'is_empty':
      return fieldValue === null || fieldValue === undefined || fieldValue === '' || (Array.isArray(fieldValue) && (fieldValue as unknown[]).length === 0);
    case 'is_not_empty':
      return fieldValue !== null && fieldValue !== undefined && fieldValue !== '' && !(Array.isArray(fieldValue) && (fieldValue as unknown[]).length === 0);
    case 'before':
      return fieldValue ? isBefore(parseISO(String(fieldValue)), parseISO(String(filterValue))) : false;
    case 'after':
      return fieldValue ? isAfter(parseISO(String(fieldValue)), parseISO(String(filterValue))) : false;
    default:
      return true;
  }
}

function getFieldValue(issue: Issue, fieldId: string): unknown {
  switch (fieldId) {
    case 'title': return issue.title;
    case 'status': return issue.statusId;
    case 'assignees': return issue.assigneeIds;
    case 'priority': return issue.priority;
    case 'labels': return issue.labelIds;
    case 'cycle': return issue.cycleId;
    case 'startDate': return issue.startDate;
    case 'dueDate': return issue.dueDate;
    case 'estimate': return issue.estimate;
    case 'createdAt': return issue.createdAt;
    case 'updatedAt': return issue.updatedAt;
    case 'parentId': return issue.parentId;
    default:
      return issue.customFields[fieldId] ?? null;
  }
}

function evaluateCondition(issue: Issue, condition: FilterCondition): boolean {
  const fieldValue = getFieldValue(issue, condition.field);
  return evaluateOperator(fieldValue, condition.operator, condition.value);
}

function evaluateGroup(issue: Issue, group: FilterGroup): boolean {
  if (group.conditions.length === 0) return true;

  if (group.operator === 'AND') {
    return group.conditions.every((c) =>
      c.kind === 'condition' ? evaluateCondition(issue, c) : evaluateGroup(issue, c),
    );
  } else {
    return group.conditions.some((c) =>
      c.kind === 'condition' ? evaluateCondition(issue, c) : evaluateGroup(issue, c),
    );
  }
}

export function applyFilters(issues: Issue[], filterGroup: FilterGroup): Issue[] {
  if (filterGroup.conditions.length === 0) return issues;
  return issues.filter((issue) => evaluateGroup(issue, filterGroup));
}

export function applySort(
  issues: Issue[],
  sort: Array<{ field: string; direction: 'asc' | 'desc' }>,
): Issue[] {
  if (sort.length === 0) return issues;

  return [...issues].sort((a, b) => {
    for (const { field, direction } of sort) {
      const aVal = getFieldValue(a, field);
      const bVal = getFieldValue(b, field);

      let cmp = 0;
      if (aVal === null || aVal === undefined) cmp = 1;
      else if (bVal === null || bVal === undefined) cmp = -1;
      else if (typeof aVal === 'string' && typeof bVal === 'string') {
        cmp = aVal.localeCompare(bVal);
      } else {
        cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      }

      if (cmp !== 0) return direction === 'asc' ? cmp : -cmp;
    }
    return 0;
  });
}
