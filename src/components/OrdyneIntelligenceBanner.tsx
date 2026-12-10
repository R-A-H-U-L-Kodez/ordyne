import React from 'react';
import { GitBranch, ArrowUpRight, ShieldAlert, CheckCircle2 } from 'lucide-react';
import {
  OrganisationData,
  ProjectRecord,
  PriorityIssue,
  deriveIntelligenceInsight,
  formatRupeesLakhs,
} from '../data/ordyneData';

interface OrdyneIntelligenceBannerProps {
  org: OrganisationData;
  onOpenProject: (project: ProjectRecord) => void;
  onOpenIssue: (issue: PriorityIssue) => void;
  onOpenRipple: () => void;
}

export const OrdyneIntelligenceBanner: React.FC<OrdyneIntelligenceBannerProps> = ({
  org,
  onOpenProject,
  onOpenIssue,
  onOpenRipple,
}) => {
  const insight = deriveIntelligenceInsight(org);

  const affectedProjects = org.projects.filter((p) =>
    insight.affectedProjectIds.includes(p.id)
  );
  const affectedIssues = org.issues.filter((i) =>
    insight.affectedIssueIds.includes(i.id)
  );

  const isNominal = insight.severity === 'Nominal';

  return (
    <section
      aria-label="Ordyne Intelligence"
      className="glass-surface-elevated rounded-[20px] p-6"
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#52525B]">
          {isNominal ? (
            <CheckCircle2 className="h-4 w-4 text-[#0F766E] shrink-0" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-[#0F766E] shrink-0" />
          )}
          <span className="font-semibold text-[#18181B]">Ordyne Intelligence</span>
          <span aria-hidden="true">·</span>
          <span>Rule-Based Dependency Evaluation</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-[#0F766E]">{insight.ruleCode}</span>
        </div>

        <button
          type="button"
          onClick={onOpenRipple}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#0F766E] hover:text-[#115E59] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded"
        >
          <GitBranch className="h-3.5 w-3.5" />
          <span>Trace dependency chain in Ripple</span>
        </button>
      </div>

      {/* Prominent Operational Headline */}
      <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <h2 className="text-[20px] font-medium tracking-[-0.02em] text-[#18181B] leading-snug">
            {insight.headline}
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#52525B]">
            {insight.issueSummary}
          </p>
        </div>

        {!isNominal && (
          <div className="flex items-center gap-6 shrink-0 border-t border-[#18181B]/8 pt-3 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
            <div>
              <div className="text-[11.5px] text-[#52525B]">Quantified Exposure</div>
              <div className="mt-0.5 text-[22px] font-semibold text-[#18181B] tabular-nums">
                {formatRupeesLakhs(insight.totalExposureLakhs)}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#52525B]">Projected Slip</div>
              <div className="mt-0.5 text-[22px] font-semibold text-[#B45309] tabular-nums">
                {insight.slipDays} days
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Structured 2-Column Rule Reason & Downstream Consequences */}
      <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#18181B]/8 pt-4 md:grid-cols-2">
        <div>
          <div className="text-[11.5px] font-medium text-[#52525B]">
            Why this rule triggered
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[#18181B]">
            {insight.reason}
          </p>
        </div>

        <div>
          <div className="text-[11.5px] font-medium text-[#52525B]">
            Downstream operational consequences
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[#18181B]">
            {insight.consequences}
          </p>
        </div>
      </div>

      {/* Direct Links to Affected Records */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#18181B]/8 pt-3.5 text-[12px]">
        <span className="text-[#52525B]">Affected records:</span>
        {affectedProjects.map((project) => (
          <button
            key={project.id}
            type="button"
            onClick={() => onOpenProject(project)}
            className="inline-flex items-center gap-1 font-medium text-[#18181B] hover:text-[#0F766E] underline decoration-[#18181B]/20 underline-offset-4 hover:decoration-[#0F766E] transition-colors cursor-pointer"
          >
            <span>{project.name}</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        ))}
        {affectedIssues.map((issue) => (
          <button
            key={issue.id}
            type="button"
            onClick={() => onOpenIssue(issue)}
            className="inline-flex items-center gap-1 font-mono-num font-medium text-[#0F766E] hover:text-[#115E59] underline decoration-[#0F766E]/30 underline-offset-4 transition-colors cursor-pointer"
          >
            <span>{issue.code}</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        ))}
      </div>
    </section>
  );
};
