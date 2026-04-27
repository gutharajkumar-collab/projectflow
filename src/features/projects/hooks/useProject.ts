import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Project, ProjectPatch, Workflow } from '@/types';
import { QUERY_KEYS } from '@/lib/constants';
import { useUIStore } from '@/store';

async function fetchProjects(): Promise<Project[]> {
  const res = await fetch('/api/projects');
  if (!res.ok) throw new Error('Failed to fetch projects');
  return res.json();
}

async function fetchProject(id: string): Promise<Project> {
  const res = await fetch(`/api/projects/${id}`);
  if (!res.ok) throw new Error('Failed to fetch project');
  return res.json();
}

async function patchProject(id: string, patch: ProjectPatch): Promise<Project> {
  const res = await fetch(`/api/projects/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Failed to update project');
  return res.json();
}

async function fetchWorkflow(id: string): Promise<Workflow> {
  const res = await fetch(`/api/workflows/${id}`);
  if (!res.ok) throw new Error('Failed to fetch workflow');
  return res.json();
}

async function patchWorkflow(id: string, patch: Partial<Workflow>): Promise<Workflow> {
  const res = await fetch(`/api/workflows/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Failed to update workflow');
  return res.json();
}

export function useProjects() {
  return useQuery({
    queryKey: QUERY_KEYS.projects(),
    queryFn: fetchProjects,
  });
}

export function useProject(id: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.project(id ?? ''),
    queryFn: () => fetchProject(id!),
    enabled: !!id,
  });
}

export function useProjectWorkflow(workflowId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.workflow(workflowId ?? ''),
    queryFn: () => fetchWorkflow(workflowId!),
    enabled: !!workflowId,
  });
}

/** Project-scoped update hook — pass projectId once, call mutate(patch) */
export function useUpdateProject(projectId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (patch: ProjectPatch) => patchProject(projectId, patch),
    onSuccess: (updated) => {
      qc.setQueryData(QUERY_KEYS.project(updated.id), updated);
      qc.invalidateQueries({ queryKey: QUERY_KEYS.projects() });
      addToast({ type: 'success', title: 'Project updated' });
    },
    onError: () => {
      addToast({ type: 'error', title: 'Failed to update project' });
    },
  });
}

/** Workflow-scoped update hook — pass workflowId once, call mutate(patch) */
export function useUpdateWorkflow(workflowId: string) {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (patch: Partial<Workflow>) => patchWorkflow(workflowId, patch),
    onSuccess: (updated) => {
      qc.setQueryData(QUERY_KEYS.workflow(updated.id), updated);
      addToast({ type: 'success', title: 'Workflow saved' });
    },
    onError: () => {
      addToast({ type: 'error', title: 'Failed to save workflow' });
    },
  });
}
