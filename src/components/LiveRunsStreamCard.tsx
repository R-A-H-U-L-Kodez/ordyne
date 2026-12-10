import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Zap,
  ClipboardCheck,
  ArrowRight,
  Link2,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Wrench,
  FlaskConical,
} from 'lucide-react';
import { LiveRun } from '../data/dashboardData';
import { RippleDisruptionEvent } from '../data/rippleEngine';

interface LiveRunsStreamCardProps {
  title: string;
  runs: LiveRun[];
  isDemoRunning: boolean;
  onSelectRun: (run: LiveRun) => void;
  disruptions?: RippleDisruptionEvent[];
  onInspectDisruption?: (disruptionId: string) => void;
  onSimulateDisruption?: (disruptionId: string) => void;
}

interface OperationalInsight {
  id: string;
  disruptionId?: string;
  lead: string;
  detail: string;
  basis: string;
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
    basis: `Linked to ${d.projectId} ${d.categoryLabel.toLowerCase()} dependencies and site milestones.`,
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
}) => {
  const insights = useMemo<OperationalInsight[]>(() => {
    if (disruptions && disruptions.length > 0) {
      return disruptions.slice(0, 5).map(mapDisruptionToInsight);
    }
    return [
      {
        id: 'nominal-ops',
        lead: 'All monitored site schedules are currently aligned with baseline.',
        detail: 'No active upstream procurement or resource disruptions detected.',
        basis: 'Derived from live Ripple dependency checks.',
        impactLabel: 'Nominal operations',
        impactTone: 'teal',
        chain: [
          { label: 'Procurement', meta: 'On time', icon: Truck },
          { label: 'Site Execution', meta: 'Active', icon: Zap },
          { label: 'Milestones', meta: 'On track', icon: ClipboardCheck },
        ],
      },
    ];
  }, [disruptions]);

  const [insightIndex, setInsightIndex] = useState(0);

  useEffect(() => {
    if (insightIndex >= insights.length) {
      setInsightIndex(0);
    }
  }, [insightIndex, insights.length]);

  const current = insights[insightIndex] ?? insights[0];

  const handlePrev = () => {
    setInsightIndex((prev) => (prev === 0 ? insights.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setInsightIndex((prev) => (prev + 1) % insights.length);
  };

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
      className="glass-panel rounded-[22px] p-5 flex flex-col justify-between"
    >
      {/* Header Row */}
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#171B1E]">
            {title}
          </h2>
        </div>

        {/* Subtle Insight Switcher */}
        <div className="flex items-center gap-1 shrink-0">
          <span className="mr-1 text-[11px] text-[#667178] tabular-nums">
            {insightIndex + 1}/{insights.length}
          </span>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous insight"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/70 hover:bg-white border border-white/80 text-[#3B464D] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84]"
          >
            <ChevronLeft className="h-3.5 w-3.5 stroke-[2]" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next insight"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/70 hover:bg-white border border-white/80 text-[#3B464D] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84]"
          >
            <ChevronRight className="h-3.5 w-3.5 stroke-[2]" />
          </button>
        </div>
      </div>

      {/* Main Frosted Insight Canvas */}
      <div className="glass-inner relative flex-1 overflow-hidden rounded-[16px] p-4 sm:p-4.5 flex flex-col justify-between gap-4">
        {/* Subtle Intelligence Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-45 blur-2xl"
          style={{
            background:
              current.impactTone === 'coral'
                ? 'radial-gradient(circle, rgba(236,114,62,0.38) 0%, rgba(36,138,132,0.12) 60%, transparent 78%)'
                : 'radial-gradient(circle, rgba(36,138,132,0.34) 0%, rgba(236,114,62,0.1) 60%, transparent 78%)',
          }}
        />

        {/* Primary Insight Statement */}
        <div className="relative z-10">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-[6px] border px-2 py-[2px] text-[10.5px] font-medium tabular-nums ${impactStyles}`}
            >
              {current.impactLabel}
            </span>
            <div className="flex items-center gap-3">
              {current.disruptionId && onSimulateDisruption && (
                <button
                  type="button"
                  onClick={() => onSimulateDisruption(current.disruptionId!)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#52525B] hover:text-[#0F766E] transition-colors cursor-pointer"
                >
                  <FlaskConical className="h-3 w-3" />
                  <span>Simulate</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleInspect}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#1D736E] hover:text-[#145551] transition-colors cursor-pointer focus:outline-none focus-visible:underline"
              >
                <span>Inspect ripple</span>
                <ArrowRight className="h-3 w-3 stroke-[2.2]" />
              </button>
            </div>
          </div>

          <p className="text-[14px] sm:text-[14.5px] leading-[1.55] tracking-[-0.01em] text-[#171B1E]">
            <span className="font-semibold text-[#111518]">{current.lead}</span>{' '}
            <span className="font-normal text-[#353E45]">{current.detail}</span>
          </p>
        </div>

        {/* Dependency Impact Chain */}
        <div className="relative z-10 flex flex-wrap items-center gap-1.5 sm:gap-2">
          {current.chain.map((node, idx) => {
            const Icon = node.icon;
            return (
              <React.Fragment key={`${node.label}-${idx}`}>
                <div
                  className={`flex items-center gap-2 rounded-[10px] border px-2.5 py-1.5 text-[11.5px] ${
                    node.flagged
                      ? 'bg-[#FFF5F0]/90 border-[#F2C7B4] text-[#221E1C]'
                      : 'bg-white/75 border-white/90 text-[#262E34]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 stroke-[1.9] ${
                      node.flagged ? 'text-[#D65A2B]' : 'text-[#248A84]'
                    }`}
                  />
                  <span className="font-medium leading-none">{node.label}</span>
                  <span
                    className={`text-[10.5px] leading-none tabular-nums ${
                      node.flagged ? 'text-[#B84A20] font-medium' : 'text-[#626E76]'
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

      {/* Footer Basis Attribution */}
      <div className="mt-3 flex items-center justify-between gap-3 px-0.5 text-[11.5px] text-[#556168]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-[#248A84] stroke-[2]" />
          <span className="truncate">{current.basis}</span>
        </div>
        <span className="hidden sm:inline-block shrink-0 text-[11px] text-[#6B767D]">
          Live Ripple engine
        </span>
      </div>
    </section>
  );
};
