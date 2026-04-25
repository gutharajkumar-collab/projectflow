import { http, HttpResponse } from 'msw';
import type { Issue, IssuePatch, BulkIssueUpdate } from '@/types';
import { db } from '../data';
import { applyLatency, shouldFail, mockConfig } from '../config';

const BASE = '/api';

function errorResponse(msg: string, status = 500) {
  return HttpResponse.json({ error: msg }, { status });
}

function notFound(resource: string) {
  return HttpResponse.json({ error: `${resource} not found` }, { status: 404 });
}

export const issueHandlers = [
  // GET /api/projects/:projectId/issues
  http.get(`${BASE}/projects/:projectId/issues`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const { projectId } = params;
    const url = new URL(request.url);
    const includeSubIssues = url.searchParams.get('includeSubIssues') !== 'false';

    let issues = db.issues.filter(
      (i) => i.projectId === projectId && !i.isInTriage,
    );

    if (!includeSubIssues) {
      issues = issues.filter((i) => i.parentId === null);
    }

    return HttpResponse.json(issues);
  }),

  // GET /api/issues/:issueId
  http.get(`${BASE}/issues/:issueId`, async ({ params }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const issue = db.issues.find((i) => i.id === params.issueId);
    if (!issue) return notFound('Issue');
    return HttpResponse.json(issue);
  }),

  // POST /api/projects/:projectId/issues
  http.post(`${BASE}/projects/:projectId/issues`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const { projectId } = params;
    const project = db.projects.find((p) => p.id === projectId);
    if (!project) return notFound('Project');

    const body = await request.json() as Partial<Issue>;
    const existingCount = db.issues.filter((i) => i.projectId === projectId).length;
    const newOrder = db.issues.filter((i) => i.projectId === projectId).reduce((m, i) => Math.max(m, i.order), 0) + 1;

    const newIssue: Issue = {
      id: `issue-${Date.now()}`,
      identifier: `${project.identifier}-${existingCount + 1}`,
      title: body.title ?? 'Untitled',
      description: body.description ?? '',
      statusId: body.statusId ?? '',
      priority: body.priority ?? 'none',
      assigneeIds: body.assigneeIds ?? [],
      labelIds: body.labelIds ?? [],
      cycleId: body.cycleId ?? null,
      startDate: body.startDate ?? null,
      dueDate: body.dueDate ?? null,
      estimate: body.estimate ?? null,
      parentId: body.parentId ?? null,
      projectId: projectId as string,
      order: newOrder,
      customFields: body.customFields ?? {},
      relations: body.relations ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: body.createdBy ?? 'user-1',
      isInTriage: body.isInTriage ?? false,
      triageAction: null,
      snoozeUntil: null,
    };

    db.issues.push(newIssue);
    return HttpResponse.json(newIssue, { status: 201 });
  }),

  // PATCH /api/issues/:issueId
  http.patch(`${BASE}/issues/:issueId`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const idx = db.issues.findIndex((i) => i.id === params.issueId);
    if (idx === -1) return notFound('Issue');

    const patch = await request.json() as IssuePatch;
    db.issues[idx] = {
      ...db.issues[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };

    return HttpResponse.json(db.issues[idx]);
  }),

  // DELETE /api/issues/:issueId
  http.delete(`${BASE}/issues/:issueId`, async ({ params }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const idx = db.issues.findIndex((i) => i.id === params.issueId);
    if (idx === -1) return notFound('Issue');

    db.issues.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // POST /api/issues/bulk
  http.post(`${BASE}/issues/bulk`, async ({ request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const { issueIds, patch } = await request.json() as BulkIssueUpdate;
    const updated: Issue[] = [];

    for (const id of issueIds) {
      const idx = db.issues.findIndex((i) => i.id === id);
      if (idx !== -1) {
        db.issues[idx] = {
          ...db.issues[idx],
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        updated.push(db.issues[idx]);
      }
    }

    return HttpResponse.json(updated);
  }),

  // DELETE /api/issues/bulk
  http.delete(`${BASE}/issues/bulk`, async ({ request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const { issueIds } = await request.json() as { issueIds: string[] };
    db.issues = db.issues.filter((i) => !issueIds.includes(i.id));
    return new HttpResponse(null, { status: 204 });
  }),

  // POST /api/projects/:projectId/issues/reorder
  http.post(`${BASE}/projects/:projectId/issues/reorder`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const { orderedIds } = await request.json() as { orderedIds: string[] };

    orderedIds.forEach((id, idx) => {
      const issue = db.issues.find((i) => i.id === id && i.projectId === params.projectId);
      if (issue) issue.order = idx;
    });

    return HttpResponse.json({ ok: true });
  }),

  // GET /api/triage
  http.get(`${BASE}/triage`, async ({ request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const url = new URL(request.url);
    const projectId = url.searchParams.get('projectId');

    let triageIssues = db.issues.filter((i) => i.isInTriage && i.triageAction === null);
    if (projectId) triageIssues = triageIssues.filter((i) => i.projectId === projectId);

    return HttpResponse.json(triageIssues);
  }),

  // POST /api/triage/:issueId/action
  http.post(`${BASE}/triage/:issueId/action`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return errorResponse('Simulated server failure', mockConfig.failureStatus);

    const { action, projectId, snoozeUntil } = await request.json() as {
      action: 'accepted' | 'rejected' | 'snoozed';
      projectId?: string;
      snoozeUntil?: string;
    };

    const idx = db.issues.findIndex((i) => i.id === params.issueId);
    if (idx === -1) return notFound('Issue');

    if (action === 'accepted' && projectId) {
      db.issues[idx] = {
        ...db.issues[idx],
        isInTriage: false,
        triageAction: 'accepted',
        projectId,
        updatedAt: new Date().toISOString(),
      };
    } else if (action === 'snoozed') {
      db.issues[idx] = {
        ...db.issues[idx],
        triageAction: 'snoozed',
        snoozeUntil: snoozeUntil ?? null,
        updatedAt: new Date().toISOString(),
      };
    } else {
      db.issues[idx] = {
        ...db.issues[idx],
        triageAction: 'rejected',
        updatedAt: new Date().toISOString(),
      };
    }

    return HttpResponse.json(db.issues[idx]);
  }),
];
