import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  OrganisationData,
  PriorityIssue,
  formatRupeesLakhs,
} from '../data/ordyneData';

interface PriorityAttentionCardProps {
  org: OrganisationData;
  onOpenIssue: (issue: PriorityIssue) => void;
}

export const PriorityAttentionCard: React.FC<PriorityAttentionCardProps> = ({
  org,
  onOpenIssue,
}) => {
  const activeCount = org.issues.filter((i) => !i.resolved).length;

  const getProjectName = (projectId: string) =>
    org.projects.find((p) => p.id === projectId)?.name ?? 'Site Project';

  return (
    <section
      aria-label="Priority Attention"
      className="glass-surface rounded-[20px] p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#18181B]">
              Priority Attention
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#52525B]">
              Operational bottlenecks requiring immediate intervention
            </p>
          </div>
          <span className="text-[12px] font-medium text-[#52525B] tabular-nums whitespace-nowrap pt-0.5">
            {activeCount} of {org.issues.length} open
          </span>
        </div>

        {/* Three Priority Operational Issues */}
        <div className="mt-5 divide-y divide-[#18181B]/8">
          {org.issues.slice(0, 3).map((issue) => {
            const projectName = getProjectName(issue.projectId);
            const severityColor =
              issue.resolved
                ? 'text-[#0F766E]'
                : issue.severity === 'Critical'
                ? 'text-[#B91C1C]'
                : issue.severity === 'High'
                ? 'text-[#B45309]'
                : 'text-[#0F766E]';

            return (
              <div
                key={issue.id}
                className="py-4 first:pt-1 last:pb-0 transition-opacity"
                style={{ opacity: issue.resolved ? 0.62 : 1 }}
              >
                {/* Clean unboxed metadata row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                  <div className="flex items-center gap-2 text-[#52525B]">
                    <span className={`font-semibold ${severityColor}`}>
                      {issue.resolved ? 'Resolved' : `${issue.severity} Severity`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{issue.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#52525B]">{issue.code}</span>
                  </div>

                  <span className="text-[11.5px] font-medium text-[#18181B] tabular-nums">
                    {formatRupeesLakhs(issue.exposureLakhs)} · {issue.scheduleImpactDays}d impact
                  </span>
                </div>

                {/* Title & Affected Project */}
                <h3 className="mt-1.5 text-[14.5px] font-medium text-[#18181B] leading-snug">
                  {issue.title}
                </h3>

                <p className="mt-1 text-[12.5px] leading-relaxed text-[#52525B]">
                  {issue.reason}
                </p>

                {/* Affected Project & Open Record Action */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-[#52525B]">
                    Project:{' '}
                    <span className="font-medium text-[#18181B]">{projectName}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenIssue(issue)}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0F766E] hover:text-[#115E59] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded"
                  >
                    {issue.resolved ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>View record</span>
                      </>
                    ) : (
                      <>
                        <span>Open record</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
