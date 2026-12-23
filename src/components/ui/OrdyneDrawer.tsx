import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface OrdyneDrawerProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  closeLabel?: string;
  maxWidthClass?: string;
  header: React.ReactNode;
  footer?: React.ReactNode;
  headerClassName?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export const OrdyneDrawer: React.FC<OrdyneDrawerProps> = ({
  open,
  onClose,
  ariaLabel,
  closeLabel = 'Close drawer',
  maxWidthClass = 'max-w-[540px]',
  header,
  footer,
  headerClassName = '',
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
      className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/18 backdrop-blur-[4px] p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <aside
        className={`glass-panel flex h-full w-full ${maxWidthClass} flex-col rounded-[22px] shadow-2xl overflow-hidden`}
      >
        <div
          className={`flex shrink-0 items-start justify-between gap-3 border-b border-white/75 px-5 py-4 ${headerClassName}`}
        >
          <div className="min-w-0 flex-1">{header}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto px-5 py-4 ${bodyClassName}`}>
          {children}
        </div>

        {footer && (
          <div className="shrink-0 border-t border-white/75 px-5 py-3.5">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
};
