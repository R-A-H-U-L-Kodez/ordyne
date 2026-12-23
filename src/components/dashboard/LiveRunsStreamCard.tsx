import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Zap,
  ClipboardCheck,
  ArrowRight,
  ShieldAlert,
  Wrench,
  FlaskConical,
} from 'lucide-react';
import { LiveRun } from '../../data/demo-organization';
import { RippleDisruptionEvent } from '../../engine/dependency-engine';

interface LiveRunsStreamCardProps {
  title: string;
  runs: LiveRun[];
  isDemoRunning: boolean;
  onSelectRun: (run: LiveRun) => void;
  disruptions?: RippleDisruptionEvent[];
  onInspectDisruption?: (disruptionId: string) => void;
  onSimulateDisruption?: (disruptionId: string) => void;
  onOpenIntelligence?: () => void;
}

interface OperationalInsight {
  id: string;
  disruptionId?: string;
  lead: string;
  detail: string;
  impactLabel: string;
  impactTone: 'amber' | 'coral' | 'teal';
  chain: {
    label: string;
    meta: string;
    icon: React.ComponentType<{ className?: string }>;
    flagged?: boolean;
  }[];
}

function mapDisruptionToInsight(d: RippleDisruptionEvent): OperationalInsight {
  const categoryIcon =
    d.sourceRecordType === 'Procurement'
      ? Truck
      : d.sourceRecordType === 'Purchase Approval'
      ? ShieldAlert
      : d.sourceRecordType === 'Resource'
      ? Wrench
      : Zap;

  const tone: 'amber' | 'coral' | 'teal' =
    d.liveDelayDays >= 3 ? 'coral' : d.liveDelayDays >= 1 ? 'amber' : 'teal';

  return {
    id: d.id,
    disruptionId: d.id,
    lead: `${d.title} (${d.projectName}).`,
    detail: d.summary,
    impactLabel: `+${d.liveDelayDays}d projected impact`,
    impactTone: tone,
    chain: [
      {
        label: d.categoryLabel,
        meta: `+${d.liveDelayDays}d trigger`,
        icon: categoryIcon,
        flagged: true,
      },
      {
        label: d.projectId,
        meta: 'Downstream',
        icon: Zap,
      },
      {
        label: 'Milestone',
        meta: d.liveDelayDays >= 3 ? 'At risk' : 'Watch',
        icon: ClipboardCheck,
      },
    ],
  };
}

export const LiveRunsStreamCard: React.FC<LiveRunsStreamCardProps> = ({
  title,
  runs,
  onSelectRun,
  disruptions,
  onInspectDisruption,
  onSimulateDisruption,
  onOpenIntelligence,
}) => {
  const insights = useMemo<OperationalInsight[]>(() => {
    if (disruptions && disruptions.length > 0) {
      return disruptions.slice(0, 5).map(mapDisruptionToInsight);
    }
    return [
      {
        id: 'nominal-ops',
        lead: 'All monitored operating schedules are currently aligned with baseline.',
        detail: 'No active upstream supply or resource disruptions detected.',
        impactLabel: 'Nominal operations',
        impactTone: 'teal',
        chain: [
          { label: 'Supply Chain', meta: 'On time', icon: Truck },
          { label: 'Operations', meta: 'Active', icon: Zap },
          { label: 'Milestones', meta: 'On track', icon: ClipboardCheck },
        ],
      },
    ];
  }, [disruptions]);

  const [insightIndex, setInsightIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (insightIndex >= insights.length) {
      setInsightIndex(0);
    }
  }, [insightIndex, insights.length]);

  // Auto-cycle through insights one by one on its own (pauses on hover/focus)
  useEffect(() => {
    if (insights.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setInsightIndex((prev) => (prev + 1) % insights.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [insights.length, isPaused]);

  const current = insights[insightIndex] ?? insights[0];

  const handleInspect = () => {
    if (current.disruptionId && onInspectDisruption) {
      onInspectDisruption(current.disruptionId);
      return;
    }
    if (runs.length > 0) {
      onSelectRun(runs[0]);
    }
  };

  const impactStyles =
    current.impactTone === 'coral'
      ? 'bg-[#FCE8DF] text-[#B84A20] border-[#F4CBB9]'
      : current.impactTone === 'amber'
      ? 'bg-[#F8EDD6] text-[#9A6216] border-[#EAD3A3]'
      : 'bg-[#DFF2EC] text-[#176D66] border-[#BBE4D8]';

  return (
    <section
      aria-label={title}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="glass-panel rounded-[22px] p-5 flex flex-col justify-between"
    >
      {/* Header Row */}
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {onOpenIntelligence ? (
            <button
              type="button"
              onClick={onOpenIntelligence}
              className="inline-flex items-center gap-2 text-[13.5px] font-semibold tracking-[-0.01em] text-[#171B1E] hover:text-[#0F766E] transition-colors cursor-pointer"
            >
              <img
                src="/branding/ordyne-mark.png"
                alt="Ordyne"
                draggable={false}
                className="h-[18px] w-[18px] shrink-0 object-contain select-none"
              />
              <span>{title}</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <img
                src="/branding/ordyne-mark.png"
                alt="Ordyne"
                draggable={false}
                className="h-[18px] w-[18px] shrink-0 object-contain select-none"
              />
              <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#171B1E]">
                {title}
              </h2>
            </div>
          )}
        </div>

        {/* Insight Indicator Dots */}
        {insights.length > 1 && (
          <div
            className="flex items-center gap-1 shrink-0"
            aria-label="Insight indicator"
          >
            {insights.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setInsightIndex(idx)}
                aria-label={`Show insight ${idx + 1}`}
                aria-pressed={idx === insightIndex}
                className="flex h-6 items-center justify-center px-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-full"
              >
                <span
                  className={`h-[5px] rounded-full transition-all duration-300 ${
                    idx === insightIndex
                      ? 'w-4 bg-[#0F766E] dark:bg-[#45D1C2]'
                      : 'w-[5px] bg-[#94A3A8]/55 hover:bg-[#64747A]'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Hairline-Separated Insight Canvas */}
      <div
        key={current.id}
        className="insight-fade-in relative flex-1 overflow-hidden border-t border-[#171B1E]/[0.07] dark:border-white/[0.09] pt-3.5 flex flex-col justify-between gap-4"
      >
        {/* Subtle Intelligence Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-35 blur-2xl"
          style={{
            background:
              current.impactTone === 'coral'
                ? 'radial-gradient(circle, rgba(236,114,62,0.34) 0%, rgba(36,138,132,0.1) 60%, transparent 78%)'
                : 'radial-gradient(circle, rgba(36,138,132,0.3) 0%, rgba(236,114,62,0.08) 60%, transparent 78%)',
          }}
        />

        {/* Primary Insight Statement */}
        <div className="relative z-10">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-[6px] border px-2 py-[2px] text-[11px] font-medium tabular-nums ${impactStyles}`}
            >
              {current.impactLabel}
            </span>
            <div className="flex items-center gap-3">
              {current.disruptionId && onSimulateDisruption && (
                <button
                  type="button"
                  onClick={() => onSimulateDisruption(current.disruptionId!)}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-medium text-[#52525B] dark:text-[#B4C3CB] hover:text-[#0F766E] dark:hover:text-[#45D1C2] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>Foresight</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleInspect}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-medium text-[#1D736E] dark:text-[#45D1C2] hover:text-[#145551] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                <span>Inspect ripple</span>
                <ArrowRight className="h-3.5 w-3.5 stroke-[2.2]" />
              </button>
            </div>
          </div>

          <p className="text-[14px] sm:text-[14.5px] leading-[1.55] tracking-[-0.01em] text-[#171B1E] dark:text-[#EEF3F5]">
            <span className="font-semibold text-[#111518] dark:text-white">{current.lead}</span>{' '}
            <span className="font-normal text-[#353E45] dark:text-[#B4C3CB]">{current.detail}</span>
          </p>
        </div>

        {/* Dependency Impact Chain */}
        <div className="relative z-10 flex flex-wrap items-center gap-1.5 sm:gap-2">
          {current.chain.map((node, idx) => {
            const Icon = node.icon;
            return (
              <React.Fragment key={`${node.label}-${idx}`}>
                <div
                  className={`flex items-center gap-2 rounded-[10px] border px-2.5 py-1.5 text-[12px] ${
                    node.flagged
                      ? 'bg-[#FFF5F0]/85 dark:bg-[#C83E2B]/18 border-[#F2C7B4] dark:border-[#F88373]/30 text-[#221E1C] dark:text-[#EEF3F5]'
                      : 'bg-white/60 dark:bg-white/[0.06] border-[#171B1E]/[0.07] dark:border-white/[0.09] text-[#262E34] dark:text-[#DDE7EC]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 stroke-[1.9] ${
                      node.flagged
                        ? 'text-[#D65A2B] dark:text-[#F88373]'
                        : 'text-[#248A84] dark:text-[#45D1C2]'
                    }`}
                  />
                  <span className="font-medium leading-none">{node.label}</span>
                  <span
                    className={`text-[11px] leading-none tabular-nums ${
                      node.flagged
                        ? 'text-[#B84A20] dark:text-[#F88373] font-medium'
                        : 'text-[#626E76] dark:text-[#93A6B0]'
                    }`}
                  >
                    {node.meta}
                  </span>
                </div>

                {idx < current.chain.length - 1 && (
                  <ArrowRight
                    className="h-3 w-3 shrink-0 text-[#86929A] stroke-[2]"
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
};
