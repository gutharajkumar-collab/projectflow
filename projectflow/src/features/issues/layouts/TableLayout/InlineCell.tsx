import { useState, useRef, useCallback, useEffect } from 'react';
import { cn } from '@/lib/cn';
import { useKeyboard } from '@/hooks/useKeyboard';

interface InlineCellProps {
  value: unknown;
  onSave: (value: unknown) => void;
  className?: string;
  type?: 'text' | 'number';
}

export function InlineCell({ value, onSave, className, type = 'text' }: InlineCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value ?? ''));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commit = useCallback(() => {
    const newValue = type === 'number' ? Number(draft) : draft;
    if (newValue !== value) {
      onSave(newValue);
    }
    setIsEditing(false);
  }, [draft, value, onSave, type]);

  const cancel = useCallback(() => {
    setDraft(String(value ?? ''));
    setIsEditing(false);
  }, [value]);

  useKeyboard('Escape', cancel, isEditing);
  useKeyboard('Enter', commit, isEditing);

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        type={type}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full bg-transparent cell-edit-active',
          'focus:outline-none text-xs',
          className,
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        'block w-full cursor-text rounded px-0.5 -mx-0.5',
        'hover:bg-gray-100 transition-colors',
        !value && 'text-gray-300',
        className,
      )}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
        setDraft(String(value ?? ''));
      }}
    >
      {String(value ?? '—')}
    </span>
  );
}
