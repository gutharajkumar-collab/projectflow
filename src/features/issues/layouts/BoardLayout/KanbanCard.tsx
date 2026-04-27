import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/cn';
import type { Issue, Project, Workflow } from '@/types';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MOCK_USERS } from '@/mocks/data/users';
import { MOCK_LABELS } from '@/mocks/data/labels';
import { Calendar, AlertTriangle } from 'lucide-react';
import { useWebSocketStore } from '@/store';

interface KanbanCardProps {
  issue: Issue;
  project?: Project;
  workflow?: Workflow;
  isDragging?: boolean;
  onClick?: () => void;
}

export function KanbanCard({ issue, isDragging = false, onClick }: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging: isSortableDragging } = useSortable({
    id: issue.id,
  });
  const presence = useWebSocketStore((s) => s.presence);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const labels = issue.labelIds
    .map((id) => MOCK_LABELS.find((l) => l.id === id))
    .filter(Boolean);

  const assignees = issue.assigneeIds
    .map((id) => MOCK_USERS.find((u) => u.id === id))
    .filter(Boolean);

  const isBlocked = issue.relations.some((r) => r.type === 'blocked_by');
  const isOverdue = issue.dueDate && new Date(issue.dueDate) < new Date();

  const editingUsers = Object.values(presence)
    .filter((p) => p.editingIssueId === issue.id)
    .map((p) => MOCK_USERS.find((u) => u.id === p.userId))
    .filter(Boolean);
  const isBeingEdited = editingUsers.length > 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      className={cn(
        'group rounded-lg border bg-white p-2.5 shadow-sm cursor-pointer',
        'hover:border-gray-200 hover:shadow-md transition-all',
        'select-none',
        isBeingEdited ? 'border-blue-400 ring-1 ring-blue-300' : 'border-gray-100',
        (isDragging || isSortableDragging) && 'opacity-50 shadow-lg rotate-1',
      )}
    >
      {/* Presence indicator */}
      {isBeingEdited && (
        <div className="flex items-center gap-1 mb-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
          </span>
          <div className="flex -space-x-1">
            {editingUsers.slice(0, 3).map((u) => u && (
              <Avatar key={u.id} user={u} size="xs" className="ring-1 ring-white" />
            ))}
          </div>
          <span className="text-[9px] text-blue-500 font-medium">editing</span>
        </div>
      )}

      {/* Labels */}
      {labels.length > 0 && (
        <div className="flex gap-1 flex-wrap mb-1.5">
          {labels.slice(0, 3).map((l) => l && (
            <Badge key={l.id} color={l.color} variant="soft" className="text-[9px] px-1 py-0">
              {l.name}
            </Badge>
          ))}
        </div>
      )}

      {/* Title */}
      <p className="text-xs font-medium text-gray-800 leading-relaxed line-clamp-2">
        {issue.title}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-gray-400 font-mono">{issue.identifier}</span>
          <PriorityIcon priority={issue.priority} size={11} />
          {isBlocked && <AlertTriangle className="h-3 w-3 text-amber-500" />}
          {isOverdue && <Calendar className="h-3 w-3 text-red-400" />}
        </div>

        <div className="flex items-center gap-1">
          {issue.estimate && (
            <span className="text-[10px] text-gray-400 bg-gray-100 rounded px-1">{issue.estimate}p</span>
          )}
          <div className="flex items-center -space-x-1">
            {assignees.slice(0, 2).map((u) => u && (
              <Avatar key={u.id} user={u} size="xs" className="ring-1 ring-white" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
