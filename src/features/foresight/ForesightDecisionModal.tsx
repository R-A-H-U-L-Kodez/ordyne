import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileCheck2,
  IndianRupee,
  ShieldAlert,
} from 'lucide-react';
import { formatInrAmount } from '../../data/operationsData';
import { formatShortDate } from '../../engines/operationsEngine';
import {
  INTERVENTION_OPTIONS,
  ScenarioEvaluationResult,
} from '../../engines/foresightEngine';
import {
  FormField,
  OrdyneButton,
  OrdyneModal,
  OrdyneTextarea,
} from '../../components/ui';

interface ForesightDecisionModalProps {
  isOpen: boolean;
  evaluation: ScenarioEvaluationResult | null;
  onClose: () => void;
  onConfirmSubmit: (justification: string) => void;
}

export const ForesightDecisionModal: React.FC<ForesightDecisionModalProps> = ({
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

  const optLabel = evaluation
    ? INTERVENTION_OPTIONS.find(
        (o) => o.id === evaluation.scenario.interventionType
      )?.label ?? evaluation.scenario.interventionType
    : '';

  return (
    <OrdyneModal
      open={Boolean(isOpen && evaluation)}
      onClose={onClose}
      maxWidthClass="max-w-[620px]"
      titleIcon={<FileCheck2 className="h-4 w-4 text-[#0F766E] shrink-0" />}
      title="Review & Submit Scenario for Approval"
      subtitle="Creates a pending approval record without modifying live schedules, budgets, or allocations."
      ariaLabel="Review and submit scenario for approval"
      footer={
        <>
          <OrdyneButton variant="secondary" onClick={onClose}>
            Cancel
          </OrdyneButton>
          <OrdyneButton
            variant="primary"
            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
            onClick={() => onConfirmSubmit(justification.trim())}
          >
            Confirm &amp; Submit for Approval
          </OrdyneButton>
        </>
      }
    >
      {evaluation && (
        <div className="space-y-4">
          <div className="glass-inner rounded-[16px] px-4 py-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-display text-[15px] font-medium text-[#171B1E]">
                  {evaluation.scenario.name}
                </div>
                <div className="mt-0.5 text-[12px] text-[#52525B]">
                  {evaluation.project.id} · {evaluation.project.name} ·{' '}
                  {optLabel}
                  {evaluation.scenario.combinedOvertimeBoost ? ' + Overtime' : ''}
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
                <div className="text-[11px] text-[#647178]">Milestone date</div>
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

          <div className="glass-inner rounded-[16px] px-4 py-3.5">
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

          <FormField
            label="Executive justification for Approver"
            htmlFor="sim-justification"
          >
            <OrdyneTextarea
              id="sim-justification"
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Explain why this intervention is recommended..."
              className="leading-relaxed"
            />
          </FormField>

          <div className="flex items-start gap-2.5 rounded-[12px] border border-[#0F766E]/20 bg-[#0F766E]/[0.05] px-3.5 py-2.5 text-[12px] text-[#3C464D]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
            <span>
              Submitting creates a{' '}
              <span className="font-medium text-[#171B1E]">Pending</span>{' '}
              decision request in Approvals. Live project dates and resource
              rosters remain unchanged until leadership approves.
            </span>
          </div>
        </div>
      )}
    </OrdyneModal>
  );
};
