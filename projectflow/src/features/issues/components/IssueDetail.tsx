import { X, Link2, Copy, Trash2, ExternalLink } from 'lucide-react';
import { useIssue, useUpdateIssue, useDeleteIssue } from '../hooks/useIssues';
import { useUIStore, useWebSocketStore } from '@/store';
import { useProject, useProjectWorkflow } from '@/features/projects/hooks/useProject';
import { WorkflowStateMachine } from '@/lib/workflow-engine';
import { useMemo } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { StatusDot } from '@/components/common/StatusDot';
import { MOCK_USERS } from '@/mocks/data/users';
import { MOCK_LABELS } from '@/mocks/data/labels';
import { PRIORITY_CONFIG } from '@/lib/constants';
import type { Priority } from '@/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format } from 'date-fns';
import { cn } from '@/lib/cn';
import { ScrollArea } from '@/components/ui/scroll-area';

export function IssueDetailPanel() {
  const { activeIssueId, closeIssueDetail } = useUIStore();
  const presence = useWebSocketStore((s) => s.presence);
  const { data: issue, isLoading } = useIssue(activeIssueId);
  const { data: project } = useProject(issue?.projectId ?? null);
  const { data: workflow } = useProjectWorkflow(project?.workflowId ?? null);
  const updateIssue = useUpdateIssue(issue?.projectId ?? '');
  const deleteIssue = useDeleteIssue(issue?.projectId ?? '');

  const wfMachine = useMemo(
    () => (workflow ? new WorkflowStateMachine(workflow) : null),
    [workflow],
  );

  const isBeingEdited = activeIssueId
    ? Object.values(presence).some((p) => p.editingIssueId === activeIssueId)
    : false;

  if (!activeIssueId) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-30 flex flex-col w-[480px] bg-white border-l border-gray-100 shadow-xl animate-slide-in-right">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 shrink-0">
        {issue && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-gray-400">{issue.identifier}</span>
            {isBeingEdited && (
              <Badge color="#3b82f6" variant="soft" className="text-[10px]">Being edited</Badge>
            )}
          </div>
        )}
        <div className="flex items-center gap-1 ml-auto">
          <button className="p-1 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={closeIssueDetail}
            className="p-1 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isLoading || !issue || !workflow || !project ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-brand-600 border-t-transparent" />
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <div className="p-5 space-y-5">
            {/* Title */}
            <div>
              <h1 className="text-base font-semibold text-gray-900 leading-snug mb-1">
                {issue.title}
              </h1>
              {issue.description && (
                <p className="text-sm text-gray-600 leading-relaxed">{issue.description}</p>
              )}
            </div>

            {/* Fields grid */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              {/* Status */}
              <FieldRow label="Status">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-1.5 hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 transition-colors">
                      {wfMachine && (
                        <StatusDot status={wfMachine.getStatus(issue.statusId)!} size={9} />
                      )}
                      <span className="text-xs">{workflow.statuses.find((s) => s.id === issue.statusId)?.name}</span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuLabel>Transition to</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {wfMachine?.getAllowedTransitions(issue.statusId).map((status) => (
                      <DropdownMenuItem
                        key={status.id}
                        onClick={() => updateIssue.mutate({ issueId: issue.id, patch: { statusId: status.id } })}
                      >
                        <StatusDot status={status} size={9} />
                        {status.name}
                      </DropdownMenuItem>
                    ))}
                    {(wfMachine?.getAllowedTransitions(issue.statusId) ?? []).length === 0 && (
                      <DropdownMenuItem disabled>No transitions available</DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </FieldRow>

              {/* Priority */}
              <FieldRow label="Priority">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-1.5 hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 transition-colors">
                      <PriorityIcon priority={issue.priority} size={12} />
                      <span className="text-xs capitalize">{issue.priority}</span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {(Object.keys(PRIORITY_CONFIG) as Priority[]).map((p) => (
                      <DropdownMenuItem
                        key={p}
                        onClick={() => updateIssue.mutate({ issueId: issue.id, patch: { priority: p } })}
                      >
                        <PriorityIcon priority={p} size={13} />
                        {PRIORITY_CONFIG[p].label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </FieldRow>

              {/* Assignees */}
              <FieldRow label="Assignees" className="col-span-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {issue.assigneeIds.length === 0 && <span className="text-xs text-gray-400">Unassigned</span>}
                  {issue.assigneeIds.map((id) => {
                    const user = MOCK_USERS.find((u) => u.id === id);
                    return user ? (
                      <div key={id} className="flex items-center gap-1 text-xs">
                        <Avatar user={user} size="xs" />
                        {user.name}
                      </div>
                    ) : null;
                  })}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="text-xs text-brand-600 hover:text-brand-700">+ Add</button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {project.members.map((m) => {
                        const user = MOCK_USERS.find((u) => u.id === m.userId);
                        return user ? (
                          <DropdownMenuItem
                            key={user.id}
                            onClick={() => {
                              const next = issue.assigneeIds.includes(user.id)
                                ? issue.assigneeIds.filter((id) => id !== user.id)
                                : [...issue.assigneeIds, user.id];
                              updateIssue.mutate({ issueId: issue.id, patch: { assigneeIds: next } });
                            }}
                          >
                            <Avatar user={user} size="xs" />
                            <span className={cn(issue.assigneeIds.includes(user.id) && 'font-semibold text-brand-600')}>
                              {user.name}
                            </span>
                          </DropdownMenuItem>
                        ) : null;
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </FieldRow>

              {/* Labels */}
              <FieldRow label="Labels" className="col-span-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {issue.labelIds.map((id) => {
                    const label = MOCK_LABELS.find((l) => l.id === id);
                    return label ? (
                      <Badge key={id} color={label.color} variant="soft" className="text-[10px] cursor-pointer"
                        onClick={() => updateIssue.mutate({ issueId: issue.id, patch: { labelIds: issue.labelIds.filter((i) => i !== id) } })}
                      >
                        {label.name} ×
                      </Badge>
                    ) : null;
                  })}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="text-xs text-brand-600 hover:text-brand-700">+ Label</button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {MOCK_LABELS.map((label) => (
                        <DropdownMenuItem
                          key={label.id}
                          onClick={() => {
                            const next = issue.labelIds.includes(label.id)
                              ? issue.labelIds.filter((id) => id !== label.id)
                              : [...issue.labelIds, label.id];
                            updateIssue.mutate({ issueId: issue.id, patch: { labelIds: next } });
                          }}
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: label.color }} />
                          <span className={cn(issue.labelIds.includes(label.id) && 'font-semibold')}>{label.name}</span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </FieldRow>

              {/* Dates */}
              <FieldRow label="Start Date">
                <input
                  type="date"
                  value={issue.startDate ?? ''}
                  onChange={(e) => updateIssue.mutate({ issueId: issue.id, patch: { startDate: e.target.value || null } })}
                  className="text-xs border border-gray-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </FieldRow>
              <FieldRow label="Due Date">
                <input
                  type="date"
                  value={issue.dueDate ?? ''}
                  onChange={(e) => updateIssue.mutate({ issueId: issue.id, patch: { dueDate: e.target.value || null } })}
                  className="text-xs border border-gray-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </FieldRow>

              {/* Estimate */}
              <FieldRow label="Estimate">
                <input
                  type="number"
                  value={issue.estimate ?? ''}
                  min={0}
                  max={100}
                  onChange={(e) => updateIssue.mutate({ issueId: issue.id, patch: { estimate: e.target.value ? Number(e.target.value) : null } })}
                  className="text-xs border border-gray-200 rounded px-1.5 py-0.5 w-16 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  placeholder="—"
                />
              </FieldRow>

              {/* Cycle */}
              <FieldRow label="Cycle">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="text-xs text-gray-700 hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 transition-colors">
                      {project.cycles.find((c) => c.id === issue.cycleId)?.name ?? <span className="text-gray-400">None</span>}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => updateIssue.mutate({ issueId: issue.id, patch: { cycleId: null } })}>
                      None
                    </DropdownMenuItem>
                    {project.cycles.map((cycle) => (
                      <DropdownMenuItem
                        key={cycle.id}
                        onClick={() => updateIssue.mutate({ issueId: issue.id, patch: { cycleId: cycle.id } })}
                      >
                        {cycle.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </FieldRow>

              {/* Custom fields */}
              {project.customFields.map((cf) => (
                <FieldRow key={cf.id} label={cf.name} className={cf.type === 'text' || cf.type === 'url' ? 'col-span-2' : ''}>
                  <CustomFieldEditor
                    fieldDef={cf}
                    value={issue.customFields[cf.id] ?? null}
                    onChange={(v) =>
                      updateIssue.mutate({
                        issueId: issue.id,
                        patch: { customFields: { ...issue.customFields, [cf.id]: v as import('@/types').CustomFieldValue } },
                      })
                    }
                  />
                </FieldRow>
              ))}
            </div>

            {/* Relations */}
            {issue.relations.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Relations</h3>
                <div className="space-y-1">
                  {issue.relations.map((rel) => (
                    <div key={rel.id} className="flex items-center gap-2 text-xs text-gray-600">
                      <Link2 className="h-3 w-3 shrink-0 text-gray-400" />
                      <span className="capitalize text-gray-400">{rel.type.replace('_', ' ')}</span>
                      <span className="font-mono text-brand-600">{rel.relatedIssueId}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div className="text-xs text-gray-400 space-y-1 pt-2 border-t border-gray-50">
              <div>Created {format(new Date(issue.createdAt), 'MMM d, yyyy')}</div>
              <div>Updated {format(new Date(issue.updatedAt), 'MMM d, yyyy HH:mm')}</div>
            </div>
          </div>
        </ScrollArea>
      )}

      {/* Footer actions */}
      {issue && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            onClick={() => {
              if (window.confirm('Delete this issue?')) {
                deleteIssue.mutate(issue.id, { onSuccess: closeIssueDetail });
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
          <Button variant="ghost" size="sm">
            <Copy className="h-3.5 w-3.5" />
            Copy link
          </Button>
        </div>
      )}
    </div>
  );
}

function FieldRow({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{label}</span>
      <div>{children}</div>
    </div>
  );
}

function CustomFieldEditor({
  fieldDef,
  value,
  onChange,
}: {
  fieldDef: { id: string; type: string; options?: { id: string; label: string; color: string }[] };
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  if (fieldDef.type === 'text' || fieldDef.type === 'url') {
    return (
      <input
        type={fieldDef.type === 'url' ? 'url' : 'text'}
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value || null)}
        className="text-xs border border-gray-200 rounded px-1.5 py-0.5 w-full focus:outline-none focus:ring-1 focus:ring-brand-500"
      />
    );
  }
  if (fieldDef.type === 'number') {
    return (
      <input
        type="number"
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        className="text-xs border border-gray-200 rounded px-1.5 py-0.5 w-20 focus:outline-none focus:ring-1 focus:ring-brand-500"
      />
    );
  }
  if (fieldDef.type === 'checkbox') {
    return (
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-gray-300"
      />
    );
  }
  if (fieldDef.type === 'date') {
    return (
      <input
        type="date"
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value || null)}
        className="text-xs border border-gray-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
      />
    );
  }
  if (fieldDef.type === 'single_select') {
    return (
      <select
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value || null)}
        className="text-xs border border-gray-200 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-brand-500"
      >
        <option value="">None</option>
        {fieldDef.options?.map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.label}</option>
        ))}
      </select>
    );
  }
  if (fieldDef.type === 'multi_select') {
    const selected = Array.isArray(value) ? value as string[] : [];
    return (
      <div className="flex flex-wrap gap-1">
        {fieldDef.options?.map((opt) => (
          <button
            key={opt.id}
            onClick={() => {
              const next = selected.includes(opt.id)
                ? selected.filter((id) => id !== opt.id)
                : [...selected, opt.id];
              onChange(next.length ? next : null);
            }}
            className={cn(
              'text-[10px] px-1.5 py-0.5 rounded-full border',
              selected.includes(opt.id)
                ? 'text-white border-transparent'
                : 'border-gray-200 text-gray-600',
            )}
            style={selected.includes(opt.id) ? { backgroundColor: opt.color, borderColor: opt.color } : {}}
          >
            {opt.label}
          </button>
        ))}
      </div>
    );
  }
  return <span className="text-xs text-gray-400">Unsupported</span>;
}
