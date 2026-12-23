import React from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (next: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  variant?: 'teal' | 'surface';
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  variant = 'teal',
  fullWidth = false,
  className = '',
}: SegmentedControlProps<T>) {
  const containerClass =
    variant === 'surface'
      ? 'flex items-center gap-0.5 overflow-x-auto rounded-[11px] border border-white/90 bg-white/65 p-1'
      : 'inline-flex items-center rounded-[10px] border border-white/90 bg-white/80 p-0.5';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`${containerClass} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        const activeClass =
          variant === 'surface'
            ? 'bg-white text-[#0F766E] shadow-sm font-medium'
            : 'bg-[#0F766E] text-white font-medium';
        const idleClass = 'text-[#52525B] hover:text-[#18181B]';

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
              fullWidth ? 'flex-1' : ''
            } ${active ? activeClass : idleClass}`}
          >
            {option.icon}
            <span>{option.label}</span>
            {option.count !== undefined && (
              <span
                className={`tabular-nums text-[10.5px] ${
                  active
                    ? variant === 'surface'
                      ? 'text-[#0F766E]'
                      : 'text-white/85'
                    : 'text-[#71717A]'
                }`}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
