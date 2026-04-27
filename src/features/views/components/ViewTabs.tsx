import { useState, useCallback } from 'react';
import { Plus, MoreHorizontal, Pencil, Trash2, Share2, Lock } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { SavedView } from '@/types';
import { useUIStore, useAuthStore } from '@/store';
import { useViewConfigStore } from '@/store/view-config.store';
import { useCreateView, useDeleteView, useSaveView } from '../hooks/useViews';
import { usePermissions } from '@/hooks/usePermissions';
import type { Project } from '@/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EMPTY_FILTER_GROUP } from '@/types';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface ViewTabsProps {
  views: SavedView[];
  project: Project;
}

export function ViewTabs({ views, project }: ViewTabsProps) {
  const { activeViewId, selectView } = useUIStore();
  const currentUserId = useAuthStore((s) => s.currentUserId);
  const isDirty = useViewConfigStore((s) => s.isDirty);
  const { canCreateView } = usePermissions(project);

  const createView = useCreateView(project.id);
  const deleteViewMutation = useDeleteView(project.id);
  const saveView = useSaveView(project.id);

  const [renameDialog, setRenameDialog] = useState<{ viewId: string; name: string } | null>(null);
  const [tabOrder, setTabOrder] = useState<string[]>(() => views.map((v) => v.id));

  // Keep tabOrder in sync when views change from outside (e.g. create/delete)
  const syncedOrder = tabOrder.filter((id) => views.some((v) => v.id === id));
  const newIds = views.map((v) => v.id).filter((id) => !syncedOrder.includes(id));
  const effectiveOrder = [...syncedOrder, ...newIds];

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIdx = effectiveOrder.indexOf(active.id as string);
      const newIdx = effectiveOrder.indexOf(over.id as string);
      if (oldIdx === -1 || newIdx === -1) return;
      setTabOrder(arrayMove(effectiveOrder, oldIdx, newIdx));
    },
    [effectiveOrder],
  );

  const handleCreateView = useCallback(() => {
    createView.mutate({
      name: 'New View',
      projectId: project.id,
      creatorId: currentUserId,
      access: 'personal',
      layout: 'table',
      filters: EMPTY_FILTER_GROUP,
      sort: [],
      groupBy: null,
      columns: [],
      itemOrder: [],
    });
  }, [createView, project.id, currentUserId]);

  const handleRename = useCallback(() => {
    if (!renameDialog) return;
    saveView.mutate({ viewId: renameDialog.viewId, patch: { name: renameDialog.name } });
    setRenameDialog(null);
  }, [renameDialog, saveView]);

  const visibleViews = views.filter(
    (v) => v.access === 'shared' || v.creatorId === currentUserId,
  );

  // Sort visible views by effectiveOrder
  const orderedViews = [...visibleViews].sort(
    (a, b) => effectiveOrder.indexOf(a.id) - effectiveOrder.indexOf(b.id),
  );

  return (
    <div className="flex items-center border-b border-gray-100 bg-white px-4 overflow-x-auto shrink-0 scrollbar-thin">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={orderedViews.map((v) => v.id)} strategy={horizontalListSortingStrategy}>
          {orderedViews.map((view) => (
            <SortableTab
              key={view.id}
              view={view}
              active={view.id === activeViewId}
              dirty={isDirty(view.id)}
              onSelect={() => selectView(view.id)}
              onRename={() => setRenameDialog({ viewId: view.id, name: view.name })}
              onToggleAccess={() =>
                saveView.mutate({ viewId: view.id, patch: { access: view.access === 'shared' ? 'personal' : 'shared' } })
              }
              onDelete={() => deleteViewMutation.mutate(view.id)}
            />
          ))}
        </SortableContext>
      </DndContext>

      {canCreateView && (
        <button
          onClick={handleCreateView}
          className="flex items-center gap-1 px-3 py-2.5 text-xs text-gray-400 hover:text-gray-600 transition-colors shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add view
        </button>
      )}

      {/* Rename dialog */}
      <Dialog
        open={!!renameDialog}
        onOpenChange={(o) => !o && setRenameDialog(null)}
        title="Rename View"
        size="sm"
      >
        <div className="p-4">
          <Input
            autoFocus
            value={renameDialog?.name ?? ''}
            onChange={(e) => setRenameDialog((d) => d ? { ...d, name: e.target.value } : null)}
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
            placeholder="View name"
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => setRenameDialog(null)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleRename}>
            Rename
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

// ── Sortable tab ──────────────────────────────────────────────────────────────

interface SortableTabProps {
  view: SavedView;
  active: boolean;
  dirty: boolean;
  onSelect: () => void;
  onRename: () => void;
  onToggleAccess: () => void;
  onDelete: () => void;
}

function SortableTab({ view, active, dirty, onSelect, onRename, onToggleAccess, onDelete }: SortableTabProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: view.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative flex items-center group shrink-0"
    >
      {/* Drag handle (hidden grab area on entire tab) */}
      <button
        {...attributes}
        {...listeners}
        className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
        tabIndex={-1}
        aria-hidden
      />

      <button
        onClick={onSelect}
        className={cn(
          'relative z-10 flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
          active
            ? 'border-brand-600 text-brand-600'
            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-200',
        )}
      >
        {view.access === 'personal' && <Lock className="h-2.5 w-2.5 opacity-60" />}
        {view.name}
        {dirty && (
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Unsaved changes" />
        )}
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            'relative z-10 p-0.5 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors mr-1',
            'opacity-0 group-hover:opacity-100',
            active && 'opacity-100',
          )}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={onRename}>
            <Pencil className="h-3.5 w-3.5" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onToggleAccess}>
            {view.access === 'shared' ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                Make Private
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                Share with Team
              </>
            )}
          </DropdownMenuItem>
          {!view.isDefault && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onDelete}
                className="text-red-600 focus:text-red-600 focus:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete View
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
