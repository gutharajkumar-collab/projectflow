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
    saveView.mutate({
      viewId: renameDialog.viewId,
      patch: { name: renameDialog.name },
    });
    setRenameDialog(null);
  }, [renameDialog, saveView]);

  const visibleViews = views.filter(
    (v) => v.access === 'shared' || v.creatorId === currentUserId,
  );

  return (
    <div className="flex items-center border-b border-gray-100 bg-white px-4 overflow-x-auto shrink-0 scrollbar-thin">
      {visibleViews.map((view) => {
        const active = view.id === activeViewId;
        const dirty = isDirty(view.id);

        return (
          <div key={view.id} className="relative flex items-center group shrink-0">
            <button
              onClick={() => selectView(view.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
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
                  'p-0.5 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors mr-1',
                  'opacity-0 group-hover:opacity-100',
                  active && 'opacity-100',
                )}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setRenameDialog({ viewId: view.id, name: view.name })}>
                  <Pencil className="h-3.5 w-3.5" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    saveView.mutate({
                      viewId: view.id,
                      patch: { access: view.access === 'shared' ? 'personal' : 'shared' },
                    })
                  }
                >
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
                      onClick={() => deleteViewMutation.mutate(view.id)}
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
      })}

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
