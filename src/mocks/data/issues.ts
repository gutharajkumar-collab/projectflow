import type { Issue } from '@/types';

const now = new Date().toISOString();

function makeIssue(overrides: Partial<Issue> & Pick<Issue, 'id' | 'identifier' | 'title' | 'statusId' | 'projectId'>): Issue {
  return {
    description: '',
    priority: 'medium',
    assigneeIds: [],
    labelIds: [],
    cycleId: null,
    startDate: null,
    dueDate: null,
    estimate: null,
    parentId: null,
    order: 0,
    customFields: {},
    relations: [],
    createdAt: '2024-03-01T08:00:00Z',
    updatedAt: now,
    createdBy: 'user-1',
    isInTriage: false,
    triageAction: null,
    snoozeUntil: null,
    ...overrides,
  };
}

// ─── PLAT issues (50) ────────────────────────────────────────────────────────
export const PLAT_ISSUES: Issue[] = [
  makeIssue({ id: 'issue-1', identifier: 'PLAT-1', title: 'Implement JWT refresh token rotation', statusId: 'st-1-5', projectId: 'proj-1', priority: 'urgent', assigneeIds: ['user-2', 'user-3'], labelIds: ['lbl-9'], cycleId: 'cycle-2', estimate: 5, startDate: '2024-02-01', dueDate: '2024-02-14', order: 1, customFields: { 'cf-1': 5, 'cf-2': 'comp-1' }, createdAt: '2024-02-01T08:00:00Z', relations: [{ id: 'rel-1', type: 'blocks', relatedIssueId: 'issue-2' }] }),
  makeIssue({ id: 'issue-2', identifier: 'PLAT-2', title: 'Rate limiting middleware for public API', statusId: 'st-1-4', projectId: 'proj-1', priority: 'high', assigneeIds: ['user-3'], labelIds: ['lbl-9', 'lbl-6'], cycleId: 'cycle-3', estimate: 8, startDate: '2024-02-15', dueDate: '2024-02-28', order: 2, customFields: { 'cf-1': 8, 'cf-2': 'comp-2' }, relations: [{ id: 'rel-2', type: 'blocked_by', relatedIssueId: 'issue-1' }] }),
  makeIssue({ id: 'issue-3', identifier: 'PLAT-3', title: 'Database connection pooling optimization', statusId: 'st-1-3', projectId: 'proj-1', priority: 'high', assigneeIds: ['user-2', 'user-3'], labelIds: ['lbl-5', 'lbl-8'], cycleId: 'cycle-3', estimate: 13, startDate: '2024-03-01', dueDate: '2024-03-14', order: 3, customFields: { 'cf-1': 13, 'cf-2': 'comp-3' } }),
  makeIssue({ id: 'issue-4', identifier: 'PLAT-4', title: 'Add Redis caching layer for user sessions', statusId: 'st-1-3', projectId: 'proj-1', priority: 'medium', assigneeIds: ['user-4'], labelIds: ['lbl-5'], cycleId: 'cycle-3', estimate: 8, startDate: '2024-03-04', dueDate: '2024-03-18', order: 4, customFields: { 'cf-1': 8, 'cf-2': 'comp-4' } }),
  makeIssue({ id: 'issue-5', identifier: 'PLAT-5', title: 'OpenTelemetry tracing integration', statusId: 'st-1-2', projectId: 'proj-1', priority: 'medium', assigneeIds: ['user-3'], labelIds: ['lbl-3'], cycleId: 'cycle-3', estimate: 5, startDate: '2024-03-11', dueDate: '2024-03-22', order: 5, customFields: { 'cf-1': 5, 'cf-2': 'comp-5' } }),
  makeIssue({ id: 'issue-6', identifier: 'PLAT-6', title: 'Migrate auth service to Postgres 16', statusId: 'st-1-1', projectId: 'proj-1', priority: 'medium', assigneeIds: [], labelIds: ['lbl-8'], startDate: '2024-04-01', dueDate: '2024-04-20', order: 6, customFields: { 'cf-1': 8, 'cf-2': 'comp-3' } }),
  makeIssue({ id: 'issue-7', identifier: 'PLAT-7', title: 'Fix memory leak in WebSocket handler', statusId: 'st-1-7', projectId: 'proj-1', priority: 'urgent', assigneeIds: ['user-2'], labelIds: ['lbl-1'], cycleId: 'cycle-3', estimate: 3, startDate: '2024-03-08', dueDate: '2024-03-12', order: 7, customFields: { 'cf-1': 3, 'cf-2': 'comp-2' } }),
  makeIssue({ id: 'issue-8', identifier: 'PLAT-8', title: 'Add structured logging to all services', statusId: 'st-1-3', projectId: 'proj-1', priority: 'low', assigneeIds: ['user-4'], labelIds: ['lbl-3'], startDate: '2024-03-18', dueDate: '2024-04-05', order: 8, customFields: { 'cf-1': 5, 'cf-2': 'comp-5' } }),
  makeIssue({ id: 'issue-9', identifier: 'PLAT-9', title: 'GraphQL subscription support', statusId: 'st-1-1', projectId: 'proj-1', priority: 'low', assigneeIds: [], labelIds: ['lbl-2', 'lbl-9'], startDate: '2024-04-07', dueDate: '2024-04-30', order: 9 }),
  makeIssue({ id: 'issue-10', identifier: 'PLAT-10', title: 'API versioning strategy implementation', statusId: 'st-1-2', projectId: 'proj-1', priority: 'high', assigneeIds: ['user-3'], labelIds: ['lbl-9'], cycleId: 'cycle-3', estimate: 8, startDate: '2024-03-25', dueDate: '2024-04-08', order: 10, customFields: { 'cf-1': 8 } }),
  makeIssue({ id: 'issue-11', identifier: 'PLAT-11', title: 'OAuth 2.0 provider integration', statusId: 'st-1-5', projectId: 'proj-1', priority: 'high', assigneeIds: ['user-2'], labelIds: ['lbl-2'], cycleId: 'cycle-1', estimate: 13, startDate: '2024-01-15', dueDate: '2024-02-10', order: 11, customFields: { 'cf-1': 13, 'cf-2': 'comp-1' }, createdAt: '2024-01-15T08:00:00Z' }),
  makeIssue({ id: 'issue-12', identifier: 'PLAT-12', title: 'Multi-tenant data isolation', statusId: 'st-1-5', projectId: 'proj-1', priority: 'urgent', assigneeIds: ['user-2', 'user-4'], labelIds: ['lbl-6'], cycleId: 'cycle-2', estimate: 13, startDate: '2024-02-05', dueDate: '2024-02-28', order: 12, customFields: { 'cf-1': 13, 'cf-2': 'comp-3' }, createdAt: '2024-02-01T08:00:00Z' }),
  makeIssue({ id: 'issue-13', identifier: 'PLAT-13', title: 'Dead letter queue for failed jobs', statusId: 'st-1-4', projectId: 'proj-1', priority: 'medium', assigneeIds: ['user-3'], labelIds: ['lbl-3'], cycleId: 'cycle-3', estimate: 5, startDate: '2024-03-20', dueDate: '2024-04-02', order: 13, customFields: { 'cf-1': 5, 'cf-2': 'comp-2' } }),
  makeIssue({ id: 'issue-14', identifier: 'PLAT-14', title: 'Automated database backup verification', statusId: 'st-1-2', projectId: 'proj-1', priority: 'medium', assigneeIds: [], labelIds: ['lbl-3'], startDate: '2024-04-01', dueDate: '2024-04-15', order: 14, customFields: { 'cf-1': 3, 'cf-2': 'comp-3' } }),
  makeIssue({ id: 'issue-15', identifier: 'PLAT-15', title: 'Health check endpoint standardization', statusId: 'st-1-5', projectId: 'proj-1', priority: 'low', assigneeIds: ['user-4'], labelIds: ['lbl-3'], cycleId: 'cycle-1', estimate: 2, startDate: '2024-01-20', dueDate: '2024-01-31', order: 15, customFields: { 'cf-1': 2, 'cf-2': 'comp-5' }, createdAt: '2024-01-20T08:00:00Z' }),
  makeIssue({ id: 'issue-16', identifier: 'PLAT-16', title: 'Kubernetes pod autoscaling rules', statusId: 'st-1-3', projectId: 'proj-1', priority: 'high', assigneeIds: ['user-3'], labelIds: ['lbl-3'], cycleId: 'cycle-3', estimate: 8, startDate: '2024-04-01', dueDate: '2024-04-14', order: 16, customFields: { 'cf-1': 8 } }),
  makeIssue({ id: 'issue-17', identifier: 'PLAT-17', title: 'Secret rotation automation', statusId: 'st-1-1', projectId: 'proj-1', priority: 'high', assigneeIds: [], labelIds: ['lbl-6'], startDate: '2024-04-10', dueDate: '2024-04-30', order: 17, customFields: { 'cf-2': 'comp-1' } }),
  makeIssue({ id: 'issue-18', identifier: 'PLAT-18', title: 'Distributed tracing across microservices', statusId: 'st-1-2', projectId: 'proj-1', priority: 'medium', assigneeIds: ['user-2'], labelIds: ['lbl-5'], startDate: '2024-03-18', dueDate: '2024-04-05', order: 18, customFields: { 'cf-1': 5, 'cf-2': 'comp-5' } }),
  makeIssue({ id: 'issue-19', identifier: 'PLAT-19', title: 'Improve CI/CD pipeline performance', statusId: 'st-1-3', projectId: 'proj-1', priority: 'low', assigneeIds: ['user-4'], labelIds: ['lbl-5', 'lbl-8'], cycleId: 'cycle-3', estimate: 5, startDate: '2024-04-01', dueDate: '2024-04-10', order: 19, customFields: { 'cf-1': 5 } }),
  makeIssue({ id: 'issue-20', identifier: 'PLAT-20', title: 'gRPC service mesh implementation', statusId: 'st-1-1', projectId: 'proj-1', priority: 'low', assigneeIds: [], labelIds: ['lbl-2'], startDate: '2024-04-15', dueDate: '2024-05-15', order: 20 }),
  // Sub-issues for PLAT-3
  makeIssue({ id: 'issue-21', identifier: 'PLAT-21', title: 'Benchmark current connection pool settings', statusId: 'st-1-5', projectId: 'proj-1', priority: 'high', assigneeIds: ['user-2'], parentId: 'issue-3', startDate: '2024-03-01', dueDate: '2024-03-05', order: 21, createdAt: '2024-02-10T08:00:00Z' }),
  makeIssue({ id: 'issue-22', identifier: 'PLAT-22', title: 'Implement PgBouncer configuration', statusId: 'st-1-3', projectId: 'proj-1', priority: 'high', assigneeIds: ['user-3'], parentId: 'issue-3', startDate: '2024-03-06', dueDate: '2024-03-10', order: 22 }),
  makeIssue({ id: 'issue-23', identifier: 'PLAT-23', title: 'Load test connection pool under stress', statusId: 'st-1-2', projectId: 'proj-1', priority: 'medium', assigneeIds: ['user-2'], parentId: 'issue-3', startDate: '2024-03-11', dueDate: '2024-03-14', order: 23 }),
  makeIssue({ id: 'issue-24', identifier: 'PLAT-24', title: 'Update ORM pool configuration docs', statusId: 'st-1-2', projectId: 'proj-1', priority: 'low', assigneeIds: [], parentId: 'issue-3', labelIds: ['lbl-4'], startDate: '2024-03-12', dueDate: '2024-03-14', order: 24 }),
];

// ─── MOB issues (40) ─────────────────────────────────────────────────────────
export const MOB_ISSUES: Issue[] = [
  makeIssue({ id: 'issue-50', identifier: 'MOB-1', title: 'Biometric authentication (Face ID / Fingerprint)', statusId: 'st-1-5', projectId: 'proj-2', priority: 'urgent', assigneeIds: ['user-3'], labelIds: ['lbl-2', 'lbl-6'], cycleId: 'cycle-4', estimate: 13, startDate: '2024-02-01', dueDate: '2024-02-28', order: 1, customFields: { 'cf-3': ['plat-3'], 'cf-4': true }, createdAt: '2024-02-01T08:00:00Z' }),
  makeIssue({ id: 'issue-51', identifier: 'MOB-2', title: 'Offline-first data synchronization', statusId: 'st-1-3', projectId: 'proj-2', priority: 'high', assigneeIds: ['user-5'], labelIds: ['lbl-2'], cycleId: 'cycle-4', estimate: 13, startDate: '2024-02-05', dueDate: '2024-03-05', order: 2, customFields: { 'cf-3': ['plat-3'], 'cf-4': true } }),
  makeIssue({ id: 'issue-52', identifier: 'MOB-3', title: 'Push notification deep linking', statusId: 'st-1-4', projectId: 'proj-2', priority: 'high', assigneeIds: ['user-3'], labelIds: ['lbl-2'], cycleId: 'cycle-4', estimate: 5, startDate: '2024-02-12', dueDate: '2024-02-23', order: 3, customFields: { 'cf-3': ['plat-3'] } }),
  makeIssue({ id: 'issue-53', identifier: 'MOB-4', title: 'In-app purchase integration (App Store + Play Store)', statusId: 'st-1-3', projectId: 'proj-2', priority: 'urgent', assigneeIds: ['user-5'], labelIds: ['lbl-2'], cycleId: 'cycle-4', estimate: 13, startDate: '2024-02-08', dueDate: '2024-03-08', order: 4, customFields: { 'cf-3': ['plat-3'] } }),
  makeIssue({ id: 'issue-54', identifier: 'MOB-5', title: 'Fix crash on iOS 17 when background refresh triggers', statusId: 'st-1-3', projectId: 'proj-2', priority: 'urgent', assigneeIds: ['user-3'], labelIds: ['lbl-1'], cycleId: 'cycle-4', estimate: 5, startDate: '2024-02-19', dueDate: '2024-02-23', order: 5, customFields: { 'cf-3': ['plat-1'] } }),
  makeIssue({ id: 'issue-55', identifier: 'MOB-6', title: 'Implement dark mode support', statusId: 'st-1-5', projectId: 'proj-2', priority: 'medium', assigneeIds: ['user-5'], labelIds: ['lbl-7'], cycleId: 'cycle-4', estimate: 8, startDate: '2024-02-15', dueDate: '2024-03-01', order: 6, customFields: { 'cf-3': ['plat-3'], 'cf-4': false }, createdAt: '2024-02-15T08:00:00Z' }),
  makeIssue({ id: 'issue-56', identifier: 'MOB-7', title: 'App performance profiling and optimization', statusId: 'st-1-3', projectId: 'proj-2', priority: 'high', assigneeIds: ['user-3', 'user-5'], labelIds: ['lbl-5'], cycleId: 'cycle-4', estimate: 8, startDate: '2024-02-26', dueDate: '2024-03-15', order: 7, customFields: { 'cf-3': ['plat-3'] } }),
  makeIssue({ id: 'issue-57', identifier: 'MOB-8', title: 'Accessibility audit and fixes (WCAG 2.1)', statusId: 'st-1-2', projectId: 'proj-2', priority: 'medium', assigneeIds: [], labelIds: ['lbl-7'], cycleId: 'cycle-5', estimate: 8, startDate: '2024-04-01', dueDate: '2024-04-20', order: 8, customFields: { 'cf-3': ['plat-3'] } }),
  makeIssue({ id: 'issue-58', identifier: 'MOB-9', title: 'Widget support for home screen', statusId: 'st-1-2', projectId: 'proj-2', priority: 'low', assigneeIds: ['user-5'], labelIds: ['lbl-2'], cycleId: 'cycle-5', estimate: 8, startDate: '2024-04-08', dueDate: '2024-04-25', order: 9, customFields: { 'cf-3': ['plat-1'] } }),
  makeIssue({ id: 'issue-59', identifier: 'MOB-10', title: 'Share sheet integration', statusId: 'st-1-1', projectId: 'proj-2', priority: 'low', assigneeIds: [], labelIds: ['lbl-3'], startDate: '2024-04-15', dueDate: '2024-04-30', order: 10, customFields: { 'cf-3': ['plat-3'] } }),
  makeIssue({ id: 'issue-60', identifier: 'MOB-11', title: 'Migrate to Jetpack Compose', statusId: 'st-1-3', projectId: 'proj-2', priority: 'high', assigneeIds: ['user-5'], labelIds: ['lbl-8'], cycleId: 'cycle-5', estimate: 13, startDate: '2024-04-01', dueDate: '2024-04-30', order: 11, customFields: { 'cf-3': ['plat-2'] } }),
  makeIssue({ id: 'issue-61', identifier: 'MOB-12', title: 'SwiftUI migration for core navigation', statusId: 'st-1-2', projectId: 'proj-2', priority: 'high', assigneeIds: ['user-3'], labelIds: ['lbl-8'], cycleId: 'cycle-5', estimate: 13, startDate: '2024-04-05', dueDate: '2024-04-28', order: 12, customFields: { 'cf-3': ['plat-1'] } }),
  makeIssue({ id: 'issue-62', identifier: 'MOB-13', title: 'App Store review response automation', statusId: 'st-1-1', projectId: 'proj-2', priority: 'low', assigneeIds: [], labelIds: ['lbl-3'], startDate: '2024-04-20', dueDate: '2024-05-10', order: 13 }),
  makeIssue({ id: 'issue-63', identifier: 'MOB-14', title: 'Crash reporting with Sentry integration', statusId: 'st-1-5', projectId: 'proj-2', priority: 'high', assigneeIds: ['user-3'], labelIds: ['lbl-3'], cycleId: 'cycle-4', estimate: 3, startDate: '2024-02-05', dueDate: '2024-02-09', order: 14, createdAt: '2024-02-05T08:00:00Z' }),
  makeIssue({ id: 'issue-64', identifier: 'MOB-15', title: 'Implement A/B testing framework', statusId: 'st-1-2', projectId: 'proj-2', priority: 'medium', assigneeIds: ['user-5'], labelIds: ['lbl-2'], cycleId: 'cycle-5', estimate: 8, startDate: '2024-04-10', dueDate: '2024-04-26', order: 15 }),
  makeIssue({ id: 'issue-65', identifier: 'MOB-16', title: 'Deeplinking and universal links setup', statusId: 'st-1-5', projectId: 'proj-2', priority: 'medium', assigneeIds: ['user-3'], labelIds: ['lbl-3'], cycleId: 'cycle-4', estimate: 3, startDate: '2024-02-10', dueDate: '2024-02-16', order: 16, createdAt: '2024-02-10T08:00:00Z' }),
  makeIssue({ id: 'issue-66', identifier: 'MOB-17', title: 'Battery usage optimization', statusId: 'st-1-1', projectId: 'proj-2', priority: 'medium', assigneeIds: [], labelIds: ['lbl-5'], startDate: '2024-04-22', dueDate: '2024-05-06', order: 17, customFields: { 'cf-3': ['plat-3'] } }),
  makeIssue({ id: 'issue-67', identifier: 'MOB-18', title: 'Fix Android back stack navigation bug', statusId: 'st-1-7', projectId: 'proj-2', priority: 'high', assigneeIds: ['user-5'], labelIds: ['lbl-1'], cycleId: 'cycle-4', estimate: 3, startDate: '2024-03-11', dueDate: '2024-03-14', order: 18, customFields: { 'cf-3': ['plat-2'] } }),
  makeIssue({ id: 'issue-68', identifier: 'MOB-19', title: 'App size reduction audit', statusId: 'st-1-2', projectId: 'proj-2', priority: 'low', assigneeIds: [], labelIds: ['lbl-5'], cycleId: 'cycle-5', estimate: 5, startDate: '2024-04-14', dueDate: '2024-04-25', order: 19 }),
  makeIssue({ id: 'issue-69', identifier: 'MOB-20', title: 'Network request retry with exponential backoff', statusId: 'st-1-4', projectId: 'proj-2', priority: 'medium', assigneeIds: ['user-3'], labelIds: ['lbl-3'], cycleId: 'cycle-4', estimate: 3, startDate: '2024-03-18', dueDate: '2024-03-22', order: 20, customFields: { 'cf-4': true } }),
];

// ─── DS issues (40) ──────────────────────────────────────────────────────────
export const DS_ISSUES: Issue[] = [
  makeIssue({ id: 'issue-100', identifier: 'DS-1', title: 'Design token system overhaul', statusId: 'st-2-4', projectId: 'proj-3', priority: 'urgent', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 13, startDate: '2024-01-02', dueDate: '2024-01-31', order: 1, customFields: { 'cf-5': 'ds-3', 'cf-6': 'https://figma.com/file/tokens' } }),
  makeIssue({ id: 'issue-101', identifier: 'DS-2', title: 'Button component variants (primary, secondary, ghost, danger)', statusId: 'st-2-5', projectId: 'proj-3', priority: 'high', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 5, startDate: '2024-01-05', dueDate: '2024-01-19', order: 2, customFields: { 'cf-5': 'ds-4' }, createdAt: '2024-01-05T08:00:00Z' }),
  makeIssue({ id: 'issue-102', identifier: 'DS-3', title: 'Form field components (Input, Select, Checkbox, Radio)', statusId: 'st-2-3', projectId: 'proj-3', priority: 'high', assigneeIds: ['user-4', 'user-2'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 8, startDate: '2024-01-15', dueDate: '2024-02-02', order: 3, customFields: { 'cf-5': 'ds-3' } }),
  makeIssue({ id: 'issue-103', identifier: 'DS-4', title: 'Modal and dialog components', statusId: 'st-2-3', projectId: 'proj-3', priority: 'high', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 5, startDate: '2024-01-22', dueDate: '2024-02-02', order: 4, customFields: { 'cf-5': 'ds-3' } }),
  makeIssue({ id: 'issue-104', identifier: 'DS-5', title: 'Data table component with sorting/filtering', statusId: 'st-2-2', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-2'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 13, startDate: '2024-02-01', dueDate: '2024-03-01', order: 5, customFields: { 'cf-5': 'ds-2' } }),
  makeIssue({ id: 'issue-105', identifier: 'DS-6', title: 'Typography scale documentation', statusId: 'st-2-5', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-4'], labelIds: ['lbl-4'], cycleId: 'cycle-6', estimate: 3, startDate: '2024-01-10', dueDate: '2024-01-18', order: 6, createdAt: '2024-01-10T08:00:00Z' }),
  makeIssue({ id: 'issue-106', identifier: 'DS-7', title: 'Color palette accessibility audit', statusId: 'st-2-5', projectId: 'proj-3', priority: 'high', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 5, startDate: '2024-01-15', dueDate: '2024-01-26', order: 7, createdAt: '2024-01-15T08:00:00Z' }),
  makeIssue({ id: 'issue-107', identifier: 'DS-8', title: 'Icon library - create 200 custom icons', statusId: 'st-2-3', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-4', 'user-6'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 13, startDate: '2024-02-05', dueDate: '2024-03-15', order: 8 }),
  makeIssue({ id: 'issue-108', identifier: 'DS-9', title: 'Toast/notification component', statusId: 'st-2-4', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-2'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 5, startDate: '2024-02-12', dueDate: '2024-02-23', order: 9 }),
  makeIssue({ id: 'issue-109', identifier: 'DS-10', title: 'Navigation sidebar component', statusId: 'st-2-3', projectId: 'proj-3', priority: 'high', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 8, startDate: '2024-01-29', dueDate: '2024-02-16', order: 10, customFields: { 'cf-5': 'ds-3' } }),
  makeIssue({ id: 'issue-110', identifier: 'DS-11', title: 'Storybook setup and CI integration', statusId: 'st-2-5', projectId: 'proj-3', priority: 'high', assigneeIds: ['user-2'], labelIds: ['lbl-4'], cycleId: 'cycle-6', estimate: 5, startDate: '2024-01-20', dueDate: '2024-02-02', order: 11, createdAt: '2024-01-20T08:00:00Z' }),
  makeIssue({ id: 'issue-111', identifier: 'DS-12', title: 'Dark mode token definitions', statusId: 'st-2-3', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 8, startDate: '2024-02-19', dueDate: '2024-03-08', order: 12 }),
  makeIssue({ id: 'issue-112', identifier: 'DS-13', title: 'Animation and motion guidelines', statusId: 'st-2-2', projectId: 'proj-3', priority: 'low', assigneeIds: ['user-6'], labelIds: ['lbl-7'], startDate: '2024-03-04', dueDate: '2024-03-22', order: 13 }),
  makeIssue({ id: 'issue-113', identifier: 'DS-14', title: 'Avatar component with fallback states', statusId: 'st-2-5', projectId: 'proj-3', priority: 'low', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 2, startDate: '2024-02-01', dueDate: '2024-02-06', order: 14, createdAt: '2024-02-01T08:00:00Z' }),
  makeIssue({ id: 'issue-114', identifier: 'DS-15', title: 'Badge and tag components', statusId: 'st-2-5', projectId: 'proj-3', priority: 'low', assigneeIds: ['user-2'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 2, startDate: '2024-02-05', dueDate: '2024-02-09', order: 15, createdAt: '2024-02-05T08:00:00Z' }),
  makeIssue({ id: 'issue-115', identifier: 'DS-16', title: 'Tooltip component with keyboard accessibility', statusId: 'st-2-4', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-4'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 3, startDate: '2024-02-26', dueDate: '2024-03-04', order: 16 }),
  makeIssue({ id: 'issue-116', identifier: 'DS-17', title: 'Date picker component', statusId: 'st-2-3', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-2'], labelIds: ['lbl-7'], estimate: 8, startDate: '2024-03-04', dueDate: '2024-03-22', order: 17, customFields: { 'cf-5': 'ds-3' } }),
  makeIssue({ id: 'issue-117', identifier: 'DS-18', title: 'Dropdown menu accessibility (ARIA)', statusId: 'st-2-3', projectId: 'proj-3', priority: 'high', assigneeIds: ['user-4'], labelIds: ['lbl-7'], estimate: 5, startDate: '2024-03-11', dueDate: '2024-03-22', order: 18 }),
  makeIssue({ id: 'issue-118', identifier: 'DS-19', title: 'Loading skeleton components', statusId: 'st-2-5', projectId: 'proj-3', priority: 'medium', assigneeIds: ['user-6'], labelIds: ['lbl-7'], cycleId: 'cycle-6', estimate: 3, startDate: '2024-02-10', dueDate: '2024-02-16', order: 19, createdAt: '2024-02-10T08:00:00Z' }),
  makeIssue({ id: 'issue-119', identifier: 'DS-20', title: 'Publish npm package v1.0', statusId: 'st-2-1', projectId: 'proj-3', priority: 'urgent', assigneeIds: [], labelIds: [], startDate: '2024-03-25', dueDate: '2024-03-31', order: 20 }),
];

// ─── Triage issues ───────────────────────────────────────────────────────────
export const TRIAGE_ISSUES: Issue[] = [
  makeIssue({ id: 'triage-1', identifier: 'TRIAGE-1', title: 'Login button not working on Safari 17', statusId: 'st-1-1', projectId: 'proj-1', priority: 'urgent', isInTriage: true, createdBy: 'user-6', assigneeIds: [], order: 0 }),
  makeIssue({ id: 'triage-2', identifier: 'TRIAGE-2', title: 'Add CSV export to reports', statusId: 'st-1-1', projectId: 'proj-1', priority: 'medium', isInTriage: true, createdBy: 'user-6', assigneeIds: [], order: 1 }),
  makeIssue({ id: 'triage-3', identifier: 'TRIAGE-3', title: 'Android app crashes when opening camera', statusId: 'st-1-1', projectId: 'proj-2', priority: 'urgent', isInTriage: true, createdBy: 'user-6', assigneeIds: [], order: 2 }),
  makeIssue({ id: 'triage-4', identifier: 'TRIAGE-4', title: 'Improve onboarding flow for new users', statusId: 'st-1-1', projectId: 'proj-2', priority: 'medium', isInTriage: true, createdBy: 'user-3', assigneeIds: [], order: 3 }),
  makeIssue({ id: 'triage-5', identifier: 'TRIAGE-5', title: 'Button hover states missing in Safari', statusId: 'st-2-1', projectId: 'proj-3', priority: 'high', isInTriage: true, createdBy: 'user-6', assigneeIds: [], order: 4 }),
];

export const ALL_ISSUES: Issue[] = [
  ...PLAT_ISSUES,
  ...MOB_ISSUES,
  ...DS_ISSUES,
  ...TRIAGE_ISSUES,
];
