import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Diamond,
  IndianRupee,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { formatInrAmount } from '../../data/operationsData';
import { formatShortDate } from '../../engines/operationsEngine';
import {
  INTERVENTION_OPTIONS,
  ScenarioEvaluationResult,
} from '../../engines/foresightEngine';

interface ScenarioGanttComparisonProps {
  evaluation: ScenarioEvaluationResult;
  onInspectActivityInRipple?: (rowId: string) => void;
}

function parseIsoDay(iso: string): number {
  if (!iso || typeof iso !== 'string') {
    return Math.floor(Date.UTC(2026, 11, 5) / 86_400_000);
  }
  const [y, m, d] = iso.split('-').map(Number);
  if (!Number.isFinite(y) || y < 2000) {
    return Math.floor(Date.UTC(2026, 11, 5) / 86_400_000);
  }
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
}

function formatDayTick(epochDays: number): string {
  const dt = new Date(epochDays * 86_400_000);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${dt.getUTCDate()} ${months[dt.getUTCMonth()]}`;
}

export const ScenarioGanttComparison: React.FC<
  ScenarioGanttComparisonProps
> = ({ evaluation, onInspectActivityInRipple }) => {
  const { baseline, currentForecast, proposed, timelineRows } = evaluation;
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  const timelineRange = useMemo(() => {
    const allDays: number[] = [];
    for (const row of timelineRows) {
      allDays.push(
        parseIsoDay(row.baselineStart),
        parseIsoDay(row.baselineEnd),
        parseIsoDay(row.forecastStart),
        parseIsoDay(row.forecastEnd),
        parseIsoDay(row.proposedStart),
        parseIsoDay(row.proposedEnd)
      );
    }
    if (allDays.length === 0) {
      const today = parseIsoDay('2026-04-20');
      return { minDay: today, maxDay: today + 30, spanDays: 30 };
    }
    const minDay = Math.min(...allDays) - 2;
    const maxDay = Math.max(...allDays) + 3;
    return {
      minDay,
      maxDay,
      spanDays: Math.max(12, maxDay - minDay),
    };
  }, [timelineRows]);

  const ticks = useMemo(() => {
    const count = 6;
    const step = Math.max(1, Math.round(timelineRange.spanDays / (count - 1)));
    const result: { day: number; label: string; leftPct: number }[] = [];
    for (let i = 0; i < count; i++) {
      const day =
        i === count - 1
          ? timelineRange.maxDay
          : Math.min(timelineRange.maxDay, timelineRange.minDay + i * step);
      const leftPct =
        ((day - timelineRange.minDay) / timelineRange.spanDays) * 100;
      if (
        result.length === 0 ||
        Math.abs(result[result.length - 1].leftPct - leftPct) > 8
      ) {
        result.push({ day, label: formatDayTick(day), leftPct });
      }
    }
    return result;
  }, [timelineRange]);

  const toBarStyle = (startIso: string, endIso: string) => {
    const start = parseIsoDay(startIso);
    const end = Math.max(start + 1, parseIsoDay(endIso));
    const leftPct = Math.max(
      0,
      ((start - timelineRange.minDay) / timelineRange.spanDays) * 100
    );
    const widthPct = Math.max(
      2.2,
      Math.min(
        100 - leftPct,
        ((end - start) / timelineRange.spanDays) * 100
      )
    );
    return { left: `${leftPct}%`, width: `${widthPct}%` };
  };

  const toMarkerLeft = (iso: string) => {
    const day = parseIsoDay(iso);
    const leftPct = Math.max(
      1.5,
      Math.min(
        98.5,
        ((day - timelineRange.minDay) / timelineRange.spanDays) * 100
      )
    );
    return `${leftPct}%`;
  };

  const toPctNum = (iso: string) => {
    const day = parseIsoDay(iso);
    return Math.max(
      0,
      Math.min(
        100,
        ((day - timelineRange.minDay) / timelineRange.spanDays) * 100
      )
    );
  };

  const baselineMilestonePct = useMemo(
    () => toPctNum(baseline.milestoneDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [baseline.milestoneDate, timelineRange]
  );

  const recoveryDays =
    currentForecast.scheduleDelayDays - proposed.scheduleDelayDays;

  return (
    <div className="flex flex-col gap-4">
      {/* Compact Gantt-Style Schedule Comparison — Hero Visual */}
      <div className="glass-panel rounded-[22px] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171B1E]/[0.07] bg-white/55 px-5 py-3.5">
          <div>
            <h3 className="font-display text-[15.5px] font-medium tracking-[-0.015em] text-[#171B1E]">
              Schedule Recovery Timeline
            </h3>
            <p className="mt-0.5 text-[12px] text-[#52525B]">
              Baseline vs. disrupted forecast vs. proposed intervention across affected activities
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[5px] w-4 rounded-full bg-[#94A3B8]/80" />
              Original baseline
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[5px] w-4 rounded-full bg-[#C83E2B]/75" />
              Current forecast
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F766E]">
              <span className="h-[7px] w-4 rounded-full bg-[#0F766E]" />
              Proposed scenario
            </span>
          </div>
        </div>

        <div className="overflow-x-auto bg-white/75">
          <div className="min-w-[660px]">
            {/* Date Axis Header */}
            <div className="grid grid-cols-[248px_1fr_92px] items-center border-b border-[#171B1E]/[0.07] bg-[#F8FAFA]/80 px-5 py-2.5">
              <div className="text-[11.5px] font-medium text-[#647178]">
                Activity &amp; milestone
              </div>
              <div className="relative h-5">
                {ticks.map((tick, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === ticks.length - 1;
                  const alignClass = isFirst
                    ? 'translate-x-0'
                    : isLast
                    ? '-translate-x-full'
                    : '-translate-x-1/2';
                  return (
                    <span
                      key={`${tick.day}-${idx}`}
                      style={{ left: `${tick.leftPct}%` }}
                      className={`absolute top-0.5 whitespace-nowrap text-[11px] font-medium text-[#647178] tabular-nums ${alignClass}`}
                    >
                      {tick.label}
                    </span>
                  );
                })}
              </div>
              <div className="text-right text-[11.5px] font-medium text-[#647178]">
                Net shift
              </div>
            </div>

            {/* Activity & Milestone Rows */}
            <div className="divide-y divide-[#171B1E]/[0.06]">
              {timelineRows.map((row) => {
                const isMilestone = row.recordType === 'Milestone';
                const isHovered = hoveredRowId === row.id;
                const shiftText =
                  row.deltaVsForecastDays < 0
                    ? `${Math.abs(row.deltaVsForecastDays)}d earlier`
                    : row.deltaVsForecastDays > 0
                    ? `+${row.deltaVsForecastDays}d later`
                    : 'No change';

                const shiftColor =
                  row.deltaVsForecastDays < 0
                    ? 'text-[#0F766E]'
                    : row.deltaVsForecastDays > 0
                    ? 'text-[#C83E2B]'
                    : 'text-[#647178]';

                // Optional recovery span highlight between Proposed end and Forecast end
                const proposedEndPct = toPctNum(row.proposedEnd);
                const forecastEndPct = toPctNum(row.forecastEnd);
                const hasRecoverySpan =
                  !isMilestone &&
                  row.deltaVsForecastDays < 0 &&
                  forecastEndPct - proposedEndPct > 1.2;

                return (
                  <div
                    key={row.id}
                    onMouseEnter={() => setHoveredRowId(row.id)}
                    onMouseLeave={() => setHoveredRowId(null)}
                    onClick={() => onInspectActivityInRipple?.(row.id)}
                    role={onInspectActivityInRipple ? 'button' : undefined}
                    tabIndex={onInspectActivityInRipple ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (
                        onInspectActivityInRipple &&
                        (e.key === 'Enter' || e.key === ' ')
                      ) {
                        e.preventDefault();
                        onInspectActivityInRipple(row.id);
                      }
                    }}
                    title={
                      onInspectActivityInRipple
                        ? `Click to inspect ${row.title} in Ripple`
                        : undefined
                    }
                    className={`grid grid-cols-[248px_1fr_92px] items-center px-5 py-3 transition-colors ${
                      onInspectActivityInRipple ? 'cursor-pointer' : ''
                    } ${
                      isMilestone
                        ? 'bg-[#0F766E]/[0.035]'
                        : isHovered
                        ? 'bg-[#F4F8F7]/85'
                        : 'bg-transparent'
                    }`}
                  >
                    {/* Left Label */}
                    <div className="min-w-0 pr-3.5">
                      <div className="flex items-center gap-1.5">
                        {isMilestone && (
                          <Diamond className="h-3.5 w-3.5 shrink-0 fill-[#0F766E] text-[#0F766E]" />
                        )}
                        <span
                          className={`truncate text-[12.5px] ${
                            isMilestone
                              ? 'font-medium text-[#0F766E]'
                              : isHovered && onInspectActivityInRipple
                              ? 'font-medium text-[#0F766E]'
                              : 'font-medium text-[#171B1E]'
                          }`}
                          title={row.title}
                        >
                          {row.title}
                        </span>
                        {isHovered && onInspectActivityInRipple && (
                          <ArrowUpRight className="h-3 w-3 shrink-0 text-[#0F766E]" />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#647178] tabular-nums">
                        <span className="truncate">
                          {row.code} · {row.owner}
                        </span>
                        {row.isCritical && !isMilestone && (
                          <span className="shrink-0 font-medium text-[#0F766E]">
                            · Critical path
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Gantt Track Canvas */}
                    <div className="relative h-[44px] flex flex-col justify-center">
                      {/* Vertical Gridlines */}
                      {ticks.map((tick, idx) => (
                        <div
                          key={`grid-${tick.day}-${idx}`}
                          style={{ left: `${tick.leftPct}%` }}
                          className="pointer-events-none absolute inset-y-0 border-l border-[#171B1E]/[0.05]"
                        />
                      ))}

                      {/* Baseline Milestone Reference Line */}
                      <div
                        style={{ left: `${baselineMilestonePct}%` }}
                        className="pointer-events-none absolute inset-y-0 border-l border-dashed border-[#647178]/25"
                      />

                      {isMilestone ? (
                        <div className="relative h-6">
                          {/* Connecting span between baseline and forecast */}
                          <div
                            style={{
                              left: `${Math.min(
                                toPctNum(row.baselineEnd),
                                toPctNum(row.forecastEnd)
                              )}%`,
                              width: `${Math.max(
                                1,
                                Math.abs(
                                  toPctNum(row.forecastEnd) -
                                    toPctNum(row.baselineEnd)
                                )
                              )}%`,
                            }}
                            className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-[#C83E2B]/25"
                          />

                          {/* Baseline diamond */}
                          <div
                            style={{ left: toMarkerLeft(row.baselineEnd) }}
                            title={`Baseline: ${formatShortDate(row.baselineEnd)}`}
                            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#647178] bg-[#CBD5E1]"
                          />
                          {/* Forecast diamond */}
                          <div
                            style={{ left: toMarkerLeft(row.forecastEnd) }}
                            title={`Forecast: ${formatShortDate(row.forecastEnd)}`}
                            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#C83E2B] bg-[#FCA5A5]"
                          />
                          {/* Proposed diamond */}
                          <div
                            style={{ left: toMarkerLeft(row.proposedEnd) }}
                            title={`Proposed: ${formatShortDate(row.proposedEnd)}`}
                            className="absolute top-1/2 z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-white bg-[#0F766E] shadow-[0_2px_6px_rgba(15,118,110,0.4)]"
                          />
                        </div>
                      ) : (
                        <div className="relative flex flex-col gap-[5px]">
                          {/* Recovery compression highlight band */}
                          {hasRecoverySpan && (
                            <div
                              style={{
                                left: `${proposedEndPct}%`,
                                width: `${forecastEndPct - proposedEndPct}%`,
                              }}
                              className="pointer-events-none absolute inset-y-[-2px] rounded-r-[4px] bg-[#0F766E]/[0.09] border-r border-dashed border-[#0F766E]/45"
                            />
                          )}

                          {/* Track 1: Original Baseline */}
                          <div className="relative h-[5px]">
                            <div
                              style={toBarStyle(
                                row.baselineStart,
                                row.baselineEnd
                              )}
                              title={`Baseline: ${formatShortDate(
                                row.baselineStart
                              )} – ${formatShortDate(row.baselineEnd)}`}
                              className="absolute top-0 h-[5px] rounded-full bg-[#94A3B8]/65"
                            />
                          </div>

                          {/* Track 2: Current Forecast (Disrupted) */}
                          <div className="relative h-[5px]">
                            <div
                              style={toBarStyle(
                                row.forecastStart,
                                row.forecastEnd
                              )}
                              title={`Forecast: ${formatShortDate(
                                row.forecastStart
                              )} – ${formatShortDate(row.forecastEnd)}`}
                              className="absolute top-0 h-[5px] rounded-full bg-[#C83E2B]/65"
                            />
                          </div>

                          {/* Track 3: Proposed Scenario */}
                          <div className="relative h-[8px]">
                            <div
                              style={toBarStyle(
                                row.proposedStart,
                                row.proposedEnd
                              )}
                              title={`Proposed: ${formatShortDate(
                                row.proposedStart
                              )} – ${formatShortDate(row.proposedEnd)}`}
                              className="absolute top-0 h-[8px] rounded-full bg-[#0F766E] shadow-[0_1px_4px_rgba(15,118,110,0.28)] transition-all duration-200"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Delta + Date Readout */}
                    <div className="text-right tabular-nums">
                      <div className={`text-[12px] font-medium ${shiftColor}`}>
                        {shiftText}
                      </div>
                      <div className="text-[10.5px] text-[#647178]">
                        {formatShortDate(row.proposedEnd)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Scenario Comparison Table */}
      <div className="glass-panel rounded-[22px] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171B1E]/[0.07] bg-white/55 px-5 py-3.5">
          <div>
            <h3 className="font-display text-[15px] font-medium tracking-[-0.015em] text-[#171B1E]">
              Baseline vs. Forecast vs. Proposed
            </h3>
            <p className="mt-0.5 text-[12px] text-[#52525B]">
              Projected schedule, cost, and resource outcomes before committing
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium tabular-nums ${
              recoveryDays > 0
                ? 'text-[#0F766E]'
                : recoveryDays < 0
                ? 'text-[#C83E2B]'
                : 'text-[#52525B]'
            }`}
          >
            {recoveryDays > 0 ? (
              <>
                <TrendingDown className="h-3.5 w-3.5" />
                Recovers {recoveryDays}d vs. current forecast
              </>
            ) : recoveryDays < 0 ? (
              <>
                <TrendingUp className="h-3.5 w-3.5" />
                Adds {Math.abs(recoveryDays)}d slip vs. forecast
              </>
            ) : (
              'No net schedule recovery vs. forecast'
            )}
          </span>
        </div>

        <div className="overflow-x-auto bg-white/75">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#171B1E]/[0.07] bg-[#F8FAFA]/80 text-[11.5px] font-medium text-[#647178]">
                <th className="py-2.5 pl-5 pr-3 font-medium">Metric</th>
                <th className="px-3.5 py-2.5 font-medium">Original baseline</th>
                <th className="px-3.5 py-2.5 font-medium text-[#9E2A1B]">
                  Current forecast
                </th>
                <th className="bg-[#0F766E]/[0.05] px-4 py-2.5 font-medium text-[#0F766E]">
                  Proposed scenario
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171B1E]/[0.06] text-[12.5px]">
              <tr className="transition-colors hover:bg-white/60">
                <td className="py-3 pl-5 pr-3 text-[#52525B]">
                  <span className="inline-flex items-center gap-2 font-medium text-[#171B1E]">
                    <Calendar className="h-3.5 w-3.5 text-[#647178]" />
                    Project completion
                  </span>
                </td>
                <td className="px-3.5 py-3 text-[#3C464D] tabular-nums">
                  {formatShortDate(baseline.completionDate)}
                </td>
                <td className="px-3.5 py-3 text-[#C83E2B] tabular-nums">
                  {formatShortDate(currentForecast.completionDate)}
                </td>
                <td className="bg-[#0F766E]/[0.04] px-4 py-3 font-medium text-[#171B1E] tabular-nums">
                  <span>{formatShortDate(proposed.completionDate)}</span>
                  {recoveryDays > 0 && (
                    <span className="ml-2 text-[11.5px] font-medium text-[#0F766E]">
                      (-{recoveryDays}d)
                    </span>
                  )}
                </td>
              </tr>

              <tr className="transition-colors hover:bg-white/60">
                <td className="py-3 pl-5 pr-3 text-[#52525B]">
                  <span className="inline-flex items-center gap-2 font-medium text-[#171B1E]">
                    <Clock className="h-3.5 w-3.5 text-[#647178]" />
                    Schedule variance
                  </span>
                </td>
                <td className="px-3.5 py-3 text-[#3C464D] tabular-nums">
                  On schedule (0d)
                </td>
                <td className="px-3.5 py-3 font-medium text-[#C83E2B] tabular-nums">
                  +{currentForecast.scheduleDelayDays}d delay
                </td>
                <td className="bg-[#0F766E]/[0.04] px-4 py-3 font-medium tabular-nums">
                  <span
                    className={
                      proposed.scheduleDelayDays <= 0
                        ? 'text-[#0F766E]'
                        : proposed.scheduleDelayDays <
                          currentForecast.scheduleDelayDays
                        ? 'text-[#0F766E]'
                        : 'text-[#C83E2B]'
                    }
                  >
                    {proposed.scheduleDelayDays <= 0
                      ? 'Back on baseline'
                      : `+${proposed.scheduleDelayDays}d remaining`}
                  </span>
                </td>
              </tr>

              <tr className="transition-colors hover:bg-white/60">
                <td className="py-3 pl-5 pr-3 text-[#52525B]">
                  <span className="inline-flex items-center gap-2 font-medium text-[#171B1E]">
                    <Diamond className="h-3.5 w-3.5 text-[#647178]" />
                    <span className="truncate max-w-[180px]" title={baseline.milestoneName}>
                      {baseline.milestoneName}
                    </span>
                  </span>
                </td>
                <td className="px-3.5 py-3 text-[#3C464D] tabular-nums">
                  {formatShortDate(baseline.milestoneDate)}
                </td>
                <td className="px-3.5 py-3 text-[#C83E2B] tabular-nums">
                  {formatShortDate(currentForecast.milestoneDate)}
                </td>
                <td className="bg-[#0F766E]/[0.04] px-4 py-3 font-medium text-[#171B1E] tabular-nums">
                  {formatShortDate(proposed.milestoneDate)}
                </td>
              </tr>

              <tr className="transition-colors hover:bg-white/60">
                <td className="py-3 pl-5 pr-3 text-[#52525B]">
                  <span className="inline-flex items-center gap-2 font-medium text-[#171B1E]">
                    <IndianRupee className="h-3.5 w-3.5 text-[#647178]" />
                    Additional expenditure
                  </span>
                </td>
                <td className="px-3.5 py-3 text-[#3C464D] tabular-nums">
                  {formatInrAmount(0)}
                </td>
                <td className="px-3.5 py-3 text-[#52525B] tabular-nums">
                  {formatInrAmount(0)} direct
                </td>
                <td className="bg-[#0F766E]/[0.04] px-4 py-3 font-medium text-[#171B1E] tabular-nums">
                  {proposed.additionalCostInr > 0
                    ? `+${formatInrAmount(proposed.additionalCostInr)}`
                    : formatInrAmount(0)}
                </td>
              </tr>

              <tr className="transition-colors hover:bg-white/60">
                <td className="py-3 pl-5 pr-3 text-[#52525B]">
                  <span className="inline-flex items-center gap-2 font-medium text-[#171B1E]">
                    <Users className="h-3.5 w-3.5 text-[#647178]" />
                    Resource utilisation
                  </span>
                </td>
                <td className="px-3.5 py-3 text-[#3C464D] tabular-nums">
                  {baseline.resourceUtilisationPct}%
                </td>
                <td className="px-3.5 py-3 text-[#3C464D] tabular-nums">
                  {currentForecast.resourceUtilisationPct}%
                </td>
                <td className="bg-[#0F766E]/[0.04] px-4 py-3 font-medium tabular-nums">
                  <span
                    className={
                      proposed.resourceUtilisationPct >= 92
                        ? 'text-[#B45309]'
                        : 'text-[#171B1E]'
                    }
                  >
                    {proposed.resourceUtilisationPct}%
                  </span>
                  {proposed.resourceUtilisationPct !==
                    currentForecast.resourceUtilisationPct && (
                    <span className="ml-1.5 text-[11.5px] font-normal text-[#647178]">
                      (
                      {proposed.resourceUtilisationPct >
                      currentForecast.resourceUtilisationPct
                        ? '+'
                        : ''}
                      {proposed.resourceUtilisationPct -
                        currentForecast.resourceUtilisationPct}
                      %)
                    </span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface ScenarioCompareMatrixProps {
  evaluations: ScenarioEvaluationResult[];
  activeScenarioId: string;
  onSelectScenario: (scenarioId: string) => void;
  onRemoveFromCompare: (scenarioId: string) => void;
  onExitCompare: () => void;
}

export const ScenarioCompareMatrix: React.FC<ScenarioCompareMatrixProps> = ({
  evaluations,
  activeScenarioId,
  onSelectScenario,
  onRemoveFromCompare,
  onExitCompare,
}) => {
  if (evaluations.length === 0) {
    return (
      <div className="glass-panel rounded-[22px] p-10 text-center">
        <p className="font-display text-[15px] font-medium text-[#171B1E]">
          No scenarios selected for comparison
        </p>
        <p className="mt-1 text-[12.5px] text-[#52525B]">
          Open Saved Scenarios to select up to three options for side-by-side evaluation.
        </p>
        <button
          type="button"
          onClick={onExitCompare}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F766E] px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-[#0B5E57] cursor-pointer"
        >
          Return to timeline view
        </button>
      </div>
    );
  }

  const bestRecovery = Math.max(
    ...evaluations.map((e) => e.impact.timeRecoveredDays)
  );
  const lowestCost = Math.min(
    ...evaluations.map((e) => e.impact.additionalExpenditureInr)
  );

  return (
    <div className="glass-panel rounded-[22px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171B1E]/[0.07] bg-white/55 px-5 py-3.5">
        <div>
          <h3 className="font-display text-[15.5px] font-medium tracking-[-0.015em] text-[#171B1E]">
            Multi-Scenario Comparison ({evaluations.length} of 3)
          </h3>
          <p className="mt-0.5 text-[12px] text-[#52525B]">
            Evaluate schedule recovery, expenditure, and operational trade-offs side by side
          </p>
        </div>
        <button
          type="button"
          onClick={onExitCompare}
          className="glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium text-[#3C464D] transition-colors hover:bg-white hover:text-[#171B1E] cursor-pointer"
        >
          Back to timeline
        </button>
      </div>

      <div className="overflow-x-auto bg-white/75">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#171B1E]/[0.07] bg-[#F8FAFA]/80">
              <th className="w-[180px] py-3 pl-5 pr-3 text-[11.5px] font-medium text-[#647178]">
                Criteria
              </th>
              {evaluations.map((ev) => {
                const isActive = ev.scenario.id === activeScenarioId;
                const optLabel =
                  INTERVENTION_OPTIONS.find(
                    (o) => o.id === ev.scenario.interventionType
                  )?.label ?? ev.scenario.interventionType;
                return (
                  <th
                    key={ev.scenario.id}
                    className={`min-w-[180px] px-4 py-3 align-top ${
                      isActive ? 'bg-[#0F766E]/[0.05]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-[13.5px] font-medium text-[#171B1E] leading-snug">
                          {ev.scenario.name}
                        </div>
                        <div className="mt-0.5 text-[11px] font-normal text-[#647178]">
                          {optLabel}
                          {ev.scenario.combinedOvertimeBoost
                            ? ' + Overtime'
                            : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveFromCompare(ev.scenario.id)}
                        title="Remove from comparison"
                        className="rounded-md p-1 text-[#647178] transition-colors hover:bg-[#171B1E]/[0.06] hover:text-[#171B1E] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#171B1E]/[0.06] text-[12.5px]">
            <tr>
              <td className="py-3 pl-5 pr-3 font-medium text-[#52525B]">
                Schedule recovery
              </td>
              {evaluations.map((ev) => {
                const isBest =
                  ev.impact.timeRecoveredDays === bestRecovery &&
                  bestRecovery > 0;
                return (
                  <td
                    key={ev.scenario.id}
                    className={`px-4 py-3 font-medium tabular-nums ${
                      ev.scenario.id === activeScenarioId
                        ? 'bg-[#0F766E]/[0.04]'
                        : ''
                    }`}
                  >
                    <span
                      className={
                        ev.impact.timeRecoveredDays > 0
                          ? 'text-[#0F766E]'
                          : 'text-[#647178]'
                      }
                    >
                      {ev.impact.timeRecoveredDays > 0
                        ? `+${ev.impact.timeRecoveredDays}d recovered`
                        : `${ev.impact.timeRecoveredDays}d change`}
                    </span>
                    {isBest && (
                      <span className="ml-2 inline-flex items-center gap-0.5 text-[11px] font-medium text-[#0F766E]">
                        <Check className="h-3 w-3" />
                        Fastest
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3 pl-5 pr-3 font-medium text-[#52525B]">
                Projected completion
              </td>
              {evaluations.map((ev) => (
                <td
                  key={ev.scenario.id}
                  className={`px-4 py-3 text-[#171B1E] tabular-nums ${
                    ev.scenario.id === activeScenarioId
                      ? 'bg-[#0F766E]/[0.04]'
                      : ''
                  }`}
                >
                  <div className="font-medium">
                    {formatShortDate(ev.proposed.completionDate)}
                  </div>
                  <div className="text-[11px] text-[#647178]">
                    {ev.proposed.scheduleDelayDays <= 0
                      ? 'On baseline'
                      : `+${ev.proposed.scheduleDelayDays}d vs baseline`}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pl-5 pr-3 font-medium text-[#52525B]">
                Additional cost
              </td>
              {evaluations.map((ev) => {
                const isLowest =
                  ev.impact.additionalExpenditureInr === lowestCost;
                return (
                  <td
                    key={ev.scenario.id}
                    className={`px-4 py-3 font-medium text-[#171B1E] tabular-nums ${
                      ev.scenario.id === activeScenarioId
                        ? 'bg-[#0F766E]/[0.04]'
                        : ''
                    }`}
                  >
                    {ev.impact.additionalExpenditureInr > 0
                      ? `+${formatInrAmount(ev.impact.additionalExpenditureInr)}`
                      : formatInrAmount(0)}
                    {isLowest && evaluations.length > 1 && (
                      <span className="ml-2 text-[11px] font-medium text-[#0F766E]">
                        Lowest cost
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3 pl-5 pr-3 font-medium text-[#52525B]">
                Target milestone
              </td>
              {evaluations.map((ev) => (
                <td
                  key={ev.scenario.id}
                  className={`px-4 py-3 tabular-nums ${
                    ev.scenario.id === activeScenarioId
                      ? 'bg-[#0F766E]/[0.04]'
                      : ''
                  }`}
                >
                  <div className="font-medium text-[#171B1E]">
                    {formatShortDate(ev.proposed.milestoneDate)}
                  </div>
                  <div className="text-[11px] text-[#647178]">
                    {ev.baseline.milestoneName}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pl-5 pr-3 font-medium text-[#52525B]">
                Resource load
              </td>
              {evaluations.map((ev) => (
                <td
                  key={ev.scenario.id}
                  className={`px-4 py-3 tabular-nums ${
                    ev.scenario.id === activeScenarioId
                      ? 'bg-[#0F766E]/[0.04]'
                      : ''
                  }`}
                >
                  <span
                    className={`font-medium ${
                      ev.proposed.resourceUtilisationPct >= 92
                        ? 'text-[#B45309]'
                        : 'text-[#171B1E]'
                    }`}
                  >
                    {ev.proposed.resourceUtilisationPct}%
                  </span>
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pl-5 pr-3 font-medium text-[#52525B]">
                Primary trade-off
              </td>
              {evaluations.map((ev) => (
                <td
                  key={ev.scenario.id}
                  className={`px-4 py-3 text-[12px] leading-relaxed text-[#52525B] ${
                    ev.scenario.id === activeScenarioId
                      ? 'bg-[#0F766E]/[0.04]'
                      : ''
                  }`}
                >
                  {ev.impact.risksAndTradeoffs[0]?.title ?? 'Low execution risk'}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pl-5 pr-3 font-medium text-[#52525B]">
                Action
              </td>
              {evaluations.map((ev) => {
                const isActive = ev.scenario.id === activeScenarioId;
                return (
                  <td
                    key={ev.scenario.id}
                    className={`px-4 py-3 ${
                      isActive ? 'bg-[#0F766E]/[0.04]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectScenario(ev.scenario.id)}
                      className={`inline-flex items-center gap-1 text-[12px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[#0F766E]'
                          : 'text-[#171B1E] hover:text-[#0F766E]'
                      }`}
                    >
                      {isActive ? 'Currently loaded' : 'Open in studio'}
                      {!isActive && <ArrowRight className="h-3.5 w-3.5" />}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
