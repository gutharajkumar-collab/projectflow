import { useState } from 'react';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCreateIssue } from '../hooks/useIssues';
import type { Project, Workflow, Priority } from '@/types';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { StatusDot } from '@/components/common/StatusDot';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PRIORITY_CONFIG } from '@/lib/constants';
import { useAuthStore } from '@/store';

interface IssueCreateDialogProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  workflow: Workflow;
}

export function IssueCreateDialog({ open, onClose, project, workflow }: IssueCreateDialogProps) {
  const currentUserId = useAuthStore((s) => s.currentUserId);
  const createIssue = useCreateIssue(project.id);

  const defaultStatus = workflow.statuses.find((s) => s.category === 'backlog') ?? workflow.statuses[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [statusId, setStatusId] = useState(defaultStatus?.id ?? '');
  const [priority, setPriority] = useState<Priority>('none');

  const handleSubmit = () => {
    if (!title.trim()) return;
    createIssue.mutate(
      { title, description, statusId, priority, createdBy: currentUserId },
      { onSuccess: () => { setTitle(''); setDescription(''); onClose(); } },
    );
  };

  const currentStatus = workflow.statuses.find((s) => s.id === statusId);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} title="Create Issue" size="md">
      <div className="p-5 space-y-4">
        {/* Status + Priority row */}
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1.5 text-xs border border-gray-200 rounded-md px-2.5 py-1.5 hover:bg-gray-50">
                {currentStatus && <StatusDot status={currentStatus} size={9} />}
                <span>{currentStatus?.name ?? 'Status'}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {workflow.statuses.map((s) => (
                <DropdownMenuItem key={s.id} onClick={() => setStatusId(s.id)}>
                  <StatusDot status={s} size={9} />
                  {s.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1.5 text-xs border border-gray-200 rounded-md px-2.5 py-1.5 hover:bg-gray-50 capitalize">
                <PriorityIcon priority={priority} size={12} />
                {priority === 'none' ? 'Priority' : priority}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {(Object.keys(PRIORITY_CONFIG) as Priority[]).map((p) => (
                <DropdownMenuItem key={p} onClick={() => setPriority(p)}>
                  <PriorityIcon priority={p} size={13} />
                  {PRIORITY_CONFIG[p].label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Input
          autoFocus
          placeholder="Issue title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSubmit()}
          className="text-sm font-medium border-0 border-b border-gray-200 rounded-none px-0 focus:ring-0 focus:border-brand-500"
        />

        <textarea
          placeholder="Add a description…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="w-full resize-none text-sm text-gray-600 focus:outline-none placeholder:text-gray-400"
        />
      </div>

      <DialogFooter>
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          size="sm"
          disabled={!title.trim()}
          loading={createIssue.isPending}
          onClick={handleSubmit}
        >
          Create Issue
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
