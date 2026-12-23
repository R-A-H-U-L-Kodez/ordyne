import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  User,
  FileText,
  Cpu,
  ArrowRight,
  Check,
  XCircle,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Clock,
  GitBranch,
  Package,
  ShieldCheck,
  CheckCircle2,
  Circle,
  Eye,
  Plus,
} from 'lucide-react';
import {
  ApprovalDocumentAttachment,
  ApprovalStatus,
  formatCurrencyText,
  formatInrAmount,
} from '../../data/operationsData';
import { EnrichedApproval, formatShortDate } from '../../engines/operationsEngine';

interface ApprovalDetailPaneProps {
  approval: EnrichedApproval | null;
  currentIndex: number;
  totalCount: number;
  hasNextPending: boolean;
  onNavigate: (direction: 'prev' | 'next') => void;
  onJumpNextPending: () => void;
  onDecision: (
    approvalId: string,
    decision: 'Approved' | 'Rejected' | 'Changes Requested',
    comment: string
  ) => void;
  onInspectRipple: (taskId: string, approvalId: string) => void;
  onCreateRequest: () => void;
}

type PendingActionMode = null | 'approve' | 'reject' | 'changes';

const STATUS_TEXT_CLASS: Record<ApprovalStatus, string> = {
  Pending: 'text-[#B45309]',
  'Changes Requested': 'text-[#B45309]',
  Approved: 'text-[#0F766E]',
  Rejected: 'text-[#C83E2B]',
};

const STEP_STATUS_COLOR: Record<string, string> = {
  Approved: 'text-[#0F766E]',
  Pending: 'text-[#B45309]',
  'Changes Requested': 'text-[#B45309]',
  Rejected: 'text-[#C83E2B]',
  Waiting: 'text-[#71717A]',
};

export const ApprovalDetailPane: React.FC<ApprovalDetailPaneProps> = ({
  approval,
  currentIndex,
  totalCount,
  hasNextPending,
  onNavigate,
  onJumpNextPending,
  onDecision,
  onInspectRipple,
  onCreateRequest,
}) => {
  const [actionMode, setActionMode] = useState<PendingActionMode>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

  useEffect(() => {
    setActionMode(null);
    setDecisionNote('');
    setActionError(null);
    setPreviewDocId(null);
  }, [approval?.id]);

  if (!approval) {
    return (
      <section
        aria-label="Approval request details"
        className="flex h-full min-h-[420px] flex-col items-center justify-center bg-white/86 px-8 py-16 text-center"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DCE8E6] bg-[#F4FAF9] text-[#0F766E]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-[17px] font-medium text-[#171B1E]">
          Select an approval request to inspect
        </h2>
        <p className="mt-1.5 max-w-sm text-[12.5px] text-[#52525B] leading-relaxed">
          Choose any item from the approval inbox on the left to review operational impact, linked Ripple dependencies, supporting documents, and decision history.
        </p>
        <button
          type="button"
          onClick={onCreateRequest}
          className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-4 text-[12.5px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create Request</span>
        </button>
      </section>
    );
  }

  const canAct =
    approval.status === 'Pending' || approval.status === 'Changes Requested';
  const downstreamTasks = approval.downstreamRipple.slice(1);
  const previewDoc: ApprovalDocumentAttachment | null =
    approval.documents.find((d) => d.id === previewDocId) ?? null;

  const handleConfirmDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionMode) return;

    const trimmed = decisionNote.trim();
    if (actionMode === 'reject' && !trimmed) {
      setActionError('A rejection reason is required before rejecting this request.');
      return;
    }
    if (actionMode === 'changes' && !trimmed) {
      setActionError('Enter comments describing the required changes before sending back.');
      return;
    }

    const mappedDecision: 'Approved' | 'Rejected' | 'Changes Requested' =
      actionMode === 'approve'
        ? 'Approved'
        : actionMode === 'reject'
        ? 'Rejected'
        : 'Changes Requested';

    onDecision(approval.id, mappedDecision, trimmed);
    setActionMode(null);
    setDecisionNote('');
    setActionError(null);
  };

  return (
    <section
      aria-label={`Approval details for ${approval.code}`}
      className="flex h-full min-h-0 flex-col bg-white/88"
    >
      {/* Top Pinned Detail Header + Facts Strip */}
      <div className="shrink-0 border-b border-[#E7EFEF] bg-white/95 px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#52525B]">
              <span className="font-mono-num font-medium text-[#0F766E]">
                {approval.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{approval.category}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${STATUS_TEXT_CLASS[approval.status]}`}>
                {approval.status}
              </span>
              {approval.isOverdue && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#C83E2B]">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    <span>{approval.dueLabel}</span>
                  </span>
                </>
              )}
            </div>

            <h2 className="mt-1.5 text-[19px] sm:text-[20px] font-medium tracking-[-0.02em] text-[#171B1E] leading-[1.25] text-balance">
              {approval.title}
            </h2>
          </div>

          {totalCount > 1 && (
            <div className="flex items-center gap-1 shrink-0 pt-0.5">
              <button
                type="button"
                onClick={() => onNavigate('prev')}
                disabled={currentIndex <= 0}
                aria-label="Previous approval request"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2ECEA] bg-white text-[#52525B] hover:border-[#0F766E]/40 hover:text-[#171B1E] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[38px] text-center text-[11px] text-[#647178] tabular-nums">
                {currentIndex + 1} / {totalCount}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('next')}
                disabled={currentIndex >= totalCount - 1}
                aria-label="Next approval request"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2ECEA] bg-white text-[#52525B] hover:border-[#0F766E]/40 hover:text-[#171B1E] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Hairline Key Facts Bar */}
        <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[#EFF4F3] pt-3.5 sm:grid-cols-5 text-[12px]">
          <div className="col-span-2 sm:col-span-2 min-w-0">
            <span className="block text-[11px] text-[#647178]">Project</span>
            <div className="mt-0.5 flex items-center gap-1.5 font-medium text-[#171B1E]">
              <Building2 className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
              <span className="truncate">{approval.projectName}</span>
              <span className="font-mono-num text-[11px] font-normal text-[#71717A] shrink-0">
                {approval.projectId}
              </span>
            </div>
          </div>

          <div>
            <span className="block text-[11px] text-[#647178]">Amount</span>
            <span className="font-display mt-0.5 block text-[15px] font-medium text-[#171B1E] tabular-nums">
              {formatInrAmount(approval.amountInr)}
            </span>
          </div>

          <div className="min-w-0">
            <span className="block text-[11px] text-[#647178]">Requested by</span>
            <div className="mt-0.5 flex items-center gap-1.5 text-[#27272A]">
              <User className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
              <span className="truncate">{approval.requestedBy}</span>
            </div>
          </div>

          <div>
            <span className="block text-[11px] text-[#647178]">Required by</span>
            <div
              className={`mt-0.5 flex items-center gap-1.5 tabular-nums font-medium ${
                approval.isOverdue ? 'text-[#C83E2B]' : 'text-[#27272A]'
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{formatShortDate(approval.dueDate)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Workspace Content */}
      <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6">
        {/* 1. Operational Impact — Primary Ordyne Differentiator */}
        <section aria-label="Operational Impact" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#0F766E]" />
              <h3 className="text-[14px] font-medium text-[#171B1E]">
                Operational Impact
              </h3>
            </div>

            {approval.linkedTask && (
              <button
                type="button"
                onClick={() => onInspectRipple(approval.linkedTask!.id, approval.id)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-3.5 text-[11.5px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>Inspect Ripple</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[14px] border border-[#DCEAE7] bg-[#F5FAF9] p-3.5">
              <span className="block text-[11px] font-medium text-[#0F766E]">
                Currently Waiting on Decision
              </span>
              <p className="mt-1 text-[12.5px] text-[#27272A] leading-relaxed">
                {approval.waitingActivity}
              </p>
            </div>

            <div className="rounded-[14px] border border-[#F3DDD3] bg-[#FFFBF8] p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#B45309]">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                <span>Potential Downstream Impact (if delayed)</span>
              </span>
              <p className="mt-1 text-[12.5px] text-[#3F3F46] leading-relaxed">
                {approval.potentialDelayImpact}
              </p>
            </div>
          </div>

          {approval.linkedTask && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#27272A]">
                  <GitBranch className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>Dependent Tasks & Milestone Chain</span>
                </span>
                {approval.linkedMilestoneTitle && (
                  <span className="text-[11px] text-[#647178]">
                    Milestone: {approval.linkedMilestoneTitle}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 rounded-[12px] border border-[#E5EEEC] bg-[#FAFCFC] px-3.5 py-2.5 text-[12px]">
                <span className="font-medium text-[#171B1E]">
                  {approval.code} ({approval.status})
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                <span className="font-medium text-[#27272A]">
                  <span className="font-mono-num text-[11px] text-[#647178] mr-1">
                    {approval.linkedTask.code}
                  </span>
                  {approval.linkedTask.title}
                </span>
                {downstreamTasks.map((node) => (
                  <React.Fragment key={node.task.id}>
                    <ArrowRight className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                    <span className="text-[#3F3F46]">
                      {node.task.title}{' '}
                      <span className="text-[11px] text-[#B45309]">
                        ({node.depth === 1 ? 'dependent' : 'potential risk'})
                      </span>
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 2. Request Scope & Operational Justification */}
        <section className="border-t border-[#EDF2F1] pt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <h3 className="text-[13px] font-medium text-[#171B1E]">
              Request Description
            </h3>
            <p className="mt-1.5 text-[12.5px] text-[#3F3F46] leading-relaxed">
              {approval.description}
            </p>
          </div>

          <div>
            <h3 className="text-[13px] font-medium text-[#171B1E]">
              Operational Justification
            </h3>
            <p className="mt-1.5 text-[12.5px] text-[#3F3F46] leading-relaxed">
              {approval.justification}
            </p>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-[#647178] tabular-nums">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>Submitted on {formatShortDate(approval.submittedDate)}</span>
            </div>
          </div>

          {approval.decisionReason && (
            <div className="sm:col-span-2 rounded-[12px] border border-[#ECE8DF] bg-[#FCFBF7] px-3.5 py-2.5">
              <span className="text-[11px] font-medium text-[#B45309]">
                Reviewer Note ({approval.status})
              </span>
              <p className="mt-0.5 text-[12.5px] text-[#27272A] leading-relaxed">
                {approval.decisionReason}
              </p>
            </div>
          )}
        </section>

        {/* 3. Supplier / Resource & Execution Lifecycle */}
        {approval.supplierOrResource && (
          <section className="border-t border-[#EDF2F1] pt-5 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="text-[11px] text-[#647178]">
                  {approval.supplierOrResource.entityLabel}
                </span>
                <div className="mt-0.5 flex items-center gap-1.5 text-[13.5px] font-medium text-[#171B1E]">
                  <Package className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                  <span>{approval.supplierOrResource.entityName}</span>
                </div>
                <p className="mt-0.5 text-[12px] text-[#52525B]">
                  {approval.supplierOrResource.detailLine}
                </p>
              </div>
              <div className="text-right">
                <span className="block font-mono-num text-[11px] text-[#52525B]">
                  {approval.supplierOrResource.referenceCode}
                </span>
                <span className="mt-0.5 block text-[11.5px] font-medium text-[#0F766E]">
                  {approval.supplierOrResource.currentStateLabel}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {approval.supplierOrResource.stages.map((st, idx) => (
                <div
                  key={st.key}
                  className={`rounded-[11px] border px-3 py-2.5 text-[11.5px] ${
                    st.state === 'done'
                      ? 'border-[#C7E3DF] bg-[#F2FAF8] text-[#0F766E]'
                      : st.state === 'current'
                      ? 'border-[#0F766E]/45 bg-white text-[#171B1E]'
                      : st.state === 'blocked'
                      ? 'border-[#F3CBC1] bg-[#FFF5F2] text-[#C83E2B]'
                      : 'border-[#E9EFEE] bg-[#FAFCFC] text-[#71717A]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {st.state === 'done' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                    ) : st.state === 'blocked' ? (
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-[#C83E2B]" />
                    ) : (
                      <Circle
                        className={`h-3 w-3 shrink-0 ${
                          st.state === 'current' ? 'text-[#0F766E]' : 'text-[#A1A1AA]'
                        }`}
                      />
                    )}
                    <span className="font-mono-num text-[10.5px] opacity-80">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="mt-1 font-medium leading-tight">{st.label}</p>
                </div>
              ))}
            </div>

            {approval.supplierOrResource.kind === 'procurement' && (
              <p className="text-[11.5px] text-[#647178]">
                Procurement approval authorises purchase order release only. Supplier confirmation, factory dispatch, and site material receipt remain separate tracked milestones.
              </p>
            )}
          </section>
        )}

        {/* 4. Supporting Documents (Expandable Inline Submittal Preview) */}
        <section className="border-t border-[#EDF2F1] pt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#171B1E]">
              <FileText className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>Supporting Documents ({approval.documents.length})</span>
            </div>
            <span className="text-[11px] text-[#647178]">Select to preview</span>
          </div>

          {approval.documents.length === 0 ? (
            <p className="text-[12px] text-[#71717A]">No supporting documents attached.</p>
          ) : (
            <div className="divide-y divide-[#EEF3F2] rounded-[13px] border border-[#E6EEEC] bg-[#FAFCFC] overflow-hidden">
              {approval.documents.map((doc) => {
                const isOpen = previewDocId === doc.id;
                return (
                  <div key={doc.id}>
                    <button
                      type="button"
                      onClick={() => setPreviewDocId(isOpen ? null : doc.id)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-white transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-[#171B1E]">
                          {doc.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#647178]">
                          <span className="font-mono-num">{doc.code}</span>
                          <span aria-hidden="true">·</span>
                          <span>{doc.docType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{doc.revision}</span>
                          <span aria-hidden="true">·</span>
                          <span>{doc.size}</span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F766E] shrink-0 whitespace-nowrap">
                        <Eye className="h-3.5 w-3.5" />
                        <span>{isOpen ? 'Hide' : 'Preview'}</span>
                      </span>
                    </button>

                    {isOpen && previewDoc && (
                      <div className="border-t border-[#E6EEEC] bg-white px-4 py-3 space-y-2.5">
                        <p className="text-[12px] text-[#3F3F46] leading-relaxed">
                          {previewDoc.summary}
                        </p>
                        {previewDoc.highlights.length > 0 && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-1">
                            {previewDoc.highlights.map((hl) => (
                              <div
                                key={hl.label}
                                className="rounded-[9px] border border-[#E6EEEC] bg-[#F8FBFA] px-3 py-2"
                              >
                                <span className="block text-[10.5px] text-[#647178]">
                                  {hl.label}
                                </span>
                                <span className="mt-0.5 block text-[12px] font-medium text-[#171B1E] tabular-nums">
                                  {formatCurrencyText(hl.value)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. Approval Sequence & Audit History (2-column on wide desktop) */}
        <section className="border-t border-[#EDF2F1] pt-5 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#171B1E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>Approval Sequence</span>
            </div>

            <div className="divide-y divide-[#EEF3F2] rounded-[13px] border border-[#E6EEEC] bg-[#FAFCFC]">
              {approval.workflowSteps.map((step, idx) => (
                <div
                  key={step.id}
                  className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-[12px]"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-0.5 font-mono-num text-[11px] text-[#71717A]">
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-[#171B1E]">{step.approver}</span>
                        <span className="text-[#A1A1AA]">·</span>
                        <span className="text-[#52525B]">{step.role}</span>
                      </div>
                      {step.note && (
                        <p className="mt-0.5 text-[11.5px] text-[#52525B]">{step.note}</p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`block text-[11.5px] font-medium ${
                        STEP_STATUS_COLOR[step.status] ?? 'text-[#52525B]'
                      }`}
                    >
                      {step.status}
                    </span>
                    {step.timestamp && (
                      <span className="text-[10.5px] text-[#71717A] tabular-nums">
                        {step.timestamp}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[13px] font-medium text-[#171B1E]">
              Approval History
            </h3>
            <ol className="divide-y divide-[#EEF3F2] rounded-[13px] border border-[#E6EEEC] bg-[#FAFCFC] px-3.5">
              {approval.history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 py-2.5 text-[12px]"
                >
                  <div className="min-w-0">
                    <p className="text-[#171B1E] leading-snug">
                      <span className="font-medium">{entry.actor}</span>{' '}
                      <span className="text-[#3F3F46]">{entry.action}</span>
                    </p>
                    {entry.note && (
                      <p className="mt-0.5 text-[11.5px] text-[#52525B]">{entry.note}</p>
                    )}
                  </div>
                  <span className="text-[11px] text-[#71717A] tabular-nums whitespace-nowrap shrink-0">
                    {entry.timestamp}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      {/* Pinned Decision Action Footer */}
      {canAct ? (
        <div className="shrink-0 border-t border-[#E5EEEC] bg-white/95 px-5 py-3.5 sm:px-6">
          {actionMode ? (
            <form onSubmit={handleConfirmDecision} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-medium text-[#171B1E]">
                  {actionMode === 'approve'
                    ? `Confirm Approval · ${approval.code}`
                    : actionMode === 'reject'
                    ? `Confirm Rejection · ${approval.code}`
                    : `Request Changes · ${approval.code}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActionMode(null);
                    setActionError(null);
                  }}
                  className="text-[11.5px] text-[#647178] hover:text-[#171B1E] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {actionMode === 'approve' && approval.category === 'Purchase Requests' && (
                <p className="text-[11.5px] text-[#52525B] leading-relaxed">
                  Approving clears procurement sign-off and moves this order to{' '}
                  <span className="font-medium text-[#171B1E]">
                    Awaiting Supplier Confirmation
                  </span>
                  . Delivery and site receipt remain tracked separately.
                </p>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="split-approval-decision-note"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  {actionMode === 'approve'
                    ? 'Approval note (optional)'
                    : actionMode === 'reject'
                    ? 'Reason for rejection *'
                    : 'Comments on required changes *'}
                </label>
                <textarea
                  id="split-approval-decision-note"
                  rows={2}
                  autoFocus
                  value={decisionNote}
                  onChange={(e) => {
                    setDecisionNote(e.target.value);
                    setActionError(null);
                  }}
                  placeholder={
                    actionMode === 'approve'
                      ? 'Add commercial or execution instructions...'
                      : actionMode === 'reject'
                      ? 'Explain why this request cannot be approved...'
                      : 'Specify revised quotes, measurements, or drawings needed...'
                  }
                  className="w-full rounded-[10px] border border-[#DCE5E3] bg-[#FAFCFC] px-3 py-2 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none resize-none"
                />
              </div>

              {actionError && (
                <p className="text-[11.5px] text-[#C83E2B]">{actionError}</p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionMode(null);
                    setActionError(null);
                  }}
                  className="h-8 rounded-full border border-[#DCE5E3] bg-white hover:bg-[#F5F9F8] px-3.5 text-[12px] font-medium text-[#3F3F46] cursor-pointer whitespace-nowrap"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap ${
                    actionMode === 'approve'
                      ? 'bg-[#0F766E] hover:bg-[#0D655E]'
                      : actionMode === 'reject'
                      ? 'bg-[#C83E2B] hover:bg-[#B23423]'
                      : 'bg-[#18181B] hover:bg-[#27272A]'
                  }`}
                >
                  {actionMode === 'approve' && <Check className="h-3.5 w-3.5" />}
                  {actionMode === 'reject' && <XCircle className="h-3.5 w-3.5" />}
                  {actionMode === 'changes' && <MessageSquare className="h-3.5 w-3.5" />}
                  <span>
                    {actionMode === 'approve'
                      ? 'Confirm Approval'
                      : actionMode === 'reject'
                      ? 'Confirm Rejection'
                      : 'Send Change Request'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11.5px] text-[#647178]">
                Decision updates linked project tasks, Overview, and Ripple
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionMode('reject');
                    setDecisionNote('');
                    setActionError(null);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#F0C6BC] bg-white hover:bg-[#FFF5F2] px-3.5 text-[12.5px] font-medium text-[#C83E2B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionMode('changes');
                    setDecisionNote('');
                    setActionError(null);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE5E3] bg-white hover:bg-[#F5F9F8] px-3.5 text-[12.5px] font-medium text-[#27272A] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Request Changes</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionMode('approve');
                    setDecisionNote('');
                    setActionError(null);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_16px_-4px_rgba(15,118,110,0.38)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.2]" />
                  <span>Approve</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EEEC] bg-white/95 px-5 py-3 sm:px-6 text-[12px] text-[#52525B]">
          <span>
            Decision recorded:{' '}
            <span className={`font-medium ${STATUS_TEXT_CLASS[approval.status]}`}>
              {approval.status}
            </span>
            {approval.decidedDate ? ` on ${formatShortDate(approval.decidedDate)}` : ''}
          </span>
          {hasNextPending && (
            <button
              type="button"
              onClick={onJumpNextPending}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-3.5 text-[11.5px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Next Pending</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </section>
  );
};
