import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { wsClient } from '@/services/websocket/MockWebSocketClient';
import { useWebSocketStore, useAuthStore } from '@/store';
import { QUERY_KEYS } from '@/lib/constants';
import type { Issue } from '@/types';
import type {
  WebSocketEvent,
  IssueUpdatedEvent,
  PresenceJoinEvent,
  PresenceLeaveEvent,
  PresenceEditingEvent,
} from '@/types';

interface WsContext {
  client: typeof wsClient;
}

const WebSocketContext = createContext<WsContext>({ client: wsClient });
export const useWebSocket = () => useContext(WebSocketContext);

interface Props {
  projectId: string | null;
  children: ReactNode;
}

export function WebSocketProvider({ projectId, children }: Props) {
  const queryClient = useQueryClient();
  const { setStatus, upsertPresence, removePresence } = useWebSocketStore();
  const currentUserId = useAuthStore((s) => s.currentUserId);

  useEffect(() => {
    if (!projectId) return;
    const pid: string = projectId;

    setStatus('connecting');
    wsClient.connect(pid);

    const unsubStatus = wsClient.onStatusChange((s) => {
      setStatus(s === 'reconnecting' ? 'connecting' : s);
    });

    const unsubscribe = wsClient.subscribe((event: WebSocketEvent) => {
      handleEvent(event);
    });

    const handleEvent = (event: WebSocketEvent) => {
      switch (event.type) {
        case 'presence:join':
          handlePresenceJoin(event);
          break;
        case 'presence:leave':
          handlePresenceLeave(event);
          break;
        case 'presence:editing':
          handlePresenceEditing(event);
          break;
        case 'issue:updated':
          handleIssueUpdated(event);
          break;
        case 'issue:created':
        case 'issue:deleted':
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.issues(pid) });
          break;
        case 'issue:reordered':
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.issues(event.projectId) });
          break;
      }
    };

    setTimeout(() => setStatus('connected'), 350);

    return () => {
      unsubStatus();
      unsubscribe();
      wsClient.disconnect();
      setStatus('disconnected');
    };

    function handlePresenceJoin(event: PresenceJoinEvent) {
      if (event.userId === currentUserId) return;
      upsertPresence(event.userId, { lastSeen: event.timestamp });
    }

    function handlePresenceLeave(event: PresenceLeaveEvent) {
      removePresence(event.userId);
    }

    function handlePresenceEditing(event: PresenceEditingEvent) {
      if (event.userId === currentUserId) return;
      upsertPresence(event.userId, {
        editingIssueId: event.issueId,
        lastSeen: event.timestamp,
      });
    }

    function handleIssueUpdated(event: IssueUpdatedEvent) {
      // Conflict resolution: if we have a pending optimistic update on this issue,
      // the server response for our mutation will arrive after and overwrite correctly.
      // Only apply remote events if the issue isn't currently being mutated locally.
      queryClient.setQueryData<Issue[]>(
        QUERY_KEYS.issues(pid),
        (old) => {
          if (!old) return old;
          return old.map((issue) => {
            if (issue.id !== event.issueId) return issue;
            // Only apply if remote version is newer than our local copy
            const remoteTs = new Date(event.timestamp).getTime();
            const localTs = new Date(issue.updatedAt).getTime();
            if (remoteTs > localTs) {
              return { ...issue, ...event.patch, updatedAt: event.timestamp };
            }
            return issue;
          });
        },
      );

      // Also update the single-issue cache if it exists
      queryClient.setQueryData<Issue>(
        QUERY_KEYS.issue(event.issueId),
        (old) => {
          if (!old) return old;
          const remoteTs = new Date(event.timestamp).getTime();
          const localTs = new Date(old.updatedAt).getTime();
          if (remoteTs > localTs) {
            return { ...old, ...event.patch, updatedAt: event.timestamp };
          }
          return old;
        },
      );
    }
  }, [projectId, currentUserId, queryClient, setStatus, upsertPresence, removePresence]);

  return (
    <WebSocketContext.Provider value={{ client: wsClient }}>
      {children}
    </WebSocketContext.Provider>
  );
}
