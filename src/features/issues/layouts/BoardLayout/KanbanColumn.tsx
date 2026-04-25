import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Issue, Project, Workflow } from '@/types';
import type { WorkflowStateMachine } from '@/lib/workflow-engine';
import { KanbanCard } from './KanbanCard';
import { useUIStore } from '@/store';

interface KanbanColumnProps {
  columnKey: string;
  label: string;
  color?: string;
  issues: Issue[];
  project: Project;
  workflow: Workflow;
  wfMachine: WorkflowStateMachine;
  groupBy: string;
}

export function KanbanColumn({
  columnKey,
  label,
  color,
  issues,
  project,
  workflow,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: columnKey });
  const openIssueDetail = useUIStore((s) => s.openIssueDetail);

  return (
    <div className="flex flex-col w-64 min-w-[256px] rounded-xl bg-gray-50 border border-gray-100">
      {/* Column header */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-2">
          {color && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: color }}
            />
          )}
          <span className="text-xs font-semibold text-gray-700 truncate">{label}</span>
          <span className="text-xs text-gray-400 bg-gray-200 rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
            {issues.length}
          </span>
        </div>
        <button className="text-gray-400 hover:text-gray-600 p-0.5 rounded hover:bg-gray-100 transition-colors">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Cards */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex flex-col gap-1.5 px-2 pb-2 flex-1 min-h-[60px] rounded-b-xl transition-colors',
          isOver && 'bg-brand-50/40',
        )}
      >
        <SortableContext items={issues.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          {issues.map((issue) => (
            <KanbanCard
              key={issue.id}
              issue={issue}
              project={project}
              workflow={workflow}
              onClick={() => openIssueDetail(issue.id)}
            />
          ))}
        </SortableContext>
        {issues.length === 0 && (
          <div className="flex-1 rounded-lg border-2 border-dashed border-gray-200 min-h-[40px]" />
        )}
      </div>
    </div>
  );
}
