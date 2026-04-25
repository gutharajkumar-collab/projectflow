import { Search, Plus, Bell, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { useUIStore, useAuthStore } from '@/store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { MOCK_USERS } from '@/mocks/data/users';
import { useWebSocketStore } from '@/store';
import { Tooltip } from '@/components/ui/tooltip';

interface TopBarProps {
  onCreateIssue?: () => void;
}

export function TopBar({ onCreateIssue }: TopBarProps) {
  const { openCommandPalette } = useUIStore();
  const { currentUser, switchUser } = useAuthStore();
  const presence = useWebSocketStore((s) => s.presence);
  const presenceUsers = Object.values(presence).slice(0, 3);

  return (
    <header className="flex items-center justify-between h-11 px-4 border-b border-gray-100 bg-white shrink-0">
      {/* Left: search shortcut */}
      <button
        onClick={openCommandPalette}
        className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-gray-400 bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors"
      >
        <Search className="h-3.5 w-3.5" />
        <span>Search or jump to…</span>
        <kbd className="ml-2 px-1.5 py-0.5 rounded bg-white border border-gray-200 text-[10px] font-mono">⌘K</kbd>
      </button>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Presence avatars */}
        {presenceUsers.length > 0 && (
          <div className="flex items-center -space-x-1.5 mr-2">
            {presenceUsers.map((p) => {
              const user = MOCK_USERS.find((u) => u.id === p.userId);
              return (
                <Tooltip key={p.userId} content={user?.name ?? p.userId}>
                  <span className="ring-2 ring-white rounded-full">
                    <Avatar user={user} size="xs" />
                  </span>
                </Tooltip>
              );
            })}
          </div>
        )}

        <Button variant="primary" size="sm" onClick={onCreateIssue}>
          <Plus className="h-3.5 w-3.5" />
          New Issue
        </Button>

        <button className="rounded p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
          <Bell className="h-4 w-4" />
        </button>

        {/* User switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-md p-1 hover:bg-gray-100 transition-colors">
            <Avatar user={currentUser} size="sm" />
            <ChevronDown className="h-3 w-3 text-gray-400" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>Switch User (Demo)</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {MOCK_USERS.map((user) => (
              <DropdownMenuItem
                key={user.id}
                onClick={() => switchUser(user.id)}
                className="gap-2"
              >
                <Avatar user={user} size="xs" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{user.name}</p>
                  <p className="text-xs text-gray-400 truncate capitalize">{user.role}</p>
                </div>
                {user.id === currentUser.id && (
                  <span className="text-xs text-brand-600 font-medium">You</span>
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
