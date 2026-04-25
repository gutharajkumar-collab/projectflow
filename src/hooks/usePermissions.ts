import { useAuthStore } from '@/store';
import { can, type PermissionContext } from '@/lib/permissions';
import type { Project, SavedView } from '@/types';

export function usePermissions(project?: Project, view?: SavedView) {
  const currentUser = useAuthStore((s) => s.currentUser);

  const ctx: PermissionContext = { currentUser, project, view };

  return {
    canEditIssue: can.editIssue(ctx),
    canCreateIssue: can.createIssue(ctx),
    canDeleteIssue: can.deleteIssue(ctx),
    canManageWorkflow: can.manageWorkflow(ctx),
    canManageCustomFields: can.manageCustomFields(ctx),
    canManageMembers: can.manageProjectMembers(ctx),
    canEditView: can.editView(ctx),
    canDeleteView: can.deleteView(ctx),
    canCreateView: can.createView(ctx),
  };
}
