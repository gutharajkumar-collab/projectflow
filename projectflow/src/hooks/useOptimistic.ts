import { useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useUIStore } from '@/store';

interface OptimisticOptions<TData> {
  queryKey: readonly unknown[];
  updater: (oldData: TData | undefined, variables: unknown) => TData | undefined;
  onError?: (error: unknown) => void;
}

// A thin wrapper that handles: optimistic update → mutation → rollback on failure
export function useOptimistic<TData>({
  queryKey,
  updater,
  onError,
}: OptimisticOptions<TData>) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const pendingRef = useRef<Map<string, TData | undefined>>(new Map());

  const applyOptimistic = useCallback(
    (mutationId: string, variables: unknown) => {
      queryClient.cancelQueries({ queryKey });
      const snapshot = queryClient.getQueryData<TData>(queryKey);
      pendingRef.current.set(mutationId, snapshot);
      queryClient.setQueryData<TData>(queryKey, (old) => updater(old, variables));
    },
    [queryClient, queryKey, updater],
  );

  const commit = useCallback(
    (mutationId: string) => {
      pendingRef.current.delete(mutationId);
    },
    [],
  );

  const rollback = useCallback(
    (mutationId: string, error: unknown) => {
      const snapshot = pendingRef.current.get(mutationId);
      if (snapshot !== undefined) {
        queryClient.setQueryData<TData>(queryKey, snapshot);
      }
      pendingRef.current.delete(mutationId);
      addToast({ type: 'error', title: 'Update failed', message: 'Change rolled back. Please try again.' });
      onError?.(error);
    },
    [queryClient, queryKey, addToast, onError],
  );

  return { applyOptimistic, commit, rollback };
}
