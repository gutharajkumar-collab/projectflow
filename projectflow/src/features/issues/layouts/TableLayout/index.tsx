import { useMemo, useCallback, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnResizeMode,
} from '@tanstack/react-table';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Issue, SavedView, Project, Workflow } from '@/types';
import { useUpdateIssue, useReorderIssues } from '@/features/issues/hooks/useIssues';
import { useSelectionStore, useUIStore, useWebSocketStore } from '@/store';
import { applyFilters, applySort } from '@/lib/filter-engine';
import { buildColumns } from './columns';
import { IssueBulkActionBar } from '../../components/IssueBulkActionBar';
import { useViewConfigStore } from '@/store/view-config.store';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyCell = any;

interface TableLayoutProps {
  issues: Issue[];
  view: SavedView;
  project: Project;
  workflow: Workflow;
}

export function TableLayout({ issues, view, project, workflow }: TableLayoutProps) {
  const draft = useViewConfigStore((s) => s.getDraft(view.id)) ?? view;
  const [sorting, setSorting] = useState<SortingState>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const updateIssue = useUpdateIssue(project.id);
  const reorderIssues = useReorderIssues(project.id);
  const { selectedIds, toggleItem, selectAll, clearSelection } = useSelectionStore();
  const openIssueDetail = useUIStore((s) => s.openIssueDetail);
  const presence = useWebSocketStore((s) => s.presence);

  // Apply filters and sort from the draft view config
  const filteredIssues = useMemo(() => {
    const filtered = applyFilters(issues, draft.filters);
    const sorted = draft.sort.length > 0 ? applySort(filtered, draft.sort) : filtered;
    return sorted;
  }, [issues, draft.filters, draft.sort]);

  // Top-level issues (no parent)
  const rootIssues = useMemo(
    () => filteredIssues.filter((i) => !i.parentId),
    [filteredIssues],
  );

  // Sub-issues map
  const subIssueMap = useMemo(() => {
    const map = new Map<string, Issue[]>();
    filteredIssues
      .filter((i) => i.parentId)
      .forEach((i) => {
        const kids = map.get(i.parentId!) ?? [];
        kids.push(i);
        map.set(i.parentId!, kids);
      });
    return map;
  }, [filteredIssues]);

  // Flatten visible issues (root + expanded children)
  const flatIssues = useMemo(() => {
    const result: Issue[] = [];
    for (const issue of rootIssues) {
      result.push(issue);
      if (expandedIds.has(issue.id)) {
        const children = subIssueMap.get(issue.id) ?? [];
        result.push(...children);
      }
    }
    return result;
  }, [rootIssues, expandedIds, subIssueMap]);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleEdit = useCallback(
    (issueId: string, field: string, value: unknown) => {
      updateIssue.mutate({ issueId, patch: { [field]: value } as never });
    },
    [updateIssue],
  );

  const columns = useMemo(
    () =>
      buildColumns({
        view: draft,
        project,
        workflow,
        subIssueMap,
        expandedIds,
        onToggleExpand: toggleExpand,
        onEdit: handleEdit,
        presence,
      }),
    [draft, project, workflow, subIssueMap, expandedIds, toggleExpand, handleEdit, presence],
  );

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const table = useReactTable({
    data: flatIssues,
    columns,
    state: { sorting, rowSelection: Object.fromEntries([...selectedIds].map((id) => [id, true])) },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: (row) => row.id,
    columnResizeMode: 'onChange' as ColumnResizeMode,
    enableColumnResizing: true,
    enableRowSelection: true,
    onRowSelectionChange: (updater) => {
      if (typeof updater === 'function') {
        const current = Object.fromEntries([...selectedIds].map((id) => [id, true]));
        const next = updater(current);
        const newSelected = Object.keys(next).filter((k) => next[k]);
        selectAll(newSelected);
      }
    },
  });

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = flatIssues.findIndex((i) => i.id === active.id);
      const newIndex = flatIssues.findIndex((i) => i.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(flatIssues, oldIndex, newIndex);
      reorderIssues.mutate(reordered.map((i) => i.id));
    },
    [flatIssues, reorderIssues],
  );

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-auto scrollbar-thin">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={flatIssues.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <table className="w-full border-collapse text-sm table-fixed" style={{ minWidth: 800 }}>
              <thead className="sticky top-0 z-10 bg-white">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-gray-100">
                    {hg.headers.map((header) => (
                      <th
                        key={header.id}
                        className="relative px-2 py-2 text-left text-xs font-semibold text-gray-500 select-none border-r border-gray-100 last:border-r-0"
                        style={{ width: header.column.getSize() }}
                      >
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanResize() && (
                          <div
                            onMouseDown={header.getResizeHandler()}
                            onTouchStart={header.getResizeHandler()}
                            className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-brand-400 transition-colors"
                          />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <SortableRow
                    key={row.id}
                    row={row}
                    isSelected={selectedIds.has(row.original.id)}
                    isChild={!!row.original.parentId}
                    onRowClick={() => openIssueDetail(row.original.id)}
                    onToggleSelect={(e) => { e.stopPropagation(); toggleItem(row.original.id); }}
                  />
                ))}
              </tbody>
            </table>
          </SortableContext>
        </DndContext>

        {flatIssues.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <p className="text-sm font-medium">No issues match the current filters</p>
            <p className="text-xs mt-1">Try adjusting your filters or add new issues</p>
          </div>
        )}
      </div>

      {selectedIds.size > 0 && (
        <IssueBulkActionBar
          issueIds={[...selectedIds]}
          projectId={project.id}
          workflow={workflow}
          project={project}
          onClear={clearSelection}
        />
      )}
    </div>
  );
}

function SortableRow({
  row,
  isSelected,
  isChild,
  onRowClick,
  onToggleSelect,
}: {
  row: { id: string; original: Issue; getVisibleCells: () => { id: string; column: { columnDef: ColumnDef<Issue> }; getContext: () => unknown }[] };
  isSelected: boolean;
  isChild: boolean;
  onRowClick: () => void;
  onToggleSelect: (e: React.MouseEvent) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: row.original.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <tr
      ref={setNodeRef}
      style={style}
      {...attributes}
      onClick={onRowClick}
      className={cn(
        'border-b border-gray-50 cursor-pointer group transition-colors',
        'hover:bg-gray-50/80',
        isSelected && 'bg-brand-50',
        isChild && 'bg-gray-50/40',
      )}
    >
      {(row as unknown as { getVisibleCells: () => Array<{ id: string; column: { columnDef: ColumnDef<Issue> & { meta?: { isSelect?: boolean; isDragHandle?: boolean } } }; getContext: () => unknown }> }).getVisibleCells().map((cell) => {
        const meta = cell.column.columnDef.meta as { isSelect?: boolean; isDragHandle?: boolean } | undefined;
        return (
          <td
            key={cell.id}
            className="px-2 py-1.5 text-xs text-gray-700 border-r border-gray-100 last:border-r-0 overflow-hidden"
            onClick={meta?.isSelect ? onToggleSelect : undefined}
          >
            {meta?.isDragHandle ? (
              <button
                {...listeners}
                className="text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing"
                onClick={(e) => e.stopPropagation()}
              >
                <GripVertical className="h-3.5 w-3.5" />
              </button>
            ) : (
              flexRender(cell.column.columnDef.cell, cell.getContext() as AnyCell)
            )}
          </td>
        );
      })}
    </tr>
  );
}
