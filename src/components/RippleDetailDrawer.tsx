import React from 'react';
import {
  X,
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  GitBranch,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Users,
  CheckCircle2,
} from 'lucide-react';
import {
  RippleAnalysisResult,
  RippleGraphNodeData,
} from '../data/rippleEngine';
import { formatShortDate } from '../data/operationsEngine';

interface RippleDetailDrawerProps {
  open: boolean;
  analysis: RippleAnalysisResult;
  selectedNode: RippleGraphNodeData | null;
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
  onExploreScenario: () => void;
  onNavigateWorkspace?: (section: 'tasks' | 'approvals' | 'resources') => void;
}

export const RippleDetailDrawer: React.FC<RippleDetailDrawerProps> = ({
  open,
  analysis,
  selectedNode,
  onClose,
  onSelectNode,
  onExploreScenario,
  onNavigateWorkspace,
}) => {
  if (!open) return null;

  const activeNode =
    selectedNode ??
    analysis.nodes.find((n) => n.isSource) ??
    analysis.nodes[0] ??
    null;

  if (!activeNode) return null;

  const directlyAffected = analysis.nodes.filter(
    (n) =>
      n.depth === 1 &&
      (n.impactSeverity === 'confirmed-blocker' ||
        n.impactSeverity === 'potential-risk' ||
        n.impactSeverity === 'absorbed')
  );
  const indirectlyAffected = analysis.nodes.filter(
    (n) =>
      n.depth >= 2 &&
      (n.impactSeverity === 'confirmed-blocker' ||
        n.impactSeverity === 'potential-risk' ||
        n.impactSeverity === 'absorbed')
  );

  const criticalPathNodes = analysis.criticalPathNodeIds
    .map((id) => analysis.nodes.find((n) => n.id === id))
    .filter((n): n is RippleGraphNodeData => Boolean(n));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#102226]/20 backdrop-blur-[4px] p-3 sm:p-4"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Ripple impact details"
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex h-full w-full max-w-[500px] flex-col rounded-[22px] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/75 bg-white/45 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#52525B]">
              <span className="font-mono-num font-medium text-[#0F766E]">
                {activeNode.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeNode.recordType}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-medium ${
                  activeNode.impactSeverity === 'confirmed-blocker'
                    ? 'text-[#C83E2B]'
                    : activeNode.impactSeverity === 'potential-risk'
                    ? 'text-[#B45309]'
                    : 'text-[#0F766E]'
                }`}
              >
                {activeNode.isSource
                  ? 'Source Disruption'
                  : activeNode.impactSeverity === 'confirmed-blocker'
                  ? 'Confirmed Blocker'
                  : activeNode.impactSeverity === 'potential-risk'
                  ? 'Potential Risk'
                  : activeNode.impactSeverity === 'absorbed'
                  ? 'Float Absorbed'
                  : activeNode.status}
              </span>
            </div>

            <h2 className="mt-1 font-display text-[18px] font-medium text-[#171B1E] leading-snug">
              {activeNode.title}
            </h2>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#52525B]">
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>{analysis.project.name}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>{activeNode.owner}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close impact detail drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/75 text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Selected Record Schedule: Original vs Forecast */}
          <div className="rounded-[15px] border border-white/90 bg-white/85 p-4 space-y-3">
            <p className="text-[12.5px] text-[#3F3F46] leading-relaxed">
              {activeNode.description}
            </p>

            <div className="grid grid-cols-3 gap-2.5 border-t border-[#EFF3F2] pt-3">
              <div>
                <span className="block text-[11px] text-[#647178]">Planned date</span>
                <span className="mt-0.5 block text-[12.5px] font-medium text-[#171B1E] tabular-nums">
                  {formatShortDate(activeNode.plannedDate)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[#647178]">Forecast date</span>
                <span
                  className={`mt-0.5 block text-[12.5px] font-medium tabular-nums ${
                    activeNode.delayDays > 0
                      ? activeNode.isBlockerConfirmed || activeNode.isSource
                        ? 'text-[#C83E2B]'
                        : 'text-[#B45309]'
                      : 'text-[#0F766E]'
                  }`}
                >
                  {formatShortDate(activeNode.forecastDate)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[#647178]">
                  Delta / Float
                </span>
                <span className="mt-0.5 block text-[12.5px] font-medium text-[#171B1E] tabular-nums">
                  {activeNode.delayDays > 0 ? `+${activeNode.delayDays}d` : '0d'} ·{' '}
                  {activeNode.floatDays}d float
                </span>
              </div>
            </div>

            {activeNode.metaLine && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5 text-[11.5px] text-[#52525B] min-w-0">
                  <Clock className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                  <span className="truncate">{activeNode.metaLine}</span>
                </div>
                {onNavigateWorkspace &&
                  (activeNode.recordType === 'Purchase Approval' ||
                    activeNode.recordType === 'Resource' ||
                    activeNode.recordType === 'Task' ||
                    activeNode.recordType === 'Procurement') && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateWorkspace(
                          activeNode.recordType === 'Purchase Approval'
                            ? 'approvals'
                            : activeNode.recordType === 'Resource'
                            ? 'resources'
                            : 'tasks'
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F766E] hover:text-[#0B5952] shrink-0 cursor-pointer"
                    >
                      <span>
                        Open in{' '}
                        {activeNode.recordType === 'Purchase Approval'
                          ? 'Approvals'
                          : activeNode.recordType === 'Resource'
                          ? 'Resources'
                          : 'Tasks'}
                      </span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
              </div>
            )}
          </div>

          {/* Source Event Summary */}
          <div className="space-y-1.5">
            <h3 className="text-[12.5px] font-medium text-[#171B1E]">
              Source Disruption Event
            </h3>
            <div className="rounded-[14px] border border-white/85 bg-white/75 p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-medium text-[#0F766E]">
                  {analysis.disruption.categoryLabel}
                </span>
                <span className="font-medium text-[#C83E2B] tabular-nums">
                  {analysis.disruption.liveDelayDays > 0
                    ? `+${analysis.disruption.liveDelayDays}d trigger delay`
                    : '0d active delay'}
                </span>
              </div>
              <p className="text-[13px] font-medium text-[#171B1E]">
                {analysis.disruption.title}
              </p>
              <p className="text-[12px] text-[#52525B] leading-relaxed">
                {analysis.disruption.summary}
              </p>
            </div>
          </div>

          {/* Confirmed Blockers vs Potential Risks Distinction */}
          <div className="space-y-2.5">
            <h3 className="text-[12.5px] font-medium text-[#171B1E]">
              Confirmed Blockers vs Potential Risks
            </h3>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-[14px] border border-[#F0CBC3] bg-white/85 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#C83E2B]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Confirmed Blockers</span>
                  </span>
                  <span className="font-medium text-[#171B1E] tabular-nums">
                    {analysis.confirmedBlockers.length}
                  </span>
                </div>
                {analysis.confirmedBlockers.length === 0 ? (
                  <p className="text-[11.5px] text-[#647178]">
                    No confirmed downstream hard blocks.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {analysis.confirmedBlockers.map((node) => (
                      <li key={node.id}>
                        <button
                          type="button"
                          onClick={() => onSelectNode(node.id)}
                          className="w-full text-left text-[11.5px] text-[#27272A] hover:text-[#0F766E] transition-colors cursor-pointer truncate"
                        >
                          {node.title} (+{node.delayDays}d)
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-[14px] border border-[#ECD5AF] bg-white/85 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-[#B45309]">Potential Risks</span>
                  <span className="font-medium text-[#171B1E] tabular-nums">
                    {analysis.potentialRisks.length}
                  </span>
                </div>
                {analysis.potentialRisks.length === 0 ? (
                  <p className="text-[11.5px] text-[#647178]">
                    No conditional risks exposed.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {analysis.potentialRisks.map((node) => (
                      <li key={node.id}>
                        <button
                          type="button"
                          onClick={() => onSelectNode(node.id)}
                          className="w-full text-left text-[11.5px] text-[#27272A] hover:text-[#0F766E] transition-colors cursor-pointer truncate"
                        >
                          {node.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Directly & Indirectly Affected Activities */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-[12px] mb-1.5">
                <h3 className="font-medium text-[#171B1E]">
                  Directly Affected Activities
                </h3>
                <span className="text-[11px] text-[#647178] tabular-nums">
                  {directlyAffected.length} linked
                </span>
              </div>
              {directlyAffected.length === 0 ? (
                <p className="text-[12px] text-[#647178]">
                  No direct downstream activities impacted.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {directlyAffected.map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => onSelectNode(node.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2 text-left transition-colors cursor-pointer ${
                        activeNode.id === node.id
                          ? 'border-[#0F766E]/55 bg-white'
                          : 'border-white/85 bg-white/75 hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-medium text-[#171B1E] truncate">
                          {node.title}
                        </p>
                        <span className="text-[11px] text-[#647178]">
                          {node.recordType} · {node.code}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-medium shrink-0 tabular-nums ${
                          node.impactSeverity === 'confirmed-blocker'
                            ? 'text-[#C83E2B]'
                            : node.impactSeverity === 'absorbed'
                            ? 'text-[#0F766E]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {node.impactSeverity === 'absorbed'
                          ? `0d (${node.floatDays}d float)`
                          : `+${node.delayDays}d`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between text-[12px] mb-1.5">
                <h3 className="font-medium text-[#171B1E]">
                  Indirectly Affected Activities
                </h3>
                <span className="text-[11px] text-[#647178] tabular-nums">
                  {indirectlyAffected.length} downstream
                </span>
              </div>
              {indirectlyAffected.length === 0 ? (
                <p className="text-[12px] text-[#647178]">
                  No secondary downstream propagation.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {indirectlyAffected.map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => onSelectNode(node.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-[12px] border px-3 py-2 text-left transition-colors cursor-pointer ${
                        activeNode.id === node.id
                          ? 'border-[#0F766E]/55 bg-white'
                          : 'border-white/85 bg-white/75 hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-medium text-[#171B1E] truncate">
                          {node.title}
                        </p>
                        <span className="text-[11px] text-[#647178]">
                          {node.recordType} · Depth {node.depth}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-medium shrink-0 tabular-nums ${
                          node.impactSeverity === 'confirmed-blocker'
                            ? 'text-[#C83E2B]'
                            : node.impactSeverity === 'absorbed'
                            ? 'text-[#0F766E]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {node.impactSeverity === 'absorbed'
                          ? `0d (${node.floatDays}d float)`
                          : `+${node.delayDays}d`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Critical Path Impact */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#171B1E]">
                <GitBranch className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>Critical Path Impact</span>
              </h3>
              <span className="text-[11px] font-medium text-[#C83E2B] tabular-nums">
                {analysis.metrics.milestoneMovementDays > 0
                  ? `Milestone +${analysis.metrics.milestoneMovementDays}d`
                  : 'Milestone protected'}
              </span>
            </div>

            <div className="rounded-[14px] border border-white/85 bg-white/80 p-3.5 space-y-2">
              {criticalPathNodes.length === 0 ? (
                <p className="inline-flex items-center gap-1.5 text-[12px] text-[#0F766E]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>No active critical path slippage.</span>
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                  {criticalPathNodes.map((cpNode, idx) => (
                    <React.Fragment key={cpNode.id}>
                      <button
                        type="button"
                        onClick={() => onSelectNode(cpNode.id)}
                        className={`rounded-md px-2 py-1 text-left transition-colors cursor-pointer ${
                          cpNode.id === activeNode.id
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-[#F3F7F6] text-[#171B1E] hover:bg-[#E4F0EE]'
                        }`}
                      >
                        {cpNode.title}
                      </button>
                      {idx < criticalPathNodes.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-[#0F766E] shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-[#EFF3F2] pt-2 text-[11.5px] text-[#52525B] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-[#0F766E]" />
                  <span>{analysis.metrics.affectedMilestoneName}</span>
                </span>
                <span>
                  {analysis.metrics.affectedMilestonePlannedDate} →{' '}
                  <strong className="font-medium text-[#171B1E]">
                    {analysis.metrics.affectedMilestoneForecastDate}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Relevant Approval & Resource Blockers */}
          {(analysis.relevantApprovalBlockers.length > 0 ||
            analysis.relevantResourceBlockers.length > 0) && (
            <div className="space-y-2">
              <h3 className="text-[12.5px] font-medium text-[#171B1E]">
                Relevant Approval &amp; Resource Blockers
              </h3>
              <div className="space-y-1.5">
                {analysis.relevantApprovalBlockers.map((aprNode) => (
                  <button
                    key={aprNode.id}
                    type="button"
                    onClick={() => onSelectNode(aprNode.id)}
                    className="w-full flex items-center justify-between gap-2 rounded-[12px] border border-white/85 bg-white/80 hover:bg-white px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#B45309] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-[#171B1E] truncate">
                          {aprNode.title}
                        </p>
                        <span className="text-[11px] text-[#647178]">
                          {aprNode.code} · {aprNode.subtitle}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#B45309] shrink-0">
                      {aprNode.status}
                    </span>
                  </button>
                ))}

                {analysis.relevantResourceBlockers.map((resNode) => (
                  <button
                    key={resNode.id}
                    type="button"
                    onClick={() => onSelectNode(resNode.id)}
                    className="w-full flex items-center justify-between gap-2 rounded-[12px] border border-white/85 bg-white/80 hover:bg-white px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Users className="h-3.5 w-3.5 text-[#C83E2B] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-[#171B1E] truncate">
                          {resNode.title}
                        </p>
                        <span className="text-[11px] text-[#647178]">
                          {resNode.code} · {resNode.subtitle}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#C83E2B] shrink-0">
                      {resNode.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA: Explore Scenario in Simulator */}
        <div className="flex items-center justify-between gap-3 border-t border-white/75 bg-white/55 px-5 py-3.5">
          <span className="text-[11.5px] text-[#52525B]">
            Baseline schedule stays untouched in Foresight
          </span>
          <button
            type="button"
            onClick={onExploreScenario}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_16px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Explore Scenario</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
