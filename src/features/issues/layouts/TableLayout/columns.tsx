import type { ColumnDef } from '@tanstack/react-table';
import type { Issue, SavedView, Project, Workflow, Priority } from '@/types';
import { Checkbox } from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { StatusDot } from '@/components/common/StatusDot';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { InlineCell } from './InlineCell';
import { MOCK_USERS } from '@/mocks/data/users';
import { MOCK_LABELS } from '@/mocks/data/labels';
import { SYSTEM_FIELD_LABELS, PRIORITY_CONFIG } from '@/lib/constants';
import type { PresenceInfo } from '@/types';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/cn';
import { WorkflowStateMachine } from '@/lib/workflow-engine';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';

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
  const wfMachine = new WorkflowStateMachine(workflow);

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
        enableResizing: true,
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
        enableResizing: true,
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
              {/* Blocked indicator */}
              {issue.relations.some((r) => r.type === 'blocked_by') && (
                <span title="Blocked" className="shrink-0 text-red-400 text-[10px] font-bold">⊘</span>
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
        enableResizing: true,
        header: 'Status',
        cell: ({ row }) => {
          const issue = row.original;
          const status = workflow.statuses.find((s) => s.id === issue.statusId);
          if (!status) return null;
          const allowed = wfMachine.getAllowedTransitions(issue.statusId);
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-1.5 hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 w-full transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <StatusDot status={status} />
                  <span className="text-xs truncate" style={{ color: status.color }}>{status.name}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                <DropdownMenuLabel className="text-[10px]">Transition to</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {allowed.map((s) => (
                  <DropdownMenuItem
                    key={s.id}
                    onClick={(e) => { e.stopPropagation(); onEdit(issue.id, 'statusId', s.id); }}
                  >
                    <StatusDot status={s} size={8} />
                    {s.name}
                  </DropdownMenuItem>
                ))}
                {allowed.length === 0 && (
                  <DropdownMenuItem disabled>No transitions available</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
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
        enableResizing: true,
        header: 'Priority',
        cell: ({ row }) => {
          const issue = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-1.5 hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 w-full transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <PriorityIcon priority={issue.priority} size={12} />
                  <span className="capitalize text-xs">{issue.priority}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                {(Object.keys(PRIORITY_CONFIG) as Priority[]).map((p) => (
                  <DropdownMenuItem
                    key={p}
                    onClick={(e) => { e.stopPropagation(); onEdit(issue.id, 'priority', p); }}
                  >
                    <PriorityIcon priority={p} size={13} />
                    {PRIORITY_CONFIG[p].label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      });
      continue;
    }

    if (colId === 'assignees') {
      cols.push({
        id: 'assignees',
        size: width,
        enableResizing: true,
        header: 'Assignees',
        cell: ({ row }) => {
          const issue = row.original;
          const users = issue.assigneeIds.map((id) => MOCK_USERS.find((u) => u.id === id)).filter(Boolean);
          const projectMemberUsers = project.members
            .map((m) => MOCK_USERS.find((u) => u.id === m.userId))
            .filter(Boolean);

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center -space-x-1.5 hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  {users.length === 0 && <span className="text-gray-300 text-xs">—</span>}
                  {users.slice(0, 3).map((u) => u && <Avatar key={u.id} user={u} size="xs" className="ring-1 ring-white" />)}
                  {users.length > 3 && <span className="text-xs text-gray-400 ml-2">+{users.length - 3}</span>}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                <DropdownMenuLabel className="text-[10px]">Toggle assignee</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={(e) => { e.stopPropagation(); onEdit(issue.id, 'assigneeIds', []); }}
                >
                  Unassign all
                </DropdownMenuItem>
                {projectMemberUsers.map((u) =>
                  u ? (
                    <DropdownMenuItem
                      key={u.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        const next = issue.assigneeIds.includes(u.id)
                          ? issue.assigneeIds.filter((id) => id !== u.id)
                          : [...issue.assigneeIds, u.id];
                        onEdit(issue.id, 'assigneeIds', next);
                      }}
                    >
                      <Avatar user={u} size="xs" />
                      <span className={cn(issue.assigneeIds.includes(u.id) && 'font-semibold text-brand-600')}>
                        {u.name}
                      </span>
                      {issue.assigneeIds.includes(u.id) && <Check className="h-3 w-3 ml-auto text-brand-600" />}
                    </DropdownMenuItem>
                  ) : null,
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      });
      continue;
    }

    if (colId === 'labels') {
      cols.push({
        id: 'labels',
        size: width,
        enableResizing: true,
        header: 'Labels',
        cell: ({ row }) => {
          const lbls = row.original.labelIds
            .map((id) => MOCK_LABELS.find((l) => l.id === id))
            .filter(Boolean);
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-1 flex-wrap hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  {lbls.length === 0 && <span className="text-gray-300 text-xs">—</span>}
                  {lbls.slice(0, 2).map((l) => l && (
                    <Badge key={l.id} color={l.color} variant="soft" className="text-[10px] px-1.5 py-0">
                      {l.name}
                    </Badge>
                  ))}
                  {lbls.length > 2 && <span className="text-xs text-gray-400">+{lbls.length - 2}</span>}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                <DropdownMenuLabel className="text-[10px]">Toggle label</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {MOCK_LABELS.map((lbl) => (
                  <DropdownMenuItem
                    key={lbl.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = row.original.labelIds.includes(lbl.id)
                        ? row.original.labelIds.filter((id) => id !== lbl.id)
                        : [...row.original.labelIds, lbl.id];
                      onEdit(row.original.id, 'labelIds', next);
                    }}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: lbl.color }} />
                    <span className={cn(row.original.labelIds.includes(lbl.id) && 'font-semibold')}>{lbl.name}</span>
                    {row.original.labelIds.includes(lbl.id) && <Check className="h-3 w-3 ml-auto text-brand-600" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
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
        enableResizing: true,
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
        enableResizing: true,
        header: label,
        cell: ({ row }) => {
          const issue = row.original;
          const val = issue[colId as 'dueDate' | 'startDate'];
          return (
            <input
              type="date"
              value={val ?? ''}
              onChange={(e) => onEdit(issue.id, colId, e.target.value || null)}
              onClick={(e) => e.stopPropagation()}
              className="text-xs border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-brand-500 rounded px-1 cursor-pointer w-full"
              style={{ colorScheme: 'light' }}
            />
          );
        },
      });
      continue;
    }

    if (colId === 'createdAt' || colId === 'updatedAt') {
      cols.push({
        id: colId,
        accessorKey: colId,
        size: width,
        enableResizing: true,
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
        enableResizing: true,
        header: 'Cycle',
        cell: ({ row }) => {
          const issue = row.original;
          const cycle = project.cycles.find((c) => c.id === issue.cycleId);
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="text-xs text-gray-600 hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 truncate max-w-full transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  {cycle?.name ?? <span className="text-gray-300">—</span>}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(issue.id, 'cycleId', null); }}>
                  None
                </DropdownMenuItem>
                {project.cycles.map((c) => (
                  <DropdownMenuItem
                    key={c.id}
                    onClick={(e) => { e.stopPropagation(); onEdit(issue.id, 'cycleId', c.id); }}
                  >
                    {c.name}
                    {issue.cycleId === c.id && <Check className="h-3 w-3 ml-auto text-brand-600" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          );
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
        enableResizing: true,
        header: customField.name,
        cell: ({ row }) => {
          const issue = row.original;
          const val = issue.customFields[colId];

          if (val === null || val === undefined) {
            if (customField.type === 'checkbox') {
              return (
                <input
                  type="checkbox"
                  checked={false}
                  onChange={(e) => { onEdit(issue.id, 'customFields', { ...issue.customFields, [colId]: e.target.checked }); }}
                  onClick={(e) => e.stopPropagation()}
                  className="rounded border-gray-300"
                />
              );
            }
            return <span className="text-gray-300 text-xs">—</span>;
          }

          if (customField.type === 'single_select') {
            const opt = customField.options?.find((o) => o.id === val);
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {opt ? <Badge color={opt.color} variant="soft" className="text-[10px]">{opt.label}</Badge> : <span className="text-gray-300 text-xs">—</span>}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(issue.id, 'customFields', { ...issue.customFields, [colId]: null }); }}>
                    None
                  </DropdownMenuItem>
                  {customField.options?.map((o) => (
                    <DropdownMenuItem
                      key={o.id}
                      onClick={(e) => { e.stopPropagation(); onEdit(issue.id, 'customFields', { ...issue.customFields, [colId]: o.id }); }}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: o.color }} />
                      {o.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            );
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
            return (
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) => { onEdit(issue.id, 'customFields', { ...issue.customFields, [colId]: e.target.checked }); }}
                onClick={(e) => e.stopPropagation()}
                className="rounded border-gray-300"
              />
            );
          }
          if (customField.type === 'url') {
            return (
              <a
                href={String(val)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-xs text-brand-600 hover:underline truncate block max-w-[120px]"
              >
                {String(val)}
              </a>
            );
          }
          return <span className="text-xs text-gray-700">{String(val)}</span>;
        },
      });
    }
  }

  return cols;
}
