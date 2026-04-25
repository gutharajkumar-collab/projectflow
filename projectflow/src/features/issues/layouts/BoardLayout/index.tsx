import { useMemo, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useState } from 'react';
import type { Issue, SavedView, Project, Workflow } from '@/types';
import { useUpdateIssue, useReorderIssues } from '@/features/issues/hooks/useIssues';
import { applyFilters } from '@/lib/filter-engine';
import { WorkflowStateMachine } from '@/lib/workflow-engine';
import { useViewConfigStore } from '@/store/view-config.store';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCard } from './KanbanCard';

interface BoardLayoutProps {
  issues: Issue[];
  view: SavedView;
  project: Project;
  workflow: Workflow;
}

interface ColumnDef {
  key: string;
  label: string;
  color?: string;
  issues: Issue[];
}

export function BoardLayout({ issues, view, project, workflow }: BoardLayoutProps) {
  const draft = useViewConfigStore((s) => s.getDraft(view.id)) ?? view;
  const groupBy = draft.groupBy ?? 'status';
  const [activeId, setActiveId] = useState<string | null>(null);
  const updateIssue = useUpdateIssue(project.id);
  const reorderIssues = useReorderIssues(project.id);
  const wfMachine = useMemo(() => new WorkflowStateMachine(workflow), [workflow]);

  const filteredIssues = useMemo(() => applyFilters(issues, draft.filters), [issues, draft.filters]);

  // Build columns from groupBy field
  const columns = useMemo((): ColumnDef[] => {
    if (groupBy === 'status') {
      return workflow.statuses
        .sort((a, b) => a.order - b.order)
        .map((status) => ({
          key: status.id,
          label: status.name,
          color: status.color,
          issues: filteredIssues.filter((i) => i.statusId === status.id && !i.parentId),
        }));
    }

    if (groupBy === 'priority') {
      const priorities = ['urgent', 'high', 'medium', 'low', 'none'];
      return priorities.map((p) => ({
        key: p,
        label: p.charAt(0).toUpperCase() + p.slice(1),
        issues: filteredIssues.filter((i) => i.priority === p && !i.parentId),
      }));
    }

    // Custom single-select field
    const cf = project.customFields.find((f) => f.id === groupBy);
    if (cf?.type === 'single_select' && cf.options) {
      return [
        ...cf.options.map((opt) => ({
          key: opt.id,
          label: opt.label,
          color: opt.color,
          issues: filteredIssues.filter((i) => i.customFields[groupBy] === opt.id && !i.parentId),
        })),
        {
          key: '__none__',
          label: 'No ' + cf.name,
          issues: filteredIssues.filter((i) => !i.customFields[groupBy] && !i.parentId),
        },
      ];
    }

    return [];
  }, [groupBy, workflow, filteredIssues, project.customFields]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const activeIssue = useMemo(
    () => (activeId ? filteredIssues.find((i) => i.id === activeId) : null),
    [activeId, filteredIssues],
  );

  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
  }, []);

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveId(null);
      if (!over) return;

      const activeIssue = filteredIssues.find((i) => i.id === active.id);
      if (!activeIssue) return;

      const overIssue = filteredIssues.find((i) => i.id === over.id);
      const overColumnKey = overIssue
        ? getGroupKey(overIssue, groupBy)
        : String(over.id); // dragged over column container

      const fromKey = getGroupKey(activeIssue, groupBy);

      if (fromKey !== overColumnKey) {
        // Cross-column move — update the field
        const patch = buildFieldPatch(groupBy, overColumnKey, activeIssue, workflow, wfMachine);
        if (patch) {
          updateIssue.mutate({ issueId: activeIssue.id, patch });
        }
      } else {
        // Same-column reorder
        if (!overIssue || active.id === over.id) return;
        const colIssues = columns.find((c) => c.key === fromKey)?.issues ?? [];
        const oldIdx = colIssues.findIndex((i) => i.id === active.id);
        const newIdx = colIssues.findIndex((i) => i.id === over.id);
        if (oldIdx === -1 || newIdx === -1) return;
        const reordered = arrayMove(colIssues, oldIdx, newIdx);
        reorderIssues.mutate(reordered.map((i) => i.id));
      }
    },
    [filteredIssues, columns, groupBy, updateIssue, reorderIssues, workflow, wfMachine],
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full gap-3 p-4 overflow-x-auto scrollbar-thin">
        {columns.map((col) => (
          <KanbanColumn
            key={col.key}
            columnKey={col.key}
            label={col.label}
            color={col.color}
            issues={col.issues}
            project={project}
            workflow={workflow}
            wfMachine={wfMachine}
            groupBy={groupBy}
          />
        ))}
      </div>

      <DragOverlay>
        {activeIssue && (
          <KanbanCard
            issue={activeIssue}
            project={project}
            workflow={workflow}
            isDragging
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}

function getGroupKey(issue: Issue, groupBy: string): string {
  if (groupBy === 'status') return issue.statusId;
  if (groupBy === 'priority') return issue.priority;
  return String(issue.customFields[groupBy] ?? '__none__');
}

function buildFieldPatch(
  groupBy: string,
  targetKey: string,
  issue: Issue,
  _workflow: Workflow,
  wfMachine: WorkflowStateMachine,
): Partial<Issue> | null {
  if (groupBy === 'status') {
    if (!wfMachine.canTransition(issue.statusId, targetKey)) return null;
    return { statusId: targetKey };
  }
  if (groupBy === 'priority') {
    return { priority: targetKey as Issue['priority'] };
  }
  return { customFields: { ...issue.customFields, [groupBy]: targetKey === '__none__' ? null : targetKey } };
}
