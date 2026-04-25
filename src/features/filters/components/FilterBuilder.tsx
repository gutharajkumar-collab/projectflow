import { Plus, Trash2 } from 'lucide-react';
import type { FilterGroup, FilterCondition, FilterOperator, Project } from '@/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/lib/constants';

interface FilterBuilderProps {
  filters: FilterGroup;
  project: Project;
  onChange: (filters: FilterGroup) => void;
}

const FIELD_OPTIONS = (project: Project) => [
  { value: 'status', label: 'Status', type: 'status' },
  { value: 'priority', label: 'Priority', type: 'priority' },
  { value: 'assignees', label: 'Assignee', type: 'user' },
  { value: 'labels', label: 'Label', type: 'label' },
  { value: 'cycle', label: 'Cycle', type: 'cycle' },
  { value: 'dueDate', label: 'Due Date', type: 'date' },
  { value: 'startDate', label: 'Start Date', type: 'date' },
  { value: 'estimate', label: 'Estimate', type: 'number' },
  { value: 'title', label: 'Title', type: 'text' },
  ...project.customFields.map((f) => ({ value: f.id, label: f.name, type: f.type })),
];

const OPERATORS_BY_TYPE: Record<string, { value: FilterOperator; label: string }[]> = {
  status: [{ value: 'in', label: 'is' }, { value: 'nin', label: 'is not' }],
  priority: [{ value: 'in', label: 'is' }, { value: 'nin', label: 'is not' }],
  user: [{ value: 'in', label: 'includes' }, { value: 'nin', label: 'excludes' }, { value: 'is_empty', label: 'is empty' }],
  label: [{ value: 'in', label: 'includes' }, { value: 'nin', label: 'excludes' }],
  text: [{ value: 'contains', label: 'contains' }, { value: 'not_contains', label: 'does not contain' }, { value: 'eq', label: 'equals' }],
  date: [{ value: 'before', label: 'before' }, { value: 'after', label: 'after' }, { value: 'is_empty', label: 'is empty' }, { value: 'is_not_empty', label: 'is set' }],
  number: [{ value: 'eq', label: '=' }, { value: 'gt', label: '>' }, { value: 'lt', label: '<' }, { value: 'is_empty', label: 'is empty' }],
  single_select: [{ value: 'in', label: 'is' }, { value: 'nin', label: 'is not' }],
  multi_select: [{ value: 'in', label: 'includes' }, { value: 'nin', label: 'excludes' }],
  cycle: [{ value: 'eq', label: 'is' }, { value: 'is_empty', label: 'is empty' }],
  checkbox: [{ value: 'eq', label: 'is' }],
};

function newCondition(): FilterCondition {
  return {
    id: `c-${Date.now()}`,
    kind: 'condition',
    field: 'status',
    operator: 'in',
    value: [],
  };
}

export function FilterBuilder({ filters, project, onChange }: FilterBuilderProps) {
  const fieldOptions = FIELD_OPTIONS(project);

  const addCondition = () => {
    onChange({
      ...filters,
      conditions: [...filters.conditions, newCondition()],
    });
  };

  const removeCondition = (id: string) => {
    onChange({
      ...filters,
      conditions: filters.conditions.filter((c) => c.id !== id),
    });
  };

  const updateCondition = (id: string, patch: Partial<FilterCondition>) => {
    onChange({
      ...filters,
      conditions: filters.conditions.map((c) =>
        c.id === id && c.kind === 'condition' ? { ...c, ...patch } : c,
      ),
    });
  };

  const toggleOperator = () => {
    onChange({ ...filters, operator: filters.operator === 'AND' ? 'OR' : 'AND' });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-gray-700">Filters</span>
        {filters.conditions.length > 1 && (
          <button
            onClick={toggleOperator}
            className="text-xs font-medium px-2 py-0.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            {filters.operator}
          </button>
        )}
      </div>

      {filters.conditions.length === 0 && (
        <p className="text-xs text-gray-400 mb-3">No filters applied. Add one to refine results.</p>
      )}

      <div className="space-y-2">
        {filters.conditions.map((condition, idx) => {
          if (condition.kind !== 'condition') return null;
          const field = fieldOptions.find((f) => f.value === condition.field);
          const operators = OPERATORS_BY_TYPE[field?.type ?? 'text'] ?? [];

          return (
            <div key={condition.id} className="flex items-center gap-2">
              {idx > 0 && (
                <span className="text-xs text-gray-400 w-8 text-right shrink-0">
                  {filters.operator}
                </span>
              )}
              {idx === 0 && <span className="text-xs text-gray-400 w-8 text-right shrink-0">Where</span>}

              {/* Field */}
              <select
                value={condition.field}
                onChange={(e) => updateCondition(condition.id, { field: e.target.value, value: [] })}
                className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                {fieldOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              {/* Operator */}
              <select
                value={condition.operator}
                onChange={(e) => updateCondition(condition.id, { operator: e.target.value as FilterOperator })}
                className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                {operators.map((op) => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </select>

              {/* Value */}
              <FilterValueInput
                condition={condition}
                fieldType={field?.type ?? 'text'}
                project={project}
                onChange={(value) => updateCondition(condition.id, { value })}
              />

              <button
                onClick={() => removeCondition(condition.id)}
                className="shrink-0 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      <Button variant="ghost" size="sm" className="mt-3" onClick={addCondition}>
        <Plus className="h-3.5 w-3.5" />
        Add filter
      </Button>
    </div>
  );
}

interface FilterValueInputProps {
  condition: FilterCondition;
  fieldType: string;
  project: Project;
  onChange: (value: unknown) => void;
}

function FilterValueInput({ condition, fieldType, project, onChange }: FilterValueInputProps) {
  const noValueOps = ['is_empty', 'is_not_empty'];
  if (noValueOps.includes(condition.operator)) return null;

  const { data: users = [] } = useQuery({
    queryKey: QUERY_KEYS.users(),
    queryFn: async () => { const r = await fetch('/api/users'); return r.json(); },
  });

  const { data: labels = [] } = useQuery({
    queryKey: QUERY_KEYS.labels(),
    queryFn: async () => { const r = await fetch('/api/labels'); return r.json(); },
  });

  if (fieldType === 'date') {
    return (
      <input
        type="date"
        value={String(condition.value ?? '')}
        onChange={(e) => onChange(e.target.value)}
        className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
      />
    );
  }

  if (fieldType === 'number' || fieldType === 'text' || fieldType === 'url') {
    return (
      <input
        type={fieldType === 'number' ? 'number' : 'text'}
        value={String(condition.value ?? '')}
        onChange={(e) => onChange(fieldType === 'number' ? Number(e.target.value) : e.target.value)}
        className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 w-32"
        placeholder="value"
      />
    );
  }

  if (fieldType === 'priority') {
    const priorities = ['urgent', 'high', 'medium', 'low', 'none'];
    const selected = Array.isArray(condition.value) ? condition.value as string[] : [];
    return (
      <MultiSelect
        options={priorities.map((p) => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) }))}
        selected={selected}
        onChange={onChange}
      />
    );
  }

  if (fieldType === 'user') {
    const selected = Array.isArray(condition.value) ? condition.value as string[] : [];
    return (
      <MultiSelect
        options={users.map((u: { id: string; name: string }) => ({ value: u.id, label: u.name }))}
        selected={selected}
        onChange={onChange}
      />
    );
  }

  if (fieldType === 'label') {
    const selected = Array.isArray(condition.value) ? condition.value as string[] : [];
    return (
      <MultiSelect
        options={labels.map((l: { id: string; name: string }) => ({ value: l.id, label: l.name }))}
        selected={selected}
        onChange={onChange}
      />
    );
  }

  if (fieldType === 'checkbox') {
    return (
      <select
        value={String(condition.value)}
        onChange={(e) => onChange(e.target.value === 'true')}
        className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white focus:outline-none"
      >
        <option value="true">Checked</option>
        <option value="false">Unchecked</option>
      </select>
    );
  }

  if (fieldType === 'single_select' || fieldType === 'multi_select') {
    const cf = project.customFields.find((f) => f.id === condition.field);
    const opts = cf?.options ?? [];
    const selected = Array.isArray(condition.value) ? condition.value as string[] : [];
    return (
      <MultiSelect
        options={opts.map((o) => ({ value: o.id, label: o.label }))}
        selected={selected}
        onChange={onChange}
      />
    );
  }

  return null;
}

function MultiSelect({
  options,
  selected,
  onChange,
}: {
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (v: unknown) => void;
}) {
  const toggle = (val: string) => {
    const next = selected.includes(val)
      ? selected.filter((v) => v !== val)
      : [...selected, val];
    onChange(next);
  };

  return (
    <div className="flex flex-wrap gap-1 max-w-[200px]">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => toggle(opt.value)}
          className={cn(
            'text-xs px-2 py-0.5 rounded-full border transition-colors',
            selected.includes(opt.value)
              ? 'bg-brand-600 text-white border-brand-600'
              : 'border-gray-200 text-gray-600 hover:border-gray-300',
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
