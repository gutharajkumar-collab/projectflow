import type { WebSocketEvent, IssueUpdatedEvent } from '@/types';
import { db } from '@/mocks/data';

type EventHandler = (event: WebSocketEvent) => void;
type StatusHandler = (status: 'connected' | 'reconnecting' | 'disconnected') => void;

const REMOTE_USERS = ['user-2', 'user-3', 'user-4', 'user-5'];
const FIELD_MUTATIONS: Array<keyof IssueUpdatedEvent['patch']> = ['priority', 'assigneeIds', 'labelIds'];
const EVENT_LOG_MAX = 300;
const MAX_RECONNECT_ATTEMPTS = 5;

export class MockWebSocketClient {
  private handlers: Set<EventHandler> = new Set();
  private statusHandlers: Set<StatusHandler> = new Set();
  private simulationInterval: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private _connected = false;
  private currentProjectId: string | null = null;

  // Delta sync: ring buffer of all emitted events with epoch timestamps
  private eventLog: Array<{ event: WebSocketEvent; ts: number }> = [];
  private lastDisconnectAt: number | null = null;
  private reconnectAttempts = 0;
  private _reconnecting = false;

  get connected() { return this._connected; }
  get reconnecting() { return this._reconnecting; }

  connect(projectId: string) {
    this.currentProjectId = projectId;
    this._connected = false;

    setTimeout(() => {
      this._connected = true;
      this._reconnecting = false;

      // On reconnect: replay events that occurred while we were offline (delta sync)
      if (this.reconnectAttempts > 0 && this.lastDisconnectAt !== null) {
        const missedEvents = this.eventLog.filter((e) => e.ts > this.lastDisconnectAt!);
        missedEvents.forEach(({ event }) => this.deliverToHandlers(event));
      }

      this.reconnectAttempts = 0;
      this.lastDisconnectAt = null;

      this.notifyStatus('connected');
      this.emit({ type: 'presence:join', userId: 'user-2', projectId, timestamp: new Date().toISOString() });
      this.emit({ type: 'presence:join', userId: 'user-5', projectId, timestamp: new Date().toISOString() });
      this.startSimulation();
    }, 300);
  }

  disconnect() {
    this._connected = false;
    this._reconnecting = false;
    this.stopTimers();
    if (this.currentProjectId) {
      REMOTE_USERS.forEach((userId) =>
        this.emit({ type: 'presence:leave', userId, projectId: this.currentProjectId!, timestamp: new Date().toISOString() }),
      );
    }
    this.notifyStatus('disconnected');
  }

  /** Simulate an unexpected network drop — triggers auto-reconnect with exponential backoff */
  simulateNetworkDrop() {
    this._connected = false;
    this.lastDisconnectAt = Date.now();
    this.stopTimers();
    this._reconnecting = true;
    this.reconnectAttempts = 0;
    this.notifyStatus('reconnecting');
    this.scheduleReconnect();
  }

  /** Legacy helper kept for DevToolbar compatibility */
  simulateReconnect() {
    this.simulateNetworkDrop();
  }

  subscribe(handler: EventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  onStatusChange(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    return () => this.statusHandlers.delete(handler);
  }

  // ── Internal helpers ─────────────────────────────────────────────────────────

  private scheduleReconnect() {
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this._reconnecting = false;
      this.notifyStatus('disconnected');
      return;
    }
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 16000);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      if (this.currentProjectId) this.connect(this.currentProjectId);
    }, delay);
  }

  private emit(event: WebSocketEvent) {
    // Store in ring buffer for delta sync on reconnect
    this.eventLog.push({ event, ts: Date.now() });
    if (this.eventLog.length > EVENT_LOG_MAX) this.eventLog.shift();
    this.deliverToHandlers(event);
  }

  private deliverToHandlers(event: WebSocketEvent) {
    this.handlers.forEach((h) => h(event));
  }

  private notifyStatus(status: 'connected' | 'reconnecting' | 'disconnected') {
    this.statusHandlers.forEach((h) => h(status));
  }

  private stopTimers() {
    if (this.simulationInterval) { clearInterval(this.simulationInterval); this.simulationInterval = null; }
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
  }

  private startSimulation() {
    this.stopTimers();

    this.simulationInterval = setInterval(() => {
      if (!this._connected || !this.currentProjectId) return;

      const chance = Math.random();

      if (chance < 0.4) {
        const projectIssues = db.issues.filter((i) => i.projectId === this.currentProjectId && !i.isInTriage);
        if (projectIssues.length === 0) return;

        const issue = projectIssues[Math.floor(Math.random() * projectIssues.length)];
        const actorId = REMOTE_USERS[Math.floor(Math.random() * REMOTE_USERS.length)];

        this.emit({ type: 'presence:editing', userId: actorId, issueId: issue.id, timestamp: new Date().toISOString() });

        setTimeout(() => {
          if (!this._connected) return;
          const field = FIELD_MUTATIONS[Math.floor(Math.random() * FIELD_MUTATIONS.length)];
          const patch = this.randomPatch(field);
          this.emit({ type: 'issue:updated', issueId: issue.id, patch, actorId, timestamp: new Date().toISOString(), version: Date.now() });

          const idx = db.issues.findIndex((i) => i.id === issue.id);
          if (idx !== -1) db.issues[idx] = { ...db.issues[idx], ...patch, updatedAt: new Date().toISOString() };

          this.emit({ type: 'presence:editing', userId: actorId, issueId: null, timestamp: new Date().toISOString() });
        }, 1200);
      } else if (chance < 0.5) {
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
