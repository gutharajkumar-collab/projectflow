import type { Issue, Project, SavedView, User, Workflow } from '@/types';
import type { Label } from '@/types';
import { MOCK_USERS } from './users';
import { MOCK_WORKFLOWS } from './workflows';
import { MOCK_PROJECTS } from './projects';
import { ALL_ISSUES } from './issues';
import { MOCK_LABELS } from './labels';
import { MOCK_VIEWS } from './views';

// ─── In-memory mutable database ────────────────────────────────────────────
// All MSW handlers read/write this object — simulates a real DB.
function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export const db = {
  users: deepClone<User[]>(MOCK_USERS),
  workflows: deepClone<Workflow[]>(MOCK_WORKFLOWS),
  projects: deepClone<Project[]>(MOCK_PROJECTS),
  issues: deepClone<Issue[]>(ALL_ISSUES),
  labels: deepClone<Label[]>(MOCK_LABELS),
  views: deepClone<SavedView[]>(MOCK_VIEWS),

  reset() {
    this.users = deepClone<User[]>(MOCK_USERS);
    this.workflows = deepClone<Workflow[]>(MOCK_WORKFLOWS);
    this.projects = deepClone<Project[]>(MOCK_PROJECTS);
    this.issues = deepClone<Issue[]>(ALL_ISSUES);
    this.labels = deepClone<Label[]>(MOCK_LABELS);
    this.views = deepClone<SavedView[]>(MOCK_VIEWS);
  },
};

export { MOCK_USERS, MOCK_WORKFLOWS, MOCK_PROJECTS, ALL_ISSUES, MOCK_LABELS, MOCK_VIEWS };
