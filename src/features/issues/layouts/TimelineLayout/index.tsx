import { useMemo, useState, useCallback } from 'react';
import { addDays, differenceInDays, startOfDay, format, eachDayOfInterval, isSameDay } from 'date-fns';
import type { Issue, SavedView, Project, Workflow } from '@/types';
import { applyFilters } from '@/lib/filter-engine';
import { useUpdateIssue } from '@/features/issues/hooks/useIssues';
import { useViewConfigStore } from '@/store/view-config.store';
import { useUIStore } from '@/store';
import { Avatar } from '@/components/ui/avatar';
import { MOCK_USERS } from '@/mocks/data/users';
import { cn } from '@/lib/cn';
import { StatusDot } from '@/components/common/StatusDot';

const DAY_WIDTH = 28;
const ROW_HEIGHT = 36;
const LABEL_WIDTH = 240;

interface TimelineLayoutProps {
  issues: Issue[];
  view: SavedView;
  project: Project;
  workflow: Workflow;
}

export function TimelineLayout({ issues, view, project, workflow }: TimelineLayoutProps) {
  const draft = useViewConfigStore((s) => s.getDraft(view.id)) ?? view;
  const updateIssue = useUpdateIssue(project.id);
  const openIssueDetail = useUIStore((s) => s.openIssueDetail);

  const filteredIssues = useMemo(() => {
    const filtered = applyFilters(issues, draft.filters);
    return filtered.filter((i) => !i.parentId);
  }, [issues, draft.filters]);

  // Compute date range: 2 weeks before earliest start to 4 weeks after latest end
  const { startDate, endDate } = useMemo(() => {
    const dates: Date[] = [addDays(new Date(), -7)];
    for (const issue of filteredIssues) {
      if (issue.startDate) dates.push(new Date(issue.startDate));
      if (issue.dueDate) dates.push(new Date(issue.dueDate));
    }
    const min = new Date(Math.min(...dates.map((d) => d.getTime())));
    const max = new Date(Math.max(...dates.map((d) => d.getTime())));
    return {
      startDate: addDays(startOfDay(min), -7),
      endDate: addDays(startOfDay(max), 14),
    };
  }, [filteredIssues]);

  const totalDays = differenceInDays(endDate, startDate) + 1;
  const totalWidth = totalDays * DAY_WIDTH;

  const today = startOfDay(new Date());
  const todayOffset = differenceInDays(today, startDate) * DAY_WIDTH;

  // Build week/day headers
  const days = useMemo(() => eachDayOfInterval({ start: startDate, end: endDate }), [startDate, endDate]);

  const [dragging, setDragging] = useState<{ issueId: string; type: 'move' | 'resize-start' | 'resize-end'; startX: number; origStart: Date | null; origEnd: Date | null } | null>(null);

  const handleBarMouseDown = useCallback(
    (e: React.MouseEvent, issue: Issue, type: 'move' | 'resize-start' | 'resize-end') => {
      e.preventDefault();
      e.stopPropagation();
      setDragging({
        issueId: issue.id,
        type,
        startX: e.clientX,
        origStart: issue.startDate ? new Date(issue.startDate) : null,
        origEnd: issue.dueDate ? new Date(issue.dueDate) : null,
      });
    },
    [],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging) return;
      const dx = e.clientX - dragging.startX;
      const dayDelta = Math.round(dx / DAY_WIDTH);
      const issue = filteredIssues.find((i) => i.id === dragging.issueId);
      if (!issue) return;

      if (dragging.type === 'move' && dragging.origStart && dragging.origEnd) {
        const newStart = format(addDays(dragging.origStart, dayDelta), 'yyyy-MM-dd');
        const newEnd = format(addDays(dragging.origEnd, dayDelta), 'yyyy-MM-dd');
        updateIssue.mutate({ issueId: issue.id, patch: { startDate: newStart, dueDate: newEnd } });
      } else if (dragging.type === 'resize-end' && dragging.origEnd) {
        const newEnd = format(addDays(dragging.origEnd, dayDelta), 'yyyy-MM-dd');
        // Keep at least 1 day duration
        const minEnd = dragging.origStart ? dragging.origStart : dragging.origEnd;
        const clampedEnd = newEnd >= format(minEnd, 'yyyy-MM-dd') ? newEnd : format(minEnd, 'yyyy-MM-dd');
        updateIssue.mutate({ issueId: issue.id, patch: { dueDate: clampedEnd } });
      } else if (dragging.type === 'resize-start' && dragging.origStart) {
        const newStart = format(addDays(dragging.origStart, dayDelta), 'yyyy-MM-dd');
        // Keep at least 1 day duration
        const maxStart = dragging.origEnd ? dragging.origEnd : dragging.origStart;
        const clampedStart = newStart <= format(maxStart, 'yyyy-MM-dd') ? newStart : format(maxStart, 'yyyy-MM-dd');
        updateIssue.mutate({ issueId: issue.id, patch: { startDate: clampedStart } });
      }
    },
    [dragging, filteredIssues, updateIssue],
  );

  const handleMouseUp = useCallback(() => setDragging(null), []);

  return (
    <div className="flex h-full overflow-auto scrollbar-thin" onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      {/* Issue labels column */}
      <div className="shrink-0 border-r border-gray-100 bg-white sticky left-0 z-20" style={{ width: LABEL_WIDTH }}>
        <div className="h-[72px] border-b border-gray-100 flex items-end px-3 pb-1">
          <span className="text-xs font-semibold text-gray-500">Issue</span>
        </div>
        {filteredIssues.map((issue) => {
          const status = workflow.statuses.find((s) => s.id === issue.statusId);
          return (
            <div
              key={issue.id}
              className="flex items-center gap-2 px-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50 transition-colors"
              style={{ height: ROW_HEIGHT }}
              onClick={() => openIssueDetail(issue.id)}
            >
              {status && <StatusDot status={status} size={8} />}
              <span className="text-xs text-gray-400 font-mono shrink-0">{issue.identifier}</span>
              <span className="text-xs text-gray-800 truncate font-medium">{issue.title}</span>
            </div>
          );
        })}
      </div>

      {/* Timeline area */}
      <div className="flex-1 overflow-x-auto scrollbar-thin">
        {/* Header: months + weeks */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100" style={{ width: totalWidth }}>
          {/* Month row */}
          <div className="flex" style={{ height: 32 }}>
            {days.reduce<{ month: string; count: number }[]>((acc, day) => {
              const m = format(day, 'MMMM yyyy');
              if (!acc.length || acc[acc.length - 1].month !== m) acc.push({ month: m, count: 1 });
              else acc[acc.length - 1].count++;
              return acc;
            }, []).map(({ month, count }) => (
              <div
                key={month}
                className="text-xs font-semibold text-gray-500 border-r border-gray-100 flex items-center px-2 shrink-0"
                style={{ width: count * DAY_WIDTH }}
              >
                {month}
              </div>
            ))}
          </div>
          {/* Day row */}
          <div className="flex" style={{ height: 40 }}>
            {days.map((day) => (
              <div
                key={day.toISOString()}
                className={cn(
                  'flex flex-col items-center justify-center shrink-0 border-r border-gray-50 text-[10px]',
                  isSameDay(day, today) && 'bg-brand-50',
                )}
                style={{ width: DAY_WIDTH }}
              >
                <span className="text-gray-400">{format(day, 'EEE')[0]}</span>
                <span className={cn('font-medium', isSameDay(day, today) ? 'text-brand-600' : 'text-gray-500')}>
                  {format(day, 'd')}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Rows */}
        <div className="relative" style={{ width: totalWidth }}>
          {/* Today marker */}
          <div
            className="absolute top-0 bottom-0 w-px bg-brand-400 z-10 pointer-events-none"
            style={{ left: todayOffset + DAY_WIDTH / 2 }}
          />

          {filteredIssues.map((issue, rowIdx) => {
            const hasStart = !!issue.startDate;
            const hasEnd = !!issue.dueDate;
            if (!hasStart && !hasEnd) return (
              <div key={issue.id} className="border-b border-gray-50" style={{ height: ROW_HEIGHT }} />
            );

            const barStart = issue.startDate
              ? differenceInDays(new Date(issue.startDate), startDate) * DAY_WIDTH
              : todayOffset;
            const barEnd = issue.dueDate
              ? (differenceInDays(new Date(issue.dueDate), startDate) + 1) * DAY_WIDTH
              : barStart + DAY_WIDTH * 7;
            const barWidth = Math.max(barEnd - barStart, DAY_WIDTH);

            const status = workflow.statuses.find((s) => s.id === issue.statusId);
            const color = status?.color ?? '#94a3b8';
            const isDraggingThis = dragging?.issueId === issue.id;

            const assignees = issue.assigneeIds.slice(0, 1).map((id) => MOCK_USERS.find((u) => u.id === id)).filter(Boolean);

            return (
              <div
                key={issue.id}
                className="relative border-b border-gray-50 hover:bg-gray-50/60 transition-colors"
                style={{ height: ROW_HEIGHT }}
              >
                {/* Grid lines */}
                {days.map((_day, di) => (
                  <div
                    key={di}
                    className="absolute top-0 bottom-0 border-r border-gray-50"
                    style={{ left: di * DAY_WIDTH, width: DAY_WIDTH }}
                  />
                ))}

                {/* Gantt bar */}
                <div
                  className={cn(
                    'absolute top-1/2 -translate-y-1/2 h-6 rounded-full cursor-grab active:cursor-grabbing',
                    'flex items-center px-2 gap-1 text-white text-[10px] font-medium',
                    'select-none transition-opacity',
                    isDraggingThis && 'opacity-70',
                  )}
                  style={{ left: barStart, width: barWidth, backgroundColor: color }}
                  onMouseDown={(e) => handleBarMouseDown(e, issue, 'move')}
                >
                  {/* Left resize handle */}
                  <div
                    className="absolute left-0 top-0 bottom-0 w-2 cursor-col-resize rounded-l-full hover:bg-black/20"
                    onMouseDown={(e) => handleBarMouseDown(e, issue, 'resize-start')}
                  />

                  {assignees[0] && (
                    <Avatar user={assignees[0]} size="xs" className="ring-1 ring-white/50 shrink-0" />
                  )}
                  <span className="truncate">{issue.title}</span>

                  {/* Right resize handle */}
                  <div
                    className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize rounded-r-full hover:bg-black/20"
                    onMouseDown={(e) => handleBarMouseDown(e, issue, 'resize-end')}
                  />
                </div>

                {/* Dependency arrows (simplified) */}
                {issue.relations
                  .filter((r) => r.type === 'blocks')
                  .map((rel) => {
                    const targetIdx = filteredIssues.findIndex((i) => i.id === rel.relatedIssueId);
                    if (targetIdx === -1) return null;
                    const targetIssue = filteredIssues[targetIdx];
                    const targetBarStart = targetIssue.startDate
                      ? differenceInDays(new Date(targetIssue.startDate), startDate) * DAY_WIDTH
                      : 0;
                    const arrowX1 = barStart + barWidth;
                    const arrowX2 = targetBarStart;
                    const arrowY1 = ROW_HEIGHT / 2;
                    const arrowY2 = (targetIdx - rowIdx) * ROW_HEIGHT + ROW_HEIGHT / 2;

                    return (
                      <svg
                        key={rel.id}
                        className="absolute inset-0 overflow-visible pointer-events-none"
                        style={{ zIndex: 5 }}
                      >
                        <path
                          d={`M ${arrowX1} ${arrowY1} L ${arrowX2} ${arrowY2}`}
                          stroke="#f59e0b"
                          strokeWidth={1.5}
                          fill="none"
                          strokeDasharray="4 2"
                          markerEnd="url(#arrow)"
                        />
                        <defs>
                          <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
                            <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
                          </marker>
                        </defs>
                      </svg>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
