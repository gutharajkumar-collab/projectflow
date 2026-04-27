# ProjectFlow

A fully-featured, frontend-only project management application inspired by Linear and Jira. Built as a demo of complex frontend architecture — no real backend required.

---

## Quick Start

```bash
npm install
npm run dev
```

App runs at **http://localhost:3000**

---

## Features

### Core Capabilities

| Area | What's Implemented |
|---|---|
| **Projects** | Sidebar navigation, rapid project switching with stale-data guard, triage inbox with accept / reject / snooze |
| **Workflow Engine** | Per-project configurable status state machine; allowed transitions enforced across all layouts; settings panel to add/edit/delete statuses and transitions |
| **Views System** | Multiple saved views per project as tabs; layout, filters, sort, column visibility & order, grouping all persisted; unsaved-changes indicator; drag-reorder tabs |
| **Table Layout** | Column resizing, column drag-reorder, inline cell editing for all field types, row drag-and-drop reorder, keyboard navigation (arrow keys / Tab / Enter / Space) |
| **Board / Kanban** | Configurable group-by (status, priority, assignee, custom single-select); cross-column drag validates workflow transitions; presence indicators on cards |
| **Timeline / Gantt** | Issues plotted by start & end date; bars draggable (move) and resizable from both edges; dependency arrows between blocked issues |
| **Issue Relations** | Blocks / Blocked-by / Duplicate-of / Parent-Child; circular dependency prevention via BFS; blocked indicator in all layouts |
| **Field System** | All system fields inline-editable; 7 custom field types (text, number, single/multi-select, date, checkbox, URL); custom fields appear in table columns and detail panel |
| **Filtering** | Composable AND/OR filter groups; persisted per view; quick-filter chips (My Issues, No Assignee, Due This Week, High Priority) |
| **Access Control** | Workspace roles (Admin / Member / Guest) + project-level roles; write affordances hidden (not disabled) for read-only users; view-level personal vs shared access |
| **Bulk Operations** | Multi-select → floating bar with Status / Priority / Assignee / Labels / Cycle / Move to project / Delete; optimistic with rollback |
| **Optimistic Updates** | All mutations reflect instantly; TanStack Query rollback on API failure with error toast |
| **Real-Time** | Mock WebSocket with presence indicators, remote edits visible across all layouts, conflict resolution (timestamp-based), auto-reconnect with exponential backoff, delta sync on reconnect |
| **Command Palette** | `Ctrl+K` / `Cmd+K`; fuzzy search issues / projects; actions: create issue, switch layout, open settings |
| **Keyboard Shortcuts** | `C` create issue, `1/2/3` switch layout, `Escape` close panels, arrow keys + Tab in table |

---

## Toggling Failure Simulation & Latency

A **Dev Toolbar** is pinned to the bottom-right corner of the app (visible in development).

| Control | What it does |
|---|---|
| **Latency slider** | 0 – 3000 ms added to every mock API call |
| **Failure rate slider** | 0 – 100 % chance any call returns a 500 error |
| **Simulate failures toggle** | Quick-set failure rate to 30 % |
| **Network drop button** | Triggers a WebSocket disconnect → watch auto-reconnect with backoff |

When a failure occurs the UI rolls back the optimistic update and shows an error toast.

---

## Seed Data

| Project | Issues | Workflow |
|---|---|---|
| Platform Core (PLAT) | 24 | 7-status workflow with transitions |
| Mobile App (MOB) | 20 | Same workflow, separate instance |
| Design System (DS) | 20 | Separate 5-status workflow |

5 mock users (admin + members + guest), 6 custom field definitions, 6 project cycles, 10+ labels.

---

## Architecture Overview

### State Layers

| Layer | Tool | What lives here |
|---|---|---|
| **Server cache** | TanStack Query | Issues, projects, workflows, views — fetched from MSW handlers, invalidated on mutation |
| **UI state** | Zustand `ui.store` | Active project/view/issue, open dialogs, toasts, command palette |
| **Selection** | Zustand `selection.store` | Multi-select set — shared across all layouts |
| **View config** | Zustand `view-config.store` | Per-view base (saved) vs draft (local) — powers unsaved-changes detection |
| **WebSocket** | Zustand `websocket.store` | Connection status, per-user presence map |

### Optimistic Update + WebSocket Conflict Resolution

Every mutation goes through TanStack Query's `onMutate` → `onError` / `onSettled` cycle:

1. `onMutate`: snapshot current cache, apply patch optimistically to both the list cache and the single-issue cache.
2. `onError`: restore snapshot, show error toast.
3. `onSettled`: invalidate to sync with server.

Incoming WebSocket `issue:updated` events apply the remote patch only if `event.timestamp > issue.updatedAt` (last-write-wins). This means a locally pending optimistic update will not be overwritten by a stale remote event.

On reconnect, the `MockWebSocketClient` replays all events from its ring buffer that have `ts > lastDisconnectAt` — so only the delta is delivered, not a full reload.

### Workflow Engine

`WorkflowStateMachine` wraps a `Workflow` object and exposes:
- `canTransition(fromId, toId)` — used by drag-drop in kanban and status dropdowns in table
- `getAllowedTransitions(fromId)` — used to build transition dropdowns
- `isTerminal(statusId)` — used to determine if a card can still be moved

Kanban drag-drop calls `canTransition` before applying the mutation; if invalid, the card snaps back.

### Custom Fields

Custom fields are defined per-project as `CustomFieldDefinition[]` on the `Project` type. Issues store values in a `customFields: Record<fieldId, CustomFieldValue>` map. Field renderers/editors are resolved by `type` in both the table column builder (`buildColumns`) and the detail panel (`CustomFieldEditor`). Single-select custom fields are available as kanban grouping options.

---

## Mock API Endpoints

| Method | URL | Description |
|---|---|---|
| GET | `/api/projects` | List all projects |
| GET | `/api/projects/:id` | Get project |
| PATCH | `/api/projects/:id` | Update project (members, custom fields, etc.) |
| GET | `/api/projects/:id/issues` | List issues (supports `?includeSubIssues`) |
| POST | `/api/projects/:id/issues` | Create issue |
| POST | `/api/projects/:id/issues/reorder` | Reorder issues |
| GET | `/api/issues/:id` | Get single issue |
| PATCH | `/api/issues/:id` | Update issue fields |
| DELETE | `/api/issues/:id` | Delete issue |
| POST | `/api/issues/bulk` | Bulk update (status, priority, move to project, etc.) |
| DELETE | `/api/issues/bulk` | Bulk delete |
| GET | `/api/workflows/:id` | Get workflow |
| PATCH | `/api/workflows/:id` | Update workflow statuses/transitions |
| GET | `/api/views/:projectId` | List views for project |
| POST | `/api/views/:projectId` | Create view |
| PATCH | `/api/views/:id` | Update view |
| DELETE | `/api/views/:id` | Delete view |
| GET | `/api/triage` | List pending triage issues |
| POST | `/api/triage/:id/action` | Accept / reject / snooze |

---

## Tech Stack

| Technology | Why |
|---|---|
| **React 18 + TypeScript** | Type safety across the complex field/workflow model |
| **Vite** | Fast HMR dev experience |
| **Tailwind CSS** | Rapid, consistent styling |
| **TanStack Query** | Server cache management, optimistic updates, query invalidation |
| **TanStack Table** | Headless table with column resizing, sorting, and row selection |
| **Zustand** | Lightweight stores for UI, selection, view config, WebSocket state |
| **@dnd-kit** | Drag-and-drop for rows, columns, kanban cards, view tabs, gantt bars |
| **MSW (Mock Service Worker)** | Intercepts fetch calls; simulates latency and failure rates |
| **cmdk** | Accessible command palette |
| **date-fns** | Date arithmetic for timeline and cycle fields |
| **Radix UI** | Accessible dialog, dropdown, popover, tooltip primitives |
