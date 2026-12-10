import React from 'react';
import {
  X,
  GitBranch,
  CheckCircle2,
  MapPin,
  User,
  Calendar,
  IndianRupee,
  AlertTriangle,
} from 'lucide-react';
import {
  OrganisationData,
  PriorityIssue,
  ProjectRecord,
  formatRupeesCr,
  formatRupeesLakhs,
} from '../data/ordyneData';

export type DrawerSelection =
  | { type: 'project'; id: string }
  | { type: 'issue'; id: string }
  | null;

interface DetailDrawerProps {
  selection: DrawerSelection;
  org: OrganisationData;
  onClose: () => void;
  onResolveIssue: (issueId: string) => void;
  onApproveRequest: (approvalId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onOpenRipple: () => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  selection,
  org,
  onClose,
  onResolveIssue,
  onApproveRequest,
  onCompleteTask,
  onOpenRipple,
}) => {
  if (!selection) return null;

  const selectedProject: ProjectRecord | undefined =
    selection.type === 'project'
      ? org.projects.find((p) => p.id === selection.id)
      : undefined;

  const selectedIssue: PriorityIssue | undefined =
    selection.type === 'issue'
      ? org.issues.find((i) => i.id === selection.id)
      : undefined;

  const linkedProject = selectedIssue
    ? org.projects.find((p) => p.id === selectedIssue.projectId)
    : selectedProject;

  const linkedApproval = selectedIssue?.linkedApprovalId
    ? org.approvals.find((a) => a.id === selectedIssue.linkedApprovalId)
    : undefined;

  const projectTasks = linkedProject
    ? org.tasks.filter((t) => t.projectId === linkedProject.id)
    : [];

  const projectApprovals = linkedProject
    ? org.approvals.filter((a) => a.projectId === linkedProject.id)
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Operational record detail drawer"
      className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/25 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-[460px] flex-col bg-white/96 backdrop-blur-2xl border-l border-[#18181B]/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#18181B]/8 px-6 py-5">
          <div className="min-w-0">
            <div className="text-[11.5px] font-mono-num font-medium text-[#0F766E]">
              {selectedIssue
                ? `${selectedIssue.code} · ${selectedIssue.category}`
                : selectedProject
                ? `${selectedProject.code} · ${selectedProject.sector}`
                : 'Record'}
            </div>
            <h2 className="mt-1 text-[18px] font-medium tracking-[-0.015em] text-[#18181B] leading-snug">
              {selectedIssue ? selectedIssue.title : selectedProject?.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#18181B]/6 hover:text-[#18181B] transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Issue-specific breakdown */}
          {selectedIssue && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#18181B]/8 bg-[#F8FAF9] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11.5px] text-[#52525B]">
                    <IndianRupee className="h-3.5 w-3.5 text-[#0F766E]" />
                    <span>Quantified Exposure</span>
                  </div>
                  <div className="mt-1 text-[18px] font-semibold text-[#18181B] tabular-nums">
                    {formatRupeesLakhs(selectedIssue.exposureLakhs)}
                  </div>
                </div>

                <div className="rounded-xl border border-[#18181B]/8 bg-[#F8FAF9] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11.5px] text-[#52525B]">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#B45309]" />
                    <span>Schedule Impact</span>
                  </div>
                  <div className="mt-1 text-[18px] font-semibold text-[#18181B] tabular-nums">
                    {selectedIssue.scheduleImpactDays} working days
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-[12px] font-medium text-[#52525B]">Root Cause</div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#18181B]">
                    {selectedIssue.reason}
                  </p>
                </div>

                <div>
                  <div className="text-[12px] font-medium text-[#52525B]">
                    Downstream Consequences
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#18181B]">
                    {selectedIssue.downstreamImpact}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 border-t border-[#18181B]/8 pt-4 text-[12.5px] text-[#52525B]">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    Owner: <strong className="font-medium text-[#18181B]">{selectedIssue.owner}</strong>
                  </span>
                  {linkedProject && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {linkedProject.name}
                    </span>
                  )}
                </div>
              </div>

              {linkedApproval && (
                <div className="rounded-xl border border-[#18181B]/10 bg-[#FAFAF9] p-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-mono-num font-medium text-[#0F766E]">
                      Linked Approval · {linkedApproval.code}
                    </span>
                    <span className="font-medium text-[#18181B] tabular-nums">
                      {formatRupeesLakhs(linkedApproval.amountLakhs)}
                    </span>
                  </div>
                  <div className="mt-1 text-[13.5px] font-medium text-[#18181B]">
                    {linkedApproval.title}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[12px] text-[#52525B]">
                    <span>
                      {linkedApproval.status === 'Pending'
                        ? `Pending ${linkedApproval.daysPending}d (SLA ${linkedApproval.slaDays}d)`
                        : `Status: ${linkedApproval.status}`}
                    </span>
                    {linkedApproval.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => onApproveRequest(linkedApproval.id)}
                        className="font-medium text-[#0F766E] hover:underline cursor-pointer"
                      >
                        Approve &amp; release
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Project-specific breakdown */}
          {selectedProject && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#18181B]/8 bg-[#F8FAF9] p-3.5">
                  <div className="text-[11.5px] text-[#52525B]">Budget Deployed</div>
                  <div className="mt-1 text-[18px] font-semibold text-[#18181B] tabular-nums">
                    {formatRupeesCr(selectedProject.spentCr)}
                  </div>
                  <div className="text-[11.5px] text-[#52525B] tabular-nums">
                    of {formatRupeesCr(selectedProject.budgetCr)}
                  </div>
                </div>

                <div className="rounded-xl border border-[#18181B]/8 bg-[#F8FAF9] p-3.5">
                  <div className="text-[11.5px] text-[#52525B]">Physical Progress</div>
                  <div className="mt-1 text-[18px] font-semibold text-[#0F766E] tabular-nums">
                    {selectedProject.progressPct}%
                  </div>
                  <div className="text-[11.5px] text-[#52525B]">{selectedProject.status}</div>
                </div>
              </div>

              <div className="space-y-2.5 text-[13px] border-t border-[#18181B]/8 pt-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                    <MapPin className="h-3.5 w-3.5" /> Location
                  </span>
                  <span className="font-medium text-[#18181B]">{selectedProject.location}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                    <User className="h-3.5 w-3.5" /> Site Lead
                  </span>
                  <span className="font-medium text-[#18181B]">{selectedProject.siteLead}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                    <Calendar className="h-3.5 w-3.5" /> Next Milestone
                  </span>
                  <span className="font-medium text-[#18181B] text-right">
                    {selectedProject.nextMilestone} ({selectedProject.targetDate})
                  </span>
                </div>
              </div>

              {/* Project Tasks */}
              {projectTasks.length > 0 && (
                <div className="border-t border-[#18181B]/8 pt-4">
                  <div className="text-[12px] font-medium text-[#52525B] mb-2.5">
                    Tracked Site Tasks ({projectTasks.length})
                  </div>
                  <div className="space-y-2">
                    {projectTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#18181B]/8 p-3 text-[12.5px]"
                      >
                        <div>
                          <div
                            className={`font-medium ${
                              task.status === 'Completed'
                                ? 'text-[#52525B] line-through'
                                : 'text-[#18181B]'
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="mt-0.5 text-[11.5px] text-[#52525B]">
                            {task.assignee} · Due {task.dueDate}
                            {task.overdue && task.status === 'Open' ? ` · ${task.daysOverdue}d overdue` : ''}
                          </div>
                        </div>
                        {task.status === 'Open' && (
                          <button
                            type="button"
                            onClick={() => onCompleteTask(task.id)}
                            className="shrink-0 text-[11.5px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                          >
                            Mark done
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Project Approvals */}
              {projectApprovals.length > 0 && (
                <div className="border-t border-[#18181B]/8 pt-4">
                  <div className="text-[12px] font-medium text-[#52525B] mb-2.5">
                    Commercial Approvals ({projectApprovals.length})
                  </div>
                  <div className="space-y-2">
                    {projectApprovals.map((apr) => (
                      <div
                        key={apr.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#18181B]/8 p-3 text-[12.5px]"
                      >
                        <div>
                          <div className="font-medium text-[#18181B]">
                            {apr.code} · {apr.title}
                          </div>
                          <div className="mt-0.5 text-[11.5px] text-[#52525B] tabular-nums">
                            {formatRupeesLakhs(apr.amountLakhs)} · {apr.status}
                          </div>
                        </div>
                        {apr.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => onApproveRequest(apr.id)}
                            className="shrink-0 text-[11.5px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Drawer Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-[#18181B]/8 bg-[#FAFAF9] px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRipple();
            }}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer"
          >
            <GitBranch className="h-4 w-4" />
            <span>Open in Ripple</span>
          </button>

          {selectedIssue && !selectedIssue.resolved ? (
            <button
              type="button"
              onClick={() => onResolveIssue(selectedIssue.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#115E59] transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Mark Resolved</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#18181B]/12 bg-white px-4 py-2 text-[13px] font-medium text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              Close
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};
