import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X, Clock, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { QUERY_KEYS } from '@/lib/constants';
import type { Issue } from '@/types';
import { useUIStore } from '@/store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useProjects } from '@/features/projects/hooks/useProject';
import { addDays, format } from 'date-fns';

async function fetchTriage(): Promise<Issue[]> {
  const res = await fetch('/api/triage');
  if (!res.ok) throw new Error('Failed');
  return res.json();
}

async function triageAction(
  issueId: string,
  action: 'accepted' | 'rejected' | 'snoozed',
  opts?: { projectId?: string; snoozeUntil?: string },
): Promise<Issue> {
  const res = await fetch(`/api/triage/${issueId}/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...opts }),
  });
  if (!res.ok) throw new Error('Failed');
  return res.json();
}

export function TriageInbox() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const openIssueDetail = useUIStore((s) => s.openIssueDetail);
  const { data: projects = [] } = useProjects();

  const { data: issues = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.triage(),
    queryFn: fetchTriage,
  });

  const actionMutation = useMutation({
    mutationFn: ({ issueId, action, opts }: { issueId: string; action: 'accepted' | 'rejected' | 'snoozed'; opts?: { projectId?: string; snoozeUntil?: string } }) =>
      triageAction(issueId, action, opts),
    onSuccess: (_, { action }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.triage() });
      const msgs = { accepted: 'Issue accepted', rejected: 'Issue rejected', snoozed: 'Issue snoozed' };
      addToast({ type: 'success', title: msgs[action] });
    },
    onError: () => addToast({ type: 'error', title: 'Action failed' }),
  });

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <Inbox className="h-5 w-5 text-gray-600" />
          <div>
            <h1 className="text-sm font-semibold text-gray-900">Triage Inbox</h1>
            <p className="text-xs text-gray-400">Review and assign incoming issues</p>
          </div>
        </div>
        <Badge color="#6b7280" variant="soft">{issues.length} pending</Badge>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        )}

        {!isLoading && issues.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Check className="h-12 w-12 mb-3 text-green-400" />
            <p className="text-sm font-medium text-gray-600">Inbox is empty</p>
            <p className="text-xs mt-1">All issues have been triaged</p>
          </div>
        )}

        <div className="space-y-2 max-w-2xl">
          {issues.map((issue) => (
            <TriageIssueCard
              key={issue.id}
              issue={issue}
              projects={projects}
              onView={() => openIssueDetail(issue.id)}
              onAccept={(projectId) =>
                actionMutation.mutate({ issueId: issue.id, action: 'accepted', opts: { projectId } })
              }
              onReject={() =>
                actionMutation.mutate({ issueId: issue.id, action: 'rejected' })
              }
              onSnooze={(days) =>
                actionMutation.mutate({
                  issueId: issue.id,
                  action: 'snoozed',
                  opts: { snoozeUntil: format(addDays(new Date(), days), 'yyyy-MM-dd') },
                })
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface TriageIssueCardProps {
  issue: Issue;
  projects: Array<{ id: string; name: string; identifier: string; iconColor: string }>;
  onView: () => void;
  onAccept: (projectId: string) => void;
  onReject: () => void;
  onSnooze: (days: number) => void;
}

function TriageIssueCard({ issue, projects, onView, onAccept, onReject, onSnooze }: TriageIssueCardProps) {
  return (
    <div className="group flex items-start gap-4 rounded-xl border border-gray-100 bg-white p-4 hover:border-gray-200 hover:shadow-sm transition-all">
      <div className="flex-1 min-w-0 cursor-pointer" onClick={onView}>
        <div className="flex items-center gap-2 mb-1">
          <PriorityIcon priority={issue.priority} size={12} />
          <span className="text-[10px] text-gray-400 font-mono">{issue.identifier}</span>
        </div>
        <p className="text-sm font-medium text-gray-900 truncate">{issue.title}</p>
        {issue.description && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{issue.description}</p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {/* Snooze */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <Clock className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onSnooze(1)}>Tomorrow</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onSnooze(7)}>In a week</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onSnooze(30)}>In a month</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Reject */}
        <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={onReject}>
          <X className="h-3.5 w-3.5" />
        </Button>

        {/* Accept → pick project */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="primary" size="sm">
              <Check className="h-3.5 w-3.5" />
              Accept
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {projects.map((project) => (
              <DropdownMenuItem key={project.id} onClick={() => onAccept(project.id)}>
                <span
                  className="w-3 h-3 rounded-sm text-[8px] font-bold text-white flex items-center justify-center"
                  style={{ backgroundColor: project.iconColor }}
                >
                  {project.identifier[0]}
                </span>
                {project.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
