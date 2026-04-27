import {
  Table2, Kanban, GanttChartSquare, Filter, GroupIcon,
  Save, RotateCcw, Columns3, ChevronDown, User, UserX,
  Calendar, Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import type { LayoutType, SavedView, FilterGroup } from '@/types';
import { useViewConfigStore } from '@/store/view-config.store';
import { useSaveView } from '../hooks/useViews';
import { FilterBuilder } from '@/features/filters/components/FilterBuilder';
import { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { Project } from '@/types';
import { SYSTEM_FIELD_LABELS } from '@/lib/constants';
import { useAuthStore } from '@/store';
import { addDays, format } from 'date-fns';

interface ViewToolbarProps {
  view: SavedView;
  project: Project;
}

const LAYOUT_OPTIONS: { value: LayoutType; icon: typeof Table2; label: string }[] = [
  { value: 'table', icon: Table2, label: 'Table' },
  { value: 'board', icon: Kanban, label: 'Board' },
  { value: 'timeline', icon: GanttChartSquare, label: 'Timeline' },
];

// ── Quick filter presets ──────────────────────────────────────────────────────

function makeMyIssuesFilter(userId: string): FilterGroup {
  return {
    id: `qf-${Date.now()}`,
    kind: 'group',
    operator: 'AND',
    conditions: [
      {
        id: `c-${Date.now()}`,
        kind: 'condition',
        field: 'assignees',
        operator: 'in',
        value: [userId],
      },
    ],
  };
}

function makeNoAssigneeFilter(): FilterGroup {
  return {
    id: `qf-${Date.now()}`,
    kind: 'group',
    operator: 'AND',
    conditions: [
      {
        id: `c-${Date.now()}`,
        kind: 'condition',
        field: 'assignees',
        operator: 'is_empty',
        value: null,
      },
    ],
  };
}

function makeDueThisWeekFilter(): FilterGroup {
  const today = new Date();
  const weekEnd = format(addDays(today, 7), 'yyyy-MM-dd');
  const todayStr = format(today, 'yyyy-MM-dd');
  return {
    id: `qf-${Date.now()}`,
    kind: 'group',
    operator: 'AND',
    conditions: [
      {
        id: `c-${Date.now()}-1`,
        kind: 'condition',
        field: 'dueDate',
        operator: 'after',
        value: todayStr,
      },
      {
        id: `c-${Date.now()}-2`,
        kind: 'condition',
        field: 'dueDate',
        operator: 'before',
        value: weekEnd,
      },
    ],
  };
}

function makeHighPriorityFilter(): FilterGroup {
  return {
    id: `qf-${Date.now()}`,
    kind: 'group',
    operator: 'AND',
    conditions: [
      {
        id: `c-${Date.now()}`,
        kind: 'condition',
        field: 'priority',
        operator: 'in',
        value: ['urgent', 'high'],
      },
    ],
  };
}

export function ViewToolbar({ view, project }: ViewToolbarProps) {
  const draft = useViewConfigStore((s) => s.getDraft(view.id));
  const isDirty = useViewConfigStore((s) => s.isDirty(view.id));
  const { setLayout, setColumns, setGroupBy, setFilters, discardChanges } = useViewConfigStore();
  const saveView = useSaveView(project.id);
  const currentUserId = useAuthStore((s) => s.currentUserId);
  const [filterOpen, setFilterOpen] = useState(false);

  const currentDraft = draft ?? view;
  const currentLayout = currentDraft.layout;
  const filterCount = currentDraft.filters.conditions.length;

  const handleLayoutChange = (layout: LayoutType) => setLayout(view.id, layout);

  const handleSave = () => {
    if (!draft) return;
    saveView.mutate({ viewId: view.id, patch: draft });
  };

  const handleDiscard = () => discardChanges(view.id);

  const toggleColumn = (colId: string) => {
    const cols = currentDraft.columns.map((c) =>
      c.id === colId ? { ...c, visible: !c.visible } : c,
    );
    setColumns(view.id, cols);
  };

  const applyQuickFilter = (filterGroup: FilterGroup) => {
    setFilters(view.id, filterGroup);
  };

  const clearFilters = () => {
    setFilters(view.id, { id: 'root', kind: 'group', operator: 'AND', conditions: [] });
  };

  const groupByOptions = [
    { value: null, label: 'None' },
    { value: 'status', label: 'Status' },
    { value: 'priority', label: 'Priority' },
    { value: 'assignees', label: 'Assignee' },
    ...project.customFields
      .filter((f) => f.type === 'single_select')
      .map((f) => ({ value: f.id, label: f.name })),
  ];

  const quickFilters = [
    {
      label: 'My Issues',
      icon: User,
      apply: () => applyQuickFilter(makeMyIssuesFilter(currentUserId)),
    },
    {
      label: 'No Assignee',
      icon: UserX,
      apply: () => applyQuickFilter(makeNoAssigneeFilter()),
    },
    {
      label: 'Due This Week',
      icon: Calendar,
      apply: () => applyQuickFilter(makeDueThisWeekFilter()),
    },
    {
      label: 'High Priority',
      icon: Zap,
      apply: () => applyQuickFilter(makeHighPriorityFilter()),
    },
  ];

  return (
    <div className="flex flex-col border-b border-gray-100 bg-white shrink-0">
      {/* Main toolbar row */}
      <div className="flex items-center justify-between px-4 py-2">
        {/* Left: layout switcher */}
        <div className="flex items-center gap-1">
          {LAYOUT_OPTIONS.map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => handleLayoutChange(value)}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors',
                currentLayout === value
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Right: filters, group, columns, save */}
        <div className="flex items-center gap-1">
          {/* Filters */}
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className={cn(filterCount > 0 && 'text-brand-600')}>
                <Filter className="h-3.5 w-3.5" />
                {filterCount > 0 ? `Filters (${filterCount})` : 'Filter'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[520px] p-3" align="end">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-gray-700">Filters</span>
                {filterCount > 0 && (
                  <button onClick={clearFilters} className="text-xs text-gray-400 hover:text-red-500">
                    Clear all
                  </button>
                )}
              </div>
              <FilterBuilder
                filters={currentDraft.filters}
                project={project}
                onChange={(filters) => useViewConfigStore.getState().setFilters(view.id, filters)}
              />
            </PopoverContent>
          </Popover>

          {/* Group by */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className={cn(currentDraft.groupBy && 'text-brand-600')}>
                <GroupIcon className="h-3.5 w-3.5" />
                Group
                <ChevronDown className="h-3 w-3 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Group by</DropdownMenuLabel>
              {groupByOptions.map((opt) => (
                <DropdownMenuCheckboxItem
                  key={opt.value ?? 'none'}
                  checked={currentDraft.groupBy === opt.value}
                  onCheckedChange={() => setGroupBy(view.id, opt.value)}
                >
                  {opt.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Column visibility (table only) */}
          {currentLayout === 'table' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Columns3 className="h-3.5 w-3.5" />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {currentDraft.columns.map((col) => {
                  const label =
                    SYSTEM_FIELD_LABELS[col.id] ??
                    project.customFields.find((f) => f.id === col.id)?.name ??
                    col.id;
                  return (
                    <DropdownMenuCheckboxItem
                      key={col.id}
                      checked={col.visible}
                      onCheckedChange={() => toggleColumn(col.id)}
                    >
                      {label}
                    </DropdownMenuCheckboxItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {isDirty && (
            <>
              <Button variant="ghost" size="sm" onClick={handleDiscard}>
                <RotateCcw className="h-3.5 w-3.5" />
                Discard
              </Button>
              <Button variant="primary" size="sm" loading={saveView.isPending} onClick={handleSave}>
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Quick filter chips row */}
      <div className="flex items-center gap-1.5 px-4 pb-2 overflow-x-auto scrollbar-thin">
        {quickFilters.map(({ label, icon: Icon, apply }) => (
          <button
            key={label}
            onClick={apply}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors whitespace-nowrap shrink-0"
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
        {filterCount > 0 && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-200 text-xs text-red-500 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
          >
            ✕ Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
