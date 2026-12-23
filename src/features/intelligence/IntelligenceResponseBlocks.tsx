import React from 'react';
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  Cpu,
  FileCheck2,
  FlaskConical,
  ListTodo,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  IntelligenceApprovalRefBlock,
  IntelligenceNavigationAction,
  IntelligenceProjectSummaryBlock,
  IntelligenceResourceConflictBlock,
  IntelligenceResponseBlock,
  IntelligenceRiskSummaryBlock,
  IntelligenceScheduleImpactBlock,
  IntelligenceTaskRefBlock,
} from '../../engines/intelligenceEngine';
import { formatCrores } from '../../data/operationsData';

interface IntelligenceResponseBlocksProps {
  blocks?: IntelligenceResponseBlock[];
  actions?: IntelligenceNavigationAction[];
  onTriggerAction: (action: IntelligenceNavigationAction) => void;
}

function getStatusDotClass(status: string): { dot: string; text: string } {
  const s = status.toLowerCase();
  if (
    s.includes('risk') ||
    s.includes('blocked') ||
    s.includes('high') ||
    s.includes('critical') ||
    s.includes('reject')
  ) {
    return { dot: 'bg-[#C2410C]', text: 'text-[#9A3412]' };
  }
  if (
    s.includes('attention') ||
    s.includes('pending') ||
    s.includes('changes') ||
    s.includes('medium')
  ) {
    return { dot: 'bg-[#B45309]', text: 'text-[#92400E]' };
  }
  if (
    s.includes('track') ||
    s.includes('done') ||
    s.includes('approv') ||
    s.includes('complete') ||
    s.includes('progress')
  ) {
    return { dot: 'bg-[#0F766E]', text: 'text-[#0F766E]' };
  }
  return { dot: 'bg-[#71717A]', text: 'text-[#52525B]' };
}

const ProjectSummaryCard: React.FC<{
  block: IntelligenceProjectSummaryBlock;
  onOpenOperations: (projectId: string) => void;
}> = ({ block, onOpenOperations }) => {
  const tone = getStatusDotClass(block.status);
  const progressBarTone =
    block.status === 'At Risk'
      ? 'bg-[#C2410C]'
      : block.status === 'Attention'
      ? 'bg-[#B45309]'
      : 'bg-[#0F766E]';

  return (
    <div className="rounded-[14px] border border-white/90 bg-white/86 backdrop-blur-md shadow-[0_6px_20px_-10px_rgba(24,58,68,0.07)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#71717A]">
            <span className="font-mono-num font-medium text-[#52525B]">
              {block.projectId}
            </span>
            <span aria-hidden="true">·</span>
            <span>{block.sector}</span>
            <span aria-hidden="true">·</span>
            <span>{block.manager}</span>
          </div>
          <h4 className="font-display mt-1 text-[15px] font-semibold tracking-[-0.012em] text-[#18181B]">
            {block.name}
          </h4>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${tone.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
            {block.status}
          </span>
          <button
            type="button"
            onClick={() => onOpenOperations(block.projectId)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F766E] hover:text-[#115E59] transition-colors cursor-pointer"
          >
            <span>Operations</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Subtle Progress Track */}
      <div className="mt-3.5 h-[5px] w-full overflow-hidden rounded-full bg-[#EDF2F0]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${progressBarTone}`}
          style={{ width: `${Math.min(100, Math.max(4, block.progressPct))}%` }}
        />
      </div>

      {/* Compact Metric Ledger */}
      <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-[#EFF3F1] pt-3 sm:grid-cols-4">
        <div>
          <div className="text-[11px] text-[#71717A]">Completion</div>
          <div className="mt-0.5 text-[14px] font-semibold text-[#18181B] tabular-nums">
            {block.progressPct}%
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#71717A]">Health Score</div>
          <div className="mt-0.5 text-[14px] font-semibold text-[#18181B] tabular-nums">
            {block.healthScore}/100
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#71717A]">Budget Spent</div>
          <div className="mt-0.5 text-[14px] font-semibold text-[#18181B] tabular-nums">
            {formatCrores(block.budgetSpentCr)}{' '}
            <span className="font-normal text-[#71717A] text-[12px]">
              / {formatCrores(block.budgetAllocatedCr)}
            </span>
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#71717A]">Next Milestone</div>
          <div
            className="mt-0.5 truncate text-[13px] font-medium text-[#18181B]"
            title={`${block.nextMilestone} (${block.nextMilestoneDue})`}
          >
            {block.nextMilestone}
          </div>
        </div>
      </div>
    </div>
  );
};

const RiskSummaryCard: React.FC<{ block: IntelligenceRiskSummaryBlock }> = ({
  block,
}) => {
  return (
    <div className="rounded-[14px] border border-white/90 bg-white/86 backdrop-blur-md shadow-[0_6px_20px_-10px_rgba(24,58,68,0.07)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#B45309]" />
          <h4 className="font-display text-[14.5px] font-semibold tracking-[-0.01em] text-[#18181B]">
            {block.headline}
          </h4>
        </div>
        <div className="text-[12.5px] font-semibold text-[#18181B] tabular-nums">
          Health <span className="text-[#0F766E]">{block.healthScore}/100</span>
        </div>
      </div>

      {/* Unboxed hairline stat summary */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#71717A] tabular-nums">
        <span>
          <strong className="font-semibold text-[#9A3412]">
            {block.criticalCount}
          </strong>{' '}
          at risk
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-semibold text-[#92400E]">
            {block.attentionCount}
          </strong>{' '}
          attention
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-semibold text-[#18181B]">
            {block.overdueTasksCount}
          </strong>{' '}
          overdue tasks
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-semibold text-[#18181B]">
            {block.pendingApprovalsCount}
          </strong>{' '}
          pending approvals
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-semibold text-[#18181B]">
            {block.resourceConflictsCount}
          </strong>{' '}
          conflicts
        </span>
      </div>

      {block.topRisks.length > 0 && (
        <div className="mt-3.5 divide-y divide-[#EFF3F1] border-t border-[#EFF3F1]">
          {block.topRisks.map((risk, idx) => {
            const tone = getStatusDotClass(risk.severity);
            return (
              <div
                key={`${risk.label}-${idx}`}
                className="flex items-start justify-between gap-3 py-2.5 first:pt-2.5 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium text-[#18181B]">
                    <span>{risk.label}</span>
                    <span className="text-[12px] font-normal text-[#71717A]">
                      · {risk.projectName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[#52525B]">
                    {risk.detail}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 pt-0.5 text-[11.5px] font-medium ${tone.text}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                  {risk.severity}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const TaskReferenceCard: React.FC<{
  block: IntelligenceTaskRefBlock;
  onOpenTasks: (taskId: string) => void;
}> = ({ block, onOpenTasks }) => {
  const tone = getStatusDotClass(block.status);

  return (
    <div className="rounded-[13px] border border-white/90 bg-white/86 backdrop-blur-md shadow-[0_4px_16px_-10px_rgba(24,58,68,0.07)] px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#71717A]">
            <ListTodo className="h-3.5 w-3.5 text-[#0F766E]" />
            <span className="font-mono-num font-medium text-[#52525B]">
              {block.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>{block.projectName}</span>
            <span aria-hidden="true">·</span>
            <span>{block.assignee}</span>
          </div>
          <div className="mt-1 text-[13.5px] font-semibold text-[#18181B]">
            {block.title}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${tone.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
            {block.status}
          </span>
          <button
            type="button"
            onClick={() => onOpenTasks(block.taskId)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F766E] hover:text-[#115E59] transition-colors cursor-pointer"
          >
            <span>View task</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#71717A] tabular-nums">
        <span>Due {block.dueDate}</span>
        {block.overdueDays > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#9A3412]">
              Overdue {block.overdueDays}d
            </span>
          </>
        )}
        {block.blockerReason && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-[#52525B]">Blocker: {block.blockerReason}</span>
          </>
        )}
      </div>
    </div>
  );
};

const ApprovalReferenceCard: React.FC<{
  block: IntelligenceApprovalRefBlock;
  onOpenApprovals: (approvalId: string) => void;
}> = ({ block, onOpenApprovals }) => {
  const tone = getStatusDotClass(block.status);

  return (
    <div className="rounded-[13px] border border-white/90 bg-white/86 backdrop-blur-md shadow-[0_4px_16px_-10px_rgba(24,58,68,0.07)] px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#71717A]">
            <FileCheck2 className="h-3.5 w-3.5 text-[#0F766E]" />
            <span className="font-mono-num font-medium text-[#52525B]">
              {block.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>{block.category}</span>
            <span aria-hidden="true">·</span>
            <span>{block.projectName}</span>
          </div>
          <div className="mt-1 text-[13.5px] font-semibold text-[#18181B]">
            {block.title}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {block.amountLabel && (
            <span className="text-[13px] font-semibold text-[#18181B] tabular-nums">
              {block.amountLabel}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${tone.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
            {block.status}
          </span>
          <button
            type="button"
            onClick={() => onOpenApprovals(block.approvalId)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F766E] hover:text-[#115E59] transition-colors cursor-pointer"
          >
            <span>Review</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <p className="mt-2 text-[12.5px] leading-[1.5] text-[#52525B]">
        {block.waitingActivity}{' '}
        <span className="text-[#71717A] tabular-nums">
          · Due {block.dueDate}
        </span>
      </p>
    </div>
  );
};

const ResourceConflictCard: React.FC<{
  block: IntelligenceResourceConflictBlock;
  onOpenResources: () => void;
}> = ({ block, onOpenResources }) => {
  return (
    <div className="rounded-[13px] border border-[#E4E9E7] bg-white px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#71717A]">
            <Users className="h-3.5 w-3.5 text-[#B45309]" />
            <span className="font-mono-num font-medium text-[#52525B]">
              {block.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>{block.resourceKind}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#9A3412] tabular-nums">
              {block.utilisationPct}% peak load
            </span>
          </div>
          <div className="mt-1 text-[13.5px] font-semibold text-[#18181B]">
            {block.name}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenResources}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F766E] hover:text-[#115E59] transition-colors cursor-pointer shrink-0"
        >
          <span>Resources</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-1.5 text-[12.5px] leading-[1.5] text-[#52525B]">
        {block.summary}
      </p>
      {block.projectsInvolved.length > 0 && (
        <div className="mt-1.5 text-[11.5px] text-[#71717A]">
          Overlap: {block.projectsInvolved.join(' · ')}
        </div>
      )}
    </div>
  );
};

const ScheduleImpactCard: React.FC<{
  block: IntelligenceScheduleImpactBlock;
}> = ({ block }) => {
  return (
    <div className="rounded-[14px] border border-[#E4E9E7] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarClock className="h-4 w-4 shrink-0 text-[#0F766E]" />
          <div className="min-w-0">
            <h4 className="font-display text-[14.5px] font-semibold tracking-[-0.01em] text-[#18181B]">
              {block.milestoneName}
            </h4>
            <div className="text-[12px] text-[#71717A]">
              {block.projectName} · {block.affectedNodesCount} downstream
              dependencies affected
            </div>
          </div>
        </div>
        {block.additionalCostLabel && (
          <div className="text-[12.5px] font-medium text-[#52525B] tabular-nums">
            Added cost:{' '}
            <span className="font-semibold text-[#18181B]">
              {block.additionalCostLabel}
            </span>
          </div>
        )}
      </div>

      <div
        className={`mt-3.5 grid gap-3 border-t border-[#EFF3F1] pt-3 ${
          block.proposedDate ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        <div>
          <div className="text-[11px] text-[#71717A]">Baseline Plan</div>
          <div className="mt-0.5 text-[14px] font-semibold text-[#18181B] tabular-nums">
            {block.baselineDate}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#71717A]">Current Forecast</div>
          <div className="mt-0.5 text-[14px] font-semibold text-[#9A3412] tabular-nums">
            {block.forecastDate}{' '}
            <span className="text-[12px] font-medium">
              (+{block.delayDays}d)
            </span>
          </div>
        </div>
        {block.proposedDate && (
          <div>
            <div className="text-[11px] text-[#71717A]">
              Simulated Recovery
            </div>
            <div className="mt-0.5 text-[14px] font-semibold text-[#0F766E] tabular-nums">
              {block.proposedDate}
              {block.recoveredDays && block.recoveredDays > 0 ? (
                <span className="ml-1 text-[12px] font-medium">
                  (-{block.recoveredDays}d)
                </span>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function getActionIcon(type: IntelligenceNavigationAction['type']) {
  switch (type) {
    case 'ripple':
      return Cpu;
    case 'foresight':
      return FlaskConical;
    case 'operations':
      return Building2;
    case 'tasks':
      return ListTodo;
    case 'approvals':
      return FileCheck2;
    case 'resources':
      return Users;
  }
}

export const IntelligenceResponseBlocks: React.FC<
  IntelligenceResponseBlocksProps
> = ({ blocks, actions, onTriggerAction }) => {
  const hasBlocks = blocks && blocks.length > 0;
  const hasActions = actions && actions.length > 0;

  if (!hasBlocks && !hasActions) return null;

  return (
    <div className="mt-5 space-y-3">
      {hasBlocks && (
        <div className="space-y-2.5">
          {blocks.map((block, index) => {
            const key = `${block.kind}-${index}`;
            switch (block.kind) {
              case 'project-summary':
                return (
                  <ProjectSummaryCard
                    key={key}
                    block={block}
                    onOpenOperations={(projectId) =>
                      onTriggerAction({
                        type: 'operations',
                        label: 'Open Operations',
                        projectId,
                      })
                    }
                  />
                );
              case 'risk-summary':
                return <RiskSummaryCard key={key} block={block} />;
              case 'task-reference':
                return (
                  <TaskReferenceCard
                    key={key}
                    block={block}
                    onOpenTasks={(taskId) =>
                      onTriggerAction({
                        type: 'tasks',
                        label: 'Open Tasks',
                        taskId,
                      })
                    }
                  />
                );
              case 'approval-reference':
                return (
                  <ApprovalReferenceCard
                    key={key}
                    block={block}
                    onOpenApprovals={(approvalId) =>
                      onTriggerAction({
                        type: 'approvals',
                        label: 'Open Approvals',
                        approvalId,
                      })
                    }
                  />
                );
              case 'resource-conflict':
                return (
                  <ResourceConflictCard
                    key={key}
                    block={block}
                    onOpenResources={() =>
                      onTriggerAction({
                        type: 'resources',
                        label: 'Open Resources',
                      })
                    }
                  />
                );
              case 'schedule-impact':
                return <ScheduleImpactCard key={key} block={block} />;
            }
          })}
        </div>
      )}

      {hasActions && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {actions.map((action, idx) => {
            const Icon = getActionIcon(action.type);
            const isPrimaryTool =
              action.type === 'ripple' || action.type === 'foresight';
            return (
              <button
                key={`${action.type}-${idx}`}
                type="button"
                onClick={() => onTriggerAction(action)}
                className={`group inline-flex items-center gap-2 rounded-[10px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                  isPrimaryTool
                    ? 'border-[#D5E2DF] bg-[#F2F7F6] text-[#0F766E] hover:border-[#0F766E]/45 hover:bg-[#E7F2EF]'
                    : 'border-[#E4E9E7] bg-white text-[#27272A] hover:border-[#0F766E]/40 hover:text-[#0F766E]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{action.label}</span>
                {action.sublabel && (
                  <span className="hidden text-[11.5px] font-normal text-[#71717A] sm:inline">
                    · {action.sublabel}
                  </span>
                )}
                <ArrowUpRight className="h-3.5 w-3.5 text-[#71717A] transition-transform group-hover:translate-x-[1px] group-hover:-translate-y-[1px] group-hover:text-[#0F766E]" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
