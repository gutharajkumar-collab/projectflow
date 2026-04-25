import { useEffect } from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useUIStore } from '@/store';

const ICONS = {
  success: CheckCircle,
  error: XCircle,
  info: Info,
};

const COLOR = {
  success: 'text-green-600',
  error: 'text-red-600',
  info: 'text-blue-600',
};

function Toast({ id, type, title, message }: { id: string; type: 'success' | 'error' | 'info'; title: string; message?: string }) {
  const removeToast = useUIStore((s) => s.removeToast);
  const Icon = ICONS[type];

  useEffect(() => {
    const timer = setTimeout(() => removeToast(id), type === 'error' ? 6000 : 4000);
    return () => clearTimeout(timer);
  }, [id, type, removeToast]);

  return (
    <div className="flex items-start gap-3 min-w-[280px] max-w-sm rounded-lg border border-gray-100 bg-white px-4 py-3 shadow-lg animate-slide-in-right">
      <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', COLOR[type])} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{title}</p>
        {message && <p className="text-xs text-gray-500 mt-0.5">{message}</p>}
      </div>
      <button
        onClick={() => removeToast(id)}
        className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts);

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <Toast key={t.id} {...t} />
      ))}
    </div>
  );
}
