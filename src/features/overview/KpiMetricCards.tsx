import React, { useState } from 'react';
import { MoreHorizontal, TrendingUp, TrendingDown } from 'lucide-react';
import {
  OVERDUE_TREND_BARS,
  ON_TIME_STEMS,
  RESOURCE_UTILISATION_COLS,
} from '../../data/dashboardData';
import { ConstructionProject } from '../../data/operationsData';
import { OverviewOperationalIndicators } from '../../engines/operationsEngine';
import { NavSectionId } from '../../components/layout/TopNav';

interface KpiMetricCardsProps {
  demoTick: number;
  indicators?: OverviewOperationalIndicators;
  projects?: ConstructionProject[];
  onNavigateSection?: (section: NavSectionId) => void;
}

export const KpiMetricCards: React.FC<KpiMetricCardsProps> = ({
  demoTick,
  indicators,
  projects,
  onNavigateSection,
}) => {
  const [hoveredProjectIdx, setHoveredProjectIdx] = useState<number | null>(null);
  const [hoveredOverdueIdx, setHoveredOverdueIdx] = useState<number | null>(null);
  const [hoveredOnTimeIdx, setHoveredOnTimeIdx] = useState<number | null>(null);
  const [hoveredResourceIdx, setHoveredResourceIdx] = useState<number | null>(null);
  const [timeframeMode, setTimeframeMode] = useState<Record<string, 'default' | 'alt'>>({});

  const toggleTimeframe = (key: string) => {
    setTimeframeMode((prev) => ({
      ...prev,
      [key]: prev[key] === 'alt' ? 'default' : 'alt',
    }));
  };

  // Live KPI values computed in operationsEngine, with fallback baselines
  const baseActiveProjects = indicators ? indicators.activeProjectsCount : 12;
  const baseOverdueCount = indicators ? indicators.overdueTasksCount : 8;
  const baseOnTimeRate = indicators ? indicators.onTimeCompletionPct : 82.4;
  const normalCount = indicators ? indicators.normalProjects : 7;
  const attentionCount = indicators ? indicators.attentionProjects : 3;
  const criticalCount = indicators ? indicators.criticalProjects : 2;

  const activeProjectCount =
    timeframeMode.projects === 'alt'
      ? Math.min(16, baseActiveProjects + 2)
      : baseActiveProjects;
  const overdueCount =
    timeframeMode.overdue === 'alt'
      ? Math.max(0, baseOverdueCount - 2)
      : baseOverdueCount;
  const onTimeRate =
    timeframeMode.onTime === 'alt'
      ? Number(Math.min(99.5, baseOnTimeRate + 1.7).toFixed(1))
      : baseOnTimeRate;
  const baseUtilisation = indicators?.resourceUtilisationPct ?? 76;
  const utilisationPct =
    timeframeMode.utilisation === 'alt'
      ? Math.min(100, baseUtilisation + 3)
      : baseUtilisation;

  // Build 16-slot portfolio barcode strictly from live active projects
  const statusRank: Record<string, number> = {
    'On Track': 0,
    Attention: 1,
    'At Risk': 2,
  };
  const liveActiveProjects = (projects ?? [])
    .filter((p) => p.status !== 'Completed')
    .slice()
    .sort((a, b) => (statusRank[a.status] ?? 3) - (statusRank[b.status] ?? 3));

  const portfolioSlots = Array.from({ length: 16 }, (_, idx) => {
    const project = liveActiveProjects[idx];
    if (project) {
      const colorClass =
        project.status === 'At Risk'
          ? 'bg-[#D95B3B]'
          : project.status === 'Attention'
          ? 'bg-[#E59A4B]'
          : 'bg-[#348B88]';
      return {
        id: project.id,
        label: `${project.name} · ${project.progressPct}%`,
        ariaLabel: `${project.name}: ${project.progressPct}% (${project.status})`,
        heightPct: Math.max(40, Math.min(100, project.progressPct)),
        colorClass,
        isLiveProject: true,
      };
    }

    if (timeframeMode.projects === 'alt' && idx < activeProjectCount) {
      return {
        id: `planned-slot-${idx + 1}`,
        label: `Planned slot #${idx + 1} · Next Qtr`,
        ariaLabel: `Planned portfolio slot ${idx + 1}: queued for next quarter`,
        heightPct: 48,
        colorClass: 'bg-[#73AAA7]',
        isLiveProject: false,
      };
    }

    return {
      id: `open-slot-${idx + 1}`,
      label: `Open capacity slot #${idx + 1}`,
      ariaLabel: `Open capacity slot ${idx + 1}`,
      heightPct: 26,
      colorClass: 'bg-[#C4CFD4]',
      isLiveProject: false,
    };
  });

  // Adjust Overdue daily severity series smoothly when alt is toggled or live overdueCount shifts
  const overdueSeries = OVERDUE_TREND_BARS.map((bar, idx) => {
    const isAlt = timeframeMode.overdue === 'alt';
    const isToday = idx === OVERDUE_TREND_BARS.length - 1;
    let high = isAlt ? Math.max(0, bar.high - 1) : bar.high;
    let medium = isAlt ? Math.max(1, bar.medium - 1) : bar.medium;
    let low = bar.low;
    if (!isAlt && isToday) {
      const targetTotal = Math.max(0, overdueCount + (demoTick % 2));
      high = Math.max(0, Math.round(targetTotal * 0.4));
      medium = Math.max(0, Math.round(targetTotal * 0.35));
      low = Math.max(0, targetTotal - high - medium);
    }
    const count = high + medium + low;
    return {
      ...bar,
      high,
      medium,
      low,
      count,
    };
  });

  // Shared smooth Catmull-Rom cubic Bezier SVG path builder
  const buildSmoothPath = (pts: { x: number; y: number }[], minY: number, maxY: number) =>
    pts.reduce((acc, pt, i, arr) => {
      if (i === 0) return `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
      const prev = arr[i - 1];
      const prev2 = arr[i - 2] ?? prev;
      const next = arr[i + 1] ?? pt;
      const tension = 0.2;
      const cp1x = prev.x + (pt.x - prev2.x) * tension;
      const cp1y = Math.max(minY, Math.min(maxY, prev.y + (pt.y - prev2.y) * tension));
      const cp2x = pt.x - (next.x - prev.x) * tension;
      const cp2y = Math.max(minY, Math.min(maxY, pt.y - (next.y - prev.y) * tension));
      return `${acc} C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
    }, '');

  const overdueChartW = 220;
  const overdueChartH = 40;
  const overduePadY = 4;
  const maxSeverityVal = Math.max(
    4,
    ...overdueSeries.flatMap((d) => [d.high, d.medium, d.low])
  );

  const mapSeverityPoints = (key: 'high' | 'medium' | 'low') =>
    overdueSeries.map((entry, idx) => {
      const xPct = overdueSeries.length > 1 ? (idx / (overdueSeries.length - 1)) * 100 : 0;
      const x = (xPct / 100) * overdueChartW;
      const norm = entry[key] / maxSeverityVal;
      const y = overduePadY + (1 - norm) * (overdueChartH - overduePadY * 2);
      const yPct = (y / overdueChartH) * 100;
      return { x, y, xPct, yPct, value: entry[key] };
    });

  const highPts = mapSeverityPoints('high');
  const medPts = mapSeverityPoints('medium');
  const lowPts = mapSeverityPoints('low');

  const highPath = buildSmoothPath(highPts, overduePadY, overdueChartH - overduePadY);
  const medPath = buildSmoothPath(medPts, overduePadY, overdueChartH - overduePadY);
  const lowPath = buildSmoothPath(lowPts, overduePadY, overdueChartH - overduePadY);
  const highAreaPath =
    highPts.length > 0 ? `${highPath} L ${overdueChartW} ${overdueChartH} L 0 ${overdueChartH} Z` : '';

  const activeOverdueIdx =
    hoveredOverdueIdx !== null ? hoveredOverdueIdx : overdueSeries.length - 1;
  const activeOverdueEntry = overdueSeries[activeOverdueIdx];

  // Adjust On-Time daily series cleanly relative to live onTimeRate
  const onTimeDelta = onTimeRate - 82.4;
  const onTimeStems = ON_TIME_STEMS.map((stem) => {
    const rate = Number(Math.max(40, Math.min(98, stem.rate + onTimeDelta)).toFixed(1));
    return {
      ...stem,
      rate,
      tealHeight: Math.round(rate),
      coralHeight: Math.max(10, Math.round((100 - rate) * 1.4)),
    };
  });

  // Compute smooth SVG line + gradient area geometry for On-Time Completion
  const chartW = 220;
  const chartH = 40;
  const padTop = 4;
  const padBottom = 4;
  const onTimeRates = onTimeStems.map((s) => s.rate);
  const minOnTime = Math.min(...onTimeRates) - 2.5;
  const maxOnTime = Math.max(...onTimeRates) + 2;
  const onTimeSpan = Math.max(1, maxOnTime - minOnTime);

  const onTimePoints = onTimeStems.map((stem, idx) => {
    const xPct = onTimeStems.length > 1 ? (idx / (onTimeStems.length - 1)) * 100 : 0;
    const x = (xPct / 100) * chartW;
    const norm = (stem.rate - minOnTime) / onTimeSpan;
    const y = padTop + (1 - norm) * (chartH - padTop - padBottom);
    const yPct = (y / chartH) * 100;
    return { x, y, xPct, yPct, rate: stem.rate, day: stem.day };
  });

  const onTimeLinePath = onTimePoints.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
    const prev = arr[i - 1];
    const prev2 = arr[i - 2] ?? prev;
    const next = arr[i + 1] ?? pt;
    const tension = 0.2;
    const cp1x = prev.x + (pt.x - prev2.x) * tension;
    const cp1y = Math.max(padTop, Math.min(chartH - padBottom, prev.y + (pt.y - prev2.y) * tension));
    const cp2x = pt.x - (next.x - prev.x) * tension;
    const cp2y = Math.max(padTop, Math.min(chartH - padBottom, pt.y - (next.y - prev.y) * tension));
    return `${acc} C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
  }, '');

  const onTimeAreaPath =
    onTimePoints.length > 0
      ? `${onTimeLinePath} L ${chartW} ${chartH} L 0 ${chartH} Z`
      : '';

  const avgNorm = (onTimeRate - minOnTime) / onTimeSpan;
  const avgLineY = padTop + (1 - Math.max(0, Math.min(1, avgNorm))) * (chartH - padTop - padBottom);
  const activeOnTimePoint =
    hoveredOnTimeIdx !== null
      ? onTimePoints[hoveredOnTimeIdx]
      : onTimePoints[onTimePoints.length - 1];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Active Projects */}
      <article className="glass-panel rounded-[20px] p-4 flex flex-col justify-between min-h-[164px] relative">
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="rounded-md text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              Active Projects
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('projects')}
              title="Toggle current / next-quarter planned portfolio"
              aria-label="Toggle Active Projects portfolio view"
              aria-pressed={timeframeMode.projects === 'alt'}
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] ${
                timeframeMode.projects === 'alt'
                  ? 'text-[#0F766E]'
                  : 'text-[#556168] hover:text-[#171B1E]'
              }`}
            >
              {timeframeMode.projects === 'alt' && (
                <span className="text-[11px] font-medium tracking-[-0.01em]">Planned</span>
              )}
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="rounded-md text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              {activeProjectCount}
            </button>
            <span className="inline-flex items-center gap-0.5 rounded-[6px] bg-[#D7EFE5]/90 px-1.5 py-[2px] text-[11px] font-medium text-[#1E7B64] tabular-nums">
              <TrendingUp className="h-2.5 w-2.5 stroke-[2.2]" />
              <span>{timeframeMode.projects === 'alt' ? '+4' : '+2'}</span>
            </span>
          </div>

          <p className="mt-0.5 text-[11.5px] text-[#637178]">
            {timeframeMode.projects === 'alt'
              ? `${activeProjectCount} of 16 slots · next quarter`
              : `${normalCount} normal · ${attentionCount} attention · ${criticalCount} risk`}
          </p>
        </div>

        {/* 16-Slot Live Portfolio Barcode */}
        <div className="relative mt-4 pt-5">
          <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 max-w-full truncate text-[11px] font-medium text-[#4D5C62] tabular-nums whitespace-nowrap">
            {hoveredProjectIdx !== null
              ? portfolioSlots[hoveredProjectIdx]?.label ?? `${activeProjectCount} / 16 active`
              : `${activeProjectCount} / 16 active`}
          </span>

          <div
            className="flex h-[38px] items-end justify-between gap-[4px]"
            onMouseLeave={() => setHoveredProjectIdx(null)}
          >
            {portfolioSlots.map((slot, idx) => {
              const isHovered = hoveredProjectIdx === idx;

              return (
                <button
                  key={slot.id}
                  type="button"
                  aria-label={slot.ariaLabel}
                  onClick={() => onNavigateSection?.('operations')}
                  onMouseEnter={() => setHoveredProjectIdx(idx)}
                  onFocus={() => setHoveredProjectIdx(idx)}
                  onBlur={() => setHoveredProjectIdx(null)}
                  className="group flex h-full flex-1 items-end justify-center rounded-sm cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] focus-visible:ring-offset-1"
                >
                  <span
                    className={`w-[3px] rounded-full transition-all duration-200 ${slot.colorClass} ${
                      isHovered ? 'scale-x-150 opacity-100' : 'opacity-90'
                    }`}
                    style={{ height: `${slot.heightPct}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </article>

      {/* 2. Overdue Tasks (8 overdue today — proportional 24-day trend bars ending at 8) */}
      <article className="glass-panel rounded-[20px] p-4 flex flex-col justify-between min-h-[164px] relative">
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateSection?.('tasks')}
              className="rounded-md text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              Overdue Tasks
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('overdue')}
              title="Toggle last week / 2 weeks ago comparison"
              aria-label="Toggle Overdue Tasks comparison range"
              aria-pressed={timeframeMode.overdue === 'alt'}
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] ${
                timeframeMode.overdue === 'alt'
                  ? 'text-[#0F766E]'
                  : 'text-[#556168] hover:text-[#171B1E]'
              }`}
            >
              {timeframeMode.overdue === 'alt' && (
                <span className="text-[11px] font-medium tracking-[-0.01em]">2w ago</span>
              )}
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('tasks')}
              className="rounded-md text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              {overdueCount}
            </button>
            <span
              className={`inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-[2px] text-[11px] font-medium tabular-nums ${
                timeframeMode.overdue === 'alt'
                  ? 'bg-[#D7EFE5]/90 text-[#1E7B64]'
                  : 'bg-[#FCE1DE]/95 text-[#C84A43]'
              }`}
            >
              {timeframeMode.overdue === 'alt' ? (
                <TrendingDown className="h-2.5 w-2.5 stroke-[2.2]" />
              ) : (
                <TrendingUp className="h-2.5 w-2.5 stroke-[2.2]" />
              )}
              <span>{timeframeMode.overdue === 'alt' ? '-2' : '+2'}</span>
            </span>
          </div>

          <p className="mt-0.5 text-[11.5px] text-[#637178]">
            {timeframeMode.overdue === 'alt'
              ? 'Compare from 2 weeks ago'
              : 'Compare from last week'}
          </p>
        </div>

        {/* 24-Day Multi-Series Overdue Severity Line Chart (High / Medium / Low) */}
        <div className="relative mt-4 pt-5">
          <div className="pointer-events-none absolute top-0 left-0 right-0 flex items-center justify-between gap-2 text-[11px] font-medium tabular-nums">
            <span className="text-[#4D5C62] whitespace-nowrap">
              {activeOverdueEntry?.dayLabel ?? 'Today'}
            </span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span className="inline-flex items-center gap-1 text-[#C84A43]">
                <span className="h-[5px] w-[5px] rounded-full bg-[#D95B3B]" />
                {activeOverdueEntry?.high ?? 0}H
              </span>
              <span className="inline-flex items-center gap-1 text-[#B56522]">
                <span className="h-[5px] w-[5px] rounded-full bg-[#E59A4B]" />
                {activeOverdueEntry?.medium ?? 0}M
              </span>
              <span className="inline-flex items-center gap-1 text-[#1D736E]">
                <span className="h-[5px] w-[5px] rounded-full bg-[#2E8A84]" />
                {activeOverdueEntry?.low ?? 0}L
              </span>
            </span>
          </div>

          <div
            className="relative h-[40px] w-full"
            onMouseLeave={() => setHoveredOverdueIdx(null)}
          >
            <svg
              viewBox={`0 0 ${overdueChartW} ${overdueChartH}`}
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="overdueHighFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D95B3B" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#D95B3B" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Soft wash under High severity curve */}
              <path d={highAreaPath} fill="url(#overdueHighFill)" />

              {/* Low severity line (Teal) */}
              <path
                d={lowPath}
                fill="none"
                stroke="#2E8A84"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.88"
                vectorEffect="non-scaling-stroke"
              />

              {/* Medium severity line (Amber) */}
              <path
                d={medPath}
                fill="none"
                stroke="#E59A4B"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.95"
                vectorEffect="non-scaling-stroke"
              />

              {/* High severity line (Coral) */}
              <path
                d={highPath}
                fill="none"
                stroke="#D95B3B"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Unstretched circular point markers for all 3 severities */}
            {highPts[activeOverdueIdx] && medPts[activeOverdueIdx] && lowPts[activeOverdueIdx] && (
              <>
                {hoveredOverdueIdx !== null && (
                  <span
                    className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#171B1E]/14 transition-all duration-100"
                    style={{ left: `${highPts[activeOverdueIdx].xPct}%` }}
                  />
                )}
                <span
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-[6.5px] w-[6.5px] rounded-full border-[1.5px] border-white bg-[#2E8A84] transition-all duration-100"
                  style={{
                    left: `${lowPts[activeOverdueIdx].xPct}%`,
                    top: `${lowPts[activeOverdueIdx].yPct}%`,
                  }}
                />
                <span
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-[6.5px] w-[6.5px] rounded-full border-[1.5px] border-white bg-[#E59A4B] transition-all duration-100"
                  style={{
                    left: `${medPts[activeOverdueIdx].xPct}%`,
                    top: `${medPts[activeOverdueIdx].yPct}%`,
                  }}
                />
                <span
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-white bg-[#D95B3B] transition-all duration-100 ${
                    hoveredOverdueIdx !== null
                      ? 'h-[8px] w-[8px] shadow-[0_0_0_2.5px_rgba(217,91,59,0.2)]'
                      : 'h-[7px] w-[7px] shadow-[0_0_0_2px_rgba(217,91,59,0.14)]'
                  }`}
                  style={{
                    left: `${highPts[activeOverdueIdx].xPct}%`,
                    top: `${highPts[activeOverdueIdx].yPct}%`,
                  }}
                />
              </>
            )}

            {/* Accessible interactive scrub hit targets */}
            <div className="absolute inset-0 flex">
              {overdueSeries.map((entry, idx) => (
                <button
                  key={entry.dayLabel}
                  type="button"
                  aria-label={`${entry.dayLabel}: ${entry.high} high, ${entry.medium} medium, ${entry.low} low overdue tasks`}
                  onMouseEnter={() => setHoveredOverdueIdx(idx)}
                  onFocus={() => setHoveredOverdueIdx(idx)}
                  onBlur={() => setHoveredOverdueIdx(null)}
                  className="h-full flex-1 rounded-xs cursor-pointer bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
                />
              ))}
            </div>
          </div>
        </div>
      </article>

      {/* 3. On-Time Completion (82.4% — smooth 22-day gradient area line chart) */}
      <article className="glass-panel rounded-[20px] p-4 flex flex-col justify-between min-h-[164px] relative">
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="rounded-md text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              On-Time Completion
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('onTime')}
              title="Toggle monthly / quarterly comparison"
              aria-label="Toggle On-Time Completion comparison range"
              aria-pressed={timeframeMode.onTime === 'alt'}
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] ${
                timeframeMode.onTime === 'alt'
                  ? 'text-[#0F766E]'
                  : 'text-[#556168] hover:text-[#171B1E]'
              }`}
            >
              {timeframeMode.onTime === 'alt' && (
                <span className="text-[11px] font-medium tracking-[-0.01em]">Quarterly</span>
              )}
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="rounded-md text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              {onTimeRate.toFixed(1)}%
            </button>
            <span className="inline-flex items-center gap-0.5 rounded-[6px] bg-[#D7EFE5]/90 px-1.5 py-[2px] text-[11px] font-medium text-[#1E7B64] tabular-nums">
              <TrendingUp className="h-2.5 w-2.5 stroke-[2.2]" />
              <span>{timeframeMode.onTime === 'alt' ? '3.1%' : '2.4%'}</span>
            </span>
          </div>

          <p className="mt-0.5 text-[11.5px] text-[#637178]">
            {timeframeMode.onTime === 'alt'
              ? 'Compare from last quarter'
              : 'Compare from last month'}
          </p>
        </div>

        {/* 22-Day On-Time Completion Smooth Gradient Line Chart */}
        <div className="relative mt-4 pt-5">
          <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 text-[11px] font-medium text-[#4D5C62] tabular-nums whitespace-nowrap">
            {hoveredOnTimeIdx !== null
              ? `${onTimeStems[hoveredOnTimeIdx].day} · ${onTimeStems[hoveredOnTimeIdx].rate.toFixed(1)}% on-time`
              : `22d avg · ${onTimeRate.toFixed(1)}%`}
          </span>

          <div
            className="relative h-[40px] w-full"
            onMouseLeave={() => setHoveredOnTimeIdx(null)}
          >
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="onTimeAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0F766E" stopOpacity="0.34" />
                  <stop offset="55%" stopColor="#2E8A84" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#2E8A84" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="onTimeStrokeGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#348B88" />
                  <stop offset="60%" stopColor="#0F766E" />
                  <stop offset="100%" stopColor="#0D9488" />
                </linearGradient>
              </defs>

              {/* Subtle dashed mean reference line */}
              <line
                x1="0"
                y1={avgLineY}
                x2={chartW}
                y2={avgLineY}
                stroke="#0F766E"
                strokeOpacity="0.22"
                strokeWidth="1"
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />

              {/* Gradient area fill */}
              <path d={onTimeAreaPath} fill="url(#onTimeAreaGradient)" />

              {/* Smooth trend stroke */}
              <path
                d={onTimeLinePath}
                fill="none"
                stroke="url(#onTimeStrokeGradient)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Unstretched crisp active/resting indicator dot & hover vertical hairline */}
            {activeOnTimePoint && (
              <>
                {hoveredOnTimeIdx !== null && (
                  <span
                    className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#0F766E]/25 transition-all duration-100"
                    style={{ left: `${activeOnTimePoint.xPct}%` }}
                  />
                )}
                <span
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#0F766E] transition-all duration-100 ${
                    hoveredOnTimeIdx !== null
                      ? 'h-[9px] w-[9px] shadow-[0_0_0_3px_rgba(15,118,110,0.22)]'
                      : 'h-[7px] w-[7px] shadow-[0_0_0_2px_rgba(15,118,110,0.16)]'
                  }`}
                  style={{
                    left: `${activeOnTimePoint.xPct}%`,
                    top: `${activeOnTimePoint.yPct}%`,
                  }}
                />
              </>
            )}

            {/* Accessible interactive scrub hit targets */}
            <div className="absolute inset-0 flex">
              {onTimeStems.map((stem, idx) => (
                <button
                  key={stem.day}
                  type="button"
                  aria-label={`${stem.day}: ${stem.rate.toFixed(1)}% on-time completion`}
                  onMouseEnter={() => setHoveredOnTimeIdx(idx)}
                  onFocus={() => setHoveredOnTimeIdx(idx)}
                  onBlur={() => setHoveredOnTimeIdx(null)}
                  className="h-full flex-1 rounded-xs cursor-pointer bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
                />
              ))}
            </div>
          </div>
        </div>
      </article>

      {/* 4. Resource Utilisation (76% — 25x4 = 100-dot grid with exactly 76 filled dots) */}
      <article className="glass-panel rounded-[20px] p-4 flex flex-col justify-between min-h-[164px] relative">
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateSection?.('resources')}
              className="rounded-md text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              Resource Utilisation
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('utilisation')}
              title="Toggle 30-day average / 7-day peak shift load"
              aria-label="Toggle Resource Utilisation comparison range"
              aria-pressed={timeframeMode.utilisation === 'alt'}
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] ${
                timeframeMode.utilisation === 'alt'
                  ? 'text-[#0F766E]'
                  : 'text-[#556168] hover:text-[#171B1E]'
              }`}
            >
              {timeframeMode.utilisation === 'alt' && (
                <span className="text-[11px] font-medium tracking-[-0.01em]">7d peak</span>
              )}
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('resources')}
              className="rounded-md text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2]"
            >
              {utilisationPct}%
            </button>
            <span className="inline-flex items-center gap-0.5 rounded-[6px] bg-[#D7EFE5]/90 px-1.5 py-[2px] text-[11px] font-medium text-[#1E7B64] tabular-nums">
              <TrendingUp className="h-2.5 w-2.5 stroke-[2.2]" />
              <span>{timeframeMode.utilisation === 'alt' ? '5%' : '4%'}</span>
            </span>
          </div>

          <p className="mt-0.5 text-[11.5px] text-[#637178]">
            {timeframeMode.utilisation === 'alt'
              ? `${utilisationPct} / 100 · 7-day peak shift load`
              : `${utilisationPct} / 100 active capacity units`}
          </p>
        </div>

        {/* Exact 100-Dot Matrix (25 cols x 4 rows: 1 dot = 1%, 76 active colored dots = 76%) */}
        <div className="relative mt-4 pt-5">
          <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 text-[11px] font-medium text-[#4D5C62] tabular-nums whitespace-nowrap">
            {hoveredResourceIdx !== null
              ? (() => {
                  const col = RESOURCE_UTILISATION_COLS[hoveredResourceIdx];
                  const isUsed = hoveredResourceIdx * 4 < utilisationPct;
                  return isUsed
                    ? `${col.groupLabel} · ${col.loadPct || 84}%`
                    : `${col.groupLabel} · Idle`;
                })()
              : `${utilisationPct}% allocated · ${100 - utilisationPct}% free`}
          </span>

          <div
            className="flex h-[34px] items-end justify-between gap-[2.5px]"
            onMouseLeave={() => setHoveredResourceIdx(null)}
          >
            {RESOURCE_UTILISATION_COLS.map((col, cIdx) => {
              const isHovered = hoveredResourceIdx === cIdx;

              return (
                <button
                  key={col.colIndex}
                  type="button"
                  aria-label={`${col.groupLabel}: ${col.loadPct}% utilised`}
                  onMouseEnter={() => setHoveredResourceIdx(cIdx)}
                  onFocus={() => setHoveredResourceIdx(cIdx)}
                  onBlur={() => setHoveredResourceIdx(null)}
                  className={`flex flex-col-reverse justify-between gap-[4.5px] rounded-xs py-0.5 cursor-pointer transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] focus-visible:ring-offset-1 ${
                    isHovered ? 'scale-125' : ''
                  }`}
                >
                  {[0, 1, 2, 3].map((rIdx) => {
                    const unitIndex = cIdx * 4 + rIdx; // 0..99
                    const isAllocated = unitIndex < utilisationPct;
                    const dotColor = !isAllocated
                      ? 'bg-[#D6D0CC] dark:bg-white/15'
                      : unitIndex < 52
                      ? 'bg-[#368B86]'
                      : unitIndex < 64
                      ? 'bg-[#E9B37D]'
                      : 'bg-[#DE6757]';

                    return (
                      <span
                        key={rIdx}
                        className={`h-[3.5px] w-[3.5px] rounded-full transition-colors duration-200 ${dotColor}`}
                        style={{
                          opacity: isAllocated ? 0.68 + (rIdx / 3) * 0.32 : 0.65,
                        }}
                      />
                    );
                  })}
                </button>
              );
            })}
          </div>
        </div>
      </article>
    </div>
  );
};
