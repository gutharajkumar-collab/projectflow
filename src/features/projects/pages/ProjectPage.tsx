import { useEffect, useState, useMemo } from 'react';
import { useProject, useProjectWorkflow } from '../hooks/useProject';
import { useIssues } from '@/features/issues/hooks/useIssues';
import { useViews } from '@/features/views/hooks/useViews';
import { useUIStore } from '@/store';
import { useViewConfigStore } from '@/store/view-config.store';
import { ViewTabs } from '@/features/views/components/ViewTabs';
import { ViewToolbar } from '@/features/views/components/ViewToolbar';
import { TableLayout } from '@/features/issues/layouts/TableLayout';
import { BoardLayout } from '@/features/issues/layouts/BoardLayout';
import { TimelineLayout } from '@/features/issues/layouts/TimelineLayout';
import { IssueDetailPanel } from '@/features/issues/components/IssueDetail';
import { IssueCreateDialog } from '@/features/issues/components/IssueCreateDialog';

interface ProjectPageProps {
  projectId: string;
}

export function ProjectPage({ projectId }: ProjectPageProps) {
  const { data: project, isLoading: projectLoading } = useProject(projectId);
  const { data: workflow, isLoading: wfLoading } = useProjectWorkflow(project?.workflowId ?? null);
  const { data: views = [], isLoading: viewsLoading } = useViews(projectId);
  const { data: issues = [] } = useIssues(projectId);

  const { activeViewId, selectView, activeIssueId, layoutOverride } = useUIStore();
  const { initView, getDraft } = useViewConfigStore();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  // Auto-select default view
  useEffect(() => {
    if (!activeViewId && views.length > 0) {
      const defaultView = views.find((v) => v.id === project?.defaultViewId) ?? views[0];
      if (defaultView) selectView(defaultView.id);
    }
  }, [views, project, activeViewId, selectView]);

  // Init view config for newly visible views
  useEffect(() => {
    views.forEach((v) => initView(v));
  }, [views, initView]);

  const activeView = useMemo(
    () => views.find((v) => v.id === activeViewId),
    [views, activeViewId],
  );

  const draft = useMemo(
    () => (activeViewId ? getDraft(activeViewId) : null),
    [activeViewId, getDraft],
  );

  const effectiveLayout = layoutOverride ?? draft?.layout ?? activeView?.layout ?? 'table';

  if (projectLoading || wfLoading || viewsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }

  if (!project || !workflow) return null;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Project header */}
      <div className="flex items-center gap-3 px-4 pt-3 pb-0 shrink-0">
        <span
          className="w-6 h-6 rounded-lg text-[11px] font-bold text-white flex items-center justify-center"
          style={{ backgroundColor: project.iconColor }}
        >
          {project.identifier[0]}
        </span>
        <h1 className="text-sm font-semibold text-gray-900">{project.name}</h1>
        <span className="text-xs text-gray-400">{issues.filter((i) => !i.isInTriage).length} issues</span>
      </div>

      {/* View tabs */}
      <ViewTabs views={views} project={project} />

      {/* View toolbar */}
      {activeView && (
        <ViewToolbar view={activeView} project={project} />
      )}

      {/* Layout area */}
      <div className="flex flex-1 overflow-hidden relative">
        {activeView && (
          <div className={`flex-1 overflow-hidden transition-all ${activeIssueId ? 'mr-[480px]' : ''}`}>
            {effectiveLayout === 'table' && (
              <TableLayout
                issues={issues}
                view={activeView}
                project={project}
                workflow={workflow}
              />
            )}
            {effectiveLayout === 'board' && (
              <BoardLayout
                issues={issues}
                view={activeView}
                project={project}
                workflow={workflow}
              />
            )}
            {effectiveLayout === 'timeline' && (
              <TimelineLayout
                issues={issues}
                view={activeView}
                project={project}
                workflow={workflow}
              />
            )}
          </div>
        )}

        {/* Issue detail side panel */}
        {activeIssueId && <IssueDetailPanel />}
      </div>

      {/* Create issue dialog */}
      <IssueCreateDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        project={project}
        workflow={workflow}
      />
    </div>
  );
}
