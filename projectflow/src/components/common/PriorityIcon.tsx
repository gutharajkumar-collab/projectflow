import { AlertCircle, ArrowUp, ArrowRight, ArrowDown, Minus } from 'lucide-react';
import type { Priority } from '@/types';
import { PRIORITY_CONFIG } from '@/lib/constants';
import { cn } from '@/lib/cn';

interface PriorityIconProps {
  priority: Priority;
  size?: number;
  className?: string;
}

const ICONS: Record<Priority, typeof AlertCircle> = {
  urgent: AlertCircle,
  high: ArrowUp,
  medium: ArrowRight,
  low: ArrowDown,
  none: Minus,
};

export function PriorityIcon({ priority, size = 14, className }: PriorityIconProps) {
  const Icon = ICONS[priority];
  const config = PRIORITY_CONFIG[priority];
  return (
    <Icon
      style={{ color: config.color, width: size, height: size }}
      className={cn('shrink-0', className)}
    />
  );
}
