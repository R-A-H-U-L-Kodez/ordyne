import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  AlertTriangle,
  ArrowRight,
  GitBranch,
  Cpu,
  Calendar,
  Building2,
  Clock,
  Check,
} from 'lucide-react';
import {
  BLOCKER_REASONS,
  BlockerReason,
  ConstructionProject,
  ProjectTask,
  SITE_TEAM_DIRECTORY,
} from '../data/operationsData';
import {
  DisplayTaskStatus,
  EnrichedTask,
  computeDownstreamRipple,
  displayStatusToGroup,
  formatShortDate,
  getUpstreamTasks,
} from '../data/operationsEngine';
import { OrdyneSelect } from './OrdyneSelect';

interface TaskDetailDrawerProps {
  task: EnrichedTask | null;
  allTasks: EnrichedTask[];
  projects: ConstructionProject[];
  teamDirectory?: string[];
  onClose: () => void;
  onSelectTask: (taskId: string) => void;
  onUpdateTask: (
    projectId: string,
    taskId: string,
    updates: Partial<ProjectTask>,
    activityNote?: string
  ) => void;
  onInspectRipple: (taskId: string) => void;
}

const STATUS_OPTIONS: DisplayTaskStatus[] = [
  'Not Started',
  'In Progress',
  'Blocked',
  'Completed',
];

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  task,
  allTasks,
  projects,
  teamDirectory,
  onClose,
  onSelectTask,
  onUpdateTask,
  onInspectRipple,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<ProjectTask['priority']>('Medium');
  const [status, setStatus] = useState<DisplayTaskStatus>('Not Started');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [blockerReason, setBlockerReason] = useState<BlockerReason | ''>('');
  const [dependsOnIds, setDependsOnIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description);
    setAssignee(task.assignee);
    setPriority(task.priority);
    setStatus(task.statusLabel);
    setStartDate(task.startDate);
    setDueDate(task.dueDate);
    setProgressPct(task.progressPct);
    setBlockerReason(task.blockerReason ?? '');
    setDependsOnIds(task.dependsOnIds ?? []);
    setValidationError(null);
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  const rippleChain = useMemo(
    () => (task ? computeDownstreamRipple(task.id, allTasks) : []),
    [task, allTasks]
  );

  const upstreamTasks = useMemo(
    () => (task ? getUpstreamTasks(task, allTasks) : []),
    [task, allTasks]
  );

  const sameProjectCandidates = useMemo(() => {
    if (!task) return [];
    const proj = projects.find((p) => p.id === task.projectId);
    if (!proj) return [];
    return proj.tasks.filter((t) => t.id !== task.id);
  }, [task, projects]);

  const assigneeOptions = useMemo(() => {
    const baseDirectory =
      teamDirectory && teamDirectory.length > 0 ? teamDirectory : SITE_TEAM_DIRECTORY;
    if (!task) return baseDirectory;
    return baseDirectory.includes(task.assignee)
      ? baseDirectory
      : [task.assignee, ...baseDirectory];
  }, [task, teamDirectory]);

  if (!task) return null;

  const downstreamOnly = rippleChain.slice(1);

  const handleStatusChange = (nextStatus: DisplayTaskStatus) => {
    setStatus(nextStatus);
    setValidationError(null);
    if (nextStatus === 'Completed') {
      setProgressPct(100);
      setBlockerReason('');
    } else if (nextStatus === 'Not Started') {
      setProgressPct(0);
      setBlockerReason('');
    } else if (nextStatus === 'In Progress') {
      setBlockerReason('');
      if (progressPct === 0 || progressPct === 100) setProgressPct(45);
    }
  };

  const toggleDependency = (depId: string) => {
    setDependsOnIds((prev) =>
      prev.includes(depId) ? prev.filter((id) => id !== depId) : [...prev, depId]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError('Task name is required.');
      return;
    }
    if (!startDate || !dueDate) {
      setValidationError('Start date and due date are required.');
      return;
    }
    if (dueDate < startDate) {
      setValidationError('Due date cannot be earlier than start date.');
      return;
    }
    if (status === 'Blocked' && !blockerReason) {
      setValidationError('Select a blocker reason before saving a Blocked task.');
      return;
    }

    const nextGroup = displayStatusToGroup(status);
    const changes: string[] = [];
    if (status !== task.statusLabel) {
      changes.push(
        status === 'Blocked'
          ? `Marked Blocked (${blockerReason})`
          : `Status updated to ${status}`
      );
    } else if (status === 'Blocked' && blockerReason !== task.blockerReason) {
      changes.push(`Updated blocker reason to ${blockerReason}`);
    }
    if (dueDate !== task.dueDate) {
      changes.push(`Rescheduled due date to ${formatShortDate(dueDate)}`);
    }
    if (assignee !== task.assignee) {
      changes.push(`Reassigned to ${assignee}`);
    }
    if (progressPct !== task.progressPct && changes.length === 0) {
      changes.push(`Updated progress to ${progressPct}%`);
    }

    const note = changes.length > 0 ? changes.join(' · ') : 'Updated task details';

    onUpdateTask(
      task.projectId,
      task.id,
      {
        title: trimmedTitle,
        description: description.trim(),
        assignee,
        priority,
        group: nextGroup,
        startDate,
        dueDate,
        progressPct,
        blockerReason: status === 'Blocked' ? (blockerReason as BlockerReason) : undefined,
        dependsOnIds,
      },
      note
    );
    setValidationError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/18 backdrop-blur-[4px] p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Task details for ${task.code}`}
    >
      <aside className="glass-panel flex h-full w-full max-w-[540px] flex-col rounded-[22px] p-5 shadow-2xl overflow-hidden">
        {/* Frosted Drawer Header matching Ordyne ProjectDetailWorkspace */}
        <div className="flex items-start justify-between gap-3 border-b border-white/75 pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#52525B]">
              <span className="font-mono-num font-medium text-[#0F766E]">
                {task.code}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 truncate">
                <Building2 className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                <span className="truncate">{task.projectName}</span>
              </span>
            </div>
            <h2 className="mt-1 text-[18px] font-medium tracking-[-0.015em] text-[#171B1E] leading-snug">
              {task.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close task drawer"
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Editable Body */}
        <form onSubmit={handleSave} className="mt-4 flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto pr-0.5 space-y-3.5">
            {validationError && (
              <div className="rounded-[14px] border border-[#F3CBC1] bg-[#FFF5F2]/90 px-3.5 py-2.5 text-[12px] text-[#B83B28]">
                {validationError}
              </div>
            )}

            {/* Primary Details Card */}
            <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="drawer-task-title"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Task name
                </label>
                <input
                  id="drawer-task-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-[10px] border border-white/95 bg-white/85 px-3 py-2 text-[13px] text-[#171B1E] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="drawer-task-desc"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Description
                </label>
                <textarea
                  id="drawer-task-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[10px] border border-white/95 bg-white/85 px-3 py-2 text-[12.5px] text-[#27272A] leading-relaxed focus:border-[#0F766E] focus:bg-white focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-task-status"
                    className="block text-[11.5px] font-medium text-[#52525B]"
                  >
                    Status
                  </label>
                  <OrdyneSelect
                    id="drawer-task-status"
                    fullWidth
                    value={status}
                    onChange={(val) =>
                      handleStatusChange(val as DisplayTaskStatus)
                    }
                    options={STATUS_OPTIONS.map((opt) => ({
                      value: opt,
                      label: opt,
                    }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-task-priority"
                    className="block text-[11.5px] font-medium text-[#52525B]"
                  >
                    Priority
                  </label>
                  <OrdyneSelect
                    id="drawer-task-priority"
                    fullWidth
                    value={priority}
                    onChange={(val) =>
                      setPriority(val as ProjectTask['priority'])
                    }
                    options={[
                      { value: 'High', label: 'High' },
                      { value: 'Medium', label: 'Medium' },
                      { value: 'Low', label: 'Low' },
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* Blocker Intelligence Card (when Blocked) */}
            {status === 'Blocked' && (
              <div className="rounded-[16px] border border-[#F3CBC1]/90 bg-[#FFF7F4]/85 p-4 space-y-3 backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#B83B28]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Blocker reason required</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectRipple(task.id)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    <span>Inspect Ripple</span>
                  </button>
                </div>

                <OrdyneSelect
                  ariaLabel="Select blocker reason"
                  fullWidth
                  placeholder="Select blocker reason..."
                  value={blockerReason}
                  onChange={(val) => {
                    setBlockerReason(val as BlockerReason | '');
                    setValidationError(null);
                  }}
                  options={[
                    { value: '', label: 'Select blocker reason...' },
                    ...BLOCKER_REASONS.map((reason) => ({
                      value: reason,
                      label: reason,
                    })),
                  ]}
                />

                {downstreamOnly.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <p className="text-[11px] font-medium text-[#7F3A2E]">
                      Downstream impact ({downstreamOnly.length}{' '}
                      {downstreamOnly.length === 1 ? 'task' : 'tasks'} affected)
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#27272A]">
                      {rippleChain.map((node, idx) => (
                        <React.Fragment key={node.task.id}>
                          <button
                            type="button"
                            onClick={() => onSelectTask(node.task.id)}
                            className={`text-left hover:underline cursor-pointer ${
                              idx === 0
                                ? 'font-medium text-[#B83B28]'
                                : idx === 1
                                ? 'font-medium text-[#9A4B16]'
                                : 'text-[#27272A]'
                            }`}
                          >
                            {node.task.title}
                          </button>
                          {idx < rippleChain.length - 1 && (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#C83E2B]" />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Schedule, Ownership & Execution Progress Card */}
            <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-task-assignee"
                    className="block text-[11.5px] font-medium text-[#52525B]"
                  >
                    Assigned to
                  </label>
                  <OrdyneSelect
                    id="drawer-task-assignee"
                    fullWidth
                    value={assignee}
                    onChange={(val) => setAssignee(val)}
                    options={assigneeOptions.map((person) => ({
                      value: person,
                      label: person,
                    }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-task-start"
                    className="block text-[11.5px] font-medium text-[#52525B]"
                  >
                    Start date
                  </label>
                  <input
                    id="drawer-task-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-task-due"
                    className="block text-[11.5px] font-medium text-[#52525B]"
                  >
                    Due date
                  </label>
                  <input
                    id="drawer-task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-white/80 space-y-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#52525B]">Execution progress</span>
                  <span className="font-display font-medium text-[#171B1E] tabular-nums">
                    {progressPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={progressPct}
                  onChange={(e) => setProgressPct(Number(e.target.value))}
                  className="w-full accent-[#0F766E] cursor-pointer"
                />
              </div>
            </div>

            {/* Dependencies Card */}
            <div className="glass-inner rounded-[16px] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#171B1E]">
                  <GitBranch className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>Dependencies</span>
                </div>
                {(downstreamOnly.length > 0 || upstreamTasks.length > 0) && (
                  <button
                    type="button"
                    onClick={() => onInspectRipple(task.id)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    <span>Inspect Ripple</span>
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] text-[#647178]">
                  Depends on (upstream tasks in {task.projectId})
                </p>
                {sameProjectCandidates.length === 0 ? (
                  <p className="text-[12px] text-[#647178]">
                    No other tasks available in this project.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {sameProjectCandidates.map((cand) => {
                      const checked = dependsOnIds.includes(cand.id);
                      return (
                        <label
                          key={cand.id}
                          className="flex items-center gap-2.5 rounded-[10px] border border-white/90 bg-white/75 px-3 py-2 text-[12px] text-[#27272A] hover:bg-white transition-colors cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDependency(cand.id)}
                            className="h-3.5 w-3.5 accent-[#0F766E] cursor-pointer"
                          />
                          <span className="font-mono-num text-[11px] text-[#71717A] shrink-0">
                            {cand.code}
                          </span>
                          <span className="truncate">{cand.title}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {downstreamOnly.length > 0 && (
                <div className="pt-2.5 border-t border-white/80 space-y-1.5">
                  <p className="text-[11px] text-[#647178]">
                    Downstream tasks affected by this task
                  </p>
                  <div className="space-y-1.5">
                    {downstreamOnly.map((node) => (
                      <button
                        key={node.task.id}
                        type="button"
                        onClick={() => onSelectTask(node.task.id)}
                        className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-white/90 bg-white/85 px-3 py-2 text-left text-[12px] hover:bg-white hover:border-[#0F766E]/40 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <span className="font-mono-num text-[11px] text-[#71717A] mr-2">
                            {node.task.code}
                          </span>
                          <span className="text-[#171B1E]">{node.task.title}</span>
                        </div>
                        <span
                          className={`shrink-0 text-[11px] font-medium ${
                            node.depth === 1 ? 'text-[#B83B28]' : 'text-[#B45309]'
                          }`}
                        >
                          {node.impactLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Activity History Card */}
            <div className="glass-inner rounded-[16px] p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#171B1E]">
                <Clock className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>Activity history</span>
              </div>

              <div className="space-y-2.5 border-l border-[#0F766E]/20 pl-3.5">
                {task.activityLog.map((entry) => (
                  <div key={entry.id} className="space-y-0.5">
                    <div className="flex items-center gap-2 text-[11px] text-[#647178]">
                      <span className="font-medium text-[#171B1E]">{entry.actor}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.timestamp}</span>
                    </div>
                    <p className="text-[12px] text-[#3F3F46] leading-snug">
                      {entry.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Drawer Footer */}
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/75 pt-3.5">
            <div className="flex items-center gap-1.5 text-[11.5px] text-[#52525B] tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>Due {formatShortDate(dueDate || task.dueDate)}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="glass-pill h-9 rounded-full px-4 text-[12px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-4 text-[12px] font-medium text-white shadow-[0_6px_16px_-4px_rgba(15,118,110,0.4)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
};
