import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Issue, IssuePatch, BulkIssueUpdate } from '@/types';
import { QUERY_KEYS } from '@/lib/constants';
import { useUIStore } from '@/store';

// ─── API calls ───────────────────────────────────────────────────────────────

async function fetchIssues(projectId: string): Promise<Issue[]> {
  const res = await fetch(`/api/projects/${projectId}/issues?includeSubIssues=true`);
  if (!res.ok) throw new Error('Failed to fetch issues');
  return res.json();
}

async function fetchIssue(issueId: string): Promise<Issue> {
  const res = await fetch(`/api/issues/${issueId}`);
  if (!res.ok) throw new Error('Failed to fetch issue');
  return res.json();
}

async function createIssue(projectId: string, data: Partial<Issue>): Promise<Issue> {
  const res = await fetch(`/api/projects/${projectId}/issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create issue');
  return res.json();
}

async function patchIssue(issueId: string, patch: IssuePatch): Promise<Issue> {
  const res = await fetch(`/api/issues/${issueId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Failed to update issue');
  return res.json();
}

async function deleteIssue(issueId: string): Promise<void> {
  const res = await fetch(`/api/issues/${issueId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete issue');
}

async function bulkUpdateIssues(update: BulkIssueUpdate): Promise<Issue[]> {
  const res = await fetch('/api/issues/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(update),
  });
  if (!res.ok) throw new Error('Failed to bulk update');
  return res.json();
}

async function bulkDeleteIssues(issueIds: string[]): Promise<void> {
  const res = await fetch('/api/issues/bulk', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ issueIds }),
  });
  if (!res.ok) throw new Error('Failed to bulk delete');
}

async function reorderIssues(projectId: string, orderedIds: string[]): Promise<void> {
  const res = await fetch(`/api/projects/${projectId}/issues/reorder`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderedIds }),
  });
  if (!res.ok) throw new Error('Failed to reorder');
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useIssues(projectId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.issues(projectId ?? ''),
    queryFn: () => fetchIssues(projectId!),
    enabled: !!projectId,
  });
}

export function useIssue(issueId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.issue(issueId ?? ''),
    queryFn: () => fetchIssue(issueId!),
    enabled: !!issueId,
  });
}

export function useCreateIssue(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (data: Partial<Issue>) => createIssue(projectId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.issues(projectId) });
      addToast({ type: 'success', title: 'Issue created' });
    },
    onError: () => addToast({ type: 'error', title: 'Failed to create issue' }),
  });
}

export function useUpdateIssue(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: ({ issueId, patch }: { issueId: string; patch: IssuePatch }) =>
      patchIssue(issueId, patch),
    onMutate: async ({ issueId, patch }) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.issues(projectId) });
      await qc.cancelQueries({ queryKey: QUERY_KEYS.issue(issueId) });

      const listSnapshot = qc.getQueryData<Issue[]>(QUERY_KEYS.issues(projectId));
      const issueSnapshot = qc.getQueryData<Issue>(QUERY_KEYS.issue(issueId));
      const now = new Date().toISOString();

      qc.setQueryData<Issue[]>(QUERY_KEYS.issues(projectId), (old) =>
        old?.map((i) => i.id === issueId ? { ...i, ...patch, updatedAt: now } : i),
      );
      qc.setQueryData<Issue>(QUERY_KEYS.issue(issueId), (old) =>
        old ? { ...old, ...patch, updatedAt: now } : old,
      );

      return { listSnapshot, issueSnapshot };
    },
    onError: (_err, { issueId }, ctx) => {
      if (ctx?.listSnapshot) qc.setQueryData(QUERY_KEYS.issues(projectId), ctx.listSnapshot);
      if (ctx?.issueSnapshot) qc.setQueryData(QUERY_KEYS.issue(issueId), ctx.issueSnapshot);
      addToast({ type: 'error', title: 'Update failed', message: 'Change rolled back.' });
    },
    onSettled: (_data, _err, { issueId }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.issues(projectId) });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.issue(issueId) });
    },
  });
}

export function useDeleteIssue(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (issueId: string) => deleteIssue(issueId),
    onMutate: async (issueId) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.issues(projectId) });
      const snapshot = qc.getQueryData<Issue[]>(QUERY_KEYS.issues(projectId));
      qc.setQueryData<Issue[]>(QUERY_KEYS.issues(projectId), (old) =>
        old?.filter((i) => i.id !== issueId),
      );
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(QUERY_KEYS.issues(projectId), ctx.snapshot);
      addToast({ type: 'error', title: 'Failed to delete issue' });
    },
    onSuccess: () => addToast({ type: 'success', title: 'Issue deleted' }),
  });
}

export function useBulkUpdateIssues(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (update: BulkIssueUpdate) => bulkUpdateIssues(update),
    onMutate: async ({ issueIds, patch }) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.issues(projectId) });
      const snapshot = qc.getQueryData<Issue[]>(QUERY_KEYS.issues(projectId));
      qc.setQueryData<Issue[]>(QUERY_KEYS.issues(projectId), (old) =>
        old?.map((i) =>
          issueIds.includes(i.id) ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i,
        ),
      );
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(QUERY_KEYS.issues(projectId), ctx.snapshot);
      addToast({ type: 'error', title: 'Bulk update failed' });
    },
    onSuccess: (_, { issueIds }) => {
      addToast({ type: 'success', title: `Updated ${issueIds.length} issues` });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.issues(projectId) });
    },
  });
}

export function useBulkDeleteIssues(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (issueIds: string[]) => bulkDeleteIssues(issueIds),
    onMutate: async (issueIds) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.issues(projectId) });
      const snapshot = qc.getQueryData<Issue[]>(QUERY_KEYS.issues(projectId));
      qc.setQueryData<Issue[]>(QUERY_KEYS.issues(projectId), (old) =>
        old?.filter((i) => !issueIds.includes(i.id)),
      );
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(QUERY_KEYS.issues(projectId), ctx.snapshot);
      addToast({ type: 'error', title: 'Bulk delete failed' });
    },
    onSuccess: (_, issueIds) => {
      addToast({ type: 'success', title: `Deleted ${issueIds.length} issues` });
    },
  });
}

export function useMoveIssuesToProject(fromProjectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: ({ issueIds, toProjectId }: { issueIds: string[]; toProjectId: string }) =>
      bulkUpdateIssues({ issueIds, patch: { projectId: toProjectId } as never }),
    onMutate: async ({ issueIds }) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.issues(fromProjectId) });
      const snapshot = qc.getQueryData<Issue[]>(QUERY_KEYS.issues(fromProjectId));
      qc.setQueryData<Issue[]>(QUERY_KEYS.issues(fromProjectId), (old) =>
        old?.filter((i) => !issueIds.includes(i.id)),
      );
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(QUERY_KEYS.issues(fromProjectId), ctx.snapshot);
      addToast({ type: 'error', title: 'Move failed', message: 'Issues restored.' });
    },
    onSettled: (_data, _err, { toProjectId }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.issues(fromProjectId) });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.issues(toProjectId) });
    },
    onSuccess: (_data, { issueIds }) => {
      addToast({ type: 'success', title: `Moved ${issueIds.length} issue${issueIds.length !== 1 ? 's' : ''}` });
    },
  });
}

export function useReorderIssues(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (orderedIds: string[]) => reorderIssues(projectId, orderedIds),
    onMutate: async (orderedIds) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.issues(projectId) });
      const snapshot = qc.getQueryData<Issue[]>(QUERY_KEYS.issues(projectId));
      qc.setQueryData<Issue[]>(QUERY_KEYS.issues(projectId), (old) => {
        if (!old) return old;
        const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
        return [...old].sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
      });
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(QUERY_KEYS.issues(projectId), ctx.snapshot);
      addToast({ type: 'error', title: 'Reorder failed' });
    },
  });
}
