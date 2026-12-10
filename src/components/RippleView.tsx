import React from 'react';
import { ArrowLeft, ArrowRight, GitBranch, ArrowUpRight } from 'lucide-react';
import {
  OrganisationData,
  PriorityIssue,
  ProjectRecord,
  deriveIntelligenceInsight,
  formatRupeesLakhs,
} from '../data/ordyneData';

interface RippleViewProps {
  org: OrganisationData;
  onBackToOverview: () => void;
  onOpenProject: (project: ProjectRecord) => void;
  onOpenIssue: (issue: PriorityIssue) => void;
}

export const RippleView: React.FC<RippleViewProps> = ({
  org,
  onBackToOverview,
  onOpenProject,
  onOpenIssue,
}) => {
  const insight = deriveIntelligenceInsight(org);
  const activeIssues = org.issues.filter((i) => !i.resolved);

  const getProject = (id: string) => org.projects.find((p) => p.id === id);

  return (
    <div className="space-y-6">
      {/* Ripple Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Overview</span>
          </button>
          <h1 className="text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#18181B]">
            Ripple — Dependency Cascade
          </h1>
          <p className="mt-1 text-[13.5px] text-[#52525B]">
            Rule-based operational impact map across {org.name} ({org.region})
          </p>
        </div>

        <div className="glass-surface rounded-2xl px-5 py-3 flex items-center gap-6">
          <div>
            <div className="text-[11.5px] text-[#52525B]">Active Dependency Chains</div>
            <div className="text-[20px] font-semibold text-[#18181B] tabular-nums">
              {activeIssues.length}
            </div>
          </div>
          <div className="h-8 w-px bg-[#18181B]/10" />
          <div>
            <div className="text-[11.5px] text-[#52525B]">Total Exposure</div>
            <div className="text-[20px] font-semibold text-[#0F766E] tabular-nums">
              {formatRupeesLakhs(insight.totalExposureLakhs)}
            </div>
          </div>
        </div>
      </div>

      {/* Rule Evaluation Summary */}
      <div className="glass-surface-elevated rounded-[20px] p-6">
        <div className="flex items-center gap-2 text-[12px] font-mono-num text-[#0F766E]">
          <GitBranch className="h-4 w-4" />
          <span>{insight.ruleCode}</span>
        </div>
        <h2 className="mt-2 text-[19px] font-medium text-[#18181B]">{insight.headline}</h2>
        <p className="mt-1.5 text-[13.5px] text-[#52525B] max-w-4xl">{insight.consequences}</p>
      </div>

      {/* 3-Stage Cascade Map: Trigger -> Affected Site -> Downstream Impact */}
      <div className="space-y-4">
        {org.issues.map((issue) => {
          const project = getProject(issue.projectId);
          return (
            <div
              key={issue.id}
              className="glass-surface rounded-[20px] p-5 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] items-center"
              style={{ opacity: issue.resolved ? 0.55 : 1 }}
            >
              {/* Stage 1: Trigger Record */}
              <button
                type="button"
                onClick={() => onOpenIssue(issue)}
                className="rounded-xl border border-[#18181B]/8 bg-white/75 p-4 text-left hover:border-[#0F766E]/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11.5px] text-[#52525B]">
                  <span className="font-mono-num text-[#0F766E]">{issue.code}</span>
                  <span>{issue.resolved ? 'Resolved' : issue.category}</span>
                </div>
                <div className="mt-1.5 text-[14px] font-medium text-[#18181B] flex items-center justify-between gap-2">
                  <span>{issue.title}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
                </div>
                <p className="mt-1 text-[12px] text-[#52525B] line-clamp-2">{issue.reason}</p>
              </button>

              <ArrowRight className="hidden lg:block h-4 w-4 text-[#52525B]" />

              {/* Stage 2: Affected Project Node */}
              {project && (
                <button
                  type="button"
                  onClick={() => onOpenProject(project)}
                  className="rounded-xl border border-[#18181B]/8 bg-white/75 p-4 text-left hover:border-[#0F766E]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[11.5px] text-[#52525B]">
                    <span>Affected Project</span>
                    <span className="font-medium text-[#18181B]">{project.status}</span>
                  </div>
                  <div className="mt-1.5 text-[14px] font-medium text-[#18181B] flex items-center justify-between gap-2">
                    <span>{project.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
                  </div>
                  <div className="mt-1 text-[12px] text-[#52525B]">
                    Next: {project.nextMilestone} ({project.targetDate})
                  </div>
                </button>
              )}

              <ArrowRight className="hidden lg:block h-4 w-4 text-[#52525B]" />

              {/* Stage 3: Downstream Consequence */}
              <div className="rounded-xl border border-[#18181B]/8 bg-white/75 p-4">
                <div className="flex items-center justify-between text-[11.5px] text-[#52525B]">
                  <span>Downstream Consequence</span>
                  <span className="font-medium text-[#B45309] tabular-nums">
                    {issue.scheduleImpactDays}d · {formatRupeesLakhs(issue.exposureLakhs)}
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#18181B]">
                  {issue.downstreamImpact}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
