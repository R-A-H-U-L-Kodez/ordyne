import React, { useState } from 'react';
import {
  OrganisationData,
  deriveKpis,
  formatRupeesCr,
  formatRupeesLakhs,
} from '../data/ordyneData';

interface KpiRowProps {
  org: OrganisationData;
  onSelectProject: (projectId: string) => void;
}

export const KpiRow: React.FC<KpiRowProps> = ({ org, onSelectProject }) => {
  const kpis = deriveKpis(org);
  const [hoveredIdx, setHoveredIdx] = useState<{ card: string; idx: number } | null>(null);

  // Derive subtle tick heights directly from actual org projects & records
  const projectTicks = Array.from({ length: 16 }, (_, idx) => {
    const project = org.projects[idx % org.projects.length];
    const isActiveSlot = idx < Math.min(16, org.projects.length * 2);
    return {
      height: project ? Math.max(26, Math.round(project.progressPct * 0.92)) : 28,
      tone:
        !isActiveSlot
          ? 'muted'
          : project.status === 'At Risk'
          ? 'risk'
          : project.status === 'Attention'
          ? 'amber'
          : 'teal',
      label: project ? `${project.name} · ${project.progressPct}%` : '',
      projectId: project?.id,
    };
  });

  const overdueTasks = org.tasks.filter((t) => t.status === 'Open' && t.overdue);
  const overdueTicks = Array.from({ length: 16 }, (_, idx) => {
    const task = overdueTasks[idx];
    if (task) {
      return {
        height: Math.min(95, 36 + task.daysOverdue * 14),
        tone: task.criticalPath ? 'risk' : 'amber',
        label: `${task.title.slice(0, 32)}… (${task.daysOverdue}d)`,
        projectId: task.projectId,
      };
    }
    return {
      height: 22 + ((idx * 7) % 18),
      tone: 'muted',
      label: 'Within schedule',
      projectId: undefined,
    };
  });

  const pendingApprovals = org.approvals.filter((a) => a.status === 'Pending');
  const approvalBars = Array.from({ length: 16 }, (_, idx) => {
    const apr = pendingApprovals[idx % Math.max(1, pendingApprovals.length)];
    const isReal = idx < pendingApprovals.length * 3;
    if (isReal && apr) {
      const breached = apr.daysPending > apr.slaDays;
      return {
        height: Math.min(94, 30 + Math.round(apr.amountLakhs * 0.65)),
        tone: breached ? 'amber' : 'teal',
        label: `${apr.code} · ${formatRupeesLakhs(apr.amountLakhs)}`,
        projectId: apr.projectId,
      };
    }
    return {
      height: 20 + ((idx * 5) % 16),
      tone: 'muted',
      label: 'Cleared within SLA',
      projectId: undefined,
    };
  });

  // Budget utilisation segmented ticks (20 slots representing 5% increments)
  const filledBudgetTicks = Math.round((kpis.budgetUtilisedPct / 100) * 20);

  return (
    <section aria-label="Key operational metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Active Projects */}
      <article className="glass-surface rounded-[18px] p-5 flex flex-col justify-between min-h-[156px]">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#52525B]">Active Projects</h2>
            <span className="text-[11.5px] text-[#0F766E] font-medium tabular-nums">
              {org.projects.filter((p) => p.status === 'On Track').length} on track
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[32px] font-medium tracking-[-0.03em] text-[#18181B] tabular-nums leading-none">
              {kpis.activeProjects}
            </span>
            <span className="text-[12px] text-[#52525B]">live sites</span>
          </div>

          <p className="mt-1.5 text-[12px] text-[#52525B] truncate">
            {hoveredIdx?.card === 'projects'
              ? projectTicks[hoveredIdx.idx]?.label
              : `${org.region}`}
          </p>
        </div>

        <div
          className="mt-4 flex h-[32px] items-end justify-between gap-[4px]"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {projectTicks.map((bar, idx) => {
            const color =
              bar.tone === 'teal'
                ? 'bg-[#0F766E]'
                : bar.tone === 'amber'
                ? 'bg-[#D97706]'
                : bar.tone === 'risk'
                ? 'bg-[#DC2626]'
                : 'bg-[#18181B]/12';
            return (
              <button
                key={idx}
                type="button"
                aria-label={bar.label || 'Site slot'}
                onMouseEnter={() => setHoveredIdx({ card: 'projects', idx })}
                onClick={() => bar.projectId && onSelectProject(bar.projectId)}
                className="flex h-full flex-1 items-end justify-center cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-[3px] rounded-full transition-transform duration-150 ${color} ${
                    hoveredIdx?.card === 'projects' && hoveredIdx.idx === idx ? 'scale-x-150' : ''
                  }`}
                  style={{ height: `${bar.height}%` }}
                />
              </button>
            );
          })}
        </div>
      </article>

      {/* 2. Tasks Overdue */}
      <article className="glass-surface rounded-[18px] p-5 flex flex-col justify-between min-h-[156px]">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#52525B]">Tasks Overdue</h2>
            <span className="text-[11.5px] text-[#B45309] font-medium tabular-nums">
              {kpis.criticalOverdueCount} critical path
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[32px] font-medium tracking-[-0.03em] text-[#18181B] tabular-nums leading-none">
              {kpis.overdueTasksCount}
            </span>
            <span className="text-[12px] text-[#52525B]">
              of {org.tasks.filter((t) => t.status === 'Open').length} open
            </span>
          </div>

          <p className="mt-1.5 text-[12px] text-[#52525B] truncate">
            {hoveredIdx?.card === 'overdue'
              ? overdueTicks[hoveredIdx.idx]?.label
              : kpis.overdueTasksCount === 0
              ? 'All scheduled site tasks on time'
              : 'Requires site-lead clearance'}
          </p>
        </div>

        <div
          className="mt-4 flex h-[32px] items-end justify-between gap-[4px]"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {overdueTicks.map((bar, idx) => {
            const color =
              bar.tone === 'risk'
                ? 'bg-[#DC2626]'
                : bar.tone === 'amber'
                ? 'bg-[#D97706]'
                : 'bg-[#18181B]/12';
            return (
              <button
                key={idx}
                type="button"
                aria-label={bar.label}
                onMouseEnter={() => setHoveredIdx({ card: 'overdue', idx })}
                onClick={() => bar.projectId && onSelectProject(bar.projectId)}
                className="flex h-full flex-1 items-end justify-center cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-[3px] rounded-full transition-transform duration-150 ${color} ${
                    hoveredIdx?.card === 'overdue' && hoveredIdx.idx === idx ? 'scale-x-150' : ''
                  }`}
                  style={{ height: `${bar.height}%` }}
                />
              </button>
            );
          })}
        </div>
      </article>

      {/* 3. Pending Approvals */}
      <article className="glass-surface rounded-[18px] p-5 flex flex-col justify-between min-h-[156px]">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#52525B]">Pending Approvals</h2>
            <span className="text-[11.5px] text-[#0F766E] font-medium tabular-nums">
              {formatRupeesLakhs(kpis.pendingApprovalLakhs)}
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[32px] font-medium tracking-[-0.03em] text-[#18181B] tabular-nums leading-none">
              {kpis.pendingApprovalsCount}
            </span>
            <span className="text-[12px] text-[#52525B]">awaiting sign-off</span>
          </div>

          <p className="mt-1.5 text-[12px] text-[#52525B] truncate">
            {hoveredIdx?.card === 'approvals'
              ? approvalBars[hoveredIdx.idx]?.label
              : `${
                  pendingApprovals.filter((a) => a.daysPending > a.slaDays).length
                } past commercial SLA`}
          </p>
        </div>

        <div
          className="mt-4 flex h-[32px] items-end justify-between gap-[4px]"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {approvalBars.map((bar, idx) => {
            const color =
              bar.tone === 'amber'
                ? 'bg-[#D97706]'
                : bar.tone === 'teal'
                ? 'bg-[#0F766E]'
                : 'bg-[#18181B]/12';
            return (
              <button
                key={idx}
                type="button"
                aria-label={bar.label}
                onMouseEnter={() => setHoveredIdx({ card: 'approvals', idx })}
                onClick={() => bar.projectId && onSelectProject(bar.projectId)}
                className="flex h-full flex-1 items-end justify-center cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-[3px] rounded-full transition-transform duration-150 ${color} ${
                    hoveredIdx?.card === 'approvals' && hoveredIdx.idx === idx ? 'scale-x-150' : ''
                  }`}
                  style={{ height: `${bar.height}%` }}
                />
              </button>
            );
          })}
        </div>
      </article>

      {/* 4. Budget Utilised */}
      <article className="glass-surface rounded-[18px] p-5 flex flex-col justify-between min-h-[156px]">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#52525B]">Budget Utilised</h2>
            <span className="text-[11.5px] text-[#0F766E] font-medium tabular-nums">
              {formatRupeesCr(kpis.totalBudgetCr)} cap
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[32px] font-medium tracking-[-0.03em] text-[#18181B] tabular-nums leading-none">
              {kpis.budgetUtilisedPct.toFixed(1)}%
            </span>
          </div>

          <p className="mt-1.5 text-[12px] text-[#52525B] tabular-nums truncate">
            {formatRupeesCr(kpis.totalSpentCr)} deployed of {formatRupeesCr(kpis.totalBudgetCr)}
          </p>
        </div>

        {/* 20-tick proportional budget utilisation strip */}
        <div className="mt-4 flex h-[32px] items-end gap-[3px]" aria-label={`Budget utilised ${kpis.budgetUtilisedPct.toFixed(1)}%`}>
          {Array.from({ length: 20 }).map((_, idx) => {
            const isFilled = idx < filledBudgetTicks;
            const isNearCap = isFilled && idx >= 15;
            return (
              <span
                key={idx}
                className={`flex-1 rounded-[2px] transition-colors ${
                  !isFilled
                    ? 'bg-[#18181B]/10 h-[14px]'
                    : isNearCap
                    ? 'bg-[#D97706] h-[22px]'
                    : 'bg-[#0F766E] h-[20px]'
                }`}
              />
            );
          })}
        </div>
      </article>
    </section>
  );
};
