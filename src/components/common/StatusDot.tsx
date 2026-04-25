import type { Status } from '@/types';
import { cn } from '@/lib/cn';

interface StatusDotProps {
  status: Status;
  size?: number;
  className?: string;
}

export function StatusDot({ status, size = 10, className }: StatusDotProps) {
  const isCompleted = status.category === 'completed';
  const isCancelled = status.category === 'cancelled';

  return (
    <span
      className={cn('shrink-0 inline-block rounded-full border-2', className)}
      style={{
        width: size,
        height: size,
        borderColor: status.color,
        backgroundColor: isCompleted || isCancelled ? status.color : 'transparent',
      }}
    />
  );
}
