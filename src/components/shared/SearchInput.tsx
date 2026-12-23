import React from 'react';
import { Search, X } from 'lucide-react';

export interface SearchInputProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
  inputClassName?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel,
  size = 'md',
  className = '',
  inputClassName = '',
}) => {
  const heightClass = size === 'sm' ? 'h-8 text-[12px]' : 'h-9 text-[12.5px]';

  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={`${heightClass} w-full rounded-[10px] border border-white/90 bg-white/85 pl-8.5 ${
          value ? 'pr-7' : 'pr-3'
        } text-[#18181B] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none ${inputClassName}`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-4.5 w-4.5 -translate-y-1/2 items-center justify-center rounded-full text-[#71717A] hover:bg-[#18181B]/6 hover:text-[#18181B] transition-colors cursor-pointer"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
};
