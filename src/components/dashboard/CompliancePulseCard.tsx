import React, { useState } from 'react';
import { CompliancePolicy } from '../../data/demo-organization';
import { OverviewOperationalIndicators } from '../../engine/metrics-engine';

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
  const [selectedBucket, setSelectedBucket] = useState<HealthBucketKey | null>(null);

  const normalCount = indicators ? indicators.normalProjects : 7;
  const attentionCount = indicators ? indicators.attentionProjects : 3;
  const criticalCount = indicators ? indicators.criticalProjects : 2;
  const healthScore = indicators ? indicators.healthScore : 82;
  const totalActive = Math.max(1, normalCount + attentionCount + criticalCount);

  const activeBucket = hoveredBucket ?? selectedBucket;

  const healthBuckets: {
    key: HealthBucketKey;
    count: number;
    pct: number;
    shortTitle: string;
    label: string;
    dotClass: string;
    accentTextClass: string;
    activeRowBg: string;
    strokeUrl: string;
    glowColor: string;
  }[] = [
    {
      key: 'normal',
      count: normalCount,
      pct: Math.round((normalCount / totalActive) * 100),
      shortTitle: 'Normal',
      label: 'projects operating normally',
      dotClass: 'bg-[#248A84]',
      accentTextClass: 'text-[#1D736E] dark:text-[#45D1C2]',
      activeRowBg: 'bg-[#E6F4F2]/80 dark:bg-[#0F766E]/24',
      strokeUrl: 'url(#healthSegNormal)',
      glowColor: 'rgba(29, 135, 130, 0.24)',
    },
    {
      key: 'attention',
      count: attentionCount,
      pct: Math.round((attentionCount / totalActive) * 100),
      shortTitle: 'Attention',
      label: 'projects need attention',
      dotClass: 'bg-[#EE9553]',
      accentTextClass: 'text-[#B56522] dark:text-[#F6B95E]',
      activeRowBg: 'bg-[#FDF0E3]/85 dark:bg-[#B45309]/24',
      strokeUrl: 'url(#healthSegAttention)',
      glowColor: 'rgba(239, 150, 89, 0.28)',
    },
    {
      key: 'critical',
      count: criticalCount,
      pct: Math.round((criticalCount / totalActive) * 100),
      shortTitle: 'Critical Risk',
      label: 'projects at critical risk',
      dotClass: 'bg-[#E05E43]',
      accentTextClass: 'text-[#C2452B] dark:text-[#F88373]',
      activeRowBg: 'bg-[#FDECE7]/85 dark:bg-[#C83E2B]/24',
      strokeUrl: 'url(#healthSegCritical)',
      glowColor: 'rgba(214, 79, 56, 0.28)',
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

  const activeBucketMeta = activeBucket
    ? healthBuckets.find((b) => b.key === activeBucket) ?? null
    : null;

  // Semicircular track path & focused single-status radial gauge geometry
  const radius = 74;
  const semiCircumference = Math.PI * radius;
  const focusedRatio = activeBucketMeta ? activeBucketMeta.count / totalActive : 0;
  const focusedDashOffset = semiCircumference * (1 - Math.max(0.04, focusedRatio));

  const toggleBucket = (key: HealthBucketKey) => {
    setSelectedBucket((prev) => (prev === key ? null : key));
  };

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
        {selectedBucket && (
          <button
            type="button"
            onClick={() => setSelectedBucket(null)}
            className="text-[11px] font-medium text-[#0F766E] hover:text-[#0B5E57] transition-colors cursor-pointer"
          >
            All
          </button>
        )}
      </div>

      {/* Dynamic Semi-Circular Gradient Arc Gauge reflecting Overall / Normal / Attention / Risk */}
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

          {/* Subtle frosted semicircular track — adapts cleanly to light and dark glass */}
          <path
            d={describeArc(110, 102, radius, 180, 0)}
            fill="none"
            stroke="currentColor"
            className="text-[#171B1E]/[0.075] dark:text-white/[0.11]"
            strokeWidth="14.5"
            strokeLinecap="round"
          />

          {activeBucketMeta ? (
            /* Focused Single-Status Radial Progress Arc (changes dynamically for Normal / Attention / Risk) */
            <path
              d={describeArc(110, 102, radius, 180, 0)}
              fill="none"
              stroke={activeBucketMeta.strokeUrl}
              strokeWidth="15.5"
              strokeLinecap="round"
              strokeDasharray={semiCircumference}
              strokeDashoffset={focusedDashOffset}
              style={{
                filter: `drop-shadow(0 4px 10px ${activeBucketMeta.glowColor})`,
                transition: 'stroke-dashoffset 420ms cubic-bezier(0.22, 1, 0.36, 1), stroke 240ms ease',
              }}
              className="cursor-pointer"
              onClick={() => setSelectedBucket(null)}
            />
          ) : (
            /* Composite 3-Segment Portfolio Arcs */
            <>
              {normalArc && (
                <path
                  d={describeArc(110, 102, radius, normalArc.start, normalArc.end)}
                  fill="none"
                  stroke="url(#healthSegNormal)"
                  strokeWidth="14.5"
                  strokeLinecap="round"
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setHoveredBucket('normal')}
                  onMouseLeave={() => setHoveredBucket(null)}
                  onClick={() => toggleBucket('normal')}
                />
              )}

              {attentionArc && (
                <path
                  d={describeArc(110, 102, radius, attentionArc.start, attentionArc.end)}
                  fill="none"
                  stroke="url(#healthSegAttention)"
                  strokeWidth="14.5"
                  strokeLinecap="round"
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setHoveredBucket('attention')}
                  onMouseLeave={() => setHoveredBucket(null)}
                  onClick={() => toggleBucket('attention')}
                />
              )}

              {criticalArc && (
                <path
                  d={describeArc(110, 102, radius, criticalArc.start, criticalArc.end)}
                  fill="none"
                  stroke="url(#healthSegCritical)"
                  strokeWidth="14.5"
                  strokeLinecap="round"
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setHoveredBucket('critical')}
                  onMouseLeave={() => setHoveredBucket(null)}
                  onClick={() => toggleBucket('critical')}
                />
              )}
            </>
          )}
        </svg>

        {/* Centered Metric Value inside Arch — dynamically adapts to Normal / Attention / Risk */}
        <div className="pointer-events-none absolute bottom-[6px] flex flex-col items-center text-center">
          <span
            className={`text-[11.5px] font-medium transition-colors ${
              activeBucketMeta
                ? activeBucketMeta.accentTextClass
                : 'text-[#5C534D] dark:text-[#93A6B0]'
            }`}
          >
            {activeBucketMeta ? activeBucketMeta.shortTitle : 'Health Score'}
          </span>
          {activeBucketMeta ? (
            <div className="mt-0.5 flex items-baseline justify-center tabular-nums leading-none">
              <span
                className={`text-[28px] font-semibold tracking-[-0.025em] ${activeBucketMeta.accentTextClass}`}
              >
                {activeBucketMeta.pct}%
              </span>
              <span className="ml-1 text-[12.5px] font-medium text-[#697278] dark:text-[#93A6B0]">
                ({activeBucketMeta.count}/{totalActive})
              </span>
            </div>
          ) : (
            <div className="mt-0.5 flex items-baseline justify-center tabular-nums leading-none">
              <span className="text-[29px] font-semibold tracking-[-0.025em] text-[#171B1E] dark:text-[#EEF3F5]">
                {healthScore}
              </span>
              <span className="text-[15px] font-medium text-[#697278] dark:text-[#93A6B0]">/100</span>
            </div>
          )}
        </div>
      </div>

      {/* Clean Hairline-Separated Interactive Project Health Breakdown */}
      <div className="mt-3 pt-2.5 border-t border-[#171B1E]/[0.07] dark:border-white/[0.09] space-y-1">
        {healthBuckets.map((item) => {
          const isFocused = activeBucket === item.key;
          const isDimmed = activeBucket !== null && !isFocused;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={selectedBucket === item.key}
              onClick={() => toggleBucket(item.key)}
              onMouseEnter={() => setHoveredBucket(item.key)}
              onMouseLeave={() => setHoveredBucket(null)}
              className={`flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-1.5 text-left transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] ${
                isFocused
                  ? `${item.activeRowBg} opacity-100`
                  : isDimmed
                  ? 'opacity-55 hover:opacity-90'
                  : 'hover:bg-white/55 dark:hover:bg-white/[0.06] opacity-100'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-[7px] w-[7px] shrink-0 rounded-full ${item.dotClass}`}
                  aria-hidden="true"
                />
                <span className="text-[12px] text-[#262E34] dark:text-[#DDE7EC] leading-snug truncate">
                  <span className={`font-semibold tabular-nums ${item.accentTextClass}`}>
                    {item.count}
                  </span>{' '}
                  {item.label}
                </span>
              </span>
              <span
                className={`text-[11.5px] font-medium tabular-nums shrink-0 ${
                  isFocused
                    ? item.accentTextClass
                    : 'text-[#647178] dark:text-[#93A6B0]'
                }`}
              >
                {item.pct}%
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
