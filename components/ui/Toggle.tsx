'use client';

import { cn } from '@/lib/cn';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function Toggle({ checked, onChange, label, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'tap relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors duration-200 ease-out disabled:opacity-40',
        checked ? 'border-primary bg-primary' : 'border-line-strong bg-elevated',
      )}
    >
      <span
        className={cn(
          'block size-4 rounded-full transition-transform duration-200 [transition-timing-function:var(--ease-out-quint)]',
          checked ? 'translate-x-[19px] bg-white' : 'translate-x-[3px] bg-white shadow-[0_1px_2px_rgb(12_19_18/0.2)]',
        )}
      />
    </button>
  );
}
