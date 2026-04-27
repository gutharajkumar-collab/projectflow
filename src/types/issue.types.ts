import type { CustomFieldValue } from './field.types';

export type Priority = 'urgent' | 'high' | 'medium' | 'low' | 'none';

export type IssueRelationType =
  | 'blocks'
  | 'blocked_by'
  | 'duplicate_of'
  | 'duplicated_by'
  | 'parent'
  | 'child';

export interface IssueRelation {
  id: string;
  type: IssueRelationType;
  relatedIssueId: string;
}

export type TriageAction = 'accepted' | 'rejected' | 'snoozed';

export interface Issue {
  id: string;
  identifier: string;
  title: string;
  description: string;
  statusId: string;
  priority: Priority;
  assigneeIds: string[];
  labelIds: string[];
  cycleId: string | null;
  startDate: string | null;
  dueDate: string | null;
  estimate: number | null;
  parentId: string | null;
  projectId: string;
  order: number;
  customFields: Record<string, CustomFieldValue>;
  relations: IssueRelation[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isInTriage: boolean;
  triageAction: TriageAction | null;
  snoozeUntil: string | null;
}

export type IssuePatch = Partial<
  Pick<
    Issue,
    | 'title'
    | 'description'
    | 'statusId'
    | 'projectId'
    | 'priority'
    | 'assigneeIds'
    | 'labelIds'
    | 'cycleId'
    | 'startDate'
    | 'dueDate'
    | 'estimate'
    | 'parentId'
    | 'order'
    | 'customFields'
    | 'relations'
    | 'isInTriage'
    | 'triageAction'
    | 'snoozeUntil'
  >
>;

export interface BulkIssueUpdate {
  issueIds: string[];
  patch: IssuePatch;
}
