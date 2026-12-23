import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RotateCcw,
  X,
} from 'lucide-react';

export type ToastTone = 'success' | 'info' | 'warning';

export interface ToastItem {
  id: number;
  message: string;
  tone?: ToastTone;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastNotificationProps {
  toast: ToastItem | null;
  onDismiss: () => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({
  toast,
  onDismiss,
}) => {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setPaused(false);
  }, [toast?.id]);

  useEffect(() => {
    if (!toast || paused) return;
    const duration = toast.onUndo ? 5200 : 3200;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [toast, paused, onDismiss]);

  if (!toast) return null;

  const tone: ToastTone = toast.tone ?? 'success';
  const Icon =
    tone === 'warning'
      ? AlertTriangle
      : tone === 'info'
      ? Info
      : CheckCircle2;

  const iconClass =
    tone === 'warning'
      ? 'text-[#F59E0B] dark:text-[#D97706]'
      : tone === 'info'
      ? 'text-[#5EEAD4] dark:text-[#0F766E]'
      : 'text-[#34D399] dark:text-[#0F766E]';

  const handleUndo = () => {
    toast.onUndo?.();
    onDismiss();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="insight-fade-in fixed bottom-5 right-4 sm:right-5 z-50 flex max-w-[min(92vw,420px)] items-center gap-2.5 rounded-[14px] border border-white/15 dark:border-[#DCE6E4] bg-[#141D24]/95 dark:bg-white/96 px-3.5 py-2.5 text-[12.5px] font-medium text-[#F4F8F7] dark:text-[#171B1E] shadow-[0_18px_42px_-12px_rgba(8,18,24,0.42)] backdrop-blur-xl"
    >
      <Icon className={`h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
      <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>

      {toast.onUndo && (
        <button
          type="button"
          onClick={handleUndo}
          className="inline-flex shrink-0 items-center gap-1 rounded-[8px] bg-white/12 dark:bg-[#0F766E]/12 px-2.5 py-1 text-[11.5px] font-semibold text-[#5EEAD4] dark:text-[#0F766E] hover:bg-white/20 dark:hover:bg-[#0F766E]/20 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{toast.undoLabel ?? 'Undo'}</span>
        </button>
      )}

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/65 dark:text-[#647178] hover:bg-white/12 dark:hover:bg-[#EEF3F2] hover:text-white dark:hover:text-[#171B1E] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
