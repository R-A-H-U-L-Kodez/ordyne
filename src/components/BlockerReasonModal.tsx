import React, { useEffect, useMemo, useState } from 'react';
import { X, AlertTriangle, ArrowRight, Waves } from 'lucide-react';
import { BLOCKER_REASONS, BlockerReason } from '../data/operationsData';
import { EnrichedTask, computeDownstreamRipple } from '../data/operationsEngine';

interface BlockerReasonModalProps {
  task: EnrichedTask | null;
  allTasks: EnrichedTask[];
  onClose: () => void;
  onConfirmBlocker: (reason: BlockerReason, inspectAfter?: boolean) => void;
}

export const BlockerReasonModal: React.FC<BlockerReasonModalProps> = ({
  task,
  allTasks,
  onClose,
  onConfirmBlocker,
}) => {
  const [selectedReason, setSelectedReason] = useState<BlockerReason>('Material delay');

  useEffect(() => {
    if (!task) return;
    setSelectedReason(task.blockerReason ?? 'Material delay');
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  const rippleChain = useMemo(
    () => (task ? computeDownstreamRipple(task.id, allTasks) : []),
    [task, allTasks]
  );

  if (!task) return null;

  const downstreamCount = Math.max(0, rippleChain.length - 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/18 p-4 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Mark task blocked"
    >
      <div className="glass-panel w-full max-w-[500px] overflow-hidden rounded-[22px] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/75 pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#B83B28]">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Mark task Blocked</span>
            </div>
            <h2 className="mt-1 text-[17px] font-medium text-[#171B1E] leading-snug">
              {task.title}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#52525B]">
              <span className="font-mono-num">{task.code}</span> · {task.projectName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel blocker update"
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="glass-inner rounded-[16px] p-4 space-y-2">
            <p className="text-[12px] font-medium text-[#171B1E]">
              Select blocker reason
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {BLOCKER_REASONS.map((reason) => {
                const active = selectedReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setSelectedReason(reason)}
                    className={`flex items-center justify-between rounded-[11px] border px-3.5 py-2.5 text-left text-[12.5px] transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C83E2B]/55 bg-[#FFF6F3] font-medium text-[#171B1E]'
                        : 'border-white/95 bg-white/80 text-[#3F3F46] hover:bg-white'
                    }`}
                  >
                    <span>{reason}</span>
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${
                        active
                          ? 'border-[#C83E2B] bg-[#C83E2B] shadow-[inset_0_0_0_2.5px_white]'
                          : 'border-[#CBD5D3]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ripple Impact Preview */}
          <div className="glass-inner rounded-[16px] p-4 space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#171B1E]">Downstream Ripple impact</span>
              <span className="text-[#52525B] tabular-nums">
                {downstreamCount} {downstreamCount === 1 ? 'task' : 'tasks'} affected
              </span>
            </div>

            {downstreamCount === 0 ? (
              <p className="text-[12px] text-[#647178]">
                No downstream dependent tasks are currently linked to this work item.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#27272A]">
                {rippleChain.map((node, idx) => (
                  <React.Fragment key={node.task.id}>
                    <span
                      className={
                        idx === 0
                          ? 'font-medium text-[#B83B28]'
                          : idx === 1
                          ? 'font-medium text-[#9A4B16]'
                          : 'text-[#3F3F46]'
                      }
                    >
                      {node.task.title}
                    </span>
                    {idx < rippleChain.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#C83E2B]" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-white/75">
            <button
              type="button"
              onClick={onClose}
              className="glass-pill h-9 rounded-full px-4 text-[12px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirmBlocker(selectedReason, false)}
              className="h-9 rounded-full bg-[#171B1E] hover:bg-[#27272A] px-4 text-[12px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Save Blocker
            </button>
            <button
              type="button"
              onClick={() => onConfirmBlocker(selectedReason, true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-4 text-[12px] font-medium text-white shadow-[0_6px_16px_-4px_rgba(15,118,110,0.4)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Waves className="h-3.5 w-3.5" />
              <span>Save & Inspect Ripple</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
