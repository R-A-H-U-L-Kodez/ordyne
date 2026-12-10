import React, { useState } from 'react';
import { X, Plus, FileCheck2, SlidersHorizontal, Search, ArrowUpRight } from 'lucide-react';
import {
  OrganisationData,
  PriorityIssue,
  ProjectRecord,
  deriveOperationalHealth,
  formatRupeesLakhs,
} from '../data/ordyneData';
import { OrdyneSelect } from './OrdyneSelect';

export type OrdyneModalType =
  | null
  | 'new-task'
  | 'raise-request'
  | 'run-scenario'
  | 'search';

interface OrdyneModalsProps {
  modal: OrdyneModalType;
  org: OrganisationData;
  onClose: () => void;
  onCreateTask: (payload: {
    title: string;
    projectId: string;
    assignee: string;
    overdue: boolean;
    criticalPath: boolean;
  }) => void;
  onRaiseRequest: (payload: {
    title: string;
    projectId: string;
    amountLakhs: number;
    requestedBy: string;
  }) => void;
  onSelectProject: (project: ProjectRecord) => void;
  onSelectIssue: (issue: PriorityIssue) => void;
  onOpenRipple: () => void;
}

export const OrdyneModals: React.FC<OrdyneModalsProps> = ({
  modal,
  org,
  onClose,
  onCreateTask,
  onRaiseRequest,
  onSelectProject,
  onSelectIssue,
  onOpenRipple,
}) => {
  const defaultProjectId = org.projects[0]?.id ?? '';

  // New Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskProjectId, setTaskProjectId] = useState(defaultProjectId);
  const [taskAssignee, setTaskAssignee] = useState(org.projects[0]?.siteLead ?? 'Rajesh Deshmukh');
  const [taskOverdue, setTaskOverdue] = useState(false);
  const [taskCritical, setTaskCritical] = useState(true);

  // Raise Request state
  const [reqTitle, setReqTitle] = useState('');
  const [reqProjectId, setReqProjectId] = useState(defaultProjectId);
  const [reqAmountLakhs, setReqAmountLakhs] = useState('32.5');

  // Ensure selected project belongs to the currently active organisation
  const activeTaskProjectId = org.projects.some((p) => p.id === taskProjectId)
    ? taskProjectId
    : defaultProjectId;
  const activeReqProjectId = org.projects.some((p) => p.id === reqProjectId)
    ? reqProjectId
    : defaultProjectId;

  // Rule-Based Scenario simulator state
  const [extraDelayDays, setExtraDelayDays] = useState(3);
  const [approvalLagDays, setApprovalLagDays] = useState(2);

  // Search state
  const [query, setQuery] = useState('');

  if (!modal) return null;

  const currentHealth = deriveOperationalHealth(org);
  const simulatedExposureLakhs =
    org.issues.filter((i) => !i.resolved).reduce((s, i) => s + i.exposureLakhs, 0) +
    extraDelayDays * 6.5 +
    approvalLagDays * 4.2;
  const simulatedScore = Math.max(
    25,
    currentHealth.score - Math.round(extraDelayDays * 1.8 + approvalLagDays * 1.5)
  );

  const q = query.trim().toLowerCase();
  const matchedProjects = org.projects.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.location.toLowerCase().includes(q)
  );
  const matchedIssues = org.issues.filter(
    (i) => !q || i.title.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)
  );

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onCreateTask({
      title: taskTitle.trim(),
      projectId: activeTaskProjectId,
      assignee: taskAssignee.trim() || 'Site Lead',
      overdue: taskOverdue,
      criticalPath: taskCritical,
    });
    setTaskTitle('');
    onClose();
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    const parsed = Math.max(1, parseFloat(reqAmountLakhs) || 15);
    const project = org.projects.find((p) => p.id === activeReqProjectId);
    onRaiseRequest({
      title: reqTitle.trim(),
      projectId: activeReqProjectId,
      amountLakhs: parsed,
      requestedBy: project?.siteLead ?? 'Operations Lead',
    });
    setReqTitle('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/25 backdrop-blur-[3px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[20px] border border-[#18181B]/10 bg-white/96 backdrop-blur-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. New Task Modal */}
        {modal === 'new-task' && (
          <form onSubmit={handleTaskSubmit} className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
                  <Plus className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#18181B]">New Operational Task</h3>
                  <p className="text-[12px] text-[#52525B]">
                    Assign a site action within {org.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#18181B]/6 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#18181B] mb-1.5">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Inspect M40 rebar cage spacing on Podium L4"
                  className="w-full rounded-xl border border-[#18181B]/12 bg-white px-3.5 py-2.5 text-[13px] text-[#18181B] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-[#18181B] mb-1.5">
                    Project
                  </label>
                  <OrdyneSelect
                    ariaLabel="Select project"
                    fullWidth
                    value={activeTaskProjectId}
                    onChange={(val) => setTaskProjectId(val)}
                    options={org.projects.map((p) => ({
                      value: p.id,
                      label: p.name,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#18181B] mb-1.5">
                    Responsible Person
                  </label>
                  <input
                    type="text"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    className="w-full rounded-xl border border-[#18181B]/12 bg-white px-3.5 py-2.5 text-[13px] text-[#18181B] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1 text-[12.5px] text-[#18181B]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskCritical}
                    onChange={(e) => setTaskCritical(e.target.checked)}
                    className="rounded border-[#18181B]/25 text-[#0F766E] focus:ring-[#0F766E]"
                  />
                  <span>Critical path dependency</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskOverdue}
                    onChange={(e) => setTaskOverdue(e.target.checked)}
                    className="rounded border-[#18181B]/25 text-[#0F766E] focus:ring-[#0F766E]"
                  />
                  <span>Log as overdue</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="glass-pill h-9 rounded-full px-4 text-[12.5px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-4 text-[12.5px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Create Task
              </button>
            </div>
          </form>
        )}

        {/* 2. Raise Request Modal */}
        {modal === 'raise-request' && (
          <form onSubmit={handleRequestSubmit} className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
                  <FileCheck2 className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#18181B]">
                    Raise Commercial Request
                  </h3>
                  <p className="text-[12px] text-[#52525B]">
                    Submit a BOQ variation, PO release, or equipment request
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#18181B]/6 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#18181B] mb-1.5">
                  Request Title
                </label>
                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder="e.g. Emergency RMC Grade M45 Spot Supply Batch"
                  className="w-full rounded-xl border border-[#18181B]/12 bg-white px-3.5 py-2.5 text-[13px] text-[#18181B] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-[#18181B] mb-1.5">
                    Project
                  </label>
                  <OrdyneSelect
                    ariaLabel="Select project"
                    fullWidth
                    value={activeReqProjectId}
                    onChange={(val) => setReqProjectId(val)}
                    options={org.projects.map((p) => ({
                      value: p.id,
                      label: p.name,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#18181B] mb-1.5">
                    Value (₹ Lakhs)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    value={reqAmountLakhs}
                    onChange={(e) => setReqAmountLakhs(e.target.value)}
                    className="w-full rounded-xl border border-[#18181B]/12 bg-white px-3.5 py-2.5 text-[13px] text-[#18181B] tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="glass-pill h-9 rounded-full px-4 text-[12.5px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-4 text-[12.5px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Submit Request
              </button>
            </div>
          </form>
        )}

        {/* 3. Rule-Based Operational Scenario Modal */}
        {modal === 'run-scenario' && (
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
                  <SlidersHorizontal className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#18181B]">
                    Run Operational Scenario
                  </h3>
                  <p className="text-[12px] text-[#52525B]">
                    Deterministic rule-based stress test on active site dependencies
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#18181B]/6 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex justify-between text-[12.5px] mb-1.5">
                  <span className="font-medium text-[#18181B]">Additional Material Dispatch Delay</span>
                  <span className="font-mono-num text-[#0F766E]">+{extraDelayDays} days</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={extraDelayDays}
                  onChange={(e) => setExtraDelayDays(Number(e.target.value))}
                  className="w-full accent-[#0F766E] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-1.5">
                  <span className="font-medium text-[#18181B]">Commercial Approval Lag Beyond SLA</span>
                  <span className="font-mono-num text-[#0F766E]">+{approvalLagDays} days</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={approvalLagDays}
                  onChange={(e) => setApprovalLagDays(Number(e.target.value))}
                  className="w-full accent-[#0F766E] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#18181B]/8 bg-[#F8FAF9] p-4">
                <div>
                  <div className="text-[11.5px] text-[#52525B]">Projected Health Score</div>
                  <div className="mt-1 text-[22px] font-semibold text-[#18181B] tabular-nums">
                    {simulatedScore} / 100
                  </div>
                  <div className="text-[11.5px] text-[#B45309] tabular-nums">
                    Baseline: {currentHealth.score} / 100
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#52525B]">Rule-Calculated Exposure</div>
                  <div className="mt-1 text-[22px] font-semibold text-[#18181B] tabular-nums">
                    {formatRupeesLakhs(simulatedExposureLakhs)}
                  </div>
                  <div className="text-[11.5px] text-[#52525B]">
                    Idle crews, rig detention &amp; variation
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="glass-pill h-9 rounded-full px-4 text-[12.5px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRipple();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap"
              >
                Inspect in Ripple
              </button>
            </div>
          </div>
        )}

        {/* 4. Quick Search Modal */}
        {modal === 'search' && (
          <div className="p-5">
            <div className="flex items-center gap-2.5 border-b border-[#18181B]/10 pb-3">
              <Search className="h-4 w-4 text-[#52525B]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, priority issues, or locations..."
                className="w-full bg-transparent text-[13.5px] text-[#18181B] placeholder:text-[#71717A] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="rounded-lg p-1 text-[#52525B] hover:bg-[#18181B]/6 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-72 space-y-4 overflow-y-auto">
              <div>
                <div className="text-[11.5px] font-medium text-[#52525B] mb-1.5">
                  Projects ({matchedProjects.length})
                </div>
                <div className="space-y-1">
                  {matchedProjects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProject(project);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] hover:bg-[#18181B]/5 cursor-pointer"
                    >
                      <span className="font-medium text-[#18181B]">{project.name}</span>
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#52525B]">
                        {project.status}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11.5px] font-medium text-[#52525B] mb-1.5">
                  Priority Issues ({matchedIssues.length})
                </div>
                <div className="space-y-1">
                  {matchedIssues.map((issue) => (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectIssue(issue);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] hover:bg-[#18181B]/5 cursor-pointer"
                    >
                      <span className="font-medium text-[#18181B] truncate pr-3">{issue.title}</span>
                      <span className="font-mono-num text-[11.5px] text-[#0F766E] shrink-0">
                        {issue.code}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
