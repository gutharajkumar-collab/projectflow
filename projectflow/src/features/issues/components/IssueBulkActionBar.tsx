import { X, Users, Tag, Repeat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Project, Workflow } from '@/types';
import { useBulkUpdateIssues, useBulkDeleteIssues } from '../hooks/useIssues';
import { useSelectionStore } from '@/store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MOCK_USERS } from '@/mocks/data/users';
import { MOCK_LABELS } from '@/mocks/data/labels';
import { PRIORITY_CONFIG } from '@/lib/constants';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import type { Priority } from '@/types';

interface IssueBulkActionBarProps {
  issueIds: string[];
  projectId: string;
  workflow: Workflow;
  project: Project;
  onClear: () => void;
}

export function IssueBulkActionBar({ issueIds, projectId, workflow, project, onClear }: IssueBulkActionBarProps) {
  const bulkUpdate = useBulkUpdateIssues(projectId);
  const bulkDelete = useBulkDeleteIssues(projectId);
  const clearSelection = useSelectionStore((s) => s.clearSelection);

  const handleDelete = () => {
    if (!window.confirm(`Delete ${issueIds.length} issues? This cannot be undone.`)) return;
    bulkDelete.mutate(issueIds, { onSuccess: clearSelection });
  };

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-900 text-white border-t border-gray-700">
      <span className="text-sm font-medium">{issueIds.length} selected</span>

      <div className="flex items-center gap-1 ml-2">
        {/* Status */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-gray-700">
              <Repeat className="h-3.5 w-3.5" />
              Status
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Change Status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {workflow.statuses.map((status) => (
              <DropdownMenuItem
                key={status.id}
                onClick={() => bulkUpdate.mutate({ issueIds, patch: { statusId: status.id } }, { onSuccess: clearSelection })}
              >
                <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: status.color }} />
                {status.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Priority */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-gray-700">
              Priority
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Change Priority</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {(Object.keys(PRIORITY_CONFIG) as Priority[]).map((priority) => (
              <DropdownMenuItem
                key={priority}
                onClick={() => bulkUpdate.mutate({ issueIds, patch: { priority } }, { onSuccess: clearSelection })}
              >
                <PriorityIcon priority={priority} size={13} />
                {PRIORITY_CONFIG[priority].label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Assignee */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-gray-700">
              <Users className="h-3.5 w-3.5" />
              Assign
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Assign to</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => bulkUpdate.mutate({ issueIds, patch: { assigneeIds: [] } }, { onSuccess: clearSelection })}>
              Unassign all
            </DropdownMenuItem>
            {project.members.map((m) => {
              const user = MOCK_USERS.find((u) => u.id === m.userId);
              return user ? (
                <DropdownMenuItem
                  key={user.id}
                  onClick={() => bulkUpdate.mutate({ issueIds, patch: { assigneeIds: [user.id] } }, { onSuccess: clearSelection })}
                >
                  {user.name}
                </DropdownMenuItem>
              ) : null;
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Labels */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-gray-700">
              <Tag className="h-3.5 w-3.5" />
              Labels
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Add Label</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {MOCK_LABELS.map((label) => (
              <DropdownMenuItem
                key={label.id}
                onClick={() => bulkUpdate.mutate({ issueIds, patch: { labelIds: [label.id] } }, { onSuccess: clearSelection })}
              >
                <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: label.color }} />
                {label.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="w-px h-4 bg-gray-700 mx-1" />

        {/* Delete */}
        <Button
          variant="ghost"
          size="sm"
          className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
          onClick={handleDelete}
          loading={bulkDelete.isPending}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </div>

      <button
        onClick={onClear}
        className="ml-auto text-gray-400 hover:text-white transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
