import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileCheck2,
  IndianRupee,
  ShieldAlert,
  X,
} from 'lucide-react';
import { formatInrAmount } from '../data/operationsData';
import { formatShortDate } from '../data/operationsEngine';
import {
  INTERVENTION_OPTIONS,
  ScenarioEvaluationResult,
} from '../data/simulatorEngine';

interface SimulatorDecisionModalProps {
  isOpen: boolean;
  evaluation: ScenarioEvaluationResult | null;
  onClose: () => void;
  onConfirmSubmit: (justification: string) => void;
}

export const SimulatorDecisionModal: React.FC<SimulatorDecisionModalProps> = ({
  isOpen,
  evaluation,
  onClose,
  onConfirmSubmit,
}) => {
  const [justification, setJustification] = useState('');

  useEffect(() => {
    if (isOpen && evaluation) {
      const recovery = evaluation.impact.timeRecoveredDays;
      const costText =
        evaluation.impact.additionalExpenditureInr > 0
          ? formatInrAmount(evaluation.impact.additionalExpenditureInr)
          : 'no direct cost overrun';
      setJustification(
        `Proposed "${evaluation.scenario.name}" for ${evaluation.project.id} (${evaluation.project.name}) to mitigate "${evaluation.disruption.title}". Projected recovery: ${
          recovery > 0 ? `${recovery} day(s)` : '0 days'
        } at ${costText}. Target milestone: ${evaluation.baseline.milestoneName} (${formatShortDate(
          evaluation.proposed.milestoneDate
        )}).`
      );
    }
  }, [isOpen, evaluation]);

  if (!isOpen || !evaluation) return null;

  const optLabel =
    INTERVENTION_OPTIONS.find(
      (o) => o.id === evaluation.scenario.interventionType
    )?.label ?? evaluation.scenario.interventionType;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B1E]/35 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sim-decision-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-[620px] flex-col overflow-hidden rounded-[22px] border border-white/85 bg-[#F6FAFA]/96 backdrop-blur-2xl shadow-[0_24px_60px_-15px_rgba(15,35,45,0.28)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#171B1E]/[0.08] bg-white/80 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#0F766E]" />
              <h2
                id="sim-decision-title"
                className="font-display text-[17px] font-medium tracking-[-0.015em] text-[#171B1E]"
              >
                Review &amp; Submit Scenario for Approval
              </h2>
            </div>
            <p className="mt-1 text-[12px] text-[#52525B]">
              Creates a pending approval record without modifying live schedules, budgets, or allocations.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#171B1E]/[0.08] bg-white/80 text-[#52525B] transition-colors hover:bg-white hover:text-[#171B1E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Scenario Summary */}
          <div className="rounded-[16px] border border-white/90 bg-white/85 px-4 py-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-display text-[15px] font-medium text-[#171B1E]">
                  {evaluation.scenario.name}
                </div>
                <div className="mt-0.5 text-[12px] text-[#52525B]">
                  {evaluation.project.id} · {evaluation.project.name} ·{' '}
                  {optLabel}
                  {evaluation.scenario.combinedOvertimeBoost
                    ? ' + Overtime'
                    : ''}
                </div>
              </div>
              <span className="text-[11.5px] font-medium text-[#0F766E]">
                Simulated projection
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-3 border-t border-[#171B1E]/[0.07] pt-3.5">
              <div>
                <div className="flex items-center gap-1 text-[11px] text-[#647178]">
                  <Calendar className="h-3 w-3" />
                  Schedule recovery
                </div>
                <div
                  className={`mt-0.5 font-display text-[16px] font-medium tabular-nums ${
                    evaluation.impact.timeRecoveredDays > 0
                      ? 'text-[#0F766E]'
                      : 'text-[#171B1E]'
                  }`}
                >
                  {evaluation.impact.timeRecoveredDays > 0
                    ? `+${evaluation.impact.timeRecoveredDays}d recovered`
                    : `${evaluation.impact.timeRecoveredDays}d change`}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1 text-[11px] text-[#647178]">
                  <IndianRupee className="h-3 w-3" />
                  Additional cost
                </div>
                <div className="mt-0.5 font-display text-[16px] font-medium text-[#171B1E] tabular-nums">
                  {evaluation.impact.additionalExpenditureInr > 0
                    ? `+${formatInrAmount(
                        evaluation.impact.additionalExpenditureInr
                      )}`
                    : formatInrAmount(0)}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-[#647178]">
                  Milestone date
                </div>
                <div className="mt-0.5 flex items-center gap-1 font-display text-[14px] font-medium text-[#171B1E] tabular-nums">
                  <span className="text-[#C83E2B] line-through opacity-75">
                    {formatShortDate(evaluation.currentForecast.milestoneDate)}
                  </span>
                  <ArrowRight className="h-3 w-3 text-[#647178]" />
                  <span className="text-[#0F766E]">
                    {formatShortDate(evaluation.proposed.milestoneDate)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Risks & Trade-offs Notice */}
          <div className="rounded-[16px] border border-white/90 bg-white/85 px-4 py-3.5">
            <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#171B1E]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#B45309]" />
              Key trade-offs included in approval package
            </div>
            <ul className="mt-2.5 divide-y divide-[#171B1E]/[0.06] text-[12px] text-[#52525B]">
              {evaluation.impact.risksAndTradeoffs.map((risk) => (
                <li
                  key={risk.title}
                  className="py-2 first:pt-0 last:pb-0 leading-relaxed"
                >
                  <span
                    className={`mr-1.5 font-medium ${
                      risk.severity === 'High'
                        ? 'text-[#C83E2B]'
                        : risk.severity === 'Medium'
                        ? 'text-[#B45309]'
                        : 'text-[#0F766E]'
                    }`}
                  >
                    {risk.severity} ·
                  </span>
                  <span className="font-medium text-[#171B1E]">
                    {risk.title}:
                  </span>{' '}
                  {risk.detail}
                </li>
              ))}
            </ul>
          </div>

          {/* Governance Justification */}
          <div>
            <label
              htmlFor="sim-justification"
              className="block text-[12px] font-medium text-[#3C464D]"
            >
              Executive justification for Approver
            </label>
            <textarea
              id="sim-justification"
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              className="mt-1.5 w-full rounded-[12px] border border-[#171B1E]/[0.12] bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#171B1E] outline-none transition-colors focus:border-[#0F766E]"
              placeholder="Explain why this intervention is recommended..."
            />
          </div>

          {/* Non-destructive Governance Guardrail */}
          <div className="flex items-start gap-2.5 rounded-[12px] border border-[#0F766E]/20 bg-[#0F766E]/[0.05] px-3.5 py-2.5 text-[12px] text-[#3C464D]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
            <span>
              Submitting creates a{' '}
              <span className="font-medium text-[#171B1E]">Pending</span>{' '}
              decision request in Approvals. Live project dates and resource rosters remain unchanged until leadership approves.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#171B1E]/[0.08] bg-white/80 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="glass-pill h-9 rounded-full px-4 text-[12.5px] font-medium text-[#3C464D] transition-colors hover:bg-white hover:text-[#171B1E] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirmSubmit(justification.trim())}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Confirm &amp; Submit for Approval
          </button>
        </div>
      </div>
    </div>
  );
};
