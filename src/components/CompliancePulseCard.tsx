import React, { useState } from 'react';
import { CompliancePolicy } from '../data/dashboardData';
import { OverviewOperationalIndicators } from '../data/operationsEngine';

interface CompliancePulseCardProps {
  title: string;
  coverageLabel: string;
  policies: CompliancePolicy[];
  onTogglePolicyStatus: (id: string) => void;
  onActivateAll: () => void;
  onResetPolicies: () => void;
  indicators?: OverviewOperationalIndicators;
}

type HealthBucketKey = 'normal' | 'attention' | 'critical';

export const CompliancePulseCard: React.FC<CompliancePulseCardProps> = ({
  title,
  indicators,
}) => {
  const [hoveredBucket, setHoveredBucket] = useState<HealthBucketKey | null>(null);

  const normalCount = indicators ? indicators.normalProjects : 7;
  const attentionCount = indicators ? indicators.attentionProjects : 3;
  const criticalCount = indicators ? indicators.criticalProjects : 2;
  const healthScore = indicators ? indicators.healthScore : 82;

  const healthBuckets: {
    key: HealthBucketKey;
    count: number;
    label: string;
    dotClass: string;
    accentTextClass: string;
  }[] = [
    {
      key: 'normal',
      count: normalCount,
      label: 'projects operating normally',
      dotClass: 'bg-[#248A84]',
      accentTextClass: 'text-[#1D736E]',
    },
    {
      key: 'attention',
      count: attentionCount,
      label: 'projects need attention',
      dotClass: 'bg-[#EE9553]',
      accentTextClass: 'text-[#B56522]',
    },
    {
      key: 'critical',
      count: criticalCount,
      label: 'projects at critical risk',
      dotClass: 'bg-[#E05E43]',
      accentTextClass: 'text-[#C2452B]',
    },
  ];

  // Helper for SVG semicircle arc path (angle 180 = left horizontal, 0 = right horizontal)
  const describeArc = (
    cx: number,
    cy: number,
    r: number,
    startDeg: number,
    endDeg: number
  ) => {
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad(startDeg));
    const y1 = cy - r * Math.sin(rad(startDeg));
    const x2 = cx + r * Math.cos(rad(endDeg));
    const y2 = cy - r * Math.sin(rad(endDeg));
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

  // Compute proportional semicircular arc angles across the 3 live health buckets
  const totalActive = Math.max(1, normalCount + attentionCount + criticalCount);
  const nonZeroBuckets = [normalCount, attentionCount, criticalCount].filter((c) => c > 0).length;
  const gapDeg = 14;
  const usableDeg = 179 - Math.max(0, nonZeroBuckets - 1) * gapDeg;

  const normalSpan = normalCount > 0 ? Math.max(12, (normalCount / totalActive) * usableDeg) : 0;
  const attentionSpan =
    attentionCount > 0 ? Math.max(12, (attentionCount / totalActive) * usableDeg) : 0;
  const criticalSpan =
    criticalCount > 0 ? Math.max(12, (criticalCount / totalActive) * usableDeg) : 0;

  const spanSum = normalSpan + attentionSpan + criticalSpan || 1;
  const normNormal = (normalSpan / spanSum) * usableDeg;
  const normAttention = (attentionSpan / spanSum) * usableDeg;
  const normCritical = (criticalSpan / spanSum) * usableDeg;

  let cursor = 180;
  const normalArc =
    normalCount > 0
      ? { start: cursor, end: (cursor = Math.max(1, cursor - normNormal)) }
      : null;
  if (normalArc && (attentionCount > 0 || criticalCount > 0)) cursor -= gapDeg;

  const attentionArc =
    attentionCount > 0
      ? { start: cursor, end: (cursor = Math.max(1, cursor - normAttention)) }
      : null;
  if (attentionArc && criticalCount > 0) cursor -= gapDeg;

  const criticalArc =
    criticalCount > 0
      ? { start: cursor, end: Math.max(1, cursor - normCritical) }
      : null;

  const getOpacity = (bucket: HealthBucketKey) =>
    hoveredBucket && hoveredBucket !== bucket ? 0.32 : 1;

  return (
    <section
      aria-label={title}
      className="glass-panel-soft rounded-[22px] p-4.5 sm:p-5 flex flex-col justify-between"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16.5px] font-medium tracking-[-0.015em] text-[#171B1E]">
          {title}
        </h2>
      </div>

      {/* 3-Segment Semi-Circular Gradient Arc Gauge reflecting live portfolio health */}
      <div className="relative mx-auto mt-1 flex w-full max-w-[228px] flex-col items-center">
        <svg
          viewBox="0 0 220 116"
          className="w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="healthSegNormal" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1D8782" />
              <stop offset="55%" stopColor="#43ACA0" />
              <stop offset="100%" stopColor="#8BD1C2" />
            </linearGradient>
            <linearGradient id="healthSegAttention" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F2B877" />
              <stop offset="55%" stopColor="#EF9659" />
              <stop offset="100%" stopColor="#EC7C45" />
            </linearGradient>
            <linearGradient id="healthSegCritical" x1="0%" y1="0%" x2="20%" y2="100%">
              <stop offset="0%" stopColor="#E66D4E" />
              <stop offset="100%" stopColor="#D64F38" />
            </linearGradient>
          </defs>

          {/* Segment 1: projects operating normally */}
          {normalArc && (
            <path
              d={describeArc(110, 102, 74, normalArc.start, normalArc.end)}
              fill="none"
              stroke="url(#healthSegNormal)"
              strokeWidth="14.5"
              strokeLinecap="round"
              opacity={getOpacity('normal')}
              className="transition-opacity duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredBucket('normal')}
              onMouseLeave={() => setHoveredBucket(null)}
            />
          )}

          {/* Segment 2: projects need attention */}
          {attentionArc && (
            <path
              d={describeArc(110, 102, 74, attentionArc.start, attentionArc.end)}
              fill="none"
              stroke="url(#healthSegAttention)"
              strokeWidth="14.5"
              strokeLinecap="round"
              opacity={getOpacity('attention')}
              className="transition-opacity duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredBucket('attention')}
              onMouseLeave={() => setHoveredBucket(null)}
            />
          )}

          {/* Segment 3: projects at critical risk */}
          {criticalArc && (
            <path
              d={describeArc(110, 102, 74, criticalArc.start, criticalArc.end)}
              fill="none"
              stroke="url(#healthSegCritical)"
              strokeWidth="14.5"
              strokeLinecap="round"
              opacity={getOpacity('critical')}
              className="transition-opacity duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredBucket('critical')}
              onMouseLeave={() => setHoveredBucket(null)}
            />
          )}
        </svg>

        {/* Centered Metric Value inside Arch */}
        <div className="pointer-events-none absolute bottom-[8px] flex flex-col items-center text-center">
          <span className="text-[11px] font-normal text-[#5C534D]">
            Health Score
          </span>
          <div className="mt-0.5 flex items-baseline justify-center tabular-nums leading-none">
            <span className="text-[29px] font-semibold tracking-[-0.025em] text-[#171B1E]">
              {healthScore}
            </span>
            <span className="text-[15px] font-medium text-[#697278]">/100</span>
          </div>
        </div>
      </div>

      {/* Inner Frosted Project Health Breakdown */}
      <div className="glass-inner mt-3 rounded-[16px] px-3.5 py-2.5 space-y-2">
        {healthBuckets.map((item) => (
          <div
            key={item.key}
            onMouseEnter={() => setHoveredBucket(item.key)}
            onMouseLeave={() => setHoveredBucket(null)}
            className={`flex items-center gap-2.5 rounded-md py-0.5 transition-opacity duration-150 cursor-default ${
              hoveredBucket && hoveredBucket !== item.key ? 'opacity-50' : 'opacity-100'
            }`}
          >
            <span
              className={`h-[7px] w-[7px] shrink-0 rounded-full ${item.dotClass}`}
              aria-hidden="true"
            />
            <span className="text-[12px] text-[#262E34] leading-snug">
              <span className={`font-semibold tabular-nums ${item.accentTextClass}`}>
                {item.count}
              </span>{' '}
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
