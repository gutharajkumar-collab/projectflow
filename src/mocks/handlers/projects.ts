import { http, HttpResponse } from 'msw';
import type { ProjectPatch } from '@/types';
import { db } from '../data';
import { applyLatency, shouldFail, mockConfig } from '../config';

const BASE = '/api';

export const projectHandlers = [
  // GET /api/projects
  http.get(`${BASE}/projects`, async () => {
    await applyLatency();
    if (shouldFail()) return HttpResponse.json({ error: 'Failure' }, { status: mockConfig.failureStatus });
    return HttpResponse.json(db.projects);
  }),

  // GET /api/projects/:projectId
  http.get(`${BASE}/projects/:projectId`, async ({ params }) => {
    await applyLatency();
    const project = db.projects.find((p) => p.id === params.projectId);
    if (!project) return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    return HttpResponse.json(project);
  }),

  // PATCH /api/projects/:projectId
  http.patch(`${BASE}/projects/:projectId`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return HttpResponse.json({ error: 'Failure' }, { status: mockConfig.failureStatus });

    const idx = db.projects.findIndex((p) => p.id === params.projectId);
    if (idx === -1) return HttpResponse.json({ error: 'Not found' }, { status: 404 });

    const patch = await request.json() as ProjectPatch;
    db.projects[idx] = { ...db.projects[idx], ...patch, updatedAt: new Date().toISOString() };
    return HttpResponse.json(db.projects[idx]);
  }),

  // GET /api/projects/:projectId/members
  http.get(`${BASE}/projects/:projectId/members`, async ({ params }) => {
    await applyLatency();
    const project = db.projects.find((p) => p.id === params.projectId);
    if (!project) return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    const members = project.members.map((m) => ({
      ...m,
      user: db.users.find((u) => u.id === m.userId),
    }));
    return HttpResponse.json(members);
  }),

  // GET /api/workflows
  http.get(`${BASE}/workflows`, async () => {
    await applyLatency();
    return HttpResponse.json(db.workflows);
  }),

  // GET /api/workflows/:workflowId
  http.get(`${BASE}/workflows/:workflowId`, async ({ params }) => {
    await applyLatency();
    const wf = db.workflows.find((w) => w.id === params.workflowId);
    if (!wf) return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    return HttpResponse.json(wf);
  }),

  // PATCH /api/workflows/:workflowId
  http.patch(`${BASE}/workflows/:workflowId`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return HttpResponse.json({ error: 'Failure' }, { status: mockConfig.failureStatus });

    const idx = db.workflows.findIndex((w) => w.id === params.workflowId);
    if (idx === -1) return HttpResponse.json({ error: 'Not found' }, { status: 404 });

    const patch = await request.json() as Partial<(typeof db.workflows)[0]>;
    db.workflows[idx] = { ...db.workflows[idx], ...patch };
    return HttpResponse.json(db.workflows[idx]);
  }),

  // GET /api/labels
  http.get(`${BASE}/labels`, async () => {
    await applyLatency();
    return HttpResponse.json(db.labels);
  }),

  // GET /api/users
  http.get(`${BASE}/users`, async () => {
    await applyLatency();
    return HttpResponse.json(db.users);
  }),
];
