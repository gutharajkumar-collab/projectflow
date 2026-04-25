import { cn } from '@/lib/cn';
import type { HTMLAttributes } from 'react';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  color?: string;
  variant?: 'solid' | 'soft' | 'outline';
}

export function Badge({ color = '#6b7280', variant = 'soft', className, children, style, ...props }: BadgeProps) {
  const styles =
    variant === 'soft'
      ? { backgroundColor: `${color}20`, color, border: `1px solid ${color}40` }
      : variant === 'solid'
      ? { backgroundColor: color, color: '#fff' }
      : { border: `1px solid ${color}`, color };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
        className,
      )}
      style={{ ...styles, ...style }}
      {...props}
    >
      {children}
    </span>
  );
}
