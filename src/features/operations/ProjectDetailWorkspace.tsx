import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  User,
  Calendar,
  MapPin,
  Flag,
  Plus,
  CheckCircle2,
  Circle,
  AlertTriangle,
  FileText,
  Clock,
  Briefcase,
  ShieldAlert,
  Activity as ActivityIcon,
  Layers,
  X,
  ArrowUpRight,
} from 'lucide-react';
import {
  ConstructionProject,
  ProjectDocument,
  ProjectMilestone,
  ProjectResource,
  ProjectRisk,
  ProjectTask,
  formatCrores,
} from '../../data/operationsData';

export type WorkspaceTabId =
  | 'overview'
  | 'timeline'
  | 'tasks'
  | 'resources'
  | 'documents'
  | 'risks'
  | 'activity';

type InspectedRecord =
  | { kind: 'task'; item: ProjectTask }
  | { kind: 'milestone'; item: ProjectMilestone }
  | { kind: 'resource'; item: ProjectResource }
  | { kind: 'document'; item: ProjectDocument }
  | { kind: 'risk'; item: ProjectRisk };

interface ProjectDetailWorkspaceProps {
  project: ConstructionProject;
  onBack: () => void;
  onToggleTask: (projectId: string, taskId: string) => void;
  onAddTask: (
    projectId: string,
    title: string,
    priority: ProjectTask['priority'],
    assignee: string
  ) => void;
  onCycleRiskStatus: (projectId: string, riskId: string) => void;
}

const STATUS_DOT: Record<ConstructionProject['status'], string> = {
  'On Track': 'bg-[#0F766E]',
  Attention: 'bg-[#D97706]',
  'At Risk': 'bg-[#DC2626]',
  Completed: 'bg-[#71717A]',
};

const STATUS_TEXT: Record<ConstructionProject['status'], string> = {
  'On Track': 'text-[#0F766E]',
  Attention: 'text-[#B45309]',
  'At Risk': 'text-[#C83E2B]',
  Completed: 'text-[#52525B]',
};

export const ProjectDetailWorkspace: React.FC<ProjectDetailWorkspaceProps> = ({
  project,
  onBack,
  onToggleTask,
  onAddTask,
  onCycleRiskStatus,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('overview');
  const [docFilter, setDocFilter] = useState<'All' | ProjectDocument['category']>('All');
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<ProjectTask['priority']>('Medium');
  const [inspected, setInspected] = useState<InspectedRecord | null>(null);

  useEffect(() => {
    setActiveTab('overview');
    setDocFilter('All');
    setShowAddTask(false);
    setNewTaskTitle('');
    setInspected(null);
  }, [project.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (inspected) {
          setInspected(null);
        } else {
          onBack();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspected, onBack]);

  // Keep inspected record synced if tasks or risks mutate live
  const activeInspected: InspectedRecord | null = (() => {
    if (!inspected) return null;
    if (inspected.kind === 'task') {
      const fresh = project.tasks.find((t) => t.id === inspected.item.id);
      return fresh ? { kind: 'task', item: fresh } : null;
    }
    if (inspected.kind === 'risk') {
      const fresh = project.risks.find((r) => r.id === inspected.item.id);
      return fresh ? { kind: 'risk', item: fresh } : null;
    }
    return inspected;
  })();

  const budgetPct = Math.min(
    100,
    Math.round((project.budgetSpentCr / project.budgetAllocatedCr) * 100)
  );
  const openTasks = project.tasks.filter((t) => t.group !== 'Done');
  const doneMilestones = project.milestones.filter((m) => m.status === 'Done').length;
  const openRisks = project.risks.filter((r) => r.status !== 'Closed');

  const tabs: { id: WorkspaceTabId; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'timeline', label: 'Timeline', count: project.milestones.length },
    { id: 'tasks', label: 'Tasks', count: openTasks.length },
    { id: 'resources', label: 'Resources', count: project.resources.length },
    { id: 'documents', label: 'Documents', count: project.documents.length },
    { id: 'risks', label: 'Risks', count: openRisks.length },
    { id: 'activity', label: 'Activity' },
  ];

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(project.id, trimmed, newTaskPriority, project.manager);
    setNewTaskTitle('');
    setNewTaskPriority('Medium');
    setShowAddTask(false);
  };

  const filteredDocs =
    docFilter === 'All'
      ? project.documents
      : project.documents.filter((d) => d.category === docFilter);

  const taskGroups: ProjectTask['group'][] = ['Blocked', 'In Progress', 'To Do', 'Done'];

  return (
    <div className="flex flex-1 flex-col gap-5">
      {/* Breadcrumb & Back Row */}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-[#18181B] hover:bg-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Operations</span>
          </button>
          <span className="text-[#71717A]">/</span>
          <span className="font-mono-num text-[12px] text-[#52525B] shrink-0">
            {project.id}
          </span>
          <span className="truncate text-[13px] font-medium text-[#18181B]">
            {project.name}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveTab('tasks');
            setShowAddTask(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.3]" />
          <span>Add Task</span>
        </button>
      </div>

      {/* Frosted Project Identity Header Card (same Ordyne glass UI as Overview & Operations) */}
      <section className="glass-panel rounded-[22px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
              <span className="font-mono-num text-[#52525B]">{project.id}</span>
              <span className="text-[#A1A1AA]">·</span>
              <span className="text-[#52525B]">{project.sector}</span>
              <span className="text-[#A1A1AA]">·</span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${STATUS_TEXT[project.status]}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[project.status]}`} />
                {project.status}
              </span>
            </div>

            <h1 className="mt-1.5 text-[24px] sm:text-[28px] font-medium tracking-[-0.025em] text-[#18181B] leading-[1.15]">
              {project.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12.5px] text-[#52525B]">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[#0F766E]" />
                <span className="text-[#18181B]">{project.organisation}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>{project.manager}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>
                  {project.startDate} – {project.expectedCompletion}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                <span>{project.location}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex -space-x-1.5">
              {project.teamMembers.map((member) => (
                <span
                  key={member.initials + member.name}
                  title={member.name}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-medium ring-2 ring-white/90 ${member.tone}`}
                >
                  {member.initials}
                </span>
              ))}
            </div>
            <span className="text-[11.5px] text-[#52525B]">Updated {project.updatedAgo}</span>
          </div>
        </div>

        {/* Inline Progress, Budget & Next Milestone Ribbon */}
        <div className="grid grid-cols-1 gap-4 rounded-[16px] bg-white/82 border border-white/90 px-4 py-3.5 sm:grid-cols-3 text-[12.5px]">
          <div>
            <div className="flex items-center justify-between text-[#52525B]">
              <span>Overall progress</span>
              <span className="font-medium text-[#18181B] tabular-nums">
                {project.progressPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E5ECEB]">
              <div
                className="h-full rounded-full bg-[#0F766E]"
                style={{ width: `${project.progressPct}%` }}
              />
            </div>
          </div>

          <div className="sm:border-l sm:border-[#E8EFF0] sm:pl-4">
            <div className="flex items-center justify-between text-[#52525B]">
              <span>Budget utilised</span>
              <span className="font-medium text-[#18181B] tabular-nums">{budgetPct}%</span>
            </div>
            <p className="mt-1.5 text-[13px] text-[#18181B] tabular-nums">
              <span className="font-medium">{formatCrores(project.budgetSpentCr)}</span>{' '}
              <span className="text-[#71717A]">of {formatCrores(project.budgetAllocatedCr)}</span>
            </p>
          </div>

          <div className="sm:border-l sm:border-[#E8EFF0] sm:pl-4">
            <div className="flex items-center justify-between text-[#52525B]">
              <span className="inline-flex items-center gap-1">
                <Flag className="h-3 w-3 text-[#0F766E]" />
                <span>Next milestone</span>
              </span>
              <span className="text-[11.5px] font-medium text-[#0F766E] tabular-nums">
                {project.nextMilestoneDue}
              </span>
            </div>
            <p className="mt-1.5 truncate text-[13px] font-medium text-[#18181B]">
              {project.nextMilestone}
            </p>
          </div>
        </div>

        {/* 7-Tab Frosted Navigation Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#18181B] font-medium shadow-[0_3px_12px_rgba(20,40,50,0.08)] border border-white'
                    : 'bg-white/40 text-[#3F4950] border border-white/55 hover:bg-white/70 hover:text-[#18181B]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`text-[11px] tabular-nums ${
                      isActive ? 'text-[#0F766E] font-medium' : 'text-[#647178]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB CONTENT AREA — Same Ordyne Glass Panels & Light Surfaces Throughout */}

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {project.delayCallout && (
            <div className="glass-panel-soft rounded-[16px] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <span className="inline-flex items-center gap-2 font-medium text-[#C83E2B]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{project.delayCallout}</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('risks')}
                className="text-[12px] font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                Review risks →
              </button>
            </div>
          )}

          {/* 4 Compact Frosted Summary Cards */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="glass-panel rounded-[20px] p-4">
              <span className="text-[12px] text-[#52525B]">Progress</span>
              <div className="mt-1 text-[24px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
                {project.progressPct}%
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                <div
                  className="h-full rounded-full bg-[#0F766E]"
                  style={{ width: `${project.progressPct}%` }}
                />
              </div>
              <p className="mt-2 text-[11.5px] text-[#52525B] tabular-nums">
                {doneMilestones} of {project.milestones.length} milestones done
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-4">
              <span className="text-[12px] text-[#52525B]">Budget Spent</span>
              <div className="mt-1 text-[24px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
                {formatCrores(project.budgetSpentCr)}
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                <div
                  className="h-full rounded-full bg-[#0F766E]"
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <p className="mt-2 text-[11.5px] text-[#52525B] tabular-nums">
                of {formatCrores(project.budgetAllocatedCr)} · {budgetPct}% used
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-4">
              <span className="text-[12px] text-[#52525B]">Open Tasks</span>
              <div className="mt-1 text-[24px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
                {openTasks.length}
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                <div
                  className="h-full rounded-full bg-[#0F766E]"
                  style={{
                    width: `${
                      project.tasks.length > 0
                        ? Math.round(
                            ((project.tasks.length - openTasks.length) / project.tasks.length) *
                              100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[11.5px] text-[#52525B] tabular-nums">
                {project.tasks.length - openTasks.length} completed · {project.tasks.length} total
              </p>
            </div>

            <div className="glass-panel rounded-[20px] p-4">
              <span className="text-[12px] text-[#52525B]">Active Risks</span>
              <div className="mt-1 text-[24px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
                {openRisks.length}
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                <div
                  className={`h-full rounded-full ${
                    openRisks.length > 0 ? 'bg-[#E8663A]' : 'bg-[#0F766E]'
                  }`}
                  style={{ width: `${openRisks.length > 0 ? 58 : 100}%` }}
                />
              </div>
              <p className="mt-2 text-[11.5px] text-[#52525B]">
                {openRisks.length > 0 ? 'Tracked in Risks tab' : 'All risks resolved'}
              </p>
            </div>
          </div>

          {/* Balanced Two-Column Frosted Split: Milestones + Open Tasks */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Milestones */}
            <section className="glass-panel rounded-[22px] p-5 flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-[5.5px] w-[5.5px] rounded-full bg-[#0F766E]" />
                  <h2 className="text-[14px] font-medium text-[#18181B]">Milestones</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('timeline')}
                  className="text-[12px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                >
                  View timeline →
                </button>
              </div>

              <div className="flex-1 rounded-[16px] bg-white/85 border border-white/95 divide-y divide-[#EFF3F4]">
                {project.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setInspected({ kind: 'milestone', item: m })}
                    className="group flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {m.status === 'Done' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                      ) : m.status === 'Delayed' ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C83E2B]" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9CA3AF]" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                          {m.title}
                        </p>
                        <p className="text-[11.5px] text-[#647178]">{m.phase}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-[11.5px] text-[#52525B] tabular-nums">
                        {m.targetDate}
                      </span>
                      <span
                        className={`text-[11.5px] font-medium ${
                          m.status === 'Done'
                            ? 'text-[#0F766E]'
                            : m.status === 'Delayed'
                            ? 'text-[#C83E2B]'
                            : m.status === 'Active'
                            ? 'text-[#B45309]'
                            : 'text-[#71717A]'
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Open Tasks */}
            <section className="glass-panel rounded-[22px] p-5 flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-[5.5px] w-[5.5px] rounded-full bg-[#0F766E]" />
                  <h2 className="text-[14px] font-medium text-[#18181B]">Open Tasks</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="text-[12px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                >
                  All tasks →
                </button>
              </div>

              <div className="flex-1 rounded-[16px] bg-white/85 border border-white/95 divide-y divide-[#EFF3F4]">
                {project.tasks.slice(0, 4).map((task) => {
                  const isDone = task.group === 'Done';
                  return (
                    <div
                      key={task.id}
                      className="group flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-white"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          aria-label={`Toggle ${task.title}`}
                          onClick={() => onToggleTask(project.id, task.id)}
                          className="mt-0.5 shrink-0 cursor-pointer"
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                          ) : (
                            <Circle className="h-4 w-4 text-[#9CA3AF] hover:text-[#0F766E]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspected({ kind: 'task', item: task })}
                          className="min-w-0 text-left cursor-pointer"
                        >
                          <p
                            className={`text-[13px] leading-snug ${
                              isDone
                                ? 'line-through text-[#71717A]'
                                : 'font-medium text-[#18181B] group-hover:text-[#0F766E]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-[11.5px]">
                            <span className="font-mono-num text-[#71717A]">{task.code}</span>
                            <span
                              className={
                                task.priority === 'High'
                                  ? 'font-medium text-[#C83E2B]'
                                  : 'text-[#71717A]'
                              }
                            >
                              {task.priority}
                            </span>
                            <span
                              className={
                                task.overdue ? 'font-medium text-[#C83E2B]' : 'text-[#71717A]'
                              }
                            >
                              · {task.dueLabel}
                            </span>
                          </div>
                        </button>
                      </div>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4F3] text-[10px] font-medium text-[#0F766E]">
                        {task.assigneeInitials}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* 2. TIMELINE TAB */}
      {activeTab === 'timeline' && (
        <section className="glass-panel rounded-[22px] p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-medium text-[#18181B]">
                Construction Phase Timeline
              </h2>
              <p className="text-[12px] text-[#52525B]">
                {project.startDate} to {project.expectedCompletion} · {doneMilestones} of{' '}
                {project.milestones.length} phases complete
              </p>
            </div>
            <span className="text-[12.5px] font-medium text-[#0F766E] tabular-nums">
              {project.progressPct}% overall
            </span>
          </div>

          <div className="rounded-[16px] bg-white/85 border border-white/95 divide-y divide-[#EFF3F4]">
            {project.milestones.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setInspected({ kind: 'milestone', item: m })}
                className="group grid w-full grid-cols-1 gap-3 px-5 py-4 text-left transition-colors hover:bg-white sm:grid-cols-[1fr_150px_130px_96px] sm:items-center cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4F3] text-[11px] font-medium text-[#0F766E] tabular-nums">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                      {m.title}
                    </p>
                    <p className="text-[12px] text-[#647178]">{m.phase}</p>
                    {m.note && (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#C83E2B]">
                        <AlertTriangle className="h-3 w-3" />
                        {m.note}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-[12.5px] text-[#52525B]">{m.owner}</div>
                <div className="text-[12.5px] text-[#52525B] tabular-nums">{m.targetDate}</div>
                <div className="sm:text-right">
                  <span
                    className={`text-[12px] font-medium ${
                      m.status === 'Done'
                        ? 'text-[#0F766E]'
                        : m.status === 'Delayed'
                        ? 'text-[#C83E2B]'
                        : m.status === 'Active'
                        ? 'text-[#B45309]'
                        : 'text-[#71717A]'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. TASKS TAB */}
      {activeTab === 'tasks' && (
        <section className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-[15px] font-medium text-[#18181B]">Work Items</h2>
              <span className="text-[12px] font-medium text-[#0F766E] tabular-nums">
                {project.tasks.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowAddTask((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Task</span>
            </button>
          </div>

          {showAddTask && (
            <form
              onSubmit={handleCreateTask}
              className="rounded-[16px] bg-white/90 border border-white p-4 space-y-3"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Describe the site task or dependency action..."
                autoFocus
                className="w-full rounded-[10px] border border-[#E4E4E7] bg-white px-3 py-2 text-[13px] text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#0F766E] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="text-[#52525B]">Priority:</span>
                  {(['High', 'Medium', 'Low'] as ProjectTask['priority'][]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewTaskPriority(p)}
                      className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium cursor-pointer transition-colors ${
                        newTaskPriority === p
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-[#F1F5F4] text-[#52525B] hover:bg-[#E2ECEB]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddTask(false)}
                    className="rounded-full px-3 py-1.5 text-[12px] text-[#52525B] hover:bg-black/5 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-[#0F766E] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#0C615B] cursor-pointer"
                  >
                    Add Task
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-hidden rounded-[16px] bg-white/85 border border-white/95 divide-y divide-[#E8EFF0]">
            {taskGroups.map((groupName) => {
              const groupTasks = project.tasks.filter((t) => t.group === groupName);
              if (groupTasks.length === 0) return null;
              return (
                <div key={groupName}>
                  <div className="flex items-center justify-between bg-white/60 px-5 py-2.5 border-b border-[#EFF3F4]">
                    <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#18181B]">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          groupName === 'Blocked'
                            ? 'bg-[#DC2626]'
                            : groupName === 'In Progress'
                            ? 'bg-[#0F766E]'
                            : groupName === 'Done'
                            ? 'bg-[#71717A]'
                            : 'bg-[#A1A1AA]'
                        }`}
                      />
                      <span>{groupName}</span>
                      <span className="font-normal text-[#71717A] tabular-nums">
                        {groupTasks.length}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-[#EFF3F4]">
                    {groupTasks.map((task) => {
                      const isDone = task.group === 'Done';
                      return (
                        <div
                          key={task.id}
                          className="px-5 py-3 transition-colors hover:bg-white"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                aria-label={`Toggle ${task.title}`}
                                onClick={() => onToggleTask(project.id, task.id)}
                                className="shrink-0 cursor-pointer"
                              >
                                {isDone ? (
                                  <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                                ) : (
                                  <Circle className="h-4 w-4 text-[#9CA3AF] hover:text-[#0F766E]" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setInspected({ kind: 'task', item: task })}
                                className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                              >
                                <span className="font-mono-num text-[11.5px] text-[#71717A] shrink-0">
                                  {task.code}
                                </span>
                                <span
                                  className={`truncate text-[13px] ${
                                    isDone
                                      ? 'line-through text-[#71717A]'
                                      : 'font-medium text-[#18181B] group-hover:text-[#0F766E]'
                                  }`}
                                >
                                  {task.title}
                                </span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#0F766E] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </button>
                            </div>

                            <div className="flex items-center gap-3 shrink-0 text-[11.5px]">
                              <span
                                className={
                                  task.priority === 'High'
                                    ? 'font-medium text-[#C83E2B]'
                                    : 'text-[#647178]'
                                }
                              >
                                {task.priority}
                              </span>
                              <span
                                className={`tabular-nums ${
                                  task.overdue ? 'font-medium text-[#C83E2B]' : 'text-[#647178]'
                                }`}
                              >
                                {task.dueLabel}
                              </span>
                              <span
                                title={task.assignee}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EEF4F3] text-[10px] font-medium text-[#0F766E]"
                              >
                                {task.assigneeInitials}
                              </span>
                            </div>
                          </div>

                          {task.subtasks && task.subtasks.length > 0 && (
                            <div className="mt-2.5 ml-7 space-y-1.5 border-l border-[#DDE6E5] pl-4">
                              {task.subtasks.map((sub) => (
                                <div
                                  key={sub.id}
                                  className="flex items-center gap-2.5 text-[12px] text-[#52525B]"
                                >
                                  {sub.done ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                                  ) : (
                                    <Circle className="h-3.5 w-3.5 text-[#9CA3AF] shrink-0" />
                                  )}
                                  <span className="font-mono-num text-[11px] text-[#71717A]">
                                    {sub.code}
                                  </span>
                                  <span className={sub.done ? 'line-through text-[#71717A]' : ''}>
                                    {sub.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. RESOURCES TAB */}
      {activeTab === 'resources' && (
        <section className="glass-panel rounded-[22px] p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-[15px] font-medium text-[#18181B]">
                Allocated Teams, Equipment & Supply Lots
              </h2>
            </div>
            <span className="text-[12px] text-[#52525B] tabular-nums">
              {project.resources.length} assigned
            </span>
          </div>

          <div className="overflow-x-auto rounded-[16px] bg-white/85 border border-white/95">
            <table className="w-full min-w-[600px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#EBF0F1] text-[11.5px] font-normal text-[#7A848B]">
                  <th className="px-5 py-3 font-normal">Resource</th>
                  <th className="px-4 py-3 font-normal">Category</th>
                  <th className="px-4 py-3 font-normal">Allocation</th>
                  <th className="px-4 py-3 font-normal">Utilisation</th>
                  <th className="px-5 py-3 font-normal text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF3F4] text-[13px]">
                {project.resources.map((res) => (
                  <tr
                    key={res.id}
                    onClick={() => setInspected({ kind: 'resource', item: res })}
                    className="group transition-colors hover:bg-white cursor-pointer"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                        {res.name}
                      </div>
                      <div className="text-[11.5px] text-[#71717A]">{res.lead}</div>
                    </td>
                    <td className="px-4 py-3.5 text-[#52525B]">{res.category}</td>
                    <td className="px-4 py-3.5 text-[#52525B] tabular-nums">{res.allocation}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E6ECEB]">
                          <div
                            className={`h-full rounded-full ${
                              res.utilisationPct >= 90 ? 'bg-[#E8663A]' : 'bg-[#0F766E]'
                            }`}
                            style={{ width: `${res.utilisationPct}%` }}
                          />
                        </div>
                        <span className="text-[12px] text-[#52525B] tabular-nums">
                          {res.utilisationPct}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span
                        className={`text-[12px] font-medium ${
                          res.status === 'Active'
                            ? 'text-[#0F766E]'
                            : res.status === 'Overbooked' || res.status === 'Delayed'
                            ? 'text-[#C83E2B]'
                            : 'text-[#71717A]'
                        }`}
                      >
                        {res.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 5. DOCUMENTS TAB */}
      {activeTab === 'documents' && (
        <section className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-[15px] font-medium text-[#18181B]">
                Plans, Cost Sheets, Compliance & Purchase Orders
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Drawing', 'BOQ', 'Procurement', 'Permit'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDocFilter(cat)}
                  className={`rounded-full px-3 py-1 text-[12px] transition-colors cursor-pointer ${
                    docFilter === cat
                      ? 'bg-[#0F766E] text-white font-medium'
                      : 'bg-white/75 border border-white text-[#52525B] hover:bg-white'
                  }`}
                >
                  {cat === 'BOQ'
                    ? 'Cost Sheet'
                    : cat === 'Drawing'
                    ? 'Plan'
                    : cat === 'Permit'
                    ? 'Compliance'
                    : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-[16px] bg-white/85 border border-white/95">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#EBF0F1] text-[11.5px] font-normal text-[#7A848B]">
                  <th className="px-5 py-3 font-normal">Document</th>
                  <th className="px-4 py-3 font-normal">Category</th>
                  <th className="px-4 py-3 font-normal">Rev</th>
                  <th className="px-4 py-3 font-normal">Updated</th>
                  <th className="px-5 py-3 font-normal text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF3F4] text-[13px]">
                {filteredDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setInspected({ kind: 'document', item: doc })}
                    className="group transition-colors hover:bg-white cursor-pointer"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                        {doc.title}
                      </div>
                      <div className="font-mono-num text-[11.5px] text-[#71717A]">
                        {doc.code} · {doc.size}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[#52525B]">{doc.category}</td>
                    <td className="px-4 py-3.5 font-mono-num text-[12px] text-[#52525B]">
                      {doc.revision}
                    </td>
                    <td className="px-4 py-3.5 text-[#52525B]">{doc.updatedAt}</td>
                    <td className="px-5 py-3.5 text-right">
                      <span
                        className={`text-[12px] font-medium ${
                          doc.status === 'Approved'
                            ? 'text-[#0F766E]'
                            : doc.status === 'Pending Sign-off'
                            ? 'text-[#C83E2B]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 6. RISKS TAB */}
      {activeTab === 'risks' && (
        <section className="glass-panel rounded-[22px] p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#E8663A]" />
              <h2 className="text-[15px] font-medium text-[#18181B]">
                Operational Risks & Procurement Bottlenecks
              </h2>
            </div>
            <span className="text-[12px] text-[#52525B]">Click any risk to inspect</span>
          </div>

          <div className="rounded-[16px] bg-white/85 border border-white/95 divide-y divide-[#EFF3F4]">
            {project.risks.map((risk: ProjectRisk) => (
              <div
                key={risk.id}
                onClick={() => setInspected({ kind: 'risk', item: risk })}
                className="p-5 space-y-2.5 transition-colors hover:bg-white cursor-pointer"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-[11.5px]">
                      <span className="font-mono-num text-[#71717A]">{risk.code}</span>
                      <span className="text-[#D4D4D8]">·</span>
                      <span className="text-[#52525B]">{risk.category}</span>
                      <span className="text-[#D4D4D8]">·</span>
                      <span
                        className={`font-medium ${
                          risk.severity === 'High'
                            ? 'text-[#C83E2B]'
                            : risk.severity === 'Medium'
                            ? 'text-[#B45309]'
                            : 'text-[#0F766E]'
                        }`}
                      >
                        {risk.severity} severity
                      </span>
                    </div>
                    <h3 className="text-[14px] font-medium text-[#18181B]">{risk.title}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCycleRiskStatus(project.id, risk.id);
                    }}
                    className="rounded-full bg-white border border-[#E4E4E7] hover:border-[#0F766E] px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer"
                  >
                    <span
                      className={
                        risk.status === 'Open'
                          ? 'text-[#C83E2B]'
                          : risk.status === 'Mitigating'
                          ? 'text-[#B45309]'
                          : 'text-[#0F766E]'
                      }
                    >
                      {risk.status}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 rounded-[12px] bg-[#F7FAFA] border border-[#E8EFF0] p-3 text-[12.5px] sm:grid-cols-2">
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.04em] text-[#71717A]">
                      Downstream Impact
                    </span>
                    <p className="mt-0.5 text-[#27272A]">{risk.impact}</p>
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.04em] text-[#71717A]">
                      Mitigation Plan · {risk.owner}
                    </span>
                    <p className="mt-0.5 text-[#27272A]">{risk.mitigation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. ACTIVITY TAB */}
      {activeTab === 'activity' && (
        <section className="glass-panel rounded-[22px] p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <ActivityIcon className="h-4 w-4 text-[#0F766E]" />
            <h2 className="text-[15px] font-medium text-[#18181B]">Project Activity Log</h2>
          </div>

          <div className="rounded-[16px] bg-white/85 border border-white/95 divide-y divide-[#EFF3F4]">
            {project.activity.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[13px] transition-colors hover:bg-white"
              >
                <div className="space-y-0.5">
                  <p className="text-[#18181B]">
                    <span className="font-medium">{entry.actor}</span>{' '}
                    <span className="text-[#52525B]">{entry.action}</span>{' '}
                    <span className="font-medium text-[#0F766E]">{entry.target}</span>
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[#71717A]">
                    <Clock className="h-3 w-3" />
                    {entry.timestamp}
                  </p>
                </div>
                <span
                  className={`text-[12px] font-medium ${
                    entry.status === 'Completed'
                      ? 'text-[#0F766E]'
                      : entry.status === 'Delayed'
                      ? 'text-[#C83E2B]'
                      : 'text-[#B45309]'
                  }`}
                >
                  {entry.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Nested Item Detail Drawer (carries the exact same Ordyne frosted-glass UI inside the project too) */}
      {activeInspected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/18 backdrop-blur-[3px] p-3 sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setInspected(null);
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Record details"
            className="glass-panel flex h-full w-full max-w-[440px] flex-col rounded-[22px] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/70 pb-3.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#0F766E]" />
                <span className="text-[12px] font-medium uppercase tracking-[0.05em] text-[#52525B]">
                  {activeInspected.kind} detail
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label="Close detail drawer"
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#18181B] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-4">
              {activeInspected.kind === 'task' && (
                <div className="rounded-[16px] bg-white/85 border border-white p-4 space-y-3.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-mono-num text-[#71717A]">
                      {activeInspected.item.code}
                    </span>
                    <span
                      className={`font-medium ${
                        activeInspected.item.priority === 'High'
                          ? 'text-[#C83E2B]'
                          : 'text-[#0F766E]'
                      }`}
                    >
                      {activeInspected.item.priority} Priority
                    </span>
                  </div>
                  <h3 className="text-[16px] font-medium text-[#18181B] leading-snug">
                    {activeInspected.item.title}
                  </h3>
                  <div className="grid grid-cols-2 gap-3 border-t border-[#EFF3F4] pt-3 text-[12.5px]">
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Assignee</span>
                      <span className="font-medium text-[#18181B]">
                        {activeInspected.item.assignee}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Schedule</span>
                      <span
                        className={`font-medium ${
                          activeInspected.item.overdue ? 'text-[#C83E2B]' : 'text-[#18181B]'
                        }`}
                      >
                        {activeInspected.item.dueLabel}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Stage</span>
                      <span className="font-medium text-[#0F766E]">
                        {activeInspected.item.group}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Project</span>
                      <span className="font-medium text-[#18181B]">{project.id}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTask(project.id, activeInspected.item.id)}
                    className="w-full rounded-full bg-[#0F766E] hover:bg-[#0C615B] py-2 text-[12.5px] font-medium text-white transition-colors cursor-pointer"
                  >
                    {activeInspected.item.group === 'Done'
                      ? 'Reopen Task'
                      : 'Mark Task Completed'}
                  </button>
                </div>
              )}

              {activeInspected.kind === 'milestone' && (
                <div className="rounded-[16px] bg-white/85 border border-white p-4 space-y-3">
                  <span className="text-[12px] text-[#0F766E] font-medium">
                    {activeInspected.item.phase}
                  </span>
                  <h3 className="text-[16px] font-medium text-[#18181B]">
                    {activeInspected.item.title}
                  </h3>
                  <div className="grid grid-cols-2 gap-3 border-t border-[#EFF3F4] pt-3 text-[12.5px]">
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Target Date</span>
                      <span className="font-medium text-[#18181B] tabular-nums">
                        {activeInspected.item.targetDate}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Owner</span>
                      <span className="font-medium text-[#18181B]">
                        {activeInspected.item.owner}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Status</span>
                      <span className="font-medium text-[#0F766E]">
                        {activeInspected.item.status}
                      </span>
                    </div>
                  </div>
                  {activeInspected.item.note && (
                    <p className="rounded-lg bg-[#FFF4EF] px-3 py-2 text-[12px] text-[#C83E2B]">
                      {activeInspected.item.note}
                    </p>
                  )}
                </div>
              )}

              {activeInspected.kind === 'resource' && (
                <div className="rounded-[16px] bg-white/85 border border-white p-4 space-y-3">
                  <span className="text-[12px] font-medium text-[#0F766E]">
                    {activeInspected.item.category}
                  </span>
                  <h3 className="text-[16px] font-medium text-[#18181B]">
                    {activeInspected.item.name}
                  </h3>
                  <div className="grid grid-cols-2 gap-3 border-t border-[#EFF3F4] pt-3 text-[12.5px]">
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Allocation</span>
                      <span className="font-medium text-[#18181B]">
                        {activeInspected.item.allocation}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Lead</span>
                      <span className="font-medium text-[#18181B]">
                        {activeInspected.item.lead}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Utilisation</span>
                      <span className="font-medium text-[#18181B] tabular-nums">
                        {activeInspected.item.utilisationPct}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Status</span>
                      <span className="font-medium text-[#0F766E]">
                        {activeInspected.item.status}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeInspected.kind === 'document' && (
                <div className="rounded-[16px] bg-white/85 border border-white p-4 space-y-3">
                  <span className="font-mono-num text-[12px] text-[#71717A]">
                    {activeInspected.item.code} · {activeInspected.item.revision}
                  </span>
                  <h3 className="text-[16px] font-medium text-[#18181B]">
                    {activeInspected.item.title}
                  </h3>
                  <div className="grid grid-cols-2 gap-3 border-t border-[#EFF3F4] pt-3 text-[12.5px]">
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Category</span>
                      <span className="font-medium text-[#18181B]">
                        {activeInspected.item.category}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Status</span>
                      <span className="font-medium text-[#0F766E]">
                        {activeInspected.item.status}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">File Size</span>
                      <span className="font-medium text-[#18181B]">
                        {activeInspected.item.size}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Last Updated</span>
                      <span className="font-medium text-[#18181B]">
                        {activeInspected.item.updatedAt}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeInspected.kind === 'risk' && (
                <div className="rounded-[16px] bg-white/85 border border-white p-4 space-y-3.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-mono-num text-[#71717A]">
                      {activeInspected.item.code}
                    </span>
                    <span className="font-medium text-[#C83E2B]">
                      {activeInspected.item.severity} Severity
                    </span>
                  </div>
                  <h3 className="text-[16px] font-medium text-[#18181B]">
                    {activeInspected.item.title}
                  </h3>
                  <div className="space-y-2.5 border-t border-[#EFF3F4] pt-3 text-[12.5px]">
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Downstream Impact</span>
                      <p className="text-[#18181B]">{activeInspected.item.impact}</p>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Mitigation Plan</span>
                      <p className="text-[#18181B]">{activeInspected.item.mitigation}</p>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#71717A]">Owner & Status</span>
                      <p className="font-medium text-[#18181B]">
                        {activeInspected.item.owner} · {activeInspected.item.status}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCycleRiskStatus(project.id, activeInspected.item.id)}
                    className="w-full rounded-full bg-[#0F766E] hover:bg-[#0C615B] py-2 text-[12.5px] font-medium text-white transition-colors cursor-pointer"
                  >
                    Cycle Risk Status ({activeInspected.item.status})
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
