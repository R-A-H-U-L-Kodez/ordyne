import React, { useState } from 'react';
import { MoreHorizontal, TrendingUp, TrendingDown } from 'lucide-react';
import {
  ACTIVE_PROJECT_BARS,
  OVERDUE_TREND_BARS,
  ON_TIME_STEMS,
  RESOURCE_UTILISATION_COLS,
} from '../data/dashboardData';
import { ConstructionProject } from '../data/operationsData';
import { OverviewOperationalIndicators } from '../data/operationsEngine';
import { NavSectionId } from './TopNav';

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

  // Adjust Overdue daily bars subtly when alt is toggled or live overdueCount shifts
  const maxOverdueScale = Math.max(10, overdueCount + 2);
  const overdueBars = OVERDUE_TREND_BARS.map((bar, idx) => {
    const adjustedCount =
      timeframeMode.overdue === 'alt'
        ? Math.max(1, bar.count - 2)
        : idx === OVERDUE_TREND_BARS.length - 1
        ? overdueCount + (demoTick % 2)
        : bar.count;
    return {
      ...bar,
      count: adjustedCount,
      heightPct: Math.round((adjustedCount / maxOverdueScale) * 100),
      tone: adjustedCount >= 7 ? ('coral' as const) : ('teal' as const),
    };
  });

  // Adjust On-Time daily stems cleanly relative to live onTimeRate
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

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Active Projects */}
      <article className="glass-panel rounded-[20px] p-4 flex flex-col justify-between min-h-[164px] relative">
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left"
            >
              Active Projects
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('projects')}
              title="Toggle current / planned portfolio"
              aria-label="Toggle Active Projects portfolio view"
              className="rounded-md p-0.5 text-[#556168] hover:text-[#171B1E] transition-colors cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer"
            >
              {activeProjectCount}
            </button>
            <span className="inline-flex items-center gap-0.5 rounded-[6px] bg-[#D7EFE5]/90 px-1.5 py-[2px] text-[10.5px] font-medium text-[#1E7B64] tabular-nums">
              <TrendingUp className="h-2.5 w-2.5 stroke-[2.2]" />
              <span>{timeframeMode.projects === 'alt' ? '+4' : '+2'}</span>
            </span>
          </div>

          <p className="mt-0.5 text-[11px] text-[#637178]">
            {timeframeMode.projects === 'alt'
              ? `${activeProjectCount} of 16 slots · next quarter`
              : `${normalCount} normal · ${attentionCount} attention · ${criticalCount} risk`}
          </p>
        </div>

        {/* 16-Slot Portfolio Barcode */}
        <div className="relative mt-4 pt-4">
          <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 text-[10px] font-medium text-[#4D5C62] tabular-nums whitespace-nowrap">
            {hoveredProjectIdx !== null
              ? (() => {
                  const realProj = projects?.[hoveredProjectIdx];
                  if (realProj) {
                    return `${realProj.name} · ${realProj.progressPct}%`;
                  }
                  const p = ACTIVE_PROJECT_BARS[hoveredProjectIdx];
                  const isActiveNow = hoveredProjectIdx < activeProjectCount;
                  return isActiveNow
                    ? `${p.name} · ${p.progressPct}%`
                    : `${p.name} · Queued`;
                })()
              : `${activeProjectCount} / 16 active`}
          </span>

          <div
            className="flex h-[38px] items-end justify-between gap-[4px]"
            onMouseLeave={() => setHoveredProjectIdx(null)}
          >
            {ACTIVE_PROJECT_BARS.map((bar, idx) => {
              const isHovered = hoveredProjectIdx === idx;
              const isActiveSlot = idx < activeProjectCount;
              const colorClass = !isActiveSlot
                ? 'bg-[#C4CFD4]'
                : idx < normalCount
                ? 'bg-[#348B88]'
                : idx < normalCount + attentionCount
                ? 'bg-[#E59A4B]'
                : idx < normalCount + attentionCount + criticalCount
                ? 'bg-[#D95B3B]'
                : 'bg-[#348B88]';

              const barHeight = isActiveSlot ? Math.max(42, bar.heightPct) : 26;

              return (
                <button
                  key={bar.id}
                  type="button"
                  aria-label={`${bar.name}: ${isActiveSlot ? `${bar.progressPct}%` : 'Queued'}`}
                  onMouseEnter={() => setHoveredProjectIdx(idx)}
                  onFocus={() => setHoveredProjectIdx(idx)}
                  className="group flex h-full flex-1 items-end justify-center cursor-pointer focus:outline-none"
                >
                  <span
                    className={`w-[3px] rounded-full transition-all duration-200 ${colorClass} ${
                      isHovered ? 'scale-x-150 opacity-100' : 'opacity-90'
                    }`}
                    style={{ height: `${barHeight}%` }}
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
              className="text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left"
            >
              Overdue Tasks
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('overdue')}
              title="Toggle current week / previous week"
              aria-label="Toggle Overdue Tasks comparison range"
              className="rounded-md p-0.5 text-[#556168] hover:text-[#171B1E] transition-colors cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('tasks')}
              className="text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer"
            >
              {overdueCount}
            </button>
            <span
              className={`inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-[2px] text-[10.5px] font-medium tabular-nums ${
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

          <p className="mt-0.5 text-[11px] text-[#637178]">
            {timeframeMode.overdue === 'alt'
              ? 'Compare from 2 weeks ago'
              : 'Compare from last week'}
          </p>
        </div>

        {/* 24-Day Overdue Task Histogram (bar height = exact daily overdue count, ends at 8) */}
        <div className="relative mt-4 pt-4">
          <span className="pointer-events-none absolute top-0 right-1 text-[10px] font-medium text-[#4D5C62] tabular-nums whitespace-nowrap">
            {hoveredOverdueIdx !== null
              ? `${overdueBars[hoveredOverdueIdx].dayLabel} · ${overdueBars[hoveredOverdueIdx].count} overdue`
              : `Today · ${overdueCount} overdue`}
          </span>

          <div
            className="flex h-[38px] items-end justify-between gap-[2.5px]"
            onMouseLeave={() => setHoveredOverdueIdx(null)}
          >
            {overdueBars.map((bar, idx) => {
              const isHovered = hoveredOverdueIdx === idx;
              const isToday = idx === overdueBars.length - 1;
              return (
                <button
                  key={bar.dayLabel}
                  type="button"
                  aria-label={`${bar.dayLabel}: ${bar.count} overdue tasks`}
                  onMouseEnter={() => setHoveredOverdueIdx(idx)}
                  onFocus={() => setHoveredOverdueIdx(idx)}
                  className="flex h-full flex-1 items-end justify-center cursor-pointer focus:outline-none"
                >
                  <span
                    className={`w-[2.5px] rounded-full transition-all duration-150 ${
                      bar.tone === 'coral' ? 'bg-[#D95B3B]' : 'bg-[#348B87]'
                    } ${
                      isHovered
                        ? 'scale-x-150 opacity-100'
                        : isToday
                        ? 'opacity-100 scale-x-125'
                        : 'opacity-80'
                    }`}
                    style={{ height: `${Math.max(16, bar.heightPct)}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </article>

      {/* 3. On-Time Completion (82.4% — 22-day teal/coral stems averaging exact 82.4%) */}
      <article className="glass-panel rounded-[20px] p-4 flex flex-col justify-between min-h-[164px] relative">
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left"
            >
              On-Time Completion
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('onTime')}
              title="Toggle monthly / quarterly comparison"
              aria-label="Toggle On-Time Completion comparison range"
              className="rounded-md p-0.5 text-[#556168] hover:text-[#171B1E] transition-colors cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('operations')}
              className="text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer"
            >
              {onTimeRate.toFixed(1)}%
            </button>
            <span className="inline-flex items-center gap-0.5 rounded-[6px] bg-[#D7EFE5]/90 px-1.5 py-[2px] text-[10.5px] font-medium text-[#1E7B64] tabular-nums">
              <TrendingUp className="h-2.5 w-2.5 stroke-[2.2]" />
              <span>{timeframeMode.onTime === 'alt' ? '3.1%' : '2.4%'}</span>
            </span>
          </div>

          <p className="mt-0.5 text-[11px] text-[#637178]">
            {timeframeMode.onTime === 'alt'
              ? 'Compare from last quarter'
              : 'Compare from last month'}
          </p>
        </div>

        {/* 22-Day On-Time vs Delayed Paired Stems (mean = 82.4%) */}
        <div className="relative mt-4 pt-4">
          <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 text-[10px] font-medium text-[#4D5C62] tabular-nums whitespace-nowrap">
            {hoveredOnTimeIdx !== null
              ? `${onTimeStems[hoveredOnTimeIdx].day} · ${onTimeStems[hoveredOnTimeIdx].rate.toFixed(1)}% on-time`
              : `22d avg · ${onTimeRate.toFixed(1)}%`}
          </span>

          <div
            className="flex h-[38px] items-end justify-between gap-[3px]"
            onMouseLeave={() => setHoveredOnTimeIdx(null)}
          >
            {onTimeStems.map((stem, idx) => {
              const isHovered = hoveredOnTimeIdx === idx;
              return (
                <button
                  key={stem.day}
                  type="button"
                  aria-label={`${stem.day}: ${stem.rate.toFixed(1)}% on-time completion`}
                  onMouseEnter={() => setHoveredOnTimeIdx(idx)}
                  onFocus={() => setHoveredOnTimeIdx(idx)}
                  className="relative flex h-full flex-1 items-end justify-center gap-[1.5px] cursor-pointer focus:outline-none"
                >
                  <span
                    className={`w-[2px] rounded-full bg-[#2E8A84] transition-transform ${
                      isHovered ? 'scale-x-150' : ''
                    }`}
                    style={{ height: `${stem.tealHeight}%` }}
                  />
                  <span
                    className={`w-[2px] rounded-full bg-[#D95140] transition-transform ${
                      isHovered ? 'scale-x-150' : 'opacity-80'
                    }`}
                    style={{ height: `${stem.coralHeight}%` }}
                  />
                </button>
              );
            })}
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
              className="text-[12.5px] font-normal text-[#39474E] hover:text-[#0F766E] transition-colors cursor-pointer text-left"
            >
              Resource Utilisation
            </button>
            <button
              type="button"
              onClick={() => toggleTimeframe('utilisation')}
              title="Toggle monthly / weekly comparison"
              aria-label="Toggle Resource Utilisation comparison range"
              className="rounded-md p-0.5 text-[#556168] hover:text-[#171B1E] transition-colors cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection?.('resources')}
              className="text-[22px] font-medium tracking-[-0.025em] text-[#171B1E] hover:text-[#0F766E] transition-colors tabular-nums cursor-pointer"
            >
              {utilisationPct}%
            </button>
            <span className="inline-flex items-center gap-0.5 rounded-[6px] bg-[#D7EFE5]/90 px-1.5 py-[2px] text-[10.5px] font-medium text-[#1E7B64] tabular-nums">
              <TrendingUp className="h-2.5 w-2.5 stroke-[2.2]" />
              <span>{timeframeMode.utilisation === 'alt' ? '5%' : '4%'}</span>
            </span>
          </div>

          <p className="mt-0.5 text-[11px] text-[#637178]">
            {utilisationPct} / 100 crew &amp; plant units
          </p>
        </div>

        {/* Exact 100-Dot Matrix (25 cols x 4 rows: 1 dot = 1%, 76 active colored dots = 76%) */}
        <div className="relative mt-4 pt-4">
          <span className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 text-[10px] font-medium text-[#4D5C62] tabular-nums whitespace-nowrap">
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
                  className={`flex flex-col-reverse justify-between gap-[4.5px] py-0.5 cursor-pointer transition-transform focus:outline-none ${
                    isHovered ? 'scale-125' : ''
                  }`}
                >
                  {[0, 1, 2, 3].map((rIdx) => {
                    const unitIndex = cIdx * 4 + rIdx; // 0..99
                    const isAllocated = unitIndex < utilisationPct;
                    const dotColor = !isAllocated
                      ? 'bg-[#D6D0CC]'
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
                          opacity: isAllocated ? 0.68 + (rIdx / 3) * 0.32 : 0.6,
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
