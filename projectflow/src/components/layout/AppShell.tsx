import { useUIStore } from '@/store';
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
  return (
    <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <span className="text-2xl">📋</span>
      </div>
      <p className="text-sm font-medium text-gray-600">Select a project to get started</p>
      <p className="text-xs mt-1">Or check the triage inbox for new issues</p>
    </div>
  );
}
