import { useState, useCallback } from 'react';
import { Plus, Trash2, GripVertical, Check, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/cn';
import type { Workflow, Status, StatusCategory, StatusTransition } from '@/types';
import { STATUS_CATEGORY_CONFIG } from '@/lib/constants';
import { useUpdateWorkflow } from '../hooks/useProject';

const CATEGORY_ORDER: StatusCategory[] = ['backlog', 'unstarted', 'started', 'completed', 'cancelled'];

const PRESET_COLORS = [
  '#94a3b8', '#64748b', '#3b82f6', '#06b6d4', '#10b981',
  '#84cc16', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899',
];

interface WorkflowEditorProps {
  workflow: Workflow;
  projectId: string;
  /** issues using each statusId so we can warn on delete */
  issueCountByStatus: Record<string, number>;
  onClose: () => void;
}

interface EditingStatus {
  id: string | null; // null = new
  name: string;
  category: StatusCategory;
  color: string;
}

export function WorkflowEditor({ workflow, issueCountByStatus, onClose }: WorkflowEditorProps) {
  const updateWorkflow = useUpdateWorkflow(workflow.id);

  // local mutable copy
  const [statuses, setStatuses] = useState<Status[]>(() =>
    [...workflow.statuses].sort((a, b) => a.order - b.order),
  );
  const [transitions, setTransitions] = useState<StatusTransition[]>(() => [...workflow.transitions]);

  const [editingStatus, setEditingStatus] = useState<EditingStatus | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ statusId: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'statuses' | 'transitions'>('statuses');

  // ── Status CRUD ──────────────────────────────────────────────────────────
  const openAddStatus = () =>
    setEditingStatus({ id: null, name: '', category: 'unstarted', color: '#3b82f6' });

  const openEditStatus = (s: Status) =>
    setEditingStatus({ id: s.id, name: s.name, category: s.category, color: s.color });

  const saveStatus = useCallback(() => {
    if (!editingStatus || !editingStatus.name.trim()) return;

    if (editingStatus.id === null) {
      // create
      const newStatus: Status = {
        id: `status-${Date.now()}`,
        name: editingStatus.name.trim(),
        category: editingStatus.category,
        color: editingStatus.color,
        order: statuses.length,
      };
      setStatuses((prev) => [...prev, newStatus]);
    } else {
      // update
      setStatuses((prev) =>
        prev.map((s) =>
          s.id === editingStatus.id
            ? { ...s, name: editingStatus.name.trim(), category: editingStatus.category, color: editingStatus.color }
            : s,
        ),
      );
    }
    setEditingStatus(null);
  }, [editingStatus, statuses.length]);

  const requestDeleteStatus = (s: Status) => {
    if ((issueCountByStatus[s.id] ?? 0) > 0) {
      setDeleteConfirm({ statusId: s.id, name: s.name });
    } else {
      removeStatus(s.id);
    }
  };

  const removeStatus = (id: string) => {
    setStatuses((prev) => prev.filter((s) => s.id !== id));
    // remove all transitions involving this status
    setTransitions((prev) => prev.filter((t) => t.fromId !== id && t.toId !== id));
    setDeleteConfirm(null);
  };

  // ── Transition matrix ────────────────────────────────────────────────────
  const hasTransition = (fromId: string, toId: string) =>
    transitions.some((t) => t.fromId === fromId && t.toId === toId);

  const toggleTransition = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    if (hasTransition(fromId, toId)) {
      setTransitions((prev) => prev.filter((t) => !(t.fromId === fromId && t.toId === toId)));
    } else {
      setTransitions((prev) => [...prev, { fromId, toId }]);
    }
  };

  // ── Save to server ───────────────────────────────────────────────────────
  const handleSave = () => {
    updateWorkflow.mutate(
      { statuses, transitions },
      { onSuccess: onClose },
    );
  };

  return (
    <div className="flex flex-col" style={{ minHeight: 520 }}>
      {/* Tab bar */}
      <div className="flex border-b border-gray-100 px-5 pt-1">
        {(['statuses', 'transitions'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-2.5 text-xs font-medium border-b-2 -mb-px capitalize transition-colors',
              activeTab === tab
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700',
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === 'statuses' && (
          <StatusesTab
            statuses={statuses}
            issueCountByStatus={issueCountByStatus}
            onEdit={openEditStatus}
            onDelete={requestDeleteStatus}
            onAdd={openAddStatus}
          />
        )}
        {activeTab === 'transitions' && (
          <TransitionsTab
            statuses={statuses}
            hasTransition={hasTransition}
            onToggle={toggleTransition}
          />
        )}
      </div>

      <DialogFooter>
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        <Button variant="primary" size="sm" loading={updateWorkflow.isPending} onClick={handleSave}>
          Save Workflow
        </Button>
      </DialogFooter>

      {/* Inline status edit form */}
      {editingStatus && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30"
          onClick={() => setEditingStatus(null)}
        >
          <div
            className="bg-white rounded-xl border border-gray-100 shadow-xl p-5 w-80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-gray-900">
              {editingStatus.id ? 'Edit Status' : 'New Status'}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Name</label>
                <Input
                  autoFocus
                  value={editingStatus.name}
                  onChange={(e) => setEditingStatus((d) => d ? { ...d, name: e.target.value } : d)}
                  onKeyDown={(e) => e.key === 'Enter' && saveStatus()}
                  placeholder="Status name"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Category</label>
                <select
                  value={editingStatus.category}
                  onChange={(e) =>
                    setEditingStatus((d) =>
                      d ? { ...d, category: e.target.value as StatusCategory } : d,
                    )
                  }
                  className="w-full text-xs border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  {CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {STATUS_CATEGORY_CONFIG[cat].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Color</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setEditingStatus((d) => d ? { ...d, color: c } : d)}
                      className={cn(
                        'w-6 h-6 rounded-full border-2 transition-transform hover:scale-110',
                        editingStatus.color === c ? 'border-gray-800 scale-110' : 'border-transparent',
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={editingStatus.color}
                    onChange={(e) => setEditingStatus((d) => d ? { ...d, color: e.target.value } : d)}
                    className="w-6 h-6 rounded cursor-pointer border border-gray-200"
                    title="Custom color"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditingStatus(null)}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={saveStatus} disabled={!editingStatus.name.trim()}>
                {editingStatus.id ? 'Update' : 'Add Status'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-white rounded-xl border border-gray-100 shadow-xl p-5 w-80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Delete &ldquo;{deleteConfirm.name}&rdquo;?</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {issueCountByStatus[deleteConfirm.statusId] ?? 0} issue(s) use this status.
                  They will need to be reassigned manually after deletion.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
              <Button
                variant="primary"
                size="sm"
                className="bg-red-600 hover:bg-red-700 focus:ring-red-500"
                onClick={() => removeStatus(deleteConfirm.statusId)}
              >
                Delete Anyway
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatusesTab({
  statuses,
  issueCountByStatus,
  onEdit,
  onDelete,
  onAdd,
}: {
  statuses: Status[];
  issueCountByStatus: Record<string, number>;
  onEdit: (s: Status) => void;
  onDelete: (s: Status) => void;
  onAdd: () => void;
}) {
  const grouped = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    label: STATUS_CATEGORY_CONFIG[cat].label,
    statuses: statuses.filter((s) => s.category === cat),
  }));

  return (
    <div className="space-y-5">
      {grouped.map(({ category, label, statuses: catStatuses }) => (
        <div key={category}>
          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            {label}
          </div>
          <div className="space-y-1">
            {catStatuses.map((status) => (
              <div
                key={status.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg border border-gray-100 bg-white hover:bg-gray-50 group"
              >
                <GripVertical className="h-3.5 w-3.5 text-gray-300 cursor-grab" />
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: status.color }}
                />
                <span className="flex-1 text-sm text-gray-800">{status.name}</span>
                {(issueCountByStatus[status.id] ?? 0) > 0 && (
                  <span className="text-[10px] text-gray-400">
                    {issueCountByStatus[status.id]} issues
                  </span>
                )}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onEdit(status)}
                    className="text-xs text-gray-400 hover:text-gray-700 px-1.5 py-0.5 rounded hover:bg-gray-100"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => onDelete(status)}
                    className="text-gray-400 hover:text-red-500 p-0.5 rounded hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {catStatuses.length === 0 && (
              <p className="text-xs text-gray-300 px-3 py-1.5">No statuses in this category</p>
            )}
          </div>
        </div>
      ))}

      <Button variant="ghost" size="sm" onClick={onAdd} className="mt-2">
        <Plus className="h-3.5 w-3.5" />
        Add Status
      </Button>
    </div>
  );
}

function TransitionsTab({
  statuses,
  hasTransition,
  onToggle,
}: {
  statuses: Status[];
  hasTransition: (from: string, to: string) => boolean;
  onToggle: (from: string, to: string) => void;
}) {
  const cellSize = 36;

  return (
    <div>
      <p className="text-xs text-gray-500 mb-4">
        Check a cell to allow transition <strong>from</strong> the row status <strong>to</strong> the column status.
        Diagonal cells (same status) are always disabled.
      </p>
      <div className="overflow-x-auto">
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-1 text-left" style={{ minWidth: 120 }}>
                <span className="text-gray-400 text-[10px]">From ↓ / To →</span>
              </th>
              {statuses.map((to) => (
                <th
                  key={to.id}
                  className="p-1 text-center"
                  style={{ width: cellSize, minWidth: cellSize }}
                >
                  <div
                    className="text-[10px] font-medium truncate"
                    style={{ color: to.color, maxWidth: cellSize }}
                    title={to.name}
                  >
                    {to.name.slice(0, 4)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {statuses.map((from) => (
              <tr key={from.id}>
                <td className="p-1 pr-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: from.color }} />
                    <span className="text-gray-700 font-medium whitespace-nowrap">{from.name}</span>
                  </div>
                </td>
                {statuses.map((to) => {
                  const isSelf = from.id === to.id;
                  const active = !isSelf && hasTransition(from.id, to.id);
                  return (
                    <td key={to.id} className="p-1 text-center">
                      {isSelf ? (
                        <div
                          className="mx-auto rounded w-5 h-5 bg-gray-100"
                          style={{ opacity: 0.4 }}
                        />
                      ) : (
                        <button
                          onClick={() => onToggle(from.id, to.id)}
                          className={cn(
                            'mx-auto flex items-center justify-center w-5 h-5 rounded border transition-colors',
                            active
                              ? 'bg-brand-600 border-brand-600 text-white'
                              : 'border-gray-200 hover:border-brand-400',
                          )}
                        >
                          {active && <Check className="h-3 w-3" />}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
