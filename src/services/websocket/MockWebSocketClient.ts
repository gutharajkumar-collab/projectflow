import type { WebSocketEvent, IssueUpdatedEvent } from '@/types';
import { db } from '@/mocks/data';

type EventHandler = (event: WebSocketEvent) => void;

const REMOTE_USERS = ['user-2', 'user-3', 'user-4', 'user-5'];
const FIELD_MUTATIONS: Array<keyof IssueUpdatedEvent['patch']> = [
  'priority',
  'assigneeIds',
  'labelIds',
];

export class MockWebSocketClient {
  private handlers: Set<EventHandler> = new Set();
  private simulationInterval: ReturnType<typeof setInterval> | null = null;
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  private _connected = false;
  private currentProjectId: string | null = null;

  get connected() {
    return this._connected;
  }

  connect(projectId: string) {
    this.currentProjectId = projectId;
    this._connected = false;

    // Simulate connection handshake
    setTimeout(() => {
      this._connected = true;
      this.emit({ type: 'presence:join', userId: 'user-2', projectId, timestamp: new Date().toISOString() });
      this.emit({ type: 'presence:join', userId: 'user-5', projectId, timestamp: new Date().toISOString() });
      this.startSimulation();
    }, 300);
  }

  disconnect() {
    this._connected = false;
    this.stopSimulation();
    if (this.currentProjectId) {
      REMOTE_USERS.forEach((userId) => {
        this.emit({ type: 'presence:leave', userId, projectId: this.currentProjectId!, timestamp: new Date().toISOString() });
      });
    }
  }

  subscribe(handler: EventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  simulateReconnect() {
    this.disconnect();
    this.reconnectTimeout = setTimeout(() => {
      if (this.currentProjectId) this.connect(this.currentProjectId);
    }, 2000);
  }

  private emit(event: WebSocketEvent) {
    this.handlers.forEach((h) => h(event));
  }

  private startSimulation() {
    this.stopSimulation();

    // Emit remote user presence updates every ~10s
    this.simulationInterval = setInterval(() => {
      if (!this._connected || !this.currentProjectId) return;

      const chance = Math.random();

      if (chance < 0.4) {
        // Remote user edits an issue
        const projectIssues = db.issues.filter(
          (i) => i.projectId === this.currentProjectId && !i.isInTriage,
        );
        if (projectIssues.length === 0) return;

        const issue = projectIssues[Math.floor(Math.random() * projectIssues.length)];
        const actorId = REMOTE_USERS[Math.floor(Math.random() * REMOTE_USERS.length)];

        this.emit({
          type: 'presence:editing',
          userId: actorId,
          issueId: issue.id,
          timestamp: new Date().toISOString(),
        });

        // A moment later, emit the actual update
        setTimeout(() => {
          if (!this._connected) return;
          const field = FIELD_MUTATIONS[Math.floor(Math.random() * FIELD_MUTATIONS.length)];
          const patch = this.randomPatch(field);
          this.emit({
            type: 'issue:updated',
            issueId: issue.id,
            patch,
            actorId,
            timestamp: new Date().toISOString(),
            version: Date.now(),
          });

          // Apply to in-memory db
          const idx = db.issues.findIndex((i) => i.id === issue.id);
          if (idx !== -1) {
            db.issues[idx] = { ...db.issues[idx], ...patch, updatedAt: new Date().toISOString() };
          }

          // Stop editing
          this.emit({
            type: 'presence:editing',
            userId: actorId,
            issueId: null,
            timestamp: new Date().toISOString(),
          });
        }, 1200);
      } else if (chance < 0.5) {
        // User joins or leaves
        const userId = REMOTE_USERS[Math.floor(Math.random() * REMOTE_USERS.length)];
        this.emit({
          type: Math.random() > 0.5 ? 'presence:join' : 'presence:leave',
          userId,
          projectId: this.currentProjectId!,
          timestamp: new Date().toISOString(),
        });
      }
    }, 8000 + Math.random() * 4000);
  }

  private stopSimulation() {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
  }

  private randomPatch(field: keyof IssueUpdatedEvent['patch']): IssueUpdatedEvent['patch'] {
    if (field === 'priority') {
      const priorities = ['urgent', 'high', 'medium', 'low', 'none'] as const;
      return { priority: priorities[Math.floor(Math.random() * priorities.length)] };
    }
    if (field === 'assigneeIds') {
      const users = ['user-1', 'user-2', 'user-3', 'user-4', 'user-5'];
      const count = Math.floor(Math.random() * 2) + 1;
      return { assigneeIds: users.sort(() => Math.random() - 0.5).slice(0, count) };
    }
    if (field === 'labelIds') {
      const labels = ['lbl-1', 'lbl-2', 'lbl-3', 'lbl-4', 'lbl-5'];
      const count = Math.floor(Math.random() * 3);
      return { labelIds: labels.sort(() => Math.random() - 0.5).slice(0, count) };
    }
    return {};
  }
}

export const wsClient = new MockWebSocketClient();
