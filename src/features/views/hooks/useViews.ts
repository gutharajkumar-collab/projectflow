import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { SavedView, ViewPatch } from '@/types';
import { QUERY_KEYS } from '@/lib/constants';
import { useUIStore } from '@/store';
import { useViewConfigStore } from '@/store/view-config.store';

async function fetchViews(projectId: string): Promise<SavedView[]> {
  const res = await fetch(`/api/projects/${projectId}/views`);
  if (!res.ok) throw new Error('Failed to fetch views');
  return res.json();
}

async function createView(projectId: string, data: Partial<SavedView>): Promise<SavedView> {
  const res = await fetch(`/api/projects/${projectId}/views`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create view');
  return res.json();
}

async function patchView(viewId: string, patch: ViewPatch): Promise<SavedView> {
  const res = await fetch(`/api/views/${viewId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Failed to update view');
  return res.json();
}

async function deleteView(viewId: string): Promise<void> {
  const res = await fetch(`/api/views/${viewId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete view');
}

export function useViews(projectId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.views(projectId ?? ''),
    queryFn: () => fetchViews(projectId!),
    enabled: !!projectId,
  });
}

export function useCreateView(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const selectView = useUIStore((s) => s.selectView);

  return useMutation({
    mutationFn: (data: Partial<SavedView>) => createView(projectId, data),
    onSuccess: (newView) => {
      qc.setQueryData<SavedView[]>(QUERY_KEYS.views(projectId), (old) => [...(old ?? []), newView]);
      selectView(newView.id);
      addToast({ type: 'success', title: 'View created' });
    },
    onError: () => addToast({ type: 'error', title: 'Failed to create view' }),
  });
}

export function useSaveView(projectId: string) {
  const qc = useQueryClient();
  const markSaved = useViewConfigStore((s) => s.markSaved);
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: ({ viewId, patch }: { viewId: string; patch: ViewPatch }) =>
      patchView(viewId, patch),
    onSuccess: (saved) => {
      qc.setQueryData<SavedView[]>(QUERY_KEYS.views(projectId), (old) =>
        old?.map((v) => (v.id === saved.id ? saved : v)),
      );
      markSaved(saved.id, saved);
      addToast({ type: 'success', title: 'View saved' });
    },
    onError: () => addToast({ type: 'error', title: 'Failed to save view' }),
  });
}

export function useDeleteView(projectId: string) {
  const qc = useQueryClient();
  const activeViewId = useUIStore((s) => s.activeViewId);
  const selectView = useUIStore((s) => s.selectView);
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (viewId: string) => deleteView(viewId),
    onSuccess: (_, viewId) => {
      qc.setQueryData<SavedView[]>(QUERY_KEYS.views(projectId), (old) =>
        old?.filter((v) => v.id !== viewId),
      );
      if (activeViewId === viewId) selectView(null);
      addToast({ type: 'success', title: 'View deleted' });
    },
    onError: () => addToast({ type: 'error', title: 'Failed to delete view' }),
  });
}
