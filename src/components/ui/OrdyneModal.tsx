import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface OrdyneModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  titleIcon?: React.ReactNode;
  ariaLabel?: string;
  closeLabel?: string;
  maxWidthClass?: string;
  footer?: React.ReactNode;
  bodyClassName?: string;
  children: React.ReactNode;
}

export const OrdyneModal: React.FC<OrdyneModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  eyebrow,
  titleIcon,
  ariaLabel,
  closeLabel = 'Close modal',
  maxWidthClass = 'max-w-[560px]',
  footer,
  bodyClassName = '',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/20 p-4 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? (typeof title === 'string' ? title : 'Dialog')}
    >
      <div
        className={`glass-panel flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-[22px] p-5 shadow-2xl`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/75 pb-4">
          <div className="min-w-0">
            {eyebrow && <div className="mb-1">{eyebrow}</div>}
            <div className="flex items-center gap-2">
              {titleIcon}
              <h2 className="font-display text-[17.5px] font-medium tracking-[-0.015em] text-[#171B1E] leading-snug">
                {title}
              </h2>
            </div>
            {subtitle && (
              <p className="mt-0.5 text-[12px] text-[#52525B]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`mt-4 flex-1 overflow-y-auto pr-0.5 ${bodyClassName}`}>
          {children}
        </div>

        {footer && (
          <div className="mt-4 flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/75 pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
