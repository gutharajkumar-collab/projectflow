import { cn } from '@/lib/cn';
import type { User } from '@/types';

interface AvatarProps {
  user?: Pick<User, 'name' | 'avatarUrl' | 'avatarColor'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = { xs: 'w-4 h-4 text-[9px]', sm: 'w-6 h-6 text-xs', md: 'w-7 h-7 text-xs', lg: 'w-9 h-9 text-sm' };

export function Avatar({ user, size = 'sm', className }: AvatarProps) {
  if (!user) {
    return (
      <span className={cn('rounded-full bg-gray-200 flex items-center justify-center text-gray-400 shrink-0', sizeMap[size], className)} />
    );
  }

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <span
      className={cn('rounded-full flex items-center justify-center font-semibold text-white shrink-0', sizeMap[size], className)}
      style={{ backgroundColor: user.avatarColor }}
      title={user.name}
    >
      {initials}
    </span>
  );
}
