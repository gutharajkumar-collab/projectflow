import { useEffect, useState, useMemo } from 'react';
import { Plus, Settings } from 'lucide-react';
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
import { ProjectSettings } from '../components/ProjectSettings';
import { usePermissions } from '@/hooks/usePermissions';
import { useKeyboard } from '@/hooks/useKeyboard';

interface ProjectPageProps {
  projectId: string;
}

export function ProjectPage({ projectId }: ProjectPageProps) {
  const { data: project, isLoading: projectLoading } = useProject(projectId);
  const { data: workflow, isLoading: wfLoading } = useProjectWorkflow(project?.workflowId ?? null);
  const { data: views = [], isLoading: viewsLoading } = useViews(projectId);
  const { data: issues = [] } = useIssues(projectId);

  const {
    activeViewId,
    selectView,
    activeIssueId,
    layoutOverride,
    createIssueDialogOpen,
    openCreateIssueDialog,
    closeCreateIssueDialog,
    projectSettingsOpen,
    projectSettingsTab,
    openProjectSettings,
    closeProjectSettings,
    setLayoutOverride,
  } = useUIStore();

  const { initView, getDraft } = useViewConfigStore();
  const { canCreateIssue, canManageWorkflow } = usePermissions(project ?? undefined);

  const [settingsTab, setSettingsTab] = useState<'workflow' | 'fields' | 'members'>(projectSettingsTab);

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

  // Keep settings tab in sync with store
  useEffect(() => {
    setSettingsTab(projectSettingsTab);
  }, [projectSettingsTab]);

  const activeView = useMemo(
    () => views.find((v) => v.id === activeViewId),
    [views, activeViewId],
  );

  const draft = useMemo(
    () => (activeViewId ? getDraft(activeViewId) : null),
    [activeViewId, getDraft],
  );

  const effectiveLayout = layoutOverride ?? draft?.layout ?? activeView?.layout ?? 'table';

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────
  useKeyboard('c', () => {
    if (canCreateIssue) openCreateIssueDialog();
  });
  useKeyboard('1', () => setLayoutOverride('table'));
  useKeyboard('2', () => setLayoutOverride('board'));
  useKeyboard('3', () => setLayoutOverride('timeline'));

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

        <div className="ml-auto flex items-center gap-1">
          {/* Create issue button — hidden for guests */}
          {canCreateIssue && (
            <button
              onClick={openCreateIssueDialog}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-brand-600 text-white hover:bg-brand-700 transition-colors"
              title="Create issue (C)"
            >
              <Plus className="h-3.5 w-3.5" />
              New Issue
            </button>
          )}

          {/* Settings button — only for users who can manage */}
          {canManageWorkflow && (
            <button
              onClick={() => openProjectSettings('workflow')}
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              title="Project Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          )}
        </div>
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
        open={createIssueDialogOpen}
        onClose={closeCreateIssueDialog}
        project={project}
        workflow={workflow}
      />

      {/* Project settings */}
      <ProjectSettings
        open={projectSettingsOpen}
        onClose={closeProjectSettings}
        project={project}
        workflow={workflow}
        activeTab={settingsTab}
        onTabChange={setSettingsTab}
      />
    </div>
  );
}
