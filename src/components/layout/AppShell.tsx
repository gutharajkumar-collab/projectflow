import { useUIStore, useAuthStore } from '@/store';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ToastContainer } from '@/components/ui/toast';
import { WebSocketProvider } from '@/app/providers/WebSocketProvider';
import { ProjectPage } from '@/features/projects/pages/ProjectPage';
import { TriageInbox } from '@/features/triage/components/TriageInbox';
import { CommandPalette } from '@/features/command-palette/CommandPalette';
import { DevToolbar } from '@/features/dev/DevToolbar';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useCallback } from 'react';
import { useProjects } from '@/features/projects/hooks/useProject';
import { MOCK_USERS } from '@/mocks/data/users';
import { LayoutGrid, Clock, Inbox, Zap, ArrowRight, Command, Plus, Search } from 'lucide-react';

export function AppShell() {
  const { selectedProjectId, openCommandPalette, commandPaletteOpen } = useUIStore();

  const handleCmdK = useCallback(
    (e: KeyboardEvent) => {
      e.preventDefault();
      openCommandPalette();
    },
    [openCommandPalette],
  );

  useKeyboard(['Meta+k', 'Control+k'], handleCmdK);

  return (
    <WebSocketProvider projectId={selectedProjectId}>
      <div className="flex h-screen w-screen overflow-hidden bg-white">
        <Sidebar />

        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <TopBar />
          <main className="flex-1 overflow-hidden">
            {selectedProjectId === '__triage__' ? (
              <TriageInbox />
            ) : selectedProjectId ? (
              <ProjectPage projectId={selectedProjectId} />
            ) : (
              <EmptyState />
            )}
          </main>
        </div>
      </div>

      {commandPaletteOpen && <CommandPalette />}
      <ToastContainer />
      <DevToolbar />
    </WebSocketProvider>
  );
}

function EmptyState() {
  const { selectProject, openCommandPalette, openCreateIssueDialog } = useUIStore();
  const currentUser = useAuthStore((s) => s.currentUser);
  const { data: projects = [] } = useProjects();

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const features = [
    { icon: <LayoutGrid className="h-4 w-4" />, label: 'Table, Board & Timeline', desc: 'Three layouts, one dataset' },
    { icon: <Zap className="h-4 w-4" />, label: 'Optimistic updates', desc: 'Every edit is instant' },
    { icon: <Clock className="h-4 w-4" />, label: 'Real-time collaboration', desc: 'See teammates live' },
  ];

  const shortcuts = [
    { keys: ['C'], label: 'Create issue' },
    { keys: ['1'], label: 'Table layout' },
    { keys: ['2'], label: 'Board layout' },
    { keys: ['3'], label: 'Timeline' },
    { keys: ['⌘', 'K'], label: 'Command palette' },
  ];

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-br from-gray-50 via-white to-blue-50/30">
      <div className="max-w-4xl mx-auto px-8 py-12">

        {/* Hero */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-md">
              <span className="text-white text-lg font-bold">P</span>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">ProjectFlow</p>
              <h1 className="text-xl font-bold text-gray-900 leading-tight">
                {greeting()}, {currentUser.name.split(' ')[0]}
              </h1>
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-3 ml-13">
            Pick a project from the sidebar or jump straight in with a shortcut.
          </p>
        </div>

        {/* Projects grid */}
        <section className="mb-10">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Your Projects</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {projects.map((project) => {
              const members = project.members
                .slice(0, 4)
                .map((m) => MOCK_USERS.find((u) => u.id === m.userId))
                .filter(Boolean);
              const issueCount = project.cycles?.length ?? 0;
              return (
                <button
                  key={project.id}
                  onClick={() => selectProject(project.id)}
                  className="group text-left rounded-xl border border-gray-100 bg-white p-4 shadow-sm hover:shadow-md hover:border-gray-200 transition-all duration-150"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-sm"
                      style={{ backgroundColor: project.iconColor }}
                    >
                      {project.identifier[0]}
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-sm font-semibold text-gray-800 mb-0.5">{project.name}</p>
                  <p className="text-[11px] text-gray-400 line-clamp-2 mb-3">{project.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-1.5">
                      {members.map((u) => u && (
                        <div
                          key={u.id}
                          className="w-5 h-5 rounded-full ring-2 ring-white flex items-center justify-center text-[8px] font-bold text-white"
                          style={{ backgroundColor: u.avatarColor }}
                          title={u.name}
                        >
                          {u.name[0]}
                        </div>
                      ))}
                      {project.members.length > 4 && (
                        <div className="w-5 h-5 rounded-full ring-2 ring-white bg-gray-100 flex items-center justify-center text-[8px] text-gray-500 font-medium">
                          +{project.members.length - 4}
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-400">{issueCount} cycles</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick actions row */}
        <section className="mb-10">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Quick Actions</h2>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={openCreateIssueDialog}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm hover:shadow-md hover:border-blue-200 hover:bg-blue-50/40 transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                <Plus className="h-4 w-4 text-blue-600" />
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-gray-800">New Issue</p>
                <p className="text-[10px] text-gray-400">Press C</p>
              </div>
            </button>

            <button
              onClick={openCommandPalette}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm hover:shadow-md hover:border-violet-200 hover:bg-violet-50/40 transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center group-hover:bg-violet-200 transition-colors">
                <Search className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-gray-800">Search</p>
                <p className="text-[10px] text-gray-400">⌘K / Ctrl+K</p>
              </div>
            </button>

            <button
              onClick={() => selectProject('__triage__')}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm hover:shadow-md hover:border-amber-200 hover:bg-amber-50/40 transition-all group"
            >
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center group-hover:bg-amber-200 transition-colors">
                <Inbox className="h-4 w-4 text-amber-600" />
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-gray-800">Triage Inbox</p>
                <p className="text-[10px] text-gray-400">Review new issues</p>
              </div>
            </button>
          </div>
        </section>

        {/* Bottom row: features + shortcuts */}
        <div className="grid grid-cols-2 gap-4">

          {/* Feature highlights */}
          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">What's inside</h3>
            <div className="space-y-3">
              {features.map((f) => (
                <div key={f.label} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 shrink-0">
                    {f.icon}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-700">{f.label}</p>
                    <p className="text-[10px] text-gray-400">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Keyboard shortcuts */}
          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <Command className="h-3 w-3" />
              Keyboard shortcuts
            </h3>
            <div className="space-y-2">
              {shortcuts.map((s) => (
                <div key={s.label} className="flex items-center justify-between">
                  <span className="text-xs text-gray-600">{s.label}</span>
                  <div className="flex items-center gap-1">
                    {s.keys.map((k) => (
                      <kbd
                        key={k}
                        className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-gray-600 bg-gray-100 border border-gray-200 rounded shadow-sm"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
