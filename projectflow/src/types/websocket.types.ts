import type { IssuePatch } from './issue.types';

export type WebSocketEventType =
  | 'issue:updated'
  | 'issue:created'
  | 'issue:deleted'
  | 'issue:reordered'
  | 'presence:join'
  | 'presence:leave'
  | 'presence:editing';

export interface IssueUpdatedEvent {
  type: 'issue:updated';
  issueId: string;
  patch: IssuePatch;
  actorId: string;
  timestamp: string;
  version: number;
}

export interface IssueCreatedEvent {
  type: 'issue:created';
  issueId: string;
  actorId: string;
  timestamp: string;
}

export interface IssueDeletedEvent {
  type: 'issue:deleted';
  issueId: string;
  actorId: string;
  timestamp: string;
}

export interface IssueReorderedEvent {
  type: 'issue:reordered';
  projectId: string;
  orderedIds: string[];
  actorId: string;
  timestamp: string;
}

export interface PresenceJoinEvent {
  type: 'presence:join';
  userId: string;
  projectId: string;
  timestamp: string;
}

export interface PresenceLeaveEvent {
  type: 'presence:leave';
  userId: string;
  projectId: string;
  timestamp: string;
}

export interface PresenceEditingEvent {
  type: 'presence:editing';
  userId: string;
  issueId: string | null;
  timestamp: string;
}

export type WebSocketEvent =
  | IssueUpdatedEvent
  | IssueCreatedEvent
  | IssueDeletedEvent
  | IssueReorderedEvent
  | PresenceJoinEvent
  | PresenceLeaveEvent
  | PresenceEditingEvent;

export interface PresenceInfo {
  userId: string;
  editingIssueId: string | null;
  lastSeen: string;
}
