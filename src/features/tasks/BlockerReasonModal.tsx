import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Cpu } from 'lucide-react';
import { BLOCKER_REASONS, BlockerReason } from '../../data/operationsData';
import { EnrichedTask, computeDownstreamRipple } from '../../engines/operationsEngine';
import { OrdyneButton, OrdyneModal } from '../../components/ui';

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

  const rippleChain = useMemo(
    () => (task ? computeDownstreamRipple(task.id, allTasks) : []),
    [task, allTasks]
  );

  const downstreamCount = Math.max(0, rippleChain.length - 1);

  return (
    <OrdyneModal
      open={Boolean(task)}
      onClose={onClose}
      maxWidthClass="max-w-[500px]"
      ariaLabel="Mark task blocked"
      closeLabel="Cancel blocker update"
      eyebrow={
        <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#B83B28]">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>Mark task Blocked</span>
        </div>
      }
      title={task?.title ?? ''}
      subtitle={
        task ? (
          <>
            <span className="font-mono-num">{task.code}</span> · {task.projectName}
          </>
        ) : undefined
      }
      footer={
        <>
          <OrdyneButton variant="secondary" onClick={onClose}>
            Cancel
          </OrdyneButton>
          <OrdyneButton
            variant="dark"
            onClick={() => onConfirmBlocker(selectedReason, false)}
          >
            Save Blocker
          </OrdyneButton>
          <OrdyneButton
            variant="teal"
            icon={<Cpu className="h-3.5 w-3.5" />}
            onClick={() => onConfirmBlocker(selectedReason, true)}
          >
            Save &amp; Inspect Ripple
          </OrdyneButton>
        </>
      }
    >
      <div className="space-y-4">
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
      </div>
    </OrdyneModal>
  );
};
