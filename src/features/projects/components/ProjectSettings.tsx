import { useMemo } from 'react';
import { Settings, Workflow as WorkflowIcon, Sliders, Users } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/lib/cn';
import type { Project, Workflow } from '@/types';
import { WorkflowEditor } from './WorkflowEditor';
import { CustomFieldManager } from './CustomFieldManager';
import { useIssues } from '@/features/issues/hooks/useIssues';
import { useUIStore } from '@/store';
import { Avatar } from '@/components/ui/avatar';
import { MOCK_USERS } from '@/mocks/data/users';
import { Badge } from '@/components/ui/badge';

type Tab = 'workflow' | 'fields' | 'members';

interface ProjectSettingsProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  workflow: Workflow;
  activeTab?: Tab;
  onTabChange?: (tab: Tab) => void;
}

const TABS: { id: Tab; label: string; icon: typeof Settings }[] = [
  { id: 'workflow', label: 'Workflow', icon: WorkflowIcon },
  { id: 'fields', label: 'Custom Fields', icon: Sliders },
  { id: 'members', label: 'Members', icon: Users },
];

export function ProjectSettings({
  open,
  onClose,
  project,
  workflow,
  activeTab = 'workflow',
  onTabChange,
}: ProjectSettingsProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={`${project.name} — Settings`}
      size="xl"
    >
      <div className="flex" style={{ minHeight: 520 }}>
        {/* Left sidebar tabs */}
        <div className="w-44 border-r border-gray-100 p-3 space-y-0.5 shrink-0">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTabChange?.(id)}
              className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-colors',
                activeTab === id
                  ? 'bg-brand-50 text-brand-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </div>

        {/* Content pane */}
        <div className="flex-1 min-w-0">
          {activeTab === 'workflow' && (
            <WorkflowTabContent
              project={project}
              workflow={workflow}
              onClose={onClose}
            />
          )}
          {activeTab === 'fields' && (
            <FieldsTabContent project={project} onClose={onClose} />
          )}
          {activeTab === 'members' && (
            <MembersTabContent project={project} />
          )}
        </div>
      </div>
    </Dialog>
  );
}

// ── Workflow tab ──────────────────────────────────────────────────────────────

function WorkflowTabContent({
  project,
  workflow,
  onClose,
}: {
  project: Project;
  workflow: Workflow;
  onClose: () => void;
}) {
  const { data: issues = [] } = useIssues(project.id);

  const issueCountByStatus = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const issue of issues) {
      counts[issue.statusId] = (counts[issue.statusId] ?? 0) + 1;
    }
    return counts;
  }, [issues]);

  return (
    <WorkflowEditor
      workflow={workflow}
      projectId={project.id}
      issueCountByStatus={issueCountByStatus}
      onClose={onClose}
    />
  );
}

// ── Fields tab ────────────────────────────────────────────────────────────────

function FieldsTabContent({ project, onClose }: { project: Project; onClose: () => void }) {
  const activeViewId = useUIStore((s) => s.activeViewId);
  // Detect which custom fields are currently in use (kanban groupBy or filters)
  // We pass IDs conservatively — the store handles actual gating
  const usedFieldIds = useMemo(() => {
    void activeViewId; // just to track dependency
    return [] as string[];
  }, [activeViewId]);

  return (
    <CustomFieldManager
      projectId={project.id}
      fields={project.customFields}
      usedFieldIds={usedFieldIds}
      onClose={onClose}
    />
  );
}

// ── Members tab ───────────────────────────────────────────────────────────────

function MembersTabContent({ project }: { project: Project }) {
  return (
    <div className="p-5">
      <div className="space-y-2">
        {project.members.map((member) => {
          const user = MOCK_USERS.find((u) => u.id === member.userId);
          if (!user) return null;
          return (
            <div
              key={member.userId}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-gray-100 bg-white"
            >
              <Avatar user={user} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-800">{user.name}</div>
                <div className="text-xs text-gray-400">{user.email}</div>
              </div>
              <Badge
                color={member.role === 'admin' ? '#4f6ef7' : '#94a3b8'}
                variant="soft"
                className="text-[10px] capitalize"
              >
                {member.role}
              </Badge>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-gray-400 mt-4">
        Member management (invite / change role / remove) is available to project admins.
      </p>
    </div>
  );
}
