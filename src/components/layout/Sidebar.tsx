import { Inbox, Settings, ChevronLeft, ChevronRight, Wifi, WifiOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useUIStore, useWebSocketStore } from '@/store';
import { useProjects } from '@/features/projects/hooks/useProject';
import { Tooltip } from '@/components/ui/tooltip';

export function Sidebar() {
  const { selectedProjectId, selectProject, sidebarCollapsed, toggleSidebar } = useUIStore();
  const wsStatus = useWebSocketStore((s) => s.status);
  const { data: projects = [], isLoading } = useProjects();

  return (
    <aside
      className={cn(
        'flex flex-col h-full border-r border-gray-100 bg-gray-50 transition-all duration-200',
        sidebarCollapsed ? 'w-12' : 'w-56',
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-100">
        {!sidebarCollapsed && (
          <button
            onClick={() => selectProject(null)}
            className="flex items-center gap-2 group rounded-md px-1 py-0.5 -ml-1 hover:bg-gray-100 transition-colors"
            title="Go to home"
          >
            <div className="w-5 h-5 rounded bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0">
              <span className="text-white text-[9px] font-bold">P</span>
            </div>
            <span className="font-semibold text-sm text-gray-900 tracking-tight group-hover:text-blue-600 transition-colors">
              ProjectFlow
            </span>
          </button>
        )}
        {sidebarCollapsed && (
          <button
            onClick={() => selectProject(null)}
            className="w-6 h-6 rounded bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center mx-auto hover:opacity-90 transition-opacity"
            title="Go to home"
          >
            <span className="text-white text-[9px] font-bold">P</span>
          </button>
        )}
        <button
          onClick={toggleSidebar}
          className="ml-auto rounded p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-2 scrollbar-thin">
        {/* Triage inbox */}
        <NavItem
          icon={<Inbox className="h-3.5 w-3.5" />}
          label="Triage Inbox"
          collapsed={sidebarCollapsed}
          active={selectedProjectId === '__triage__'}
          onClick={() => selectProject('__triage__')}
        />

        {/* Projects */}
        {!sidebarCollapsed && (
          <div className="px-3 mt-3 mb-1">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Projects</span>
          </div>
        )}

        {isLoading
          ? [1, 2, 3].map((i) => (
              <div key={i} className={cn('mx-2 my-0.5 h-7 rounded-md bg-gray-100 animate-pulse', sidebarCollapsed ? 'w-8' : '')} />
            ))
          : projects.map((project) => (
              <NavItem
                key={project.id}
                icon={
                  <span
                    className="w-3.5 h-3.5 rounded-sm shrink-0 text-[9px] font-bold text-white flex items-center justify-center"
                    style={{ backgroundColor: project.iconColor }}
                  >
                    {project.identifier[0]}
                  </span>
                }
                label={project.name}
                collapsed={sidebarCollapsed}
                active={selectedProjectId === project.id}
                onClick={() => selectProject(project.id)}
              />
            ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-100 py-2">
        <NavItem
          icon={<Settings className="h-3.5 w-3.5" />}
          label="Settings"
          collapsed={sidebarCollapsed}
          active={false}
          onClick={() => {}}
        />
        {!sidebarCollapsed && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400">
            {wsStatus === 'connected' ? (
              <Wifi className="h-3 w-3 text-green-500" />
            ) : (
              <WifiOff className="h-3 w-3 text-gray-400" />
            )}
            <span className="capitalize">{wsStatus}</span>
          </div>
        )}
      </div>
    </aside>
  );
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  collapsed: boolean;
  active: boolean;
  onClick: () => void;
}

function NavItem({ icon, label, collapsed, active, onClick }: NavItemProps) {
  const content = (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-sm transition-colors mx-1',
        'hover:bg-gray-100',
        active ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-600',
        collapsed && 'justify-center mx-1 w-auto',
      )}
    >
      {icon}
      {!collapsed && <span className="truncate text-xs">{label}</span>}
    </button>
  );

  if (collapsed) {
    return (
      <div className="flex justify-center my-0.5">
        <Tooltip content={label} side="right">
          {content}
        </Tooltip>
      </div>
    );
  }

  return <div className="my-0.5">{content}</div>;
}
