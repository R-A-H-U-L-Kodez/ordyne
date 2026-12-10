import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface OrdyneSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface OrdyneSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: OrdyneSelectOption[];
  placeholder?: string;
  prefixLabel?: string;
  icon?: React.ReactNode;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'default' | 'glass';
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  menuMinWidth?: number;
  align?: 'left' | 'right';
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export const OrdyneSelect: React.FC<OrdyneSelectProps> = ({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  prefixLabel,
  icon,
  size = 'md',
  variant = 'default',
  fullWidth = false,
  disabled = false,
  className = '',
  menuMinWidth,
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const selectedIndex = useMemo(
    () => options.findIndex((opt) => opt.value === value),
    [options, value]
  );

  const updateMenuPosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 10;
    const gap = 6;

    const desiredWidth = Math.min(
      viewportW - margin * 2,
      Math.max(rect.width, menuMinWidth ?? 190)
    );

    let left = align === 'right' ? rect.right - desiredWidth : rect.left;
    if (left + desiredWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - desiredWidth);
    }
    if (left < margin) {
      left = margin;
    }

    const spaceBelow = viewportH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const estimatedMenuHeight = Math.min(264, options.length * 36 + 12);
    const openUpward = spaceBelow < Math.min(180, estimatedMenuHeight) && spaceAbove > spaceBelow;

    const maxHeight = Math.max(
      120,
      Math.min(268, openUpward ? spaceAbove : spaceBelow)
    );

    const top = openUpward
      ? Math.max(margin, rect.top - gap - Math.min(estimatedMenuHeight, maxHeight))
      : rect.bottom + gap;

    setMenuPos({
      top,
      left,
      width: desiredWidth,
      maxHeight,
      openUpward,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updateMenuPosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSelectOption = (opt: OrdyneSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      let next = highlightedIndex;
      for (let i = 0; i < options.length; i += 1) {
        next = (next + delta + options.length) % options.length;
        if (!options[next]?.disabled) break;
      }
      setHighlightedIndex(next);
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      setHighlightedIndex(Math.max(0, options.length - 1));
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      const target = options[highlightedIndex];
      if (target && !target.disabled) {
        handleSelectOption(target);
      }
    } else if (e.key === 'Tab' && open) {
      setOpen(false);
    }
  };

  const sizeClasses =
    size === 'xs'
      ? 'h-8 px-2.5 text-[11.5px] rounded-[9px] gap-1.5'
      : size === 'sm'
      ? 'h-8.5 px-2.5 text-[12px] rounded-[10px] gap-1.5'
      : 'h-9 px-3 text-[12.5px] rounded-[11px] gap-2';

  const variantClasses =
    variant === 'glass'
      ? open
        ? 'border-[#0F766E] bg-white shadow-[0_0_0_3px_rgba(15,118,110,0.12)]'
        : 'border-white/95 bg-white/88 shadow-[0_2px_10px_-3px_rgba(24,50,60,0.07)] hover:bg-white hover:border-[#0F766E]/35'
      : open
      ? 'border-[#0F766E] bg-white shadow-[0_0_0_3px_rgba(15,118,110,0.12)]'
      : 'border-[#171B1E]/[0.13] bg-white hover:border-[#0F766E]/40';

  return (
    <div className={`relative ${fullWidth ? 'w-full' : 'inline-flex'} ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`inline-flex items-center justify-between border font-normal text-[#171B1E] transition-all outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
          fullWidth ? 'w-full' : 'w-full min-w-0'
        } ${sizeClasses} ${variantClasses}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-left">
          {icon && <span className="shrink-0 text-[#0F766E]">{icon}</span>}
          {prefixLabel && (
            <span className="shrink-0 text-[11px] font-medium text-[#647078]">
              {prefixLabel}
            </span>
          )}
          <span
            className={`truncate ${
              selectedOption ? 'font-medium text-[#171B1E]' : 'text-[#78848C]'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#0F766E]' : 'text-[#5C6870]'
          }`}
        />
      </button>

      {open &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel ?? 'Options'}
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
              maxHeight: `${menuPos.maxHeight}px`,
            }}
            className="z-[95] overflow-y-auto rounded-[13px] border border-[#171B1E]/[0.1] bg-white/98 p-1.5 shadow-[0_16px_40px_-8px_rgba(23,27,30,0.18),0_2px_6px_rgba(23,27,30,0.06)] backdrop-blur-xl"
          >
            {options.length === 0 ? (
              <div className="px-2.5 py-2 text-[12px] text-[#647078]">
                No options available
              </div>
            ) : (
              options.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelectOption(opt)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[12.5px] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                      isSelected
                        ? 'bg-[#0F766E]/[0.09] font-medium text-[#0F766E]'
                        : isHighlighted
                        ? 'bg-[#F3F6F6] text-[#171B1E]'
                        : 'text-[#2B333A] hover:bg-[#F3F6F6]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate leading-snug">{opt.label}</div>
                      {opt.description && (
                        <div className="mt-0.5 truncate text-[11px] font-normal text-[#647078]">
                          {opt.description}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
