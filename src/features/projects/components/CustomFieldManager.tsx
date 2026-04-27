import { useState, useCallback } from 'react';
import { Plus, Trash2, Pencil, GripVertical, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import type { CustomFieldDefinition, CustomFieldType, SelectOption } from '@/types';
import { useUpdateProject } from '../hooks/useProject';

const FIELD_TYPE_LABELS: Record<CustomFieldType, string> = {
  text: 'Text',
  number: 'Number',
  single_select: 'Single Select',
  multi_select: 'Multi Select',
  date: 'Date',
  checkbox: 'Checkbox',
  url: 'URL',
};

const OPTION_COLORS = [
  '#94a3b8', '#3b82f6', '#06b6d4', '#10b981', '#84cc16',
  '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#f97316',
];

interface CustomFieldManagerProps {
  projectId: string;
  fields: CustomFieldDefinition[];
  /** field IDs currently used as kanban groupBy or in active filters */
  usedFieldIds?: string[];
  onClose: () => void;
}

interface FieldForm {
  id: string | null;
  name: string;
  type: CustomFieldType;
  options: SelectOption[];
  min: string;
  max: string;
  required: boolean;
}

function emptyForm(projectId: string): FieldForm & { projectId: string } {
  return { id: null, name: '', type: 'text', options: [], min: '', max: '', required: false, projectId };
}

function fieldToForm(f: CustomFieldDefinition): FieldForm {
  return {
    id: f.id,
    name: f.name,
    type: f.type,
    options: f.options ? [...f.options] : [],
    min: f.min !== undefined ? String(f.min) : '',
    max: f.max !== undefined ? String(f.max) : '',
    required: f.required ?? false,
  };
}

function formToField(form: FieldForm, projectId: string): CustomFieldDefinition {
  const base: CustomFieldDefinition = {
    id: form.id ?? `cf-${Date.now()}`,
    name: form.name.trim(),
    type: form.type,
    projectId,
  };
  if (form.type === 'single_select' || form.type === 'multi_select') {
    base.options = form.options;
  }
  if (form.type === 'number') {
    if (form.min !== '') base.min = Number(form.min);
    if (form.max !== '') base.max = Number(form.max);
  }
  if (form.required) base.required = true;
  return base;
}

export function CustomFieldManager({ projectId, fields, usedFieldIds = [], onClose }: CustomFieldManagerProps) {
  const updateProject = useUpdateProject(projectId);

  const [localFields, setLocalFields] = useState<CustomFieldDefinition[]>([...fields]);
  const [form, setForm] = useState<FieldForm | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const openAdd = () => setForm(emptyForm(projectId));
  const openEdit = (f: CustomFieldDefinition) => setForm(fieldToForm(f));

  const saveForm = useCallback(() => {
    if (!form || !form.name.trim()) return;
    const field = formToField(form, projectId);
    if (form.id === null) {
      setLocalFields((prev) => [...prev, field]);
    } else {
      setLocalFields((prev) => prev.map((f) => (f.id === form.id ? field : f)));
    }
    setForm(null);
  }, [form, projectId]);

  const requestDelete = (id: string) => {
    if (usedFieldIds.includes(id)) {
      setDeleteConfirm(id);
    } else {
      deleteField(id);
    }
  };

  const deleteField = (id: string) => {
    setLocalFields((prev) => prev.filter((f) => f.id !== id));
    setDeleteConfirm(null);
  };

  const handleSave = () => {
    updateProject.mutate({ customFields: localFields }, { onSuccess: onClose });
  };

  // ── Option management in form ─────────────────────────────────────────────
  const addOption = () => {
    if (!form) return;
    const newOpt: SelectOption = {
      id: `opt-${Date.now()}`,
      label: '',
      color: OPTION_COLORS[form.options.length % OPTION_COLORS.length],
    };
    setForm({ ...form, options: [...form.options, newOpt] });
  };

  const updateOption = (idx: number, patch: Partial<SelectOption>) => {
    if (!form) return;
    const next = form.options.map((o, i) => (i === idx ? { ...o, ...patch } : o));
    setForm({ ...form, options: next });
  };

  const removeOption = (idx: number) => {
    if (!form) return;
    setForm({ ...form, options: form.options.filter((_, i) => i !== idx) });
  };

  return (
    <div className="flex flex-col" style={{ minHeight: 460 }}>
      <div className="flex-1 overflow-y-auto p-5">
        {!form ? (
          <FieldList
            fields={localFields}
            usedFieldIds={usedFieldIds}
            onEdit={openEdit}
            onDelete={requestDelete}
            onAdd={openAdd}
          />
        ) : (
          <FieldFormView
            form={form}
            onChange={setForm}
            onAddOption={addOption}
            onUpdateOption={updateOption}
            onRemoveOption={removeOption}
            onCancel={() => setForm(null)}
            onSave={saveForm}
          />
        )}
      </div>

      {!form && (
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button variant="primary" size="sm" loading={updateProject.isPending} onClick={handleSave}>
            Save Fields
          </Button>
        </DialogFooter>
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
            <h3 className="text-sm font-semibold text-gray-900">Delete field?</h3>
            <p className="text-xs text-gray-500">
              This field is currently used as a kanban grouping field or in an active filter.
              Deleting it will remove it from those configurations.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
              <Button
                variant="primary"
                size="sm"
                className="bg-red-600 hover:bg-red-700"
                onClick={() => deleteField(deleteConfirm)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Field list ────────────────────────────────────────────────────────────────

function FieldList({
  fields,
  usedFieldIds,
  onEdit,
  onDelete,
  onAdd,
}: {
  fields: CustomFieldDefinition[];
  usedFieldIds: string[];
  onEdit: (f: CustomFieldDefinition) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="space-y-2">
      {fields.length === 0 && (
        <p className="text-xs text-gray-400 py-4 text-center">
          No custom fields yet. Add one to extend issue data.
        </p>
      )}

      {fields.map((field) => (
        <div
          key={field.id}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-gray-100 bg-white hover:bg-gray-50 group"
        >
          <GripVertical className="h-3.5 w-3.5 text-gray-300 cursor-grab shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-800">{field.name}</span>
              <Badge color="#94a3b8" variant="soft" className="text-[10px]">
                {FIELD_TYPE_LABELS[field.type]}
              </Badge>
              {usedFieldIds.includes(field.id) && (
                <Badge color="#f59e0b" variant="soft" className="text-[10px]">in use</Badge>
              )}
            </div>
            {field.type === 'single_select' || field.type === 'multi_select' ? (
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {(field.options ?? []).slice(0, 5).map((opt) => (
                  <span
                    key={opt.id}
                    className="text-[10px] px-1.5 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: opt.color }}
                  >
                    {opt.label}
                  </span>
                ))}
                {(field.options?.length ?? 0) > 5 && (
                  <span className="text-[10px] text-gray-400">+{(field.options?.length ?? 0) - 5}</span>
                )}
              </div>
            ) : null}
            {field.type === 'number' && (field.min !== undefined || field.max !== undefined) && (
              <span className="text-[10px] text-gray-400">
                Range: {field.min ?? '—'} to {field.max ?? '—'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(field)}
              className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onDelete(field.id)}
              className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}

      <Button variant="ghost" size="sm" onClick={onAdd} className="mt-1">
        <Plus className="h-3.5 w-3.5" />
        Add Custom Field
      </Button>
    </div>
  );
}

// ── Field form ────────────────────────────────────────────────────────────────

function FieldFormView({
  form,
  onChange,
  onAddOption,
  onUpdateOption,
  onRemoveOption,
  onCancel,
  onSave,
}: {
  form: FieldForm;
  onChange: (f: FieldForm) => void;
  onAddOption: () => void;
  onUpdateOption: (idx: number, patch: Partial<SelectOption>) => void;
  onRemoveOption: (idx: number) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const isSelect = form.type === 'single_select' || form.type === 'multi_select';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">
          {form.id ? 'Edit Field' : 'New Custom Field'}
        </h3>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Field Name *</label>
          <Input
            autoFocus
            value={form.name}
            onChange={(e) => onChange({ ...form, name: e.target.value })}
            placeholder="e.g. Story Points, Region, Sprint…"
          />
        </div>

        <div>
          <label className="text-xs text-gray-500 mb-1 block">Field Type</label>
          <select
            value={form.type}
            onChange={(e) => onChange({ ...form, type: e.target.value as CustomFieldType, options: [] })}
            disabled={!!form.id}
            className="w-full text-xs border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-500 disabled:bg-gray-50 disabled:text-gray-400"
          >
            {(Object.keys(FIELD_TYPE_LABELS) as CustomFieldType[]).map((t) => (
              <option key={t} value={t}>{FIELD_TYPE_LABELS[t]}</option>
            ))}
          </select>
          {form.id && (
            <p className="text-[10px] text-gray-400 mt-1">Field type cannot be changed after creation.</p>
          )}
        </div>

        {form.type === 'number' && (
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-xs text-gray-500 mb-1 block">Min (optional)</label>
              <Input
                type="number"
                value={form.min}
                onChange={(e) => onChange({ ...form, min: e.target.value })}
                placeholder="—"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs text-gray-500 mb-1 block">Max (optional)</label>
              <Input
                type="number"
                value={form.max}
                onChange={(e) => onChange({ ...form, max: e.target.value })}
                placeholder="—"
              />
            </div>
          </div>
        )}

        {isSelect && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-gray-500">Options</label>
              <button
                onClick={onAddOption}
                className="text-xs text-brand-600 hover:text-brand-700 flex items-center gap-1"
              >
                <Plus className="h-3 w-3" />
                Add option
              </button>
            </div>
            <div className="space-y-1.5">
              {form.options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={opt.color}
                    onChange={(e) => onUpdateOption(idx, { color: e.target.value })}
                    className="w-6 h-6 rounded cursor-pointer border border-gray-200 shrink-0"
                  />
                  <Input
                    value={opt.label}
                    onChange={(e) => onUpdateOption(idx, { label: e.target.value })}
                    placeholder="Option label"
                    className="text-xs"
                  />
                  <button
                    onClick={() => onRemoveOption(idx)}
                    className="shrink-0 text-gray-400 hover:text-red-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {form.options.length === 0 && (
                <p className="text-xs text-gray-400 py-2">No options yet. Add at least one.</p>
              )}
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.required}
            onChange={(e) => onChange({ ...form, required: e.target.checked })}
            className="rounded border-gray-300"
          />
          <span className="text-xs text-gray-600">Required field</span>
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
        <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        <Button
          variant="primary"
          size="sm"
          onClick={onSave}
          disabled={!form.name.trim() || (isSelect && form.options.length === 0)}
        >
          {form.id ? 'Update Field' : 'Add Field'}
        </Button>
      </div>
    </div>
  );
}
