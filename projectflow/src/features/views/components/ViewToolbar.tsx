import {
  Table2, Kanban, GanttChartSquare, Filter, GroupIcon,
  Save, RotateCcw, Columns3, ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import type { LayoutType, SavedView } from '@/types';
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

interface ViewToolbarProps {
  view: SavedView;
  project: Project;
}

const LAYOUT_OPTIONS: { value: LayoutType; icon: typeof Table2; label: string }[] = [
  { value: 'table', icon: Table2, label: 'Table' },
  { value: 'board', icon: Kanban, label: 'Board' },
  { value: 'timeline', icon: GanttChartSquare, label: 'Timeline' },
];

export function ViewToolbar({ view, project }: ViewToolbarProps) {
  const draft = useViewConfigStore((s) => s.getDraft(view.id));
  const isDirty = useViewConfigStore((s) => s.isDirty(view.id));
  const { setLayout, setColumns, setGroupBy, discardChanges } = useViewConfigStore();
  const saveView = useSaveView(project.id);
  const [filterOpen, setFilterOpen] = useState(false);

  const currentDraft = draft ?? view;
  const currentLayout = currentDraft.layout;
  const filterCount = currentDraft.filters.conditions.length;

  const handleLayoutChange = (layout: LayoutType) => {
    setLayout(view.id, layout);
  };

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

  const groupByOptions = [
    { value: null, label: 'None' },
    { value: 'status', label: 'Status' },
    { value: 'priority', label: 'Priority' },
    { value: 'assignees', label: 'Assignee' },
    ...project.customFields
      .filter((f) => f.type === 'single_select')
      .map((f) => ({ value: f.id, label: f.name })),
  ];

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 bg-white shrink-0">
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

      {/* Right: filters, sort, group, columns, save */}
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
            <FilterBuilder
              filters={currentDraft.filters}
              project={project}
              onChange={(filters) => useViewConfigStore.getState().setFilters(view.id, filters)}
            />
          </PopoverContent>
        </Popover>

        {/* Group by (board only or all) */}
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
  );
}
