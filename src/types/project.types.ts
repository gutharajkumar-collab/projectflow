import type { CustomFieldDefinition } from './field.types';

export interface Cycle {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  projectId: string;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export type ProjectMemberRole = 'admin' | 'member';

export interface ProjectMember {
  userId: string;
  role: ProjectMemberRole;
}

export interface Project {
  id: string;
  name: string;
  identifier: string;
  description: string;
  workflowId: string;
  members: ProjectMember[];
  defaultViewId: string;
  customFields: CustomFieldDefinition[];
  cycles: Cycle[];
  iconColor: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectPatch = Partial<
  Pick<Project, 'name' | 'description' | 'workflowId' | 'members' | 'customFields' | 'cycles'>
>;
