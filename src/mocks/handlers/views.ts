import { http, HttpResponse } from 'msw';
import type { SavedView, ViewPatch } from '@/types';
import { db } from '../data';
import { applyLatency, shouldFail, mockConfig } from '../config';

const BASE = '/api';

export const viewHandlers = [
  // GET /api/projects/:projectId/views
  http.get(`${BASE}/projects/:projectId/views`, async ({ params }) => {
    await applyLatency();
    const views = db.views.filter((v) => v.projectId === params.projectId);
    return HttpResponse.json(views);
  }),

  // GET /api/views/:viewId
  http.get(`${BASE}/views/:viewId`, async ({ params }) => {
    await applyLatency();
    const view = db.views.find((v) => v.id === params.viewId);
    if (!view) return HttpResponse.json({ error: 'Not found' }, { status: 404 });
    return HttpResponse.json(view);
  }),

  // POST /api/projects/:projectId/views
  http.post(`${BASE}/projects/:projectId/views`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return HttpResponse.json({ error: 'Failure' }, { status: mockConfig.failureStatus });

    const body = await request.json() as Partial<SavedView>;
    const newView: SavedView = {
      id: `view-${Date.now()}`,
      name: body.name ?? 'New View',
      projectId: params.projectId as string,
      creatorId: body.creatorId ?? 'user-1',
      access: body.access ?? 'personal',
      isDefault: false,
      layout: body.layout ?? 'table',
      filters: body.filters ?? { id: 'root', kind: 'group', operator: 'AND', conditions: [] },
      sort: body.sort ?? [],
      groupBy: body.groupBy ?? null,
      columns: body.columns ?? [],
      itemOrder: body.itemOrder ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.views.push(newView);
    return HttpResponse.json(newView, { status: 201 });
  }),

  // PATCH /api/views/:viewId
  http.patch(`${BASE}/views/:viewId`, async ({ params, request }) => {
    await applyLatency();
    if (shouldFail()) return HttpResponse.json({ error: 'Failure' }, { status: mockConfig.failureStatus });

    const idx = db.views.findIndex((v) => v.id === params.viewId);
    if (idx === -1) return HttpResponse.json({ error: 'Not found' }, { status: 404 });

    const patch = await request.json() as ViewPatch;
    db.views[idx] = { ...db.views[idx], ...patch, updatedAt: new Date().toISOString() };
    return HttpResponse.json(db.views[idx]);
  }),

  // DELETE /api/views/:viewId
  http.delete(`${BASE}/views/:viewId`, async ({ params }) => {
    await applyLatency();
    if (shouldFail()) return HttpResponse.json({ error: 'Failure' }, { status: mockConfig.failureStatus });

    const idx = db.views.findIndex((v) => v.id === params.viewId);
    if (idx === -1) return HttpResponse.json({ error: 'Not found' }, { status: 404 });

    db.views.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
