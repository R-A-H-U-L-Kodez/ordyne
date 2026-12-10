import React, { useState } from 'react';
import { Info, ArrowUpRight } from 'lucide-react';
import {
  OrganisationData,
  ProjectRecord,
  deriveOperationalHealth,
  formatRupeesCr,
} from '../data/ordyneData';

interface OperationalHealthCardProps {
  org: OrganisationData;
  onSelectProject: (project: ProjectRecord) => void;
}

export const OperationalHealthCard: React.FC<OperationalHealthCardProps> = ({
  org,
  onSelectProject,
}) => {
  const [showFormula, setShowFormula] = useState(false);
  const health = deriveOperationalHealth(org);

  // Pick 3 most relevant projects (prioritising At Risk -> Attention -> highest budget On Track)
  const statusWeight: Record<ProjectRecord['status'], number> = {
    'At Risk': 0,
    Attention: 1,
    'On Track': 2,
  };
  const topProjects = [...org.projects]
    .sort((a, b) => {
      if (statusWeight[a.status] !== statusWeight[b.status]) {
        return statusWeight[a.status] - statusWeight[b.status];
      }
      return b.budgetCr - a.budgetCr;
    })
    .slice(0, 3);

  const totalProjects = Math.max(1, org.projects.length);

  // SVG semicircular 3-segment arc helper (180 deg = left, 0 deg = right)
  const describeArc = (cx: number, cy: number, r: number, startDeg: number, endDeg: number) => {
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad(startDeg));
    const y1 = cy - r * Math.sin(rad(startDeg));
    const x2 = cx + r * Math.cos(rad(endDeg));
    const y2 = cy - r * Math.sin(rad(endDeg));
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

  // Proportional arc spans across 180 degrees with 10-degree breathing gaps
  const gap = 10;
  const usable = 180 - gap * 2;
  const onTrackSpan = Math.max(24, Math.round((health.onTrackCount / totalProjects) * usable));
  const attentionSpan = Math.max(
    18,
    Math.round((health.attentionCount / totalProjects) * usable)
  );
  const atRiskSpan = Math.max(14, usable - onTrackSpan - attentionSpan);

  const seg1Start = 180;
  const seg1End = seg1Start - onTrackSpan;
  const seg2Start = seg1End - gap;
  const seg2End = Math.max(gap + 14, seg2Start - attentionSpan);
  const seg3Start = seg2End - gap;
  const seg3End = Math.max(0, seg3Start - atRiskSpan);

  return (
    <section
      aria-label="Operational Health"
      className="glass-surface rounded-[20px] p-6 flex flex-col justify-between relative"
    >
      {/* Card Header + Formula Hover Explanation */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#18181B]">
            Operational Health
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#52525B]">
            Composite index across schedules, tasks, and SLA clearance
          </p>
        </div>

        <div
          className="relative"
          onMouseEnter={() => setShowFormula(true)}
          onMouseLeave={() => setShowFormula(false)}
        >
          <button
            type="button"
            onFocus={() => setShowFormula(true)}
            onBlur={() => setShowFormula(false)}
            onClick={() => setShowFormula((v) => !v)}
            aria-label="How operational health score is calculated"
            className="flex items-center gap-1.5 rounded-lg border border-[#18181B]/10 bg-white/75 px-2.5 py-1.5 text-[11.5px] font-medium text-[#52525B] hover:text-[#18181B] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            <Info className="h-3.5 w-3.5 text-[#0F766E]" />
            <span>Score logic</span>
          </button>

          {showFormula && (
            <div
              role="tooltip"
              className="absolute right-0 top-10 z-40 w-[290px] rounded-2xl border border-[#18181B]/10 bg-white/96 p-4 shadow-xl backdrop-blur-xl"
            >
              <div className="text-[12px] font-semibold text-[#18181B]">
                Rule-Based Health Calculation
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#52525B]">
                Starts at 100 and deducts deterministic weights from active operational records:
              </p>
              <div className="mt-3 space-y-1.5 border-t border-[#18181B]/8 pt-2.5 text-[11.5px] tabular-nums">
                <div className="flex justify-between text-[#52525B]">
                  <span>Base score</span>
                  <span className="font-medium text-[#18181B]">100</span>
                </div>
                <div className="flex justify-between text-[#52525B]">
                  <span>At Risk projects ({health.atRiskCount} × −10)</span>
                  <span className="font-medium text-[#B91C1C]">−{health.atRiskPenalty}</span>
                </div>
                <div className="flex justify-between text-[#52525B]">
                  <span>Attention projects ({health.attentionCount} × −4)</span>
                  <span className="font-medium text-[#B45309]">−{health.attentionPenalty}</span>
                </div>
                <div className="flex justify-between text-[#52525B]">
                  <span>Overdue tasks ({health.overdueTaskCount} × −2)</span>
                  <span className="font-medium text-[#B45309]">−{health.overduePenalty}</span>
                </div>
                <div className="flex justify-between text-[#52525B]">
                  <span>SLA-breached approvals ({health.overdueApprovalCount} × −4)</span>
                  <span className="font-medium text-[#B45309]">−{health.approvalPenalty}</span>
                </div>
                <div className="flex justify-between border-t border-[#18181B]/8 pt-1.5 font-semibold text-[#18181B]">
                  <span>Current Health Score</span>
                  <span className="text-[#0F766E]">{health.score} / 100</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Large Segmented Arc Gauge + Status Breakdown */}
      <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-[220px_1fr] items-center">
        {/* Segmented Semicircle Gauge */}
        <div
          className="relative mx-auto flex w-full max-w-[220px] flex-col items-center cursor-help"
          onMouseEnter={() => setShowFormula(true)}
          onMouseLeave={() => setShowFormula(false)}
        >
          <svg viewBox="0 0 220 120" className="w-full overflow-visible" aria-hidden="true">
            {/* Subtle track */}
            <path
              d={describeArc(110, 104, 78, 180, 0)}
              fill="none"
              stroke="rgba(24,24,27,0.06)"
              strokeWidth="14"
              strokeLinecap="round"
            />
            {/* On Track Segment — Operational Teal */}
            {health.onTrackCount > 0 && (
              <path
                d={describeArc(110, 104, 78, seg1Start, seg1End)}
                fill="none"
                stroke="#0F766E"
                strokeWidth="14"
                strokeLinecap="round"
              />
            )}
            {/* Attention Segment — Muted Amber */}
            {health.attentionCount > 0 && (
              <path
                d={describeArc(110, 104, 78, seg2Start, seg2End)}
                fill="none"
                stroke="#D97706"
                strokeWidth="14"
                strokeLinecap="round"
              />
            )}
            {/* At Risk Segment — Muted Crimson */}
            {health.atRiskCount > 0 && (
              <path
                d={describeArc(110, 104, 78, seg3Start, seg3End)}
                fill="none"
                stroke="#DC2626"
                strokeWidth="14"
                strokeLinecap="round"
              />
            )}
          </svg>

          <div className="pointer-events-none absolute bottom-[6px] flex flex-col items-center text-center">
            <span className="text-[36px] font-semibold tracking-[-0.03em] text-[#18181B] tabular-nums leading-none">
              {health.score}
            </span>
            <span className="mt-1 text-[11.5px] text-[#52525B] tabular-nums">out of 100</span>
          </div>
        </div>

        {/* On Track / Attention / At Risk Breakdown */}
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-[#18181B]">On Track</span>
              <span className="text-[#0F766E] font-medium tabular-nums">
                {health.onTrackCount} projects
              </span>
            </div>
            <div className="h-[5px] w-full rounded-full bg-[#18181B]/7 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                style={{ width: `${(health.onTrackCount / totalProjects) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-[#18181B]">Attention</span>
              <span className="text-[#B45309] font-medium tabular-nums">
                {health.attentionCount} projects
              </span>
            </div>
            <div className="h-[5px] w-full rounded-full bg-[#18181B]/7 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D97706] transition-all duration-300"
                style={{ width: `${(health.attentionCount / totalProjects) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-[#18181B]">At Risk</span>
              <span className="text-[#B91C1C] font-medium tabular-nums">
                {health.atRiskCount} {health.atRiskCount === 1 ? 'project' : 'projects'}
              </span>
            </div>
            <div className="h-[5px] w-full rounded-full bg-[#18181B]/7 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#DC2626] transition-all duration-300"
                style={{ width: `${(health.atRiskCount / totalProjects) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Three Most Relevant Projects */}
      <div className="mt-6 border-t border-[#18181B]/8 pt-4">
        <div className="mb-2.5 flex items-center justify-between text-[11.5px] font-medium text-[#52525B]">
          <span>Most relevant projects</span>
          <span>Status</span>
        </div>

        <div className="divide-y divide-[#18181B]/7">
          {topProjects.map((project) => {
            const statusTextClass =
              project.status === 'At Risk'
                ? 'text-[#B91C1C]'
                : project.status === 'Attention'
                ? 'text-[#B45309]'
                : 'text-[#0F766E]';
            return (
              <button
                key={project.id}
                type="button"
                onClick={() => onSelectProject(project)}
                className="group flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-white/50 rounded-lg px-2 -mx-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[13.5px] font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors truncate">
                    <span className="truncate">{project.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#52525B] tabular-nums">
                    {project.location} · {formatRupeesCr(project.spentCr)} / {formatRupeesCr(project.budgetCr)} · {project.progressPct}%
                  </div>
                </div>

                <span className={`shrink-0 text-[12px] font-medium ${statusTextClass}`}>
                  {project.status}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
