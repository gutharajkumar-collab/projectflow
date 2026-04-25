export type SystemFieldId =
  | 'title'
  | 'status'
  | 'assignees'
  | 'priority'
  | 'labels'
  | 'cycle'
  | 'startDate'
  | 'dueDate'
  | 'estimate'
  | 'createdAt'
  | 'updatedAt'
  | 'identifier'
  | 'parentId';

export type CustomFieldType =
  | 'text'
  | 'number'
  | 'single_select'
  | 'multi_select'
  | 'date'
  | 'checkbox'
  | 'url';

export interface SelectOption {
  id: string;
  label: string;
  color: string;
}

export interface CustomFieldDefinition {
  id: string;
  name: string;
  type: CustomFieldType;
  projectId: string;
  options?: SelectOption[];
  min?: number;
  max?: number;
  required?: boolean;
}

export type CustomFieldValue = string | number | boolean | string[] | null;

export type FieldId = SystemFieldId | string;
