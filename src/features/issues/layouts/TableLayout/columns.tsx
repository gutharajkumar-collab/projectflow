import type { ColumnDef } from '@tanstack/react-table';
import type { Issue, SavedView, Project, Workflow } from '@/types';
import { Checkbox } from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { StatusDot } from '@/components/common/StatusDot';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { InlineCell } from './InlineCell';
import { MOCK_USERS } from '@/mocks/data/users';
import { MOCK_LABELS } from '@/mocks/data/labels';
import { SYSTEM_FIELD_LABELS } from '@/lib/constants';
import type { PresenceInfo } from '@/types';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/cn';

interface BuildColumnsArgs {
  view: SavedView;
  project: Project;
  workflow: Workflow;
  subIssueMap: Map<string, Issue[]>;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onEdit: (issueId: string, field: string, value: unknown) => void;
  presence: Record<string, PresenceInfo>;
}

export function buildColumns({
  view,
  project,
  workflow,
  subIssueMap,
  expandedIds,
  onToggleExpand,
  onEdit,
  presence,
}: BuildColumnsArgs): ColumnDef<Issue>[] {
  const visibleCols = view.columns
    .filter((c) => c.visible)
    .sort((a, b) => a.order - b.order);

  const cols: ColumnDef<Issue>[] = [
    // Drag handle
    {
      id: 'drag',
      size: 32,
      enableResizing: false,
      header: () => null,
      cell: () => null,
      meta: { isDragHandle: true },
    },
    // Checkbox
    {
      id: 'select',
      size: 36,
      enableResizing: false,
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllRowsSelected()}
          onCheckedChange={(v) => table.toggleAllRowsSelected(!!v)}
          className="w-3.5 h-3.5 rounded border-gray-300 data-[state=checked]:bg-brand-600 data-[state=checked]:border-brand-600"
        >
          {table.getIsAllRowsSelected() && <Check className="h-2.5 w-2.5 text-white" />}
        </Checkbox>
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
          className="w-3.5 h-3.5 rounded border-gray-300 data-[state=checked]:bg-brand-600 data-[state=checked]:border-brand-600"
        >
          {row.getIsSelected() && <Check className="h-2.5 w-2.5 text-white" />}
        </Checkbox>
      ),
      meta: { isSelect: true },
    },
  ];

  for (const colConfig of visibleCols) {
    const colId = colConfig.id;
    const width = colConfig.width ?? 120;
    const label = SYSTEM_FIELD_LABELS[colId] ?? project.customFields.find((f) => f.id === colId)?.name ?? colId;

    if (colId === 'identifier') {
      cols.push({
        id: 'identifier',
        accessorKey: 'identifier',
        size: width,
        header: 'ID',
        cell: ({ row }) => (
          <span className="text-xs text-gray-400 font-mono">{row.original.identifier}</span>
        ),
      });
      continue;
    }

    if (colId === 'title') {
      cols.push({
        id: 'title',
        accessorKey: 'title',
        size: width,
        header: 'Title',
        cell: ({ row }) => {
          const issue = row.original;
          const hasChildren = (subIssueMap.get(issue.id) ?? []).length > 0;
          const isExpanded = expandedIds.has(issue.id);
          const isEditing = Object.values(presence).some((p) => p.editingIssueId === issue.id);

          return (
            <div className={cn('flex items-center gap-1.5 min-w-0', issue.parentId && 'pl-4')}>
              {hasChildren && (
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleExpand(issue.id); }}
                  className="shrink-0 text-gray-400 hover:text-gray-600"
                >
                  {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </button>
              )}
              {!hasChildren && !issue.parentId && <span className="w-3 shrink-0" />}
              <InlineCell
                value={issue.title}
                onSave={(v) => onEdit(issue.id, 'title', v)}
                className="truncate font-medium text-gray-900"
              />
              {isEditing && (
                <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" title="Being edited" />
              )}
            </div>
          );
        },
      });
      continue;
    }

    if (colId === 'status') {
      cols.push({
        id: 'status',
        accessorKey: 'statusId',
        size: width,
        header: 'Status',
        cell: ({ row }) => {
          const status = workflow.statuses.find((s) => s.id === row.original.statusId);
          if (!status) return null;
          return (
            <div className="flex items-center gap-1.5">
              <StatusDot status={status} />
              <span className="text-xs truncate" style={{ color: status.color }}>{status.name}</span>
            </div>
          );
        },
      });
      continue;
    }

    if (colId === 'priority') {
      cols.push({
        id: 'priority',
        accessorKey: 'priority',
        size: width,
        header: 'Priority',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <PriorityIcon priority={row.original.priority} size={12} />
            <span className="capitalize text-xs">{row.original.priority}</span>
          </div>
        ),
      });
      continue;
    }

    if (colId === 'assignees') {
      cols.push({
        id: 'assignees',
        size: width,
        header: 'Assignees',
        cell: ({ row }) => {
          const users = row.original.assigneeIds.map((id) => MOCK_USERS.find((u) => u.id === id)).filter(Boolean);
          return (
            <div className="flex items-center -space-x-1.5">
              {users.length === 0 && <span className="text-gray-300 text-xs">—</span>}
              {users.slice(0, 3).map((u) => u && <Avatar key={u.id} user={u} size="xs" className="ring-1 ring-white" />)}
              {users.length > 3 && <span className="text-xs text-gray-400 ml-2">+{users.length - 3}</span>}
            </div>
          );
        },
      });
      continue;
    }

    if (colId === 'labels') {
      cols.push({
        id: 'labels',
        size: width,
        header: 'Labels',
        cell: ({ row }) => {
          const lbls = row.original.labelIds
            .map((id) => MOCK_LABELS.find((l) => l.id === id))
            .filter(Boolean);
          return (
            <div className="flex items-center gap-1 flex-wrap">
              {lbls.slice(0, 2).map((l) => l && (
                <Badge key={l.id} color={l.color} variant="soft" className="text-[10px] px-1.5 py-0">
                  {l.name}
                </Badge>
              ))}
              {lbls.length > 2 && <span className="text-xs text-gray-400">+{lbls.length - 2}</span>}
            </div>
          );
        },
      });
      continue;
    }

    if (colId === 'estimate') {
      cols.push({
        id: 'estimate',
        accessorKey: 'estimate',
        size: width,
        header: 'Estimate',
        cell: ({ row }) => (
          <InlineCell
            value={row.original.estimate}
            onSave={(v) => onEdit(row.original.id, 'estimate', v)}
          />
        ),
      });
      continue;
    }

    if (colId === 'dueDate' || colId === 'startDate') {
      cols.push({
        id: colId,
        accessorKey: colId,
        size: width,
        header: label,
        cell: ({ row }) => {
          const val = row.original[colId as 'dueDate' | 'startDate'];
          if (!val) return <span className="text-gray-300 text-xs">—</span>;
          return <span className="text-xs text-gray-600">{format(new Date(val), 'MMM d, yyyy')}</span>;
        },
      });
      continue;
    }

    if (colId === 'createdAt' || colId === 'updatedAt') {
      cols.push({
        id: colId,
        accessorKey: colId,
        size: width,
        header: label,
        cell: ({ row }) => {
          const val = row.original[colId as 'createdAt' | 'updatedAt'];
          return <span className="text-xs text-gray-400">{format(new Date(val), 'MMM d')}</span>;
        },
      });
      continue;
    }

    if (colId === 'cycle') {
      cols.push({
        id: 'cycle',
        accessorKey: 'cycleId',
        size: width,
        header: 'Cycle',
        cell: ({ row }) => {
          const cycle = project.cycles.find((c) => c.id === row.original.cycleId);
          if (!cycle) return <span className="text-gray-300 text-xs">—</span>;
          return <span className="text-xs text-gray-600">{cycle.name}</span>;
        },
      });
      continue;
    }

    // Custom fields
    const customField = project.customFields.find((f) => f.id === colId);
    if (customField) {
      cols.push({
        id: colId,
        size: width,
        header: customField.name,
        cell: ({ row }) => {
          const val = row.original.customFields[colId];
          if (val === null || val === undefined) return <span className="text-gray-300 text-xs">—</span>;

          if (customField.type === 'single_select') {
            const opt = customField.options?.find((o) => o.id === val);
            if (!opt) return null;
            return <Badge color={opt.color} variant="soft" className="text-[10px]">{opt.label}</Badge>;
          }
          if (customField.type === 'multi_select') {
            const arr = Array.isArray(val) ? val as string[] : [];
            return (
              <div className="flex gap-1 flex-wrap">
                {arr.slice(0, 2).map((id) => {
                  const opt = customField.options?.find((o) => o.id === id);
                  return opt ? <Badge key={id} color={opt.color} variant="soft" className="text-[10px]">{opt.label}</Badge> : null;
                })}
              </div>
            );
          }
          if (customField.type === 'checkbox') {
            return <span className="text-xs">{val ? '✓' : '—'}</span>;
          }
          if (customField.type === 'url') {
            return <a href={String(val)} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline truncate block max-w-[120px]">{String(val)}</a>;
          }
          return <span className="text-xs text-gray-700">{String(val)}</span>;
        },
      });
    }
  }

  return cols;
}
