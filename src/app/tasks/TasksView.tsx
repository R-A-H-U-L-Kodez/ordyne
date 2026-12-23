import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  List,
  Columns3,
  X,
  ArrowUpDown,
  AlertTriangle,
  GitBranch,
  Cpu,
  Calendar,
  ArrowUpRight,
  GripVertical,
} from 'lucide-react';
import {
  BlockerReason,
  ConstructionProject,
  OrganisationName,
  ProjectTask,
} from '../../data/operations';
import {
  CURRENT_USER_NAME,
  DisplayTaskStatus,
  EnrichedTask,
  computeDownstreamRipple,
  computeTaskSummary,
  displayStatusToGroup,
  formatShortDate,
  getAllEnrichedTasks,
} from '../../engine/metrics-engine';
import { TaskDetailDrawer } from '../../components/operations/TaskDetailDrawer';
import { CreateTaskModal } from '../../components/operations/CreateTaskModal';
import { BlockerReasonModal } from '../../components/operations/BlockerReasonModal';
import {
  OrdyneButton,
  OrdyneSelect,
  PageHeader,
  ScrollableTableShell,
  SearchInput,
  SegmentedControl,
  SummaryStatStrip,
} from '../../components/ui';

interface TasksViewProps {
  projects: ConstructionProject[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  onCreateTask: (input: {
    projectId: string;
    title: string;
    description: string;
    assignee: string;
    priority: ProjectTask['priority'];
    startDate: string;
    dueDate: string;
    dependsOnIds: string[];
  }) => void;
  onUpdateTask: (
    projectId: string,
    taskId: string,
    updates: Partial<ProjectTask>,
    activityNote?: string
  ) => void;
  onInspectRipple: (taskId: string) => void;
  focusedTaskRequest?: { id: string; nonce: number } | null;
  onConsumeFocusedTask?: () => void;
  teamDirectory?: string[];
  primaryUserName?: string;
}

type QuickFilterKey = 'all' | 'mine' | 'overdue' | 'blocked' | 'completed';
type DateFilterKey = 'All Dates' | 'Overdue' | 'Due This Week' | 'Due This Month' | 'Later';
type SortKey = 'dueDate' | 'priority' | 'progressPct' | 'title';
type ViewMode = 'list' | 'kanban';

const KANBAN_COLUMNS: DisplayTaskStatus[] = [
  'Not Started',
  'In Progress',
  'Blocked',
  'Completed',
];

const STATUS_TEXT: Record<DisplayTaskStatus, string> = {
  'Not Started': 'text-[#647178]',
  'In Progress': 'text-[#0F766E]',
  Blocked: 'text-[#C83E2B]',
  Completed: 'text-[#52525B]',
};

const PRIORITY_RANK: Record<ProjectTask['priority'], number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export const TasksView: React.FC<TasksViewProps> = ({
  projects,
  selectedOrganisation,
  onCreateTask,
  onUpdateTask,
  onInspectRipple,
  focusedTaskRequest,
  onConsumeFocusedTask,
  teamDirectory,
  primaryUserName = CURRENT_USER_NAME,
}) => {
  const [quickFilter, setQuickFilter] = useState<QuickFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [ownerFilter, setOwnerFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | ProjectTask['priority']>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | DisplayTaskStatus>('All');
  const [dateFilter, setDateFilter] = useState<DateFilterKey>('All Dates');
  const [sortKey, setSortKey] = useState<SortKey>('dueDate');
  const [sortAsc, setSortAsc] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingBlockTaskId, setPendingBlockTaskId] = useState<string | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<DisplayTaskStatus | null>(null);
  const [dropSlot, setDropSlot] = useState<{
    column: DisplayTaskStatus;
    targetTaskId: string;
    position: 'before' | 'after';
  } | null>(null);
  const [kanbanOrder, setKanbanOrder] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('ordyne_kanban_order_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'ordyne_kanban_order_v1',
        JSON.stringify(kanbanOrder)
      );
    } catch {
      // ignore storage errors
    }
  }, [kanbanOrder]);

  // Single central task store derived via operationsEngine
  const allTasks = useMemo(
    () => getAllEnrichedTasks(projects, selectedOrganisation),
    [projects, selectedOrganisation]
  );

  useEffect(() => {
    if (!focusedTaskRequest) return;
    if (allTasks.some((t) => t.id === focusedTaskRequest.id)) {
      setQuickFilter('all');
      setSearchQuery('');
      setProjectFilter('All');
      setOwnerFilter('All');
      setPriorityFilter('All');
      setStatusFilter('All');
      setDateFilter('All Dates');
      setSelectedTaskId(focusedTaskRequest.id);
    }
    onConsumeFocusedTask?.();
  }, [focusedTaskRequest, allTasks]);

  // Four summary KPIs computed strictly from central data
  const summary = useMemo(() => computeTaskSummary(allTasks), [allTasks]);

  const myTasksCount = useMemo(
    () =>
      allTasks.filter(
        (t) => t.assignee === primaryUserName || t.assignee === CURRENT_USER_NAME
      ).length,
    [allTasks, primaryUserName]
  );

  const scopedProjects = useMemo(
    () =>
      selectedOrganisation === 'All Organisations'
        ? projects
        : projects.filter((p) => p.organisation === selectedOrganisation),
    [projects, selectedOrganisation]
  );

  const owners = useMemo(
    () => Array.from(new Set(allTasks.map((t) => t.assignee))).sort(),
    [allTasks]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = allTasks.filter((t) => {
      if (
        quickFilter === 'mine' &&
        t.assignee !== primaryUserName &&
        t.assignee !== CURRENT_USER_NAME
      ) {
        return false;
      }
      if (quickFilter === 'overdue' && !t.isOverdue) return false;
      if (quickFilter === 'blocked' && t.statusLabel !== 'Blocked') return false;
      if (quickFilter === 'completed' && t.statusLabel !== 'Completed') return false;

      if (q) {
        const hay = `${t.title} ${t.code} ${t.projectName} ${t.projectId} ${t.assignee} ${t.blockerReason ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (projectFilter !== 'All' && t.projectId !== projectFilter) return false;
      if (ownerFilter !== 'All' && t.assignee !== ownerFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && t.statusLabel !== statusFilter) return false;

      if (dateFilter === 'Overdue' && !t.isOverdue) return false;
      if (dateFilter === 'Due This Week' && (t.daysDelta < 0 || t.daysDelta > 7 || t.group === 'Done')) {
        return false;
      }
      if (dateFilter === 'Due This Month' && (t.daysDelta < 0 || t.daysDelta > 30 || t.group === 'Done')) {
        return false;
      }
      if (dateFilter === 'Later' && (t.daysDelta <= 7 || t.group === 'Done')) return false;

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'dueDate') {
        cmp = a.dueDate.localeCompare(b.dueDate);
      } else if (sortKey === 'priority') {
        cmp = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      } else if (sortKey === 'progressPct') {
        cmp = a.progressPct - b.progressPct;
      } else {
        cmp = a.title.localeCompare(b.title);
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [
    allTasks,
    quickFilter,
    searchQuery,
    projectFilter,
    ownerFilter,
    priorityFilter,
    statusFilter,
    dateFilter,
    sortKey,
    sortAsc,
  ]);

  const selectedTask = useMemo(
    () => allTasks.find((t) => t.id === selectedTaskId) ?? null,
    [allTasks, selectedTaskId]
  );

  const pendingBlockTask = useMemo(
    () => allTasks.find((t) => t.id === pendingBlockTaskId) ?? null,
    [allTasks, pendingBlockTaskId]
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleRequestStatusChange = (task: EnrichedTask, nextStatus: DisplayTaskStatus) => {
    if (nextStatus === task.statusLabel) return;
    if (nextStatus === 'Blocked') {
      setPendingBlockTaskId(task.id);
      return;
    }

    const nextGroup = displayStatusToGroup(nextStatus);
    const nextProgress =
      nextStatus === 'Completed'
        ? 100
        : nextStatus === 'Not Started'
        ? 0
        : task.progressPct === 0 || task.progressPct === 100
        ? 45
        : task.progressPct;

    onUpdateTask(
      task.projectId,
      task.id,
      {
        group: nextGroup,
        progressPct: nextProgress,
        blockerReason: undefined,
      },
      `Moved status to ${nextStatus}`
    );
  };

  const handleConfirmBlocker = (reason: BlockerReason, inspectAfter?: boolean) => {
    if (!pendingBlockTask) return;
    const taskId = pendingBlockTask.id;
    onUpdateTask(
      pendingBlockTask.projectId,
      taskId,
      {
        group: 'Blocked',
        blockerReason: reason,
      },
      `Marked Blocked (${reason})`
    );
    setPendingBlockTaskId(null);
    if (inspectAfter) {
      onInspectRipple(taskId);
    }
  };

  const reorderTaskRelative = (
    movingId: string,
    targetId: string | null,
    position: 'before' | 'after'
  ) => {
    setKanbanOrder((prev) => {
      const baseIds = allTasks.map((t) => t.id);
      const merged = [
        ...prev.filter((id) => baseIds.includes(id)),
        ...baseIds.filter((id) => !prev.includes(id)),
      ].filter((id) => id !== movingId);

      if (!targetId) {
        return [...merged, movingId];
      }
      const idx = merged.indexOf(targetId);
      if (idx === -1) return [...merged, movingId];
      const insertAt = position === 'before' ? idx : idx + 1;
      const next = [...merged];
      next.splice(insertAt, 0, movingId);
      return next;
    });
  };

  const handleDropOnColumn = (
    targetStatus: DisplayTaskStatus,
    explicitTaskId?: string | null
  ) => {
    const activeDragId = draggedTaskId ?? explicitTaskId ?? null;
    if (activeDragId) {
      const dragged = allTasks.find((t) => t.id === activeDragId);
      if (dragged) {
        if (dropSlot && dropSlot.column === targetStatus && dropSlot.targetTaskId !== activeDragId) {
          reorderTaskRelative(activeDragId, dropSlot.targetTaskId, dropSlot.position);
        } else if (dragged.statusLabel !== targetStatus) {
          reorderTaskRelative(activeDragId, null, 'after');
        }
        if (dragged.statusLabel !== targetStatus) {
          handleRequestStatusChange(dragged, targetStatus);
        }
      }
    }
    setDraggedTaskId(null);
    setDragOverColumn(null);
    setDropSlot(null);
  };

  const hasActiveFilters =
    quickFilter !== 'all' ||
    searchQuery.trim() !== '' ||
    projectFilter !== 'All' ||
    ownerFilter !== 'All' ||
    priorityFilter !== 'All' ||
    statusFilter !== 'All' ||
    dateFilter !== 'All Dates';

  const resetFilters = () => {
    setQuickFilter('all');
    setSearchQuery('');
    setProjectFilter('All');
    setOwnerFilter('All');
    setPriorityFilter('All');
    setStatusFilter('All');
    setDateFilter('All Dates');
  };

  const quickFilterTabs: { key: QuickFilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All Tasks', count: summary.total },
    { key: 'mine', label: 'My Tasks', count: myTasksCount },
    { key: 'overdue', label: 'Overdue', count: summary.overdue },
    { key: 'blocked', label: 'Blocked', count: summary.blocked },
    { key: 'completed', label: 'Completed', count: summary.completed },
  ];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Tasks"
        description="Manage execution, ownership and dependencies across your projects."
        actions={
          <OrdyneButton
            variant="primary"
            onClick={() => setCreateOpen(true)}
            icon={<Plus className="h-3.5 w-3.5 stroke-[2.3]" />}
          >
            Create Task
          </OrdyneButton>
        }
      />

      <SummaryStatStrip
        variant="cards"
        items={[
          {
            id: 'total',
            label: 'Total Tasks',
            value: summary.total,
            meta: `${scopedProjects.length} projects`,
            active: quickFilter === 'all' && statusFilter === 'All',
            onClick: () => {
              setQuickFilter('all');
              setStatusFilter('All');
            },
          },
          {
            id: 'in-progress',
            label: 'In Progress',
            value: summary.inProgress,
            meta: `${summary.total > 0 ? Math.round((summary.inProgress / summary.total) * 100) : 0}% active`,
            metaTone: 'teal',
            active: statusFilter === 'In Progress',
            onClick: () => {
              setQuickFilter('all');
              setStatusFilter((prev) => (prev === 'In Progress' ? 'All' : 'In Progress'));
            },
          },
          {
            id: 'overdue',
            label: 'Overdue',
            value: summary.overdue,
            meta: `${summary.blocked} blocked`,
            metaTone: 'danger',
            active: quickFilter === 'overdue',
            activeRingTone: 'danger',
            onClick: () => {
              setStatusFilter('All');
              setQuickFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue'));
            },
          },
          {
            id: 'completed',
            label: 'Completed',
            value: summary.completed,
            meta: `${summary.total > 0 ? Math.round((summary.completed / summary.total) * 100) : 0}% done`,
            active: quickFilter === 'completed',
            onClick: () => {
              setStatusFilter('All');
              setQuickFilter((prev) => (prev === 'completed' ? 'all' : 'completed'));
            },
          },
        ]}
      />

      {/* 3. Task Register Container */}
      <section
        aria-label="Task register"
        className="glass-panel rounded-[22px] p-4 sm:p-5 flex flex-1 flex-col gap-4"
      >
        {/* Quick Filters + View Switcher Row */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {quickFilterTabs.map((tab) => {
              const active = quickFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setQuickFilter(tab.key);
                    setStatusFilter('All');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12px] transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#18181B] font-medium shadow-[0_2px_10px_rgba(20,40,50,0.08)] border border-white'
                      : 'bg-white/45 text-[#3F4950] border border-white/60 hover:bg-white/75'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      active
                        ? tab.key === 'overdue' || tab.key === 'blocked'
                          ? 'text-[#C83E2B] font-medium'
                          : 'text-[#0F766E] font-medium'
                        : 'text-[#6B767D]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-[12px] text-[#52525B] tabular-nums">
              Showing {filteredTasks.length} of {allTasks.length}
            </span>

            <SegmentedControl
              ariaLabel="Task view mode"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'kanban', label: 'Kanban', icon: <Columns3 className="h-3.5 w-3.5" /> },
                { value: 'list', label: 'List', icon: <List className="h-3.5 w-3.5" /> },
              ]}
            />
          </div>
        </div>

        {/* Multi-Dimensional Filter Row */}
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search task, ID, project, or owner..."
            className="flex-1 min-w-[200px] max-w-[280px]"
          />

          <OrdyneSelect
            ariaLabel="Filter by project"
            variant="glass"
            className="max-w-[205px]"
            menuMinWidth={240}
            value={projectFilter}
            onChange={(val) => setProjectFilter(val)}
            options={[
              { value: 'All', label: 'All Projects' },
              ...scopedProjects.map((p) => ({
                value: p.id,
                label: `${p.id} · ${p.name}`,
              })),
            ]}
          />

          <OrdyneSelect
            ariaLabel="Filter by owner"
            variant="glass"
            menuMinWidth={185}
            value={ownerFilter}
            onChange={(val) => setOwnerFilter(val)}
            options={[
              { value: 'All', label: 'All Owners' },
              ...owners.map((owner) => ({ value: owner, label: owner })),
            ]}
          />

          <OrdyneSelect
            ariaLabel="Filter by priority"
            variant="glass"
            menuMinWidth={165}
            value={priorityFilter}
            onChange={(val) =>
              setPriorityFilter(val as 'All' | ProjectTask['priority'])
            }
            options={[
              { value: 'All', label: 'All Priorities' },
              { value: 'High', label: 'High Priority' },
              { value: 'Medium', label: 'Medium Priority' },
              { value: 'Low', label: 'Low Priority' },
            ]}
          />

          <OrdyneSelect
            ariaLabel="Filter by status"
            variant="glass"
            menuMinWidth={165}
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val as 'All' | DisplayTaskStatus);
              setQuickFilter('all');
            }}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Not Started', label: 'Not Started' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Blocked', label: 'Blocked' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />

          <OrdyneSelect
            ariaLabel="Filter by due date"
            variant="glass"
            icon={<Calendar className="h-3.5 w-3.5" />}
            menuMinWidth={180}
            value={dateFilter}
            onChange={(val) => setDateFilter(val as DateFilterKey)}
            options={[
              { value: 'All Dates', label: 'All Dates' },
              { value: 'Overdue', label: 'Overdue' },
              { value: 'Due This Week', label: 'Due This Week' },
              { value: 'Due This Month', label: 'Due This Month' },
              { value: 'Later', label: 'Later' },
            ]}
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-medium text-[#52525B] hover:bg-white/75 hover:text-[#18181B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* LIST VIEW (Dense Solid White Table) */}
        {viewMode === 'list' ? (
          <div className="flex-1 overflow-hidden rounded-[16px] bg-white border border-[#E4E4E7] shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
            {filteredTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <p className="text-[14px] font-medium text-[#18181B]">
                  No tasks match the active filters
                </p>
                <p className="mt-1 text-[12.5px] text-[#71717A]">
                  Adjust your filters or create a new operational task.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-full border border-[#E4E4E7] bg-white px-4 py-1.5 text-[12px] font-medium text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                {/* Mobile Stacked Task Cards (< md) — zero horizontal scrolling needed on phones */}
                <div className="divide-y divide-[#F1F1F3] dark:divide-white/8 md:hidden">
                  {filteredTasks.map((task) => {
                    const rippleCount =
                      task.downstreamIds.length > 0
                        ? computeDownstreamRipple(task.id, allTasks).length - 1
                        : 0;
                    return (
                      <div
                        key={task.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedTaskId(task.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTaskId(task.id);
                          }
                        }}
                        className="p-4 space-y-2.5 hover:bg-[#F7FAF9] dark:hover:bg-white/[0.04] transition-colors cursor-pointer focus:outline-none focus-visible:bg-[#F2FAF8]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-medium text-[#18181B] leading-snug">
                              {task.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-[#647178]">
                              <span className="font-mono-num text-[#52525B]">{task.code}</span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{task.projectName}</span>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 text-[11.5px] font-medium ${
                              task.priority === 'High'
                                ? 'text-[#C83E2B]'
                                : task.priority === 'Medium'
                                ? 'text-[#B45309]'
                                : 'text-[#647178]'
                            }`}
                          >
                            {task.priority}
                          </span>
                        </div>

                        {(task.statusLabel === 'Blocked' && task.blockerReason) || rippleCount > 0 ? (
                          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                            {task.statusLabel === 'Blocked' && task.blockerReason && (
                              <span className="inline-flex items-center gap-1 text-[#C83E2B] font-medium">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                {task.blockerReason}
                              </span>
                            )}
                            {rippleCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onInspectRipple(task.id);
                                }}
                                className="inline-flex items-center gap-1 text-[#0F766E] hover:underline font-medium cursor-pointer"
                              >
                                <GitBranch className="h-3.5 w-3.5" />
                                <span>
                                  {rippleCount} downstream{' '}
                                  {task.statusLabel === 'Blocked' ? 'at risk' : 'linked'}
                                </span>
                              </button>
                            )}
                          </div>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4F3] text-[10.5px] font-medium text-[#0F766E]">
                              {task.assigneeInitials}
                            </span>
                            <span className="truncate text-[12px] text-[#3F3F46]">
                              {task.assignee}
                            </span>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                          >
                            <OrdyneSelect
                              ariaLabel={`Change status for ${task.code}`}
                              size="xs"
                              menuMinWidth={140}
                              value={task.statusLabel}
                              onChange={(val) =>
                                handleRequestStatusChange(
                                  task,
                                  val as DisplayTaskStatus
                                )
                              }
                              options={KANBAN_COLUMNS.map((st) => ({
                                value: st,
                                label: st,
                              }))}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-1 text-[11.5px]">
                          <span
                            className={`tabular-nums ${
                              task.isOverdue
                                ? 'font-medium text-[#C83E2B]'
                                : 'text-[#647178]'
                            }`}
                          >
                            Due {formatShortDate(task.dueDate)} · {task.dueLabel}
                          </span>
                          <div className="inline-flex items-center gap-2 shrink-0">
                            <div className="h-[5px] w-16 overflow-hidden rounded-full bg-[#E5ECEB]">
                              <div
                                className={`h-full rounded-full ${
                                  task.statusLabel === 'Blocked'
                                    ? 'bg-[#DC2626]'
                                    : 'bg-[#0F766E]'
                                }`}
                                style={{ width: `${task.progressPct}%` }}
                              />
                            </div>
                            <span className="font-medium text-[#18181B] tabular-nums">
                              {task.progressPct}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop & Tablet Dense Table with Horizontal Scroll Shadows */}
                <ScrollableTableShell className="hidden md:block" showMobileScrollHint={false}>
                  <table className="w-full min-w-[920px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#ECEEEF] bg-[#FAFAFB] text-[11.5px] font-medium text-[#71717A]">
                      <th className="px-5 py-3 font-medium w-[30%]">
                        <button
                          type="button"
                          onClick={() => handleSort('title')}
                          className="inline-flex items-center gap-1 hover:text-[#18181B] cursor-pointer"
                        >
                          <span>Task</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 font-medium w-[17%]">Project</th>
                      <th className="px-4 py-3 font-medium w-[14%]">Assigned To</th>
                      <th className="px-4 py-3 font-medium w-[8%]">
                        <button
                          type="button"
                          onClick={() => handleSort('priority')}
                          className="inline-flex items-center gap-1 hover:text-[#18181B] cursor-pointer"
                        >
                          <span>Priority</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 font-medium w-[11%]">Status</th>
                      <th className="px-4 py-3 font-medium w-[10%]">
                        <button
                          type="button"
                          onClick={() => handleSort('dueDate')}
                          className="inline-flex items-center gap-1 hover:text-[#18181B] cursor-pointer"
                        >
                          <span>Due Date</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-5 py-3 font-medium text-right w-[10%]">
                        <button
                          type="button"
                          onClick={() => handleSort('progressPct')}
                          className="inline-flex items-center gap-1 hover:text-[#18181B] cursor-pointer"
                        >
                          <span>Progress</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F3] text-[13px]">
                    {filteredTasks.map((task) => {
                      const rippleCount =
                        task.downstreamIds.length > 0
                          ? computeDownstreamRipple(task.id, allTasks).length - 1
                          : 0;

                      return (
                        <tr
                          key={task.id}
                          onClick={() => setSelectedTaskId(task.id)}
                          className="group transition-colors hover:bg-[#F7FAF9] cursor-pointer"
                        >
                          {/* Task Name & ID + Blocker / Dependency Line */}
                          <td className="px-5 py-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                                  {task.title}
                                </span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#0F766E] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>

                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#71717A]">
                                <span className="font-mono-num text-[#52525B]">
                                  {task.code}
                                </span>
                                {task.statusLabel === 'Blocked' && task.blockerReason && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 text-[#C83E2B] font-medium">
                                      <AlertTriangle className="h-3 w-3" />
                                      {task.blockerReason}
                                    </span>
                                  </>
                                )}
                                {rippleCount > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onInspectRipple(task.id);
                                      }}
                                      className="inline-flex items-center gap-1 text-[#0F766E] hover:underline font-medium cursor-pointer"
                                    >
                                      <GitBranch className="h-3 w-3" />
                                      <span>
                                        {rippleCount} downstream{' '}
                                        {task.statusLabel === 'Blocked' ? 'at risk' : 'linked'}
                                      </span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Project */}
                          <td className="px-4 py-3">
                            <div className="truncate text-[12.5px] text-[#27272A]">
                              {task.projectName}
                            </div>
                            <div className="font-mono-num text-[11px] text-[#71717A]">
                              {task.projectId}
                            </div>
                          </td>

                          {/* Assigned To */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4F3] text-[10px] font-medium text-[#0F766E]">
                                {task.assigneeInitials}
                              </span>
                              <span className="truncate text-[12.5px] text-[#27272A]">
                                {task.assignee}
                              </span>
                            </div>
                          </td>

                          {/* Priority */}
                          <td className="px-4 py-3">
                            <span
                              className={`text-[12px] font-medium ${
                                task.priority === 'High'
                                  ? 'text-[#C83E2B]'
                                  : task.priority === 'Medium'
                                  ? 'text-[#B45309]'
                                  : 'text-[#647178]'
                              }`}
                            >
                              {task.priority}
                            </span>
                          </td>

                          {/* Status — inline quick-switcher */}
                          <td
                            className="px-4 py-3"
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                          >
                            <OrdyneSelect
                              ariaLabel={`Change status for ${task.code}`}
                              size="xs"
                              menuMinWidth={145}
                              value={task.statusLabel}
                              onChange={(val) =>
                                handleRequestStatusChange(
                                  task,
                                  val as DisplayTaskStatus
                                )
                              }
                              options={KANBAN_COLUMNS.map((st) => ({
                                value: st,
                                label: st,
                              }))}
                            />
                          </td>

                          {/* Due Date */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="text-[12.5px] text-[#18181B] tabular-nums">
                              {formatShortDate(task.dueDate)}
                            </div>
                            <div
                              className={`text-[11px] tabular-nums ${
                                task.isOverdue
                                  ? 'font-medium text-[#C83E2B]'
                                  : 'text-[#71717A]'
                              }`}
                            >
                              {task.dueLabel}
                            </div>
                          </td>

                          {/* Progress */}
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <div className="h-[5px] w-14 overflow-hidden rounded-full bg-[#E5ECEB]">
                                <div
                                  className={`h-full rounded-full ${
                                    task.statusLabel === 'Blocked'
                                      ? 'bg-[#DC2626]'
                                      : 'bg-[#0F766E]'
                                  }`}
                                  style={{ width: `${task.progressPct}%` }}
                                />
                              </div>
                              <span className="w-8 text-right text-[12px] font-medium text-[#18181B] tabular-nums">
                                {task.progressPct}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </ScrollableTableShell>
              </>
            )}
          </div>
        ) : (
          /* KANBAN VIEW (4 Interactive Drag-and-Drop Columns: Not Started, In Progress, Blocked, Completed) */
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1 text-[11.5px] text-[#647178]">
              <span className="inline-flex items-center gap-1.5">
                <GripVertical className="h-3.5 w-3.5 opacity-70" />
                <span>Drag cards between columns to change status, or drop above/below cards to prioritize.</span>
              </span>
              {draggedTaskId && (
                <span className="font-medium text-[#0F766E]">
                  Dragging task — release over a column
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4 items-start">
              {KANBAN_COLUMNS.map((colStatus) => {
                const colTasks = filteredTasks
                  .filter((t) => t.statusLabel === colStatus)
                  .sort((a, b) => {
                    const ai = kanbanOrder.indexOf(a.id);
                    const bi = kanbanOrder.indexOf(b.id);
                    if (ai === -1 && bi === -1) return 0;
                    if (ai === -1) return 1;
                    if (bi === -1) return -1;
                    return ai - bi;
                  });
                const isDropTarget = dragOverColumn === colStatus;
                const isBlockedCol = colStatus === 'Blocked';
                const isCompletedCol = colStatus === 'Completed';

                return (
                  <div
                    key={colStatus}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverColumn !== colStatus) {
                        setDragOverColumn(colStatus);
                      }
                    }}
                    onDragLeave={(e) => {
                      if (e.currentTarget.contains(e.relatedTarget as Node)) {
                        return;
                      }
                      if (dragOverColumn === colStatus) setDragOverColumn(null);
                      if (dropSlot?.column === colStatus) setDropSlot(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dtId = e.dataTransfer.getData('text/plain');
                      handleDropOnColumn(colStatus, dtId || null);
                    }}
                    className={`rounded-[16px] border p-3 space-y-2.5 transition-all min-h-[160px] ${
                      isDropTarget
                        ? isBlockedCol
                          ? 'bg-[#FFF5F2] border-[#C83E2B] border-dashed ring-2 ring-[#C83E2B]/20'
                          : 'bg-[#EAF5F4] border-[#0F766E] border-dashed ring-2 ring-[#0F766E]/20'
                        : draggedTaskId
                        ? 'bg-white/80 border-[#0F766E]/25 border-dashed'
                        : 'bg-white/75 border-white/90'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1 pb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isBlockedCol
                              ? 'bg-[#C83E2B]'
                              : colStatus === 'In Progress'
                              ? 'bg-[#0F766E]'
                              : isCompletedCol
                              ? 'bg-[#10B981]'
                              : 'bg-[#94A3B8]'
                          }`}
                        />
                        <span
                          className={`text-[12.5px] font-medium ${
                            isBlockedCol
                              ? 'text-[#C83E2B]'
                              : colStatus === 'In Progress'
                              ? 'text-[#0F766E]'
                              : 'text-[#18181B]'
                          }`}
                        >
                          {colStatus}
                        </span>
                      </div>
                      <span className="rounded-full bg-[#EEF3F2] px-2 py-0.5 text-[11px] font-medium text-[#52525B] tabular-nums">
                        {colTasks.length}
                      </span>
                    </div>

                    {isDropTarget && !dropSlot && (
                      <div
                        className={`rounded-[10px] border border-dashed py-2 text-center text-[11.5px] font-medium ${
                          isBlockedCol
                            ? 'border-[#C83E2B]/55 bg-white/85 text-[#C83E2B]'
                            : 'border-[#0F766E]/60 bg-white/85 text-[#0F766E]'
                        }`}
                      >
                        {isBlockedCol
                          ? 'Drop to mark Blocked (prompts for reason)'
                          : isCompletedCol
                          ? 'Drop to mark Completed (100%)'
                          : `Drop to move to ${colStatus}`}
                      </div>
                    )}

                    {colTasks.length === 0 ? (
                      <div className="rounded-[12px] border border-dashed border-[#D6E0DF] py-7 text-center text-[11.5px] text-[#71717A]">
                        {draggedTaskId
                          ? `Drop task here to set ${colStatus}`
                          : `No tasks in ${colStatus.toLowerCase()}`}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {colTasks.map((task) => {
                          const rippleCount =
                            task.downstreamIds.length > 0
                              ? computeDownstreamRipple(task.id, allTasks).length - 1
                              : 0;
                          const isDraggingThis = draggedTaskId === task.id;
                          const showBeforeLine =
                            dropSlot?.column === colStatus &&
                            dropSlot.targetTaskId === task.id &&
                            dropSlot.position === 'before' &&
                            draggedTaskId !== task.id;
                          const showAfterLine =
                            dropSlot?.column === colStatus &&
                            dropSlot.targetTaskId === task.id &&
                            dropSlot.position === 'after' &&
                            draggedTaskId !== task.id;

                          return (
                            <div key={task.id} className="relative">
                              {showBeforeLine && (
                                <div
                                  className={`mb-1.5 h-[3px] w-full rounded-full ${
                                    isBlockedCol ? 'bg-[#C83E2B]' : 'bg-[#0F766E]'
                                  }`}
                                />
                              )}

                              <div
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData('text/plain', task.id);
                                  e.dataTransfer.effectAllowed = 'move';
                                  setDraggedTaskId(task.id);
                                }}
                                onDragOver={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.dataTransfer.dropEffect = 'move';
                                  if (dragOverColumn !== colStatus) {
                                    setDragOverColumn(colStatus);
                                  }
                                  if (draggedTaskId === task.id) return;
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const position =
                                    e.clientY - rect.top < rect.height / 2
                                      ? 'before'
                                      : 'after';
                                  if (
                                    !dropSlot ||
                                    dropSlot.column !== colStatus ||
                                    dropSlot.targetTaskId !== task.id ||
                                    dropSlot.position !== position
                                  ) {
                                    setDropSlot({
                                      column: colStatus,
                                      targetTaskId: task.id,
                                      position,
                                    });
                                  }
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const dtId = e.dataTransfer.getData('text/plain');
                                  handleDropOnColumn(colStatus, dtId || null);
                                }}
                                onDragEnd={() => {
                                  setDraggedTaskId(null);
                                  setDragOverColumn(null);
                                  setDropSlot(null);
                                }}
                                onClick={() => setSelectedTaskId(task.id)}
                                className={`group rounded-[13px] border border-[#E4E4E7] bg-white p-3 space-y-2.5 shadow-[0_1px_2px_rgba(24,24,27,0.03)] hover:border-[#0F766E]/45 hover:shadow-[0_6px_16px_-10px_rgba(15,118,110,0.22)] transition-all cursor-grab active:cursor-grabbing ${
                                  isDraggingThis
                                    ? 'opacity-40 scale-[0.97] ring-2 ring-[#0F766E]/40'
                                    : ''
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <div className="flex items-center gap-1 min-w-0">
                                    <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#9CA7AE] group-hover:text-[#0F766E] transition-colors" />
                                    <span className="font-mono-num text-[#71717A]">
                                      {task.code}
                                    </span>
                                  </div>
                                  <span
                                    className={`font-medium ${
                                      task.priority === 'High'
                                        ? 'text-[#C83E2B]'
                                        : task.priority === 'Medium'
                                        ? 'text-[#B45309]'
                                        : 'text-[#647178]'
                                    }`}
                                  >
                                    {task.priority}
                                  </span>
                                </div>

                                <p className="text-[13px] font-medium text-[#18181B] leading-snug">
                                  {task.title}
                                </p>

                                <div className="flex items-center justify-between gap-2">
                                  <p className="truncate text-[11.5px] text-[#647178]">
                                    {task.projectName}
                                  </p>
                                  <span className="shrink-0 text-[10.5px] font-medium text-[#647178] tabular-nums">
                                    {task.progressPct}%
                                  </span>
                                </div>

                                {/* Compact Progress Strip */}
                                <div className="h-[3.5px] w-full overflow-hidden rounded-full bg-[#EEF3F2]">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      task.statusLabel === 'Blocked'
                                        ? 'bg-[#C83E2B]'
                                        : task.statusLabel === 'Completed'
                                        ? 'bg-[#10B981]'
                                        : 'bg-[#0F766E]'
                                    }`}
                                    style={{ width: `${task.progressPct}%` }}
                                  />
                                </div>

                                {task.statusLabel === 'Blocked' && (
                                  <div className="rounded-[8px] bg-[#FFF5F2] border border-[#F3CBC1] px-2.5 py-1.5 space-y-1 text-[11px]">
                                    <div className="flex items-center gap-1 font-medium text-[#C83E2B]">
                                      <AlertTriangle className="h-3 w-3 shrink-0" />
                                      <span>{task.blockerReason ?? 'Blocked'}</span>
                                    </div>
                                    {rippleCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onInspectRipple(task.id);
                                        }}
                                        className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:underline cursor-pointer"
                                      >
                                        <Cpu className="h-3 w-3" />
                                        <span>
                                          Inspect Ripple ({rippleCount} downstream)
                                        </span>
                                      </button>
                                    )}
                                  </div>
                                )}

                                {/* Compact Footer: Owner, Due Date, Status Switcher */}
                                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F4F4F5]">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      title={task.assignee}
                                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF4F3] text-[9.5px] font-medium text-[#0F766E]"
                                    >
                                      {task.assigneeInitials}
                                    </span>
                                    <span
                                      className={`truncate text-[11px] tabular-nums ${
                                        task.isOverdue
                                          ? 'font-medium text-[#C83E2B]'
                                          : 'text-[#647178]'
                                      }`}
                                    >
                                      {task.dueLabel}
                                    </span>
                                  </div>

                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    className="shrink-0"
                                  >
                                    <OrdyneSelect
                                      ariaLabel={`Move ${task.code} status`}
                                      size="xs"
                                      align="right"
                                      menuMinWidth={145}
                                      value={task.statusLabel}
                                      onChange={(val) =>
                                        handleRequestStatusChange(
                                          task,
                                          val as DisplayTaskStatus
                                        )
                                      }
                                      options={KANBAN_COLUMNS.map((st) => ({
                                        value: st,
                                        label: st,
                                      }))}
                                    />
                                  </div>
                                </div>
                              </div>

                              {showAfterLine && (
                                <div
                                  className={`mt-1.5 h-[3px] w-full rounded-full ${
                                    isBlockedCol ? 'bg-[#C83E2B]' : 'bg-[#0F766E]'
                                  }`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Right-Side Task Detail Drawer */}
      <TaskDetailDrawer
        task={selectedTask}
        allTasks={allTasks}
        projects={projects}
        teamDirectory={teamDirectory}
        onClose={() => setSelectedTaskId(null)}
        onSelectTask={(id) => setSelectedTaskId(id)}
        onUpdateTask={onUpdateTask}
        onInspectRipple={(id) => {
          setSelectedTaskId(null);
          onInspectRipple(id);
        }}
      />

      {/* Create Task Modal */}
      <CreateTaskModal
        open={createOpen}
        projects={scopedProjects}
        defaultProjectId={projectFilter !== 'All' ? projectFilter : undefined}
        teamDirectory={teamDirectory}
        primaryUserName={primaryUserName}
        onClose={() => setCreateOpen(false)}
        onCreateTask={onCreateTask}
      />

      {/* Blocker Reason Prompt Modal */}
      <BlockerReasonModal
        task={pendingBlockTask}
        allTasks={allTasks}
        onClose={() => setPendingBlockTaskId(null)}
        onConfirmBlocker={handleConfirmBlocker}
      />
    </div>
  );
};
