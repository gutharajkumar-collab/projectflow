import { useMemo, useCallback, useState, useRef, useEffect } from 'react';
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
  horizontalListSortingStrategy,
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

  // Keyboard navigation state: [rowIndex, colIndex]
  const [focusedCell, setFocusedCell] = useState<[number, number] | null>(null);
  const tbodyRef = useRef<HTMLTableSectionElement>(null);

  const updateIssue = useUpdateIssue(project.id);
  const reorderIssues = useReorderIssues(project.id);
  const { selectedIds, toggleItem, selectAll, clearSelection } = useSelectionStore();
  const openIssueDetail = useUIStore((s) => s.openIssueDetail);
  const presence = useWebSocketStore((s) => s.presence);
  const { setColumns } = useViewConfigStore();

  // Ordered list of reorderable column IDs (excludes fixed drag/select columns)
  const draggableColIds = useMemo(
    () => draft.columns.filter((c) => c.visible).sort((a, b) => a.order - b.order).map((c) => c.id),
    [draft.columns],
  );

  const handleHeaderDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIdx = draggableColIds.indexOf(active.id as string);
      const newIdx = draggableColIds.indexOf(over.id as string);
      if (oldIdx === -1 || newIdx === -1) return;
      const reordered = arrayMove(draggableColIds, oldIdx, newIdx);
      const updatedCols = draft.columns.map((c) => ({
        ...c,
        order: reordered.includes(c.id) ? reordered.indexOf(c.id) : c.order,
      }));
      setColumns(view.id, updatedCols);
    },
    [draggableColIds, draft.columns, setColumns, view.id],
  );

  const filteredIssues = useMemo(() => {
    const filtered = applyFilters(issues, draft.filters);
    const sorted = draft.sort.length > 0 ? applySort(filtered, draft.sort) : filtered;
    return sorted;
  }, [issues, draft.filters, draft.sort]);

  const rootIssues = useMemo(
    () => filteredIssues.filter((i) => !i.parentId),
    [filteredIssues],
  );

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
      if (field === 'customFields') {
        updateIssue.mutate({ issueId, patch: { customFields: value as Record<string, import('@/types').CustomFieldValue> } });
      } else {
        updateIssue.mutate({ issueId, patch: { [field]: value } as never });
      }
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
  const headerSensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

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

  // ── Keyboard navigation ─────────────────────────────────────────────────────
  const rows = table.getRowModel().rows;
  // Editable column indices (skip drag=0 and select=1)
  const editableColStart = 2;

  const handleTableKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTableSectionElement>) => {
      if (!focusedCell) return;
      const [row, col] = focusedCell;
      const numRows = rows.length;
      const numCols = columns.length;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setFocusedCell([Math.min(row + 1, numRows - 1), col]);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setFocusedCell([Math.max(row - 1, 0), col]);
          break;
        case 'ArrowRight':
          e.preventDefault();
          setFocusedCell([row, Math.min(col + 1, numCols - 1)]);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          setFocusedCell([row, Math.max(col - 1, editableColStart)]);
          break;
        case 'Tab':
          e.preventDefault();
          if (e.shiftKey) {
            if (col > editableColStart) setFocusedCell([row, col - 1]);
            else if (row > 0) setFocusedCell([row - 1, numCols - 1]);
          } else {
            if (col < numCols - 1) setFocusedCell([row, col + 1]);
            else if (row < numRows - 1) setFocusedCell([row + 1, editableColStart]);
          }
          break;
        case 'Enter':
          e.preventDefault();
          if (rows[row]) openIssueDetail(rows[row].original.id);
          break;
        case 'Escape':
          setFocusedCell(null);
          break;
        case ' ':
          if (rows[row]) {
            e.preventDefault();
            toggleItem(rows[row].original.id);
          }
          break;
      }
    },
    [focusedCell, rows, columns.length, openIssueDetail, toggleItem, editableColStart],
  );

  // Focus the DOM cell when focusedCell changes
  useEffect(() => {
    if (!focusedCell || !tbodyRef.current) return;
    const [rowIdx, colIdx] = focusedCell;
    const trs = tbodyRef.current.querySelectorAll('tr');
    const tr = trs[rowIdx];
    if (!tr) return;
    const tds = tr.querySelectorAll('td');
    const td = tds[colIdx] as HTMLElement | undefined;
    if (td) td.focus({ preventScroll: false });
  }, [focusedCell]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-auto scrollbar-thin">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={flatIssues.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <table className="w-full border-collapse text-sm table-fixed" style={{ minWidth: 800 }}>
              <DndContext sensors={headerSensors} collisionDetection={closestCenter} onDragEnd={handleHeaderDragEnd}>
                <SortableContext items={draggableColIds} strategy={horizontalListSortingStrategy}>
                  <thead className="sticky top-0 z-10 bg-white">
                    {table.getHeaderGroups().map((hg) => (
                      <tr key={hg.id} className="border-b border-gray-100">
                        {hg.headers.map((header) => {
                          const isDraggable = draggableColIds.includes(header.id);
                          return isDraggable ? (
                            <SortableHeaderCell key={header.id} header={header} />
                          ) : (
                            <th
                              key={header.id}
                              className="relative px-2 py-2 text-left text-xs font-semibold text-gray-500 select-none border-r border-gray-100 last:border-r-0"
                              style={{ width: header.column.getSize() }}
                            >
                              {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                            </th>
                          );
                        })}
                      </tr>
                    ))}
                  </thead>
                </SortableContext>
              </DndContext>
              <tbody
                ref={tbodyRef}
                onKeyDown={handleTableKeyDown}
              >
                {rows.map((row, rowIdx) => (
                  <SortableRow
                    key={row.id}
                    row={row}
                    rowIdx={rowIdx}
                    isSelected={selectedIds.has(row.original.id)}
                    isChild={!!row.original.parentId}
                    focusedColIdx={focusedCell?.[0] === rowIdx ? focusedCell[1] : null}
                    onRowClick={() => openIssueDetail(row.original.id)}
                    onToggleSelect={(e) => { e.stopPropagation(); toggleItem(row.original.id); }}
                    onCellFocus={(colIdx) => setFocusedCell([rowIdx, colIdx])}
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
  rowIdx,
  isSelected,
  isChild,
  focusedColIdx,
  onRowClick,
  onToggleSelect,
  onCellFocus,
}: {
  row: { id: string; original: Issue; getVisibleCells: () => { id: string; column: { columnDef: ColumnDef<Issue> }; getContext: () => unknown }[] };
  rowIdx: number;
  isSelected: boolean;
  isChild: boolean;
  focusedColIdx: number | null;
  onRowClick: () => void;
  onToggleSelect: (e: React.MouseEvent) => void;
  onCellFocus: (colIdx: number) => void;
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
      {(row as unknown as { getVisibleCells: () => Array<{ id: string; column: { columnDef: ColumnDef<Issue> & { meta?: { isSelect?: boolean; isDragHandle?: boolean } } }; getContext: () => unknown }> }).getVisibleCells().map((cell, colIdx) => {
        const meta = cell.column.columnDef.meta as { isSelect?: boolean; isDragHandle?: boolean } | undefined;
        const isFocused = focusedColIdx === colIdx;
        return (
          <td
            key={cell.id}
            tabIndex={0}
            onFocus={() => onCellFocus(colIdx)}
            className={cn(
              'px-2 py-1.5 text-xs text-gray-700 border-r border-gray-100 last:border-r-0 overflow-hidden outline-none',
              isFocused && 'ring-1 ring-inset ring-brand-400 bg-brand-50/30',
            )}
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

// ── Sortable column header ────────────────────────────────────────────────────

function SortableHeaderCell({ header }: { header: { id: string; column: { getSize: () => number; getCanResize: () => boolean; getIsResizing: () => boolean; columnDef: { header: unknown }; getResizeHandler: () => (e: unknown) => void }; isPlaceholder: boolean; getContext: () => unknown } }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: header.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    width: header.column.getSize(),
    opacity: isDragging ? 0.6 : 1,
    cursor: isDragging ? 'grabbing' : 'grab',
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <th
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="relative px-2 py-2 text-left text-xs font-semibold text-gray-500 select-none border-r border-gray-100 last:border-r-0 bg-white"
    >
      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header as import('@tanstack/react-table').ColumnDef<Issue>['header'], header.getContext() as import('@tanstack/react-table').HeaderContext<Issue, unknown>)}
      {header.column.getCanResize() && (
        <div
          onMouseDown={(e) => { e.stopPropagation(); header.column.getResizeHandler()(e); }}
          onTouchStart={(e) => { e.stopPropagation(); header.column.getResizeHandler()(e); }}
          className={cn(
            'absolute right-0 top-0 h-full w-1 cursor-col-resize transition-colors',
            header.column.getIsResizing() ? 'bg-brand-600' : 'hover:bg-brand-400',
          )}
        />
      )}
    </th>
  );
}
