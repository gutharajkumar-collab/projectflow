# ProjectFlow — Complete Project Documentation

> A fully-featured, frontend-only project management application inspired by Linear and Jira.
> No real backend required — everything runs in the browser.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Quick Start](#2-quick-start)
3. [Project Structure](#3-project-structure)
4. [Tech Stack](#4-tech-stack)
5. [Feature Reference](#5-feature-reference)
6. [Data Models & Type System](#6-data-models--type-system)
7. [State Management](#7-state-management)
8. [Data Flow & API Layer](#8-data-flow--api-layer)
9. [Workflow Engine](#9-workflow-engine)
10. [Field System](#10-field-system)
11. [Real-Time Collaboration](#11-real-time-collaboration)
12. [Access Control](#12-access-control)
13. [Filtering Engine](#13-filtering-engine)
14. [Layouts](#14-layouts)
15. [Performance](#15-performance)
16. [Error Handling](#16-error-handling)
17. [Mock API Reference](#17-mock-api-reference)
18. [Seed Data](#18-seed-data)
19. [Dev Toolbar](#19-dev-toolbar)
20. [Testing Strategy](#20-testing-strategy)
21. [How to Extend](#21-how-to-extend)

---

## 1. Project Overview

ProjectFlow is a complex frontend demonstration application that replicates the core features of tools like Linear and Jira. It is built as a **frontend-only** app — there is no server, database, or authentication backend. All data lives in-memory and all API calls are intercepted by **MSW (Mock Service Worker)**.

### Goals

- Demonstrate production-grade frontend architecture patterns at scale
- Show how to compose TanStack Query + Zustand in a complex, multi-layout application
- Implement optimistic updates, real-time collaboration, and conflict resolution without a real server
- Cover access control, workflow state machines, composable filters, and drag-and-drop across three layouts

### What it is not

- A production application — there is no persistence across hard refreshes (except the auth store which uses `localStorage`)
- A backend architecture demonstration — all "API" logic is in MSW handlers

---

## 2. Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

App runs at **http://localhost:3000**

```bash
# Type check
npx tsc --noEmit

# Lint
npm run lint

# Production build
npm run build
```

### First steps

1. Open http://localhost:3000 — the home dashboard shows your projects
2. Click **Platform Core** to open the project
3. The default view opens in Table layout
4. Press `1` / `2` / `3` to switch layouts, `C` to create an issue, `Ctrl+K` to open the command palette
5. Use the **Dev Toolbar** (bottom-right) to simulate latency and API failures

---

## 3. Project Structure

```
projectflow/
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   └── mockServiceWorker.js          # MSW service worker (auto-generated)
│
├── src/
│   ├── main.tsx                      # App entry — starts MSW then renders React
│   ├── index.css                     # Tailwind base + custom utilities
│   │
│   ├── app/
│   │   ├── App.tsx                   # Root component
│   │   └── providers/
│   │       ├── AppProviders.tsx      # Composes all providers
│   │       ├── QueryProvider.tsx     # TanStack Query client config
│   │       └── WebSocketProvider.tsx # WebSocket subscription + cache wiring
│   │
│   ├── components/
│   │   ├── common/
│   │   │   ├── PriorityIcon.tsx      # Priority icon switcher
│   │   │   └── StatusDot.tsx        # Colored status dot
│   │   ├── layout/
│   │   │   ├── AppShell.tsx         # Root shell: sidebar + topbar + main area + home dashboard
│   │   │   ├── Sidebar.tsx          # Project list, triage link, WS status indicator
│   │   │   └── TopBar.tsx           # Search bar, New Issue, presence avatars, user switcher
│   │   └── ui/                      # Headless Radix UI wrappers
│   │       ├── avatar.tsx
│   │       ├── badge.tsx
│   │       ├── button.tsx
│   │       ├── dialog.tsx
│   │       ├── dropdown-menu.tsx
│   │       ├── input.tsx
│   │       ├── popover.tsx
│   │       ├── scroll-area.tsx
│   │       ├── switch.tsx
│   │       ├── toast.tsx
│   │       └── tooltip.tsx
│   │
│   ├── features/
│   │   ├── command-palette/
│   │   │   └── CommandPalette.tsx   # Ctrl+K palette: search, actions, layout switch
│   │   │
│   │   ├── dev/
│   │   │   └── DevToolbar.tsx       # Latency slider, failure rate, network drop
│   │   │
│   │   ├── filters/
│   │   │   └── components/
│   │   │       └── FilterBuilder.tsx # Composable AND/OR filter UI
│   │   │
│   │   ├── issues/
│   │   │   ├── components/
│   │   │   │   ├── IssueBulkActionBar.tsx  # Floating bar for bulk ops
│   │   │   │   ├── IssueCreateDialog.tsx   # New issue modal
│   │   │   │   ├── IssueDetail.tsx         # Right-side flyout panel
│   │   │   │   └── IssueRelationPanel.tsx  # Relation picker + BFS cycle check
│   │   │   ├── hooks/
│   │   │   │   └── useIssues.ts     # All issue mutations with optimistic updates
│   │   │   └── layouts/
│   │   │       ├── TableLayout/
│   │   │       │   ├── index.tsx    # TanStack Table + row DnD + column DnD + keyboard nav
│   │   │       │   ├── columns.tsx  # Column definitions for all system + custom fields
│   │   │       │   └── InlineCell.tsx # Double-click to edit any cell
│   │   │       ├── BoardLayout/
│   │   │       │   ├── index.tsx    # Kanban with group-by + workflow enforcement
│   │   │       │   ├── KanbanColumn.tsx
│   │   │       │   └── KanbanCard.tsx # Presence indicator, blocked badge, overdue badge
│   │   │       └── TimelineLayout/
│   │   │           └── index.tsx   # Gantt: date bars, left/right resize, dependency arrows
│   │   │
│   │   ├── projects/
│   │   │   ├── components/
│   │   │   │   ├── ProjectSettings.tsx   # Settings modal (workflow, fields, members tabs)
│   │   │   │   ├── WorkflowEditor.tsx    # Add/edit/delete statuses and transitions
│   │   │   │   └── CustomFieldManager.tsx # Add/edit/delete custom field definitions
│   │   │   ├── hooks/
│   │   │   │   └── useProject.ts    # useProjects, useProject, useUpdateProject
│   │   │   └── pages/
│   │   │       └── ProjectPage.tsx  # Keyboard shortcuts, layout switching, view tabs
│   │   │
│   │   ├── triage/
│   │   │   └── components/
│   │   │       └── TriageInbox.tsx  # Accept / reject / snooze incoming issues
│   │   │
│   │   └── views/
│   │       ├── components/
│   │       │   ├── ViewTabs.tsx     # Drag-reorderable tabs, unsaved indicator
│   │       │   └── ViewToolbar.tsx  # Layout switch, filter bar, quick filters, sort, group-by
│   │       └── hooks/
│   │           └── useViews.ts      # CRUD for saved views
│   │
│   ├── hooks/
│   │   ├── useDebounce.ts           # Debounce utility
│   │   ├── useKeyboard.ts           # Global keyboard shortcut registration
│   │   ├── useOptimistic.ts         # Generic optimistic update helper
│   │   └── usePermissions.ts        # canEdit / canDelete derived from auth + project role
│   │
│   ├── lib/
│   │   ├── cn.ts                    # clsx + tailwind-merge utility
│   │   ├── constants.ts             # QUERY_KEYS, PRIORITY_CONFIG, etc.
│   │   ├── filter-engine.ts         # applyFilters + applySort — pure functions
│   │   ├── permissions.ts           # can.editIssue / can.deleteIssue / etc.
│   │   └── workflow-engine.ts       # WorkflowStateMachine class
│   │
│   ├── mocks/
│   │   ├── browser.ts               # MSW browser setup
│   │   ├── config.ts                # Latency + failure rate config (shared with DevToolbar)
│   │   ├── data/
│   │   │   ├── index.ts             # In-memory db object (mutable)
│   │   │   ├── issues.ts            # 64 seeded issues across 3 projects
│   │   │   ├── labels.ts            # 10 workspace-wide labels
│   │   │   ├── projects.ts          # 3 projects with members, cycles, custom fields
│   │   │   ├── users.ts             # 6 mock users (admin + members + guest)
│   │   │   ├── views.ts             # Default views per project
│   │   │   └── workflows.ts         # 2 workflows with statuses and transitions
│   │   └── handlers/
│   │       ├── index.ts             # Combines all handlers
│   │       ├── issues.ts            # Issue CRUD, bulk ops, reorder, triage
│   │       ├── projects.ts          # Project + workflow CRUD
│   │       └── views.ts             # View CRUD
│   │
│   ├── services/
│   │   └── websocket/
│   │       └── MockWebSocketClient.ts # Presence simulation, ring buffer, auto-reconnect
│   │
│   ├── store/
│   │   ├── index.ts                 # Re-exports all stores
│   │   ├── auth.store.ts            # Current user (persisted to localStorage)
│   │   ├── selection.store.ts       # Multi-select set (shared across layouts)
│   │   ├── ui.store.ts              # Active project/view/issue, dialogs, toasts
│   │   ├── view-config.store.ts     # Per-view base vs draft config + dirty flag
│   │   └── websocket.store.ts       # WS connection status + presence map
│   │
│   └── types/
│       ├── index.ts                 # Re-exports all types
│       ├── field.types.ts           # CustomFieldDefinition, CustomFieldType, SystemFieldId
│       ├── filter.types.ts          # FilterGroup, FilterCondition, FilterOperator
│       ├── issue.types.ts           # Issue, IssuePatch, BulkIssueUpdate, IssueRelation
│       ├── project.types.ts         # Project, Cycle, ProjectMember
│       ├── user.types.ts            # User, WorkspaceRole
│       ├── view.types.ts            # SavedView, LayoutType, ColumnConfig, SortConfig
│       ├── websocket.types.ts       # WebSocketEvent union, PresenceInfo
│       └── workflow.types.ts        # Workflow, Status, StatusCategory, Transition
```

---

## 4. Tech Stack

| Technology | Version | Role |
|---|---|---|
| **React** | 19 | UI rendering |
| **TypeScript** | 6 | Type safety across the entire model |
| **Vite** | 5 | Dev server, HMR, production bundling |
| **Tailwind CSS** | 3 | Utility-first styling |
| **TanStack Query** | 5 | Server cache, background refetch, optimistic updates |
| **TanStack Table** | 8 | Headless table: sorting, resizing, selection, column API |
| **Zustand** | 5 | Client-side state (UI, selection, view config, WS) |
| **@dnd-kit** | 6/10 | Drag-and-drop: rows, columns, kanban cards, view tabs, gantt bars |
| **MSW** | 2 | Service worker API mock: intercepts all fetch calls |
| **cmdk** | 1 | Accessible command palette |
| **date-fns** | 4 | Date arithmetic for timeline and cycle fields |
| **Radix UI** | various | Accessible headless primitives (Dialog, Dropdown, Popover, Tooltip…) |
| **lucide-react** | 1 | Icon set |
| **immer** | 11 | Immutable state helpers |
| **clsx + tailwind-merge** | — | Conditional class merging |

### Why this combination

**TanStack Query + Zustand** — not a single global store. TanStack Query owns async server state and its lifecycle (stale, fetching, error). Zustand owns synchronous client state (which dialog is open, which row is selected). Mixing both into Redux-style reducers would couple network lifecycle to UI event handlers with no benefit.

**MSW** — intercepts at the service worker level, so the actual `fetch` call leaves the browser and is caught before hitting the network. This means tests and the app use the same mock layer — there is no separate "test mock" to maintain.

**@dnd-kit** — modular and composable. Row drag, column header drag, kanban card drag, and gantt bar drag each use different strategies and live in separate `DndContext` instances, preventing cross-axis interference.

---

## 5. Feature Reference

### 5.1 Home Dashboard

- Personalized greeting based on time of day and the current logged-in user
- Project cards with team avatar stack, cycle count, description
- Quick action buttons: New Issue, Search, Triage Inbox
- "What's inside" feature summary and keyboard shortcut reference
- Click any project card to open it; click **ProjectFlow** logo in the sidebar to return here

### 5.2 Projects & Navigation

- Sidebar lists all projects with colored identifier icons
- Selecting a project loads its default view instantly
- Rapid project switching is safe: each project's issues are cached under a separate query key, so switching away does not leak stale data
- Project settings panel (gear icon) with three tabs: Workflow, Custom Fields, Members

### 5.3 Triage Inbox

- Issues created with `isInTriage: true` appear here before they are accepted into a project
- Three actions per issue: **Accept** (adds to project backlog), **Reject** (marks rejected), **Snooze** (hides until a chosen date)
- Endpoint: `POST /api/triage/:issueId/action`

### 5.4 Views System

- Each project has multiple **saved views** shown as tabs
- A view stores: `layout`, `filters`, `sort`, `columns` (visibility + order), `groupBy`, `itemOrder`
- **Unsaved changes indicator** — appears when the draft config diverges from the saved base
- Tab actions: create, rename, delete, drag-reorder
- Default view for a project is auto-selected when the project loads

### 5.5 Three Layouts

| Layout | Key interactions |
|---|---|
| **Table** | Inline cell editing (double-click), column resize (drag edge), column reorder (drag header), row reorder (drag handle), keyboard nav (arrows / Tab / Enter / Escape / Space) |
| **Board (Kanban)** | Group by status / priority / assignee / single-select custom field, cross-column drag respects workflow transitions, presence indicators on cards |
| **Timeline / Gantt** | Issues plotted by startDate → dueDate, bars draggable (move) and resizable from both left edge (startDate) and right edge (dueDate), SVG dependency arrows for blocked relations |

### 5.6 Issue Detail Panel

- Flyout panel opens on right side when an issue row/card is clicked
- All system fields editable: title (contentEditable), status (workflow-governed dropdown), priority, assignee(s), labels, start date, due date, estimate, cycle
- Custom fields rendered below with appropriate editors per type
- Copy link button (clipboard) with 2-second "Copied!" feedback
- Relation picker for adding/removing typed relations
- Sub-issues list

### 5.7 Bulk Operations

Select multiple issues → floating action bar at the bottom with:
- Change Status
- Change Priority
- Assign to user
- Add Label
- Move to Cycle
- Move to another Project
- Delete (with confirmation)

All bulk operations are optimistic with rollback.

### 5.8 Command Palette

`Ctrl+K` / `Cmd+K` opens the command palette:
- Fuzzy search across all issues in the current project (by title and identifier)
- Navigate to any project
- Create new issue
- Switch layout (Table / Board / Timeline)

### 5.9 Keyboard Shortcuts

| Key | Action |
|---|---|
| `C` | Open Create Issue dialog |
| `1` | Switch to Table layout |
| `2` | Switch to Board layout |
| `3` | Switch to Timeline layout |
| `Ctrl+K` / `Cmd+K` | Open Command Palette |
| `Escape` | Close open panel / palette |
| `↑` `↓` `←` `→` | Navigate table cells |
| `Tab` / `Shift+Tab` | Move between table cells |
| `Enter` | Open issue detail / confirm edit |
| `Space` | Toggle row selection in table |

---

## 6. Data Models & Type System

All types live in `src/types/` and are re-exported from `src/types/index.ts`.

### Issue

```ts
interface Issue {
  id: string;
  identifier: string;          // e.g. "PLAT-1"
  title: string;
  description: string;
  statusId: string;
  priority: 'urgent' | 'high' | 'medium' | 'low' | 'none';
  assigneeIds: string[];
  labelIds: string[];
  cycleId: string | null;
  startDate: string | null;    // ISO date string
  dueDate: string | null;
  estimate: number | null;
  parentId: string | null;
  projectId: string;
  order: number;
  customFields: Record<string, CustomFieldValue>;
  relations: IssueRelation[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isInTriage: boolean;
  triageAction: 'accepted' | 'rejected' | 'snoozed' | null;
  snoozeUntil: string | null;
}
```

### IssuePatch

Strongly-typed partial update — only patchable fields are included:

```ts
type IssuePatch = Partial<Pick<Issue,
  | 'title' | 'description' | 'statusId' | 'projectId'
  | 'priority' | 'assigneeIds' | 'labelIds' | 'cycleId'
  | 'startDate' | 'dueDate' | 'estimate' | 'parentId'
  | 'order' | 'customFields' | 'relations'
  | 'isInTriage' | 'triageAction' | 'snoozeUntil'
>>;
```

### IssueRelation

```ts
interface IssueRelation {
  id: string;
  type: 'blocks' | 'blocked_by' | 'duplicate_of' | 'duplicated_by' | 'parent' | 'child';
  relatedIssueId: string;
}
```

### Workflow

```ts
interface Workflow {
  id: string;
  statuses: Status[];
  transitions: Transition[];
}

interface Status {
  id: string;
  name: string;
  color: string;
  category: 'backlog' | 'unstarted' | 'started' | 'completed' | 'cancelled';
  order: number;
}

interface Transition {
  fromId: string;
  toId: string;
}
```

### SavedView

```ts
interface SavedView {
  id: string;
  name: string;
  projectId: string;
  layout: 'table' | 'board' | 'timeline';
  filters: FilterGroup;
  sort: SortConfig[];
  columns: ColumnConfig[];
  groupBy: string | null;
  itemOrder: string[];
  access: 'personal' | 'shared';
  creatorId: string;
}
```

### CustomFieldDefinition

```ts
interface CustomFieldDefinition {
  id: string;
  name: string;
  type: 'text' | 'number' | 'single_select' | 'multi_select' | 'date' | 'checkbox' | 'url';
  projectId: string;
  options?: SelectOption[];     // for single_select / multi_select
  min?: number;                 // for number
  max?: number;
  required?: boolean;
}
```

---

## 7. State Management

### Overview — Five Layers

```
┌─────────────────────────────────────────────────────────┐
│                   TanStack Query                        │
│   Issues, Projects, Workflows, Views (server cache)     │
└─────────────────────────────────────────────────────────┘
┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐
│  ui.store    │ │selection.store│ │  view-config.store   │
│  active IDs  │ │  checked IDs │ │  base vs draft + dirty│
│  dialogs     │ │  (shared)    │ │  per viewId           │
│  toasts      │ │              │ │                       │
└──────────────┘ └──────────────┘ └──────────────────────┘
┌──────────────┐ ┌──────────────┐
│  auth.store  │ │websocket.store│
│  currentUser │ │  status      │
│  (persisted) │ │  presence map│
└──────────────┘ └──────────────┘
```

### `ui.store` — `src/store/ui.store.ts`

Controls app-level navigation and overlays.

| State | Type | Description |
|---|---|---|
| `selectedProjectId` | `string \| null` | Currently open project (`__triage__` for inbox, `null` for home) |
| `activeViewId` | `string \| null` | Currently selected view tab |
| `activeIssueId` | `string \| null` | Issue whose flyout is open |
| `createIssueDialogOpen` | `boolean` | |
| `projectSettingsOpen` | `boolean` | |
| `commandPaletteOpen` | `boolean` | |
| `layoutOverride` | `LayoutType \| null` | Layout chosen via keyboard (overrides view's saved layout) |
| `toasts` | `Toast[]` | Auto-dismissed notification queue |

Key actions: `selectProject(null)` → navigates to home dashboard.

### `view-config.store` — `src/store/view-config.store.ts`

Tracks the live (possibly unsaved) configuration for each open view.

```
configs: {
  [viewId]: {
    base: SavedView,    // last server-confirmed state
    draft: SavedView,   // local in-flight edits
    isDirty: boolean,   // JSON.stringify(draft) !== JSON.stringify(base)
  }
}
```

Every setter (`setLayout`, `setFilters`, `setSort`, `setColumns`, `setGroupBy`, `setItemOrder`) writes to `draft` only. `isDirty` is recomputed on every set. Saving the view calls `markSaved(viewId, saved)` which collapses draft back to base. `discardChanges(viewId)` resets draft to base.

### `selection.store` — `src/store/selection.store.ts`

Holds a `Set<string>` of selected issue IDs. Shared across Table, Board, and Timeline — selection survives layout switches. The bulk action bar reads from this store.

### `auth.store` — `src/store/auth.store.ts`

Persisted to `localStorage` via Zustand's `persist` middleware. Stores `currentUserId` and the full `currentUser` object. The **user switcher** in the TopBar calls `switchUser(userId)` to demo different permission levels.

### `websocket.store` — `src/store/websocket.store.ts`

```ts
{
  status: 'connected' | 'connecting' | 'disconnected',
  presence: Record<userId, PresenceInfo>,
  // PresenceInfo = { userId, editingIssueId: string | null, lastSeen: string }
}
```

Updated by `WebSocketProvider` when presence events arrive.

---

## 8. Data Flow & API Layer

### Read Path

```
Component
  → useIssues(projectId) / useIssue(issueId)
  → TanStack Query checks cache by key
  → Cache miss: fetch('/api/projects/:id/issues')
  → MSW service worker intercepts
  → Handler reads from in-memory db, adds latency, returns JSON
  → TanStack Query stores result, marks fresh
  → Component re-renders with data
```

**Dual cache keys** — the list cache and the single-issue cache are separate:

| Key | Shape | Used by |
|---|---|---|
| `['issues', projectId]` | `Issue[]` | Table, Board, Timeline layouts |
| `['issue', issueId]` | `Issue` | IssueDetail flyout |

Both must be updated on every mutation (see Write Path).

### Write Path — Optimistic Updates

All mutations use TanStack Query's three-phase lifecycle:

```
1. onMutate   → snapshot cache → apply patch optimistically → return context
2. API call   → runs in background while UI already shows the change
3. onError    → restore snapshot → show error toast
   onSettled  → invalidate both cache keys → background refetch
```

Example — `useUpdateIssue`:

```ts
onMutate: async ({ issueId, patch }) => {
  // 1. Prevent stale refetch overwriting optimistic state
  await qc.cancelQueries({ queryKey: QUERY_KEYS.issues(projectId) });
  await qc.cancelQueries({ queryKey: QUERY_KEYS.issue(issueId) });

  // 2. Snapshot both caches
  const listSnapshot = qc.getQueryData<Issue[]>(QUERY_KEYS.issues(projectId));
  const issueSnapshot = qc.getQueryData<Issue>(QUERY_KEYS.issue(issueId));

  // 3. Apply optimistically to BOTH caches
  const now = new Date().toISOString();
  qc.setQueryData<Issue[]>(QUERY_KEYS.issues(projectId), old =>
    old?.map(i => i.id === issueId ? { ...i, ...patch, updatedAt: now } : i)
  );
  qc.setQueryData<Issue>(QUERY_KEYS.issue(issueId), old =>
    old ? { ...old, ...patch, updatedAt: now } : old
  );

  return { listSnapshot, issueSnapshot }; // passed to onError as context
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
```

The `updatedAt: now` timestamp on the optimistic update is what prevents incoming WebSocket events from overwriting it (see §11).

### In-Memory Database

All MSW handlers read from and write to `db` — a mutable object in `src/mocks/data/index.ts`:

```ts
export const db = {
  issues:    [...PLAT_ISSUES, ...MOB_ISSUES, ...DS_ISSUES, ...TRIAGE_ISSUES],
  projects:  [...MOCK_PROJECTS],
  workflows: [...MOCK_WORKFLOWS],
  views:     [...MOCK_VIEWS],
};
```

Mutations update `db` in place so subsequent reads see the change.

---

## 9. Workflow Engine

### `WorkflowStateMachine` — `src/lib/workflow-engine.ts`

Wraps a `Workflow` object and builds two O(1) lookup structures at construction time:

```ts
class WorkflowStateMachine {
  private statusMap:     Map<string, Status>           // statusId → Status
  private transitionMap: Map<string, Set<string>>      // fromId → Set<toId>
}
```

**Public API:**

| Method | Returns | Used by |
|---|---|---|
| `canTransition(fromId, toId)` | `boolean` | Kanban drag validation; status dropdown |
| `getAllowedTransitions(fromId)` | `Status[]` | "Change status" dropdown in detail panel |
| `getStatus(statusId)` | `Status \| undefined` | Resolving status name/color |
| `getStatusesByCategory(cat)` | `Status[]` | Kanban column header grouping |
| `getAllStatuses()` | `Status[]` | Workflow editor listing |
| `isTerminal(statusId)` | `boolean` | Preventing drag of completed/cancelled cards |

### Enforcement Points

| Location | How enforced |
|---|---|
| Kanban drag-and-drop | `canTransition` called in `onDragEnd`; if `false`, mutation is skipped and card snaps back |
| Status dropdown (table inline edit) | Only statuses from `getAllowedTransitions` are rendered |
| Status dropdown (issue detail panel) | Same — `getAllowedTransitions` drives the list |
| Bulk status change | Applied without transition check (admin override behavior, consistent with Linear) |

### Workflow Settings Panel

`WorkflowEditor` (`src/features/projects/components/WorkflowEditor.tsx`) allows:
- Add a new status (choose name, color, category)
- Edit status name / color
- Delete a status — issues assigned to a deleted status are moved to the first Backlog status

---

## 10. Field System

### System Fields

Hardcoded into the `Issue` interface. 13 system fields:

| Field | Type | Inline editable |
|---|---|---|
| `title` | Text | Yes (contentEditable) |
| `status` | Single-select (workflow) | Yes |
| `assignees` | Multi-select (users) | Yes |
| `priority` | Single-select enum | Yes |
| `labels` | Multi-select | Yes |
| `cycle` | Single-select | Yes |
| `startDate` | Date | Yes |
| `dueDate` | Date | Yes |
| `estimate` | Number | Yes |
| `identifier` | Text | Read-only |
| `createdAt` | DateTime | Read-only |
| `updatedAt` | DateTime | Read-only |
| `parentId` | Reference | Via relation panel |

### Custom Fields

Defined per-project as `CustomFieldDefinition[]` on the `Project` object. Values stored in `issue.customFields: Record<fieldId, CustomFieldValue>`.

**Supported types:**

| Type | Editor |
|---|---|
| `text` | `<input type="text">` |
| `number` | `<input type="number">` with optional min/max |
| `single_select` | Dropdown with colored option chips |
| `multi_select` | Multi-dropdown with colored chips |
| `date` | `<input type="date">` |
| `checkbox` | Toggle switch |
| `url` | Text input, rendered as hyperlink when read |

**Where custom fields appear:**
1. **Table columns** — `buildColumns()` in `columns.tsx` iterates `project.customFields` and appends column definitions with the appropriate cell renderer and inline editor
2. **Issue detail panel** — `CustomFieldEditor` in `IssueDetail.tsx` switches on `field.type`
3. **Kanban group-by** — `single_select` fields appear in the group-by dropdown (their `options` array forms the column list)
4. **Filters** — custom fields are available as filter conditions with type-appropriate operators

**Custom field management:**
`CustomFieldManager` (`src/features/projects/components/CustomFieldManager.tsx`) handles create / edit / delete. Deleting a field that is in use as a kanban group-by gracefully falls back to "status" grouping.

---

## 11. Real-Time Collaboration

### `MockWebSocketClient` — `src/services/websocket/MockWebSocketClient.ts`

A singleton class that simulates a WebSocket connection with:

**Event simulation** — a `setInterval` fires every 8–12 seconds and emits one of:
- `presence:editing` — a remote user starts editing a random issue
- `issue:updated` — that user makes a field change (priority / assignees / labels)
- `presence:join` / `presence:leave` — a user goes online or offline

**Ring buffer** — all emitted events are stored in `eventLog` (max 300 entries) with epoch timestamps. Used for delta sync on reconnect.

**Auto-reconnect with exponential backoff:**

```
Attempt 1: wait 1s  → reconnect
Attempt 2: wait 2s  → reconnect
Attempt 3: wait 4s  → reconnect
Attempt 4: wait 8s  → reconnect
Attempt 5: wait 16s → reconnect
After 5 failed attempts: status → 'disconnected'
```

**Delta sync on reconnect:**
```ts
const missedEvents = eventLog.filter(e => e.ts > lastDisconnectAt);
missedEvents.forEach(event => deliverToHandlers(event));
```
Only the delta is replayed, not a full query invalidation.

### `WebSocketProvider` — `src/app/providers/WebSocketProvider.tsx`

Subscribes to `MockWebSocketClient` events and routes them:

| Event type | Action |
|---|---|
| `presence:join` | `upsertPresence(userId, { editingIssueId: null })` |
| `presence:leave` | `removePresence(userId)` |
| `presence:editing` | `upsertPresence(userId, { editingIssueId })` |
| `issue:updated` | Apply patch to list cache + single-issue cache **if** `event.timestamp > issue.updatedAt` |

### Conflict Resolution

**Strategy: Last-write-wins by ISO timestamp**

```ts
const remoteTs = new Date(event.timestamp).getTime();
const localTs  = new Date(issue.updatedAt).getTime();
if (remoteTs > localTs) {
  // apply remote patch
}
```

When a local mutation fires, `onMutate` sets `updatedAt = new Date().toISOString()` on the optimistic update. Any WebSocket event that predates this timestamp is ignored, so in-flight optimistic updates are never overwritten by stale remote events.

**Simultaneous edits to the same field:** the later write wins. Consistent with Linear's reconciliation model.

### Presence Indicators

- **Table layout** — a blue pulsing dot appears in the title cell of any issue being edited by a remote user (from `websocket.store.presence`)
- **Kanban cards** — blue card border + pulsing dot + editor avatar(s) + "editing" label when a remote user is actively editing that issue

---

## 12. Access Control

### Role Hierarchy

**Workspace roles** (on `User.role`):

| Role | Capabilities |
|---|---|
| `admin` | Full access to everything |
| `member` | Create/edit issues in member projects; create personal views |
| `guest` | Read-only in invited projects |

**Project roles** (on `ProjectMember.role`):

| Role | Capabilities |
|---|---|
| `admin` | Manage workflow, custom fields, members |
| `member` | Create and edit issues; create personal views |

**View access:**

| Access | Who can edit |
|---|---|
| `personal` | Creator only |
| `shared` | Creator or project admin |

### Permission Functions — `src/lib/permissions.ts`

```ts
const can = {
  editIssue(ctx):          boolean  // workspace admin OR project member/admin
  createIssue(ctx):        boolean  // same as editIssue
  deleteIssue(ctx):        boolean  // workspace admin OR project admin
  manageWorkflow(ctx):     boolean  // workspace admin OR project admin
  manageCustomFields(ctx): boolean  // same as manageWorkflow
  manageProjectMembers(ctx): boolean
  editView(ctx):           boolean  // creator OR project admin
  deleteView(ctx):         boolean  // same as editView
  createView(ctx):         boolean  // any project member (not guest)
}
```

### "Hidden, Not Disabled"

Write affordances are **removed from the DOM** for unauthorized users, not rendered with `disabled`:

```tsx
// In ProjectPage.tsx
{canEdit && (
  <Button onClick={openCreateIssueDialog}>New Issue</Button>
)}
```

This prevents screen-reader enumeration of inaccessible actions and eliminates client-side bypass. The `usePermissions()` hook derives `canEdit` / `canDelete` from `useAuthStore` + the current project's member list.

### Demo: switching users

The TopBar user-switcher dropdown lets you switch between the 6 mock users to observe permission changes live:

| User | Role | Visible change |
|---|---|---|
| Alex Chen | `admin` | All affordances visible |
| Priya Sharma | `member` | Cannot delete issues |
| Lena Mueller | `guest` | No create/edit buttons |

---

## 13. Filtering Engine

### Filter Data Model — `src/types/filter.types.ts`

Filters are stored as a recursive tree:

```ts
type FilterNode = FilterCondition | FilterGroup;

interface FilterGroup {
  kind: 'group';
  operator: 'AND' | 'OR';
  conditions: FilterNode[];   // can nest FilterGroups for complex logic
}

interface FilterCondition {
  kind: 'condition';
  field: string;              // SystemFieldId or custom field id
  operator: FilterOperator;
  value: unknown;
}
```

### Supported Operators

`eq` | `neq` | `in` | `nin` | `contains` | `not_contains` | `gt` | `gte` | `lt` | `lte` | `is_empty` | `is_not_empty` | `before` | `after`

### Evaluation — `src/lib/filter-engine.ts`

`applyFilters(issues, filterGroup)` is a pure function — no side effects, no React dependencies. Recursively evaluates `FilterGroup` trees:

- `AND` groups: every condition must pass
- `OR` groups: at least one condition must pass
- Nesting: a `FilterGroup` can contain other `FilterGroup` nodes

`getFieldValue(issue, fieldId)` maps field IDs to issue properties. Custom field IDs fall through to `issue.customFields[fieldId]`.

### Sort — `applySort(issues, sort[])`

Multi-key sort. Null values sort to the end. String values use `localeCompare`. Supports `asc` / `desc` per key.

### FilterBuilder UI — `src/features/filters/components/FilterBuilder.tsx`

Visual condition builder. Supports:
- Add / remove conditions
- Toggle AND / OR (per group)
- Field-type-aware value editors (date picker, user multi-select, priority dropdown, etc.)
- Real-time filter application — the filtered list updates as conditions change

### Quick Filters (ViewToolbar)

| Chip | Filter applied |
|---|---|
| My Issues | `assignees in [currentUser.id]` |
| No Assignee | `assignees is_empty` |
| Due This Week | `dueDate before <sunday>` AND `dueDate after <monday>` |
| High Priority | `priority in [urgent, high]` |

---

## 14. Layouts

### Table Layout — `src/features/issues/layouts/TableLayout/`

Built on **TanStack Table v8** (headless). Key behaviors:

- **Column definitions** — `buildColumns(project, workflow, ...)` in `columns.tsx` returns the full column array including system fields and custom fields
- **Column resize** — `columnResizeMode: 'onChange'`; resize handle `onMouseDown` fires a document-level `mousemove` listener for smooth tracking with no React re-renders during drag (resize state in `useRef`)
- **Column reorder** — headers wrapped in `@dnd-kit SortableContext` with `horizontalListSortingStrategy`; drag end calls `setColumns(viewId, updatedCols)` to persist order to `view-config.store`
- **Row reorder** — rows wrapped in `@dnd-kit SortableContext` with `verticalListSortingStrategy`; `useReorderIssues` mutation is called on drag end
- **Inline editing** — `InlineCell.tsx` wraps each editable cell; double-click enters edit mode; `Enter` saves, `Escape` cancels; the appropriate editor component is determined by the column's `meta.fieldType`
- **Keyboard nav** — `focusedCell: { rowIdx, colIdx }` state drives a `useEffect` that scrolls the focused cell into view; `onKeyDown` handles all arrow keys, Tab, Enter, Space, Escape

### Board (Kanban) Layout — `src/features/issues/layouts/BoardLayout/`

- **Group-by** — supported values: `'status'`, `'priority'`, `'assignee'`, or any `single_select` custom field. Each unique value becomes a column.
- **Columns** — `KanbanColumn` wraps a `@dnd-kit SortableContext` (vertical) for card ordering within the column
- **Cross-column drag** — `DndContext.onDragEnd` checks source vs destination column. If different, calls `buildFieldPatch(groupBy, toColumnId, wfMachine)` which:
  - For `groupBy === 'status'`: calls `wfMachine.canTransition()` — snaps back if false
  - For other group-by values: directly patches the field
- **Card** — shows labels, title, identifier, priority icon, blocked indicator (AlertTriangle), overdue indicator (Calendar), estimate, assignee avatars, and presence overlay (blue ring + pulsing dot + editing user avatar)

### Timeline / Gantt Layout — `src/features/issues/layouts/TimelineLayout/`

- **Axis** — week columns spanning the date range of all visible issues plus 4-week padding on each side
- **Bar positioning** — `barLeft = (startDate - rangeStart) / dayWidth`, `barWidth = (dueDate - startDate) / dayWidth`
- **Bar move** — `onMouseDown` with `mode: 'move'`; `mousemove` shifts both `startDate` and `dueDate` by the same delta
- **Right resize** — `onMouseDown` with `mode: 'resize-end'`; `mousemove` updates `dueDate` only, clamped to `startDate + 1 day`
- **Left resize** — `onMouseDown` with `mode: 'resize-start'`; `mousemove` updates `startDate` only, clamped to `dueDate - 1 day`
- **Dependency arrows** — SVG `<polyline>` elements connecting bars of issues in `blocks` relations; rendered in a separate SVG overlay layer

---

## 15. Performance

### TanStack Query Configuration

```ts
{
  staleTime: 30_000,      // 30s — prevents redundant refetches on view switch
  gcTime: 5 * 60_000,     // 5 min — how long inactive cache entries live
  retry: 1,               // one retry on network error
  refetchOnWindowFocus: false,
}
```

Query keys are centralized in `QUERY_KEYS` (in `src/lib/constants.ts`) to guarantee consistent shapes across hooks.

### No Virtualization (by design)

The demo dataset is 64 issues across 3 projects. TanStack Table renders all rows without virtualization. The upgrade path if row count grows:

```
@tanstack/react-virtual wrapping <tbody>
DnD overlay kept outside the virtualized window
```

Non-breaking addition since TanStack Table is headless.

### Column Resize — No React re-renders during drag

```
onMouseMove → requestAnimationFrame → patch DOM <col> width directly
onMouseUp   → write final width to Zustand store (one re-render)
```

Resize state lives in `useRef`, never in `useState`, so dragging a column edge does not trigger React reconciliation.

### Separate DnD Contexts

Row drag and column header drag live in separate `DndContext` instances:

- Outer context: row vertical sort
- Inner context (thead only): column horizontal sort

Separate contexts prevent `@dnd-kit`'s collision detection from confusing vertical card drag with horizontal header drag.

### In-Memory Filter Evaluation

`applyFilters` is synchronous and runs on the TanStack Query cache result. For the current dataset, this is imperceptible. Upgrade path: move to a `useMemo` with a Web Worker for datasets > 5000 issues.

---

## 16. Error Handling

### API Failures

Every mutation has `onError` which:
1. Restores both cache snapshots (synchronous rollback)
2. Calls `addToast({ type: 'error', ... })` to show the error banner

The user sees their change appear instantly, and if the API fails, it visually reverts with a toast explaining what happened.

### Workflow Transition Violations

If a Kanban card is dragged to an invalid status column:
- `canTransition` returns `false`
- `buildFieldPatch` returns `null`
- `onDragEnd` skips the mutation
- `@dnd-kit` snaps the card back to its original position
- No toast — the snap itself is the feedback

### WebSocket Conflict Resolution

Remote `issue:updated` events are applied only when `event.timestamp > issue.updatedAt`. This prevents:
- A stale remote event from overwriting a fresh optimistic update
- A slow network path delivering an old event after a newer local edit

### Circular Dependency Detection (Issue Relations)

Before adding a `blocks` relation from A → B, the `IssueRelationPanel` runs a BFS from B through the existing `blocks` graph. If A is reachable from B, the new edge would close a cycle. The mutation is rejected and an inline error is shown.

### Stale Data on Project Switch

Each project's issues are cached under `['issues', projectId]`. Switching projects changes the `projectId` prop, which changes the query key, which immediately renders the cached data for the new project (or a loading skeleton if not yet cached). The previous project's data remains in the cache for 5 minutes — it never appears in the new project's view.

### Deleted Status Edge Case

If a workflow status is deleted and issues are assigned to it, the MSW handler for `PATCH /api/workflows/:id` reassigns those issues to the first status in the `backlog` category before removing the status.

---

## 17. Mock API Reference

All routes are handled by MSW. Handlers live in `src/mocks/handlers/`.

### Issues

| Method | URL | Description |
|---|---|---|
| `GET` | `/api/projects/:id/issues` | List issues (`?includeSubIssues=true`) |
| `POST` | `/api/projects/:id/issues` | Create issue |
| `POST` | `/api/projects/:id/issues/reorder` | Reorder issues (persists `order` field) |
| `GET` | `/api/issues/:id` | Get single issue |
| `PATCH` | `/api/issues/:id` | Update issue fields |
| `DELETE` | `/api/issues/:id` | Delete issue |
| `POST` | `/api/issues/bulk` | Bulk update (status / priority / assignee / move to project) |
| `DELETE` | `/api/issues/bulk` | Bulk delete |

### Projects & Workflows

| Method | URL | Description |
|---|---|---|
| `GET` | `/api/projects` | List all projects |
| `GET` | `/api/projects/:id` | Get project |
| `PATCH` | `/api/projects/:id` | Update project (members, custom fields) |
| `GET` | `/api/workflows/:id` | Get workflow |
| `PATCH` | `/api/workflows/:id` | Update statuses and transitions |

### Views

| Method | URL | Description |
|---|---|---|
| `GET` | `/api/views/:projectId` | List views for project |
| `POST` | `/api/views/:projectId` | Create view |
| `PATCH` | `/api/views/:id` | Update view config |
| `DELETE` | `/api/views/:id` | Delete view |

### Triage

| Method | URL | Description |
|---|---|---|
| `GET` | `/api/triage` | List pending triage issues (`isInTriage && triageAction === null`) |
| `POST` | `/api/triage/:id/action` | Accept / reject / snooze |

### Simulated Behavior

Every handler passes through the `mockDelay()` + `mockFailure()` helpers from `src/mocks/config.ts`. The **Dev Toolbar** controls:

| Control | Effect |
|---|---|
| Latency slider (0–3000 ms) | Added to every response |
| Failure rate (0–100%) | Random chance of returning HTTP 500 |
| "Simulate failures" toggle | Quick-sets failure rate to 30% |
| "Network drop" button | Calls `wsClient.simulateNetworkDrop()` — triggers auto-reconnect |

---

## 18. Seed Data

| Project | Identifier | Issues | Workflow | Members |
|---|---|---|---|---|
| Platform Core | PLAT | 24 | 7-status (wf-1) | 4 |
| Mobile App | MOB | 20 | 7-status (wf-1) | 3 |
| Design System | DS | 20 | 5-status (wf-2) | 4 |
| Triage | — | 4 | — | — |

**Users:**

| Name | Role | Color |
|---|---|---|
| Alex Chen | admin | Blue |
| Priya Sharma | member | Green |
| Marcus Johnson | member | Amber |
| Sofia Rodriguez | member | Pink |
| James Park | member | Violet |
| Lena Mueller | guest | Red |

**Labels:** Bug, Feature, Enhancement, Documentation, Performance, Security, Testing, Refactor, Design, API (10 total, workspace-wide)

**Cycles per project:** PLAT has 3 sprints, MOB has 2 release cycles, DS has 1 quarterly cycle.

---

## 19. Dev Toolbar

The `DevToolbar` component (`src/features/dev/DevToolbar.tsx`) is pinned bottom-right in development. It shares state with MSW handlers via `src/mocks/config.ts`.

| Control | What it does |
|---|---|
| **Latency slider** | 0–3000 ms added to every mock API response |
| **Failure rate slider** | 0–100% probability that any call returns HTTP 500 |
| **Simulate failures toggle** | Quick-set failure rate to 30% to see error toasts and rollbacks |
| **Network drop button** | Triggers `wsClient.simulateNetworkDrop()` — disconnects the mock WebSocket and watches auto-reconnect with exponential backoff + delta sync |

When a failure occurs, the optimistic update is rolled back and an error toast appears.

---

## 20. Testing Strategy

### Pyramid

```
                 E2E (Playwright)
                ─────────────────────
             Integration (Vitest + MSW)
           ──────────────────────────────────
         Unit (Vitest — pure functions only)
```

### Unit Tests

**Target:** Pure functions and classes with zero React or DOM dependencies.

| File | What to test |
|---|---|
| `src/lib/workflow-engine.ts` | `canTransition` for valid/invalid pairs; `getAllowedTransitions` ordering; `isTerminal` for completed/cancelled categories; empty workflow edge case |
| `src/lib/filter-engine.ts` | Each `FilterOperator` path; AND vs OR evaluation; nested groups; null field values; `applySort` with multi-key and null handling |
| `src/lib/permissions.ts` | Every `can.*` function for each workspace role × project role combination |
| `src/services/websocket/MockWebSocketClient.ts` | Ring buffer capping at 300; delta replay only delivers events after `lastDisconnectAt`; exponential backoff delay sequence; `MAX_RECONNECT_ATTEMPTS` limit |

Run: `npx vitest run --reporter=verbose`

### Integration Tests

**Target:** React hooks + components wired to MSW. Use real handlers from `src/mocks/handlers`.

Recommended setup:
```ts
import { setupServer } from 'msw/node';
import { handlers } from '@/mocks/handlers';
const server = setupServer(...handlers);
```

| What to test |
|---|
| `useUpdateIssue` — optimistic patch applies to both list and single-issue caches; error triggers rollback and toast; `onSettled` invalidates |
| `useBulkUpdateIssues` — changes appear immediately; 500 triggers rollback |
| `FilterBuilder` — state changes produce correctly filtered issue list |
| Kanban drag to invalid status — `canTransition` returns false → no mutation fired |
| View config dirty flag — changing layout marks dirty; discarding restores base |
| `useDeleteView` — if active view deleted, another view is auto-selected |

**Do not mock fetch** — use MSW at the server level. Mock/real divergence has historically caused tests to pass while production broke.

### End-to-End Tests (Playwright)

**Target:** Critical user journeys in a real browser.

| Journey |
|---|
| Create issue → verify appears in Table, Board, Timeline |
| Drag Kanban card to valid status → card moves; drag to invalid → card snaps back |
| Resize Timeline bar from left edge (startDate changes) and right edge (dueDate changes) |
| Bulk-select 3 issues → change status → verify count badge clears and status updates |
| `Ctrl+K` → search "JWT" → select issue → detail flyout opens with correct title |
| Switch to guest user → verify create/edit buttons absent; read-only list loads |
| Click "Network drop" in DevToolbar → wait → reconnect banner shows → events replay |

---

## 21. How to Extend

### Add a new system field

1. Add the field to `Issue` in `src/types/issue.types.ts`
2. Add it to `IssuePatch` (if it should be updatable)
3. Add the column definition in `buildColumns()` in `src/features/issues/layouts/TableLayout/columns.tsx`
4. Add the editor widget in `IssueDetail.tsx`
5. Add `getFieldValue` case in `src/lib/filter-engine.ts` (to make it filterable)
6. Update the MSW handlers in `src/mocks/handlers/issues.ts` to persist it
7. Add seed data in `src/mocks/data/issues.ts`

### Add a new custom field type

1. Add the type string to `CustomFieldType` in `src/types/field.types.ts`
2. Add a cell renderer in `buildColumns()` (columns.tsx) under the custom field switch
3. Add an editor in the `CustomFieldEditor` switch block in `IssueDetail.tsx`
4. Add the operator list in `FilterBuilder.tsx`'s operator map

### Add a new layout

1. Create `src/features/issues/layouts/MyLayout/index.tsx`
2. Add `'mylayout'` to the `LayoutType` union in `src/types/view.types.ts`
3. Add the layout case in `ProjectPage.tsx`'s layout switcher
4. Add the button to `ViewToolbar.tsx`
5. Add the keyboard shortcut in `ProjectPage.tsx`'s `useKeyboard` call
6. Register the command in `CommandPalette.tsx`

### Add a new bulk action

1. Add the button to `IssueBulkActionBar.tsx`
2. If it needs a new mutation, add it to `src/features/issues/hooks/useIssues.ts` following the optimistic update pattern
3. If it needs a new API endpoint, add the MSW handler to `src/mocks/handlers/issues.ts` and update the `db` mutation

### Add a new project setting

1. Add the data shape to `Project` in `src/types/project.types.ts`
2. Add the UI in `ProjectSettings.tsx` under the appropriate tab
3. Add the mutation to `src/features/projects/hooks/useProject.ts`
4. Handle it in the MSW `PATCH /api/projects/:id` handler
5. Add seed data in `src/mocks/data/projects.ts`
