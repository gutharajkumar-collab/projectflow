import type { Project, SavedView, User, WorkspaceRole, ProjectMemberRole } from '@/types';

export interface PermissionContext {
  currentUser: User;
  project?: Project;
  view?: SavedView;
}

function getProjectRole(user: User, project: Project): ProjectMemberRole | null {
  const member = project.members.find((m) => m.userId === user.id);
  return member?.role ?? null;
}

export const can = {
  editIssue(ctx: PermissionContext): boolean {
    if (ctx.currentUser.role === 'admin') return true;
    if (!ctx.project) return false;
    const role = getProjectRole(ctx.currentUser, ctx.project);
    return role === 'admin' || role === 'member';
  },

  createIssue(ctx: PermissionContext): boolean {
    return can.editIssue(ctx);
  },

  deleteIssue(ctx: PermissionContext): boolean {
    if (ctx.currentUser.role === 'admin') return true;
    if (!ctx.project) return false;
    return getProjectRole(ctx.currentUser, ctx.project) === 'admin';
  },

  manageWorkflow(ctx: PermissionContext): boolean {
    if (ctx.currentUser.role === 'admin') return true;
    if (!ctx.project) return false;
    return getProjectRole(ctx.currentUser, ctx.project) === 'admin';
  },

  manageCustomFields(ctx: PermissionContext): boolean {
    return can.manageWorkflow(ctx);
  },

  manageProjectMembers(ctx: PermissionContext): boolean {
    return can.manageWorkflow(ctx);
  },

  editView(ctx: PermissionContext): boolean {
    if (ctx.currentUser.role === 'admin') return true;
    if (!ctx.view) return false;
    if (ctx.view.creatorId === ctx.currentUser.id) return true;
    if (ctx.view.access === 'shared' && ctx.project) {
      return getProjectRole(ctx.currentUser, ctx.project) === 'admin';
    }
    return false;
  },

  deleteView(ctx: PermissionContext): boolean {
    return can.editView(ctx);
  },

  createView(ctx: PermissionContext): boolean {
    if (!ctx.project) return false;
    const role = getProjectRole(ctx.currentUser, ctx.project);
    return role !== null;
  },
};

export function hasWorkspaceRole(user: User, role: WorkspaceRole): boolean {
  const hierarchy: WorkspaceRole[] = ['guest', 'member', 'admin'];
  return hierarchy.indexOf(user.role) >= hierarchy.indexOf(role);
}
