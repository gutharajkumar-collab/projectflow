import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Command } from 'cmdk';
import {
  Search, Plus, Table2, Kanban, GanttChartSquare,
  Inbox, Hash, Settings, Workflow as WorkflowIcon, Sliders,
} from 'lucide-react';
import { useUIStore } from '@/store';
import { useProjects } from '@/features/projects/hooks/useProject';
import { useIssues } from '@/features/issues/hooks/useIssues';
import { useKeyboard } from '@/hooks/useKeyboard';
import type { LayoutType } from '@/types';

export function CommandPalette() {
  const {
    closeCommandPalette,
    selectedProjectId,
    selectProject,
    setLayoutOverride,
    openCreateIssueDialog,
    openProjectSettings,
  } = useUIStore();

  const { data: projects = [] } = useProjects();
  const { data: issues = [] } = useIssues(selectedProjectId);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  useKeyboard('Escape', closeCommandPalette);

  const filteredIssues = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return issues
      .filter((i) => i.title.toLowerCase().includes(q) || i.identifier.toLowerCase().includes(q))
      .slice(0, 8);
  }, [issues, query]);

  const handleNavigateProject = useCallback(
    (projectId: string) => {
      selectProject(projectId);
      closeCommandPalette();
    },
    [selectProject, closeCommandPalette],
  );

  const handleLayoutChange = useCallback(
    (layout: LayoutType) => {
      setLayoutOverride(layout);
      closeCommandPalette();
    },
    [setLayoutOverride, closeCommandPalette],
  );

  const handleCreateIssue = useCallback(() => {
    openCreateIssueDialog();
    closeCommandPalette();
  }, [openCreateIssueDialog, closeCommandPalette]);

  const handleOpenSettings = useCallback(
    (tab: 'workflow' | 'fields' | 'members') => {
      openProjectSettings(tab);
      closeCommandPalette();
    },
    [openProjectSettings, closeCommandPalette],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]" onClick={closeCommandPalette}>
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-gray-100 shadow-2xl overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <Command shouldFilter={false} className="w-full">
          {/* Search input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
            <Search className="h-4 w-4 text-gray-400 shrink-0" />
            <Command.Input
              ref={inputRef}
              placeholder="Search issues, projects, or run a command…"
              value={query}
              onValueChange={setQuery}
              className="flex-1 text-sm text-gray-900 focus:outline-none placeholder:text-gray-400 bg-transparent"
            />
            <kbd className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-400 font-mono">ESC</kbd>
          </div>

          <Command.List className="max-h-[420px] overflow-y-auto py-2 scrollbar-thin">
            <Command.Empty>
              <p className="px-4 py-6 text-center text-sm text-gray-400">No results for &ldquo;{query}&rdquo;</p>
            </Command.Empty>

            {/* Issue search results */}
            {filteredIssues.length > 0 && (
              <Command.Group heading="Issues" className="px-2">
                {filteredIssues.map((issue) => (
                  <Command.Item
                    key={issue.id}
                    value={issue.id}
                    onSelect={() => {
                      useUIStore.getState().openIssueDetail(issue.id);
                      closeCommandPalette();
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                  >
                    <Hash className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-[11px] text-gray-400 font-mono shrink-0">{issue.identifier}</span>
                    <span className="truncate text-gray-800">{issue.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Projects */}
            {!query && (
              <Command.Group heading="Projects" className="px-2">
                {projects.map((project) => (
                  <Command.Item
                    key={project.id}
                    value={`project-${project.id}`}
                    onSelect={() => handleNavigateProject(project.id)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                  >
                    <span
                      className="w-4 h-4 rounded-sm text-[9px] font-bold text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: project.iconColor }}
                    >
                      {project.identifier[0]}
                    </span>
                    <span className="text-gray-800">{project.name}</span>
                    <span className="text-xs text-gray-400 ml-auto">{project.identifier}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Layout commands */}
            {selectedProjectId && !query && (
              <Command.Group heading="Layouts" className="px-2">
                {[
                  { label: 'Switch to Table', icon: Table2, layout: 'table' as LayoutType, shortcut: '1' },
                  { label: 'Switch to Board', icon: Kanban, layout: 'board' as LayoutType, shortcut: '2' },
                  { label: 'Switch to Timeline', icon: GanttChartSquare, layout: 'timeline' as LayoutType, shortcut: '3' },
                ].map(({ label, icon: Icon, layout, shortcut }) => (
                  <Command.Item
                    key={layout}
                    value={`layout-${layout}`}
                    onSelect={() => handleLayoutChange(layout)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-gray-800">{label}</span>
                    <kbd className="ml-auto px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-400">{shortcut}</kbd>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Actions */}
            {!query && (
              <Command.Group heading="Actions" className="px-2">
                <Command.Item
                  value="create-issue"
                  onSelect={handleCreateIssue}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-800">Create Issue</span>
                  <kbd className="ml-auto px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-400">C</kbd>
                </Command.Item>

                <Command.Item
                  value="triage"
                  onSelect={() => { selectProject('__triage__'); closeCommandPalette(); }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                >
                  <Inbox className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-800">Go to Triage Inbox</span>
                </Command.Item>

                {selectedProjectId && (
                  <>
                    <Command.Item
                      value="settings-workflow"
                      onSelect={() => handleOpenSettings('workflow')}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                    >
                      <WorkflowIcon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      <span className="text-gray-800">Edit Workflow</span>
                    </Command.Item>

                    <Command.Item
                      value="settings-fields"
                      onSelect={() => handleOpenSettings('fields')}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                    >
                      <Sliders className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      <span className="text-gray-800">Manage Custom Fields</span>
                    </Command.Item>

                    <Command.Item
                      value="settings-members"
                      onSelect={() => handleOpenSettings('members')}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-gray-100 transition-colors"
                    >
                      <Settings className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      <span className="text-gray-800">Project Members</span>
                    </Command.Item>
                  </>
                )}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
