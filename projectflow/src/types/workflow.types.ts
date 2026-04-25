export type StatusCategory = 'backlog' | 'unstarted' | 'started' | 'completed' | 'cancelled';

export interface Status {
  id: string;
  name: string;
  category: StatusCategory;
  color: string;
  order: number;
}

export interface StatusTransition {
  fromId: string;
  toId: string;
}

export interface Workflow {
  id: string;
  name: string;
  statuses: Status[];
  transitions: StatusTransition[];
}
