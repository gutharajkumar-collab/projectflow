import { useState, useMemo, useCallback } from 'react';
import { Plus, Link2, Trash2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import type { Issue, IssueRelation, IssueRelationType } from '@/types';

const RELATION_LABELS: Record<IssueRelationType, string> = {
  blocks: 'Blocks',
  blocked_by: 'Blocked by',
  duplicate_of: 'Duplicate of',
  duplicated_by: 'Duplicated by',
  parent: 'Parent',
  child: 'Child',
};

const ADDABLE_RELATIONS: IssueRelationType[] = [
  'blocks', 'blocked_by', 'duplicate_of', 'parent', 'child',
];

const RELATION_COLORS: Record<IssueRelationType, string> = {
  blocks: '#ef4444',
  blocked_by: '#f97316',
  duplicate_of: '#8b5cf6',
  duplicated_by: '#8b5cf6',
  parent: '#3b82f6',
  child: '#06b6d4',
};

interface IssueRelationPanelProps {
  issue: Issue;
  allIssues: Issue[];
  onAdd: (relation: Omit<IssueRelation, 'id'>) => void;
  onRemove: (relationId: string) => void;
}

/** BFS-based cycle detection for blocks/blocked_by chains */
function wouldCreateCycle(
  fromId: string,
  toId: string,
  type: IssueRelationType,
  allIssues: Issue[],
): boolean {
  // Only check block-chain cycles
  if (type !== 'blocks' && type !== 'blocked_by') return false;
  if (fromId === toId) return true;

  // Build adjacency: "blocks" edges
  const blocksMap = new Map<string, string[]>();
  for (const issue of allIssues) {
    for (const rel of issue.relations) {
      if (rel.type === 'blocks') {
        const list = blocksMap.get(issue.id) ?? [];
        list.push(rel.relatedIssueId);
        blocksMap.set(issue.id, list);
      }
    }
  }

  // Simulate adding the new edge
  const effectiveFrom = type === 'blocked_by' ? toId : fromId;
  const effectiveTo = type === 'blocked_by' ? fromId : toId;
  const list = blocksMap.get(effectiveFrom) ?? [];
  if (!list.includes(effectiveTo)) {
    blocksMap.set(effectiveFrom, [...list, effectiveTo]);
  }

  // BFS from effectiveTo — if we reach effectiveFrom, cycle
  const visited = new Set<string>();
  const queue = [effectiveTo];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === effectiveFrom) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const next of blocksMap.get(current) ?? []) {
      queue.push(next);
    }
  }
  return false;
}

export function IssueRelationPanel({ issue, allIssues, onAdd, onRemove }: IssueRelationPanelProps) {
  const [adding, setAdding] = useState(false);
  const [relType, setRelType] = useState<IssueRelationType>('blocks');
  const [search, setSearch] = useState('');
  const [cycleError, setCycleError] = useState<string | null>(null);

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return allIssues
      .filter(
        (i) =>
          i.id !== issue.id &&
          (i.title.toLowerCase().includes(q) || i.identifier.toLowerCase().includes(q)),
      )
      .slice(0, 8);
  }, [search, allIssues, issue.id]);

  const handleAdd = useCallback(
    (targetIssue: Issue) => {
      // Check circular dependency
      if (wouldCreateCycle(issue.id, targetIssue.id, relType, allIssues)) {
        setCycleError(
          `Adding this relation would create a circular dependency chain. Not allowed.`,
        );
        return;
      }
      setCycleError(null);

      // Check duplicate
      const alreadyExists = issue.relations.some(
        (r) => r.type === relType && r.relatedIssueId === targetIssue.id,
      );
      if (alreadyExists) {
        setCycleError('This relation already exists.');
        return;
      }

      onAdd({ type: relType, relatedIssueId: targetIssue.id });
      setAdding(false);
      setSearch('');
      setCycleError(null);
    },
    [issue, relType, allIssues, onAdd],
  );

  const groupedRelations = useMemo(() => {
    const groups: Partial<Record<IssueRelationType, IssueRelation[]>> = {};
    for (const rel of issue.relations) {
      if (!groups[rel.type]) groups[rel.type] = [];
      groups[rel.type]!.push(rel);
    }
    return groups;
  }, [issue.relations]);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Relations</h3>
        <button
          onClick={() => { setAdding((v) => !v); setCycleError(null); setSearch(''); }}
          className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 transition-colors"
        >
          <Plus className="h-3 w-3" />
          Add
        </button>
      </div>

      {/* Add relation UI */}
      {adding && (
        <div className="mb-3 p-3 rounded-lg border border-brand-100 bg-brand-50/30 space-y-2">
          <div className="flex items-center gap-2">
            <select
              value={relType}
              onChange={(e) => { setRelType(e.target.value as IssueRelationType); setCycleError(null); }}
              className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {ADDABLE_RELATIONS.map((t) => (
                <option key={t} value={t}>{RELATION_LABELS[t]}</option>
              ))}
            </select>
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCycleError(null); }}
              placeholder="Search issues…"
              className="flex-1 text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {cycleError && (
            <div className="flex items-center gap-1.5 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {cycleError}
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="border border-gray-200 rounded bg-white overflow-hidden">
              {searchResults.map((target) => (
                <button
                  key={target.id}
                  onClick={() => handleAdd(target)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                >
                  <span className="font-mono text-gray-400 shrink-0">{target.identifier}</span>
                  <span className="text-gray-800 truncate">{target.title}</span>
                </button>
              ))}
            </div>
          )}
          {search.trim() && searchResults.length === 0 && (
            <p className="text-xs text-gray-400">No issues found for &ldquo;{search}&rdquo;</p>
          )}

          <Button variant="ghost" size="sm" onClick={() => setAdding(false)} className="text-xs">
            Cancel
          </Button>
        </div>
      )}

      {/* Existing relations */}
      {issue.relations.length === 0 && !adding && (
        <p className="text-xs text-gray-400">No relations. Add one to link issues.</p>
      )}

      <div className="space-y-1">
        {(Object.entries(groupedRelations) as [IssueRelationType, IssueRelation[]][]).map(
          ([type, rels]) => (
            <div key={type}>
              <div
                className="text-[10px] font-semibold uppercase tracking-wide mb-1"
                style={{ color: RELATION_COLORS[type] }}
              >
                {RELATION_LABELS[type]}
              </div>
              {rels.map((rel) => {
                const target = allIssues.find((i) => i.id === rel.relatedIssueId);
                return (
                  <div
                    key={rel.id}
                    className={cn(
                      'flex items-center gap-2 px-2 py-1.5 rounded-md group',
                      'hover:bg-gray-50 transition-colors',
                      type === 'blocked_by' && 'bg-red-50/50',
                    )}
                  >
                    <Link2
                      className="h-3 w-3 shrink-0"
                      style={{ color: RELATION_COLORS[type] }}
                    />
                    <span className="font-mono text-[11px] text-gray-400 shrink-0">
                      {target?.identifier ?? rel.relatedIssueId}
                    </span>
                    <span className="text-xs text-gray-700 truncate flex-1">
                      {target?.title ?? '(unknown issue)'}
                    </span>
                    <button
                      onClick={() => onRemove(rel.id)}
                      className="shrink-0 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          ),
        )}
      </div>
    </div>
  );
}
