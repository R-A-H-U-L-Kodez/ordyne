import {
  ApprovalCategory,
  ApprovalStatus,
  ComputedResourceAvailability,
  ConstructionProject,
  DEFAULT_OPERATIONAL_RULES,
  DateFormatOption,
  EnterpriseResource,
  OperationalApproval,
  OperationalRulesConfig,
  OrganisationName,
  ProjectStatus,
  ProjectTask,
  ResourceAllocation,
  TaskStatusGroup,
  TimeFormatOption,
} from './operationsData';

// Deterministic reference date aligned with workspace demo dataset
export const TODAY_ISO = '2026-12-08';
export const CURRENT_USER_NAME = 'Rahul Balaskandan';

export type DisplayTaskStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Blocked'
  | 'Completed';

export interface EnrichedTask extends ProjectTask {
  projectId: string;
  projectName: string;
  organisation: OrganisationName;
  statusLabel: DisplayTaskStatus;
  isOverdue: boolean;
  daysDelta: number; // negative = overdue days, 0 = today, positive = days left
  downstreamIds: string[];
}

export interface TaskSummaryMetrics {
  total: number;
  inProgress: number;
  overdue: number;
  completed: number;
  blocked: number;
  notStarted: number;
}

export interface RippleImpactNode {
  task: EnrichedTask;
  depth: number;
  impactLabel: 'Root Blocker' | 'Directly Blocked' | 'At Risk';
}

export interface OverviewOperationalIndicators {
  activeProjectsCount: number;
  overdueTasksCount: number;
  onTimeCompletionPct: number;
  healthScore: number;
  normalProjects: number;
  attentionProjects: number;
  criticalProjects: number;
  pendingApprovalsCount?: number;
  overdueApprovalsCount?: number;
  resourceUtilisationPct?: number;
  resourceConflictsCount?: number;
  budgetVarianceWarningsCount?: number;
}

export interface EnrichedApproval extends OperationalApproval {
  projectName: string;
  organisation: OrganisationName;
  isOverdue: boolean;
  daysDelta: number;
  dueLabel: string;
  linkedTask: EnrichedTask | null;
  downstreamRipple: RippleImpactNode[];
}

export interface ApprovalSummaryMetrics {
  total: number;
  pendingApproval: number;
  overdueReviews: number;
  approvedThisMonth: number;
  pendingValueInr: number;
  rejectedCount: number;
  changesRequestedCount: number;
}

export const groupToDisplayStatus = (group: TaskStatusGroup): DisplayTaskStatus => {
  switch (group) {
    case 'To Do':
      return 'Not Started';
    case 'In Progress':
      return 'In Progress';
    case 'Blocked':
      return 'Blocked';
    case 'Done':
      return 'Completed';
  }
};

export const displayStatusToGroup = (status: DisplayTaskStatus): TaskStatusGroup => {
  switch (status) {
    case 'Not Started':
      return 'To Do';
    case 'In Progress':
      return 'In Progress';
    case 'Blocked':
      return 'Blocked';
    case 'Completed':
      return 'Done';
  }
};

export const parseIsoDayDiff = (targetIso: string, refIso: string = TODAY_ISO): number => {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [ry, rm, rd] = refIso.split('-').map(Number);
  if (!ty || !tm || !td || !ry || !rm || !rd) return 0;
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((targetUtc - refUtc) / (1000 * 60 * 60 * 24));
};

let activeDateFormat: DateFormatOption = 'DD MMM YYYY';
let activeTimeFormat: TimeFormatOption = '12h';

export const setActiveDisplayPreferences = (
  dateFormat: DateFormatOption,
  timeFormat: TimeFormatOption
): void => {
  activeDateFormat = dateFormat;
  activeTimeFormat = timeFormat;
};

export const formatShortDate = (
  iso: string,
  overrideFormat?: DateFormatOption
): string => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const fmt = overrideFormat ?? activeDateFormat;
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  if (fmt === 'DD/MM/YYYY') return `${dd}/${mm}/${y}`;
  if (fmt === 'MM/DD/YYYY') return `${mm}/${dd}/${y}`;
  if (fmt === 'YYYY-MM-DD') return `${y}-${mm}-${dd}`;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${dd} ${months[m - 1] ?? 'Jan'} ${y}`;
};

export const formatDisplayTime = (
  hhmm: string,
  overrideFormat?: TimeFormatOption
): string => {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const fmt = overrideFormat ?? activeTimeFormat;
  const mm = String(m).padStart(2, '0');
  if (fmt === '24h') {
    return `${String(h).padStart(2, '0')}:${mm}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${mm} ${period}`;
};

export const computeDueLabel = (dueDate: string, group: TaskStatusGroup): string => {
  if (group === 'Done') return 'Completed';
  const diff = parseIsoDayDiff(dueDate);
  if (diff < 0) return `Overdue ${Math.abs(diff)}d`;
  if (diff === 0) return 'Today';
  if (diff <= 5) return `Due in ${diff}d`;
  const [, m, d] = dueDate.split('-').map(Number);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `Due ${String(d).padStart(2, '0')} ${months[(m || 1) - 1]}`;
};

export const isTaskOverdue = (
  task: Pick<ProjectTask, 'dueDate' | 'group'>,
  overdueThresholdDays: number = 0
): boolean => {
  if (task.group === 'Done') return false;
  return parseIsoDayDiff(task.dueDate) < -Math.max(0, overdueThresholdDays);
};

export const isApprovalPendingState = (status: ApprovalStatus): boolean =>
  status === 'Pending' || status === 'Changes Requested';

export const computeApprovalDueLabel = (
  dueDate: string,
  status: ApprovalStatus
): string => {
  if (status === 'Approved') return 'Approved';
  if (status === 'Rejected') return 'Rejected';
  const diff = parseIsoDayDiff(dueDate);
  if (diff < 0) return `Overdue ${Math.abs(diff)}d`;
  if (diff === 0) return 'Due today';
  if (diff <= 5) return `Due in ${diff}d`;
  return formatShortDate(dueDate);
};

/**
 * Flatten all tasks from the central ConstructionProject store and compute
 * downstream dependency links deterministically.
 */
export const getAllEnrichedTasks = (
  projects: ConstructionProject[],
  organisationFilter?: OrganisationName | 'All Organisations',
  rules?: OperationalRulesConfig
): EnrichedTask[] => {
  const overdueThreshold = rules?.overdueTaskThresholdDays ?? 0;
  const scopedProjects =
    organisationFilter && organisationFilter !== 'All Organisations'
      ? projects.filter((p) => p.organisation === organisationFilter)
      : projects;

  const raw: EnrichedTask[] = [];
  for (const project of scopedProjects) {
    for (const task of project.tasks) {
      const daysDelta = parseIsoDayDiff(task.dueDate);
      const overdue = task.group !== 'Done' && daysDelta < -Math.max(0, overdueThreshold);
      raw.push({
        ...task,
        overdue,
        dueLabel: computeDueLabel(task.dueDate, task.group),
        projectId: project.id,
        projectName: project.name,
        organisation: project.organisation,
        statusLabel: groupToDisplayStatus(task.group),
        isOverdue: overdue,
        daysDelta,
        downstreamIds: [],
      });
    }
  }

  // Build reverse dependency index (upstreamId -> direct downstream task IDs)
  const downstreamMap = new Map<string, string[]>();
  for (const t of raw) {
    for (const upId of t.dependsOnIds ?? []) {
      const list = downstreamMap.get(upId) ?? [];
      list.push(t.id);
      downstreamMap.set(upId, list);
    }
  }

  for (const t of raw) {
    t.downstreamIds = downstreamMap.get(t.id) ?? [];
  }

  return raw;
};

export const computeTaskSummary = (tasks: EnrichedTask[]): TaskSummaryMetrics => {
  let inProgress = 0;
  let overdue = 0;
  let completed = 0;
  let blocked = 0;
  let notStarted = 0;

  for (const t of tasks) {
    if (t.group === 'In Progress') inProgress += 1;
    else if (t.group === 'Blocked') blocked += 1;
    else if (t.group === 'Done') completed += 1;
    else notStarted += 1;

    if (t.isOverdue) overdue += 1;
  }

  return {
    total: tasks.length,
    inProgress,
    overdue,
    completed,
    blocked,
    notStarted,
  };
};

/**
 * BFS traversal from a source task across downstream dependencies to calculate
 * the ordered Ordyne Ripple impact chain.
 */
export const computeDownstreamRipple = (
  rootTaskId: string,
  allTasks: EnrichedTask[]
): RippleImpactNode[] => {
  const byId = new Map(allTasks.map((t) => [t.id, t]));
  const root = byId.get(rootTaskId);
  if (!root) return [];

  const result: RippleImpactNode[] = [
    { task: root, depth: 0, impactLabel: 'Root Blocker' },
  ];
  const visited = new Set<string>([rootTaskId]);
  const queue: { id: string; depth: number }[] = [{ id: rootTaskId, depth: 0 }];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const node = byId.get(current.id);
    if (!node) continue;
    for (const nextId of node.downstreamIds) {
      if (visited.has(nextId)) continue;
      const nextTask = byId.get(nextId);
      if (!nextTask) continue;
      visited.add(nextId);
      const nextDepth = current.depth + 1;
      result.push({
        task: nextTask,
        depth: nextDepth,
        impactLabel: nextDepth === 1 ? 'Directly Blocked' : 'At Risk',
      });
      queue.push({ id: nextId, depth: nextDepth });
    }
  }

  return result;
};

export const getUpstreamTasks = (
  task: EnrichedTask,
  allTasks: EnrichedTask[]
): EnrichedTask[] => {
  const byId = new Map(allTasks.map((t) => [t.id, t]));
  return (task.dependsOnIds ?? [])
    .map((id) => byId.get(id))
    .filter((t): t is EnrichedTask => Boolean(t));
};

/**
 * Enrich central approval records with live project metadata, due status,
 * linked operational task, and computed Ripple downstream impact chain.
 */
export const getAllEnrichedApprovals = (
  approvals: OperationalApproval[],
  projects: ConstructionProject[],
  organisationFilter?: OrganisationName | 'All Organisations',
  rules?: OperationalRulesConfig
): EnrichedApproval[] => {
  const escalationDays = rules?.approvalEscalationDays ?? DEFAULT_OPERATIONAL_RULES.approvalEscalationDays;
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const allTasks = getAllEnrichedTasks(projects, 'All Organisations', rules);
  const taskById = new Map(allTasks.map((t) => [t.id, t]));

  const enriched: EnrichedApproval[] = [];

  for (const item of approvals) {
    const project = projectById.get(item.projectId);
    if (!project) continue;
    if (
      organisationFilter &&
      organisationFilter !== 'All Organisations' &&
      project.organisation !== organisationFilter
    ) {
      continue;
    }

    const daysDelta = parseIsoDayDiff(item.dueDate);
    const pendingAgeDays = Math.max(0, parseIsoDayDiff(TODAY_ISO, item.submittedDate));
    const isOverdue =
      isApprovalPendingState(item.status) &&
      (daysDelta < 0 || pendingAgeDays >= escalationDays);
    const linkedTask = item.linkedTaskId ? taskById.get(item.linkedTaskId) ?? null : null;
    const downstreamRipple = linkedTask
      ? computeDownstreamRipple(linkedTask.id, allTasks)
      : [];

    enriched.push({
      ...item,
      projectName: project.name,
      organisation: project.organisation,
      isOverdue,
      daysDelta,
      dueLabel: computeApprovalDueLabel(item.dueDate, item.status),
      linkedTask,
      downstreamRipple,
    });
  }

  return enriched;
};

/**
 * Derive all four Approvals page KPI cards strictly from central approval records.
 */
export const computeApprovalSummary = (
  approvals: EnrichedApproval[]
): ApprovalSummaryMetrics => {
  let pendingApproval = 0;
  let overdueReviews = 0;
  let approvedThisMonth = 0;
  let pendingValueInr = 0;
  let rejectedCount = 0;
  let changesRequestedCount = 0;

  const currentMonthPrefix = TODAY_ISO.slice(0, 7); // '2026-12'

  for (const item of approvals) {
    if (item.status === 'Pending' || item.status === 'Changes Requested') {
      pendingApproval += 1;
      if (item.amountInr) pendingValueInr += item.amountInr;
      if (item.status === 'Changes Requested') changesRequestedCount += 1;
    }
    if (item.isOverdue) {
      overdueReviews += 1;
    }
    if (item.status === 'Approved') {
      const refDate = item.decidedDate ?? item.submittedDate;
      if (refDate.startsWith(currentMonthPrefix)) {
        approvedThisMonth += 1;
      }
    }
    if (item.status === 'Rejected') {
      rejectedCount += 1;
    }
  }

  return {
    total: approvals.length,
    pendingApproval,
    overdueReviews,
    approvedThisMonth,
    pendingValueInr,
    rejectedCount,
    changesRequestedCount,
  };
};

/**
 * Apply an approval decision (Approve / Reject / Request Changes) to a central
 * approval record while keeping procurement approval, supplier confirmation,
 * dispatch, and site material receipt strictly distinct.
 */
export const applyApprovalDecisionToRecord = (
  record: OperationalApproval,
  decision: 'Approved' | 'Rejected' | 'Changes Requested',
  comment: string,
  actor: string = CURRENT_USER_NAME
): OperationalApproval => {
  const trimmedNote = comment.trim();
  const nextWorkflowSteps = record.workflowSteps.map((step) => {
    if (step.status === 'Pending' || step.status === 'Changes Requested') {
      return {
        ...step,
        status: decision,
        timestamp: 'Just now',
        note:
          trimmedNote ||
          (decision === 'Approved'
            ? 'Approved via Ordyne Approvals workspace.'
            : step.note),
      };
    }
    if (decision === 'Approved' && step.status === 'Waiting') {
      return {
        ...step,
        status: 'Pending' as const,
        note:
          record.category === 'Purchase Requests'
            ? 'Ready for PO release & supplier confirmation.'
            : 'Ready for operational follow-through.',
      };
    }
    return step;
  });

  let nextSupplierOrResource = record.supplierOrResource;
  if (record.supplierOrResource) {
    const meta = record.supplierOrResource;
    if (meta.kind === 'procurement') {
      if (decision === 'Approved') {
        nextSupplierOrResource = {
          ...meta,
          currentStateLabel: 'Approval Cleared · Awaiting Supplier Confirmation',
          stages: [
            { key: 'approval', label: 'Procurement Approval', state: 'done' },
            { key: 'supplier', label: 'Supplier Confirmation', state: 'current' },
            { key: 'dispatch', label: 'Factory Dispatch', state: 'upcoming' },
            { key: 'receipt', label: 'Site Material Receipt', state: 'upcoming' },
          ],
        };
      } else if (decision === 'Rejected') {
        nextSupplierOrResource = {
          ...meta,
          currentStateLabel: 'Procurement Approval Rejected',
          stages: [
            { key: 'approval', label: 'Procurement Approval', state: 'blocked' },
            { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
            { key: 'dispatch', label: 'Factory Dispatch', state: 'upcoming' },
            { key: 'receipt', label: 'Site Material Receipt', state: 'upcoming' },
          ],
        };
      } else {
        nextSupplierOrResource = {
          ...meta,
          currentStateLabel: 'Changes Requested Before PO Release',
          stages: [
            { key: 'approval', label: 'Procurement Approval', state: 'blocked' },
            { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
            { key: 'dispatch', label: 'Factory Dispatch', state: 'upcoming' },
            { key: 'receipt', label: 'Site Material Receipt', state: 'upcoming' },
          ],
        };
      }
    } else if (meta.kind === 'resource') {
      if (decision === 'Approved') {
        nextSupplierOrResource = {
          ...meta,
          currentStateLabel: 'Allocation Approved · Awaiting Mobilisation',
          stages: [
            { key: 'approval', label: 'Allocation Approval', state: 'done' },
            { key: 'roster', label: 'Safety & Competency Check', state: 'current' },
            { key: 'mobilise', label: 'On-Site Mobilisation', state: 'upcoming' },
          ],
        };
      } else {
        nextSupplierOrResource = {
          ...meta,
          currentStateLabel:
            decision === 'Rejected'
              ? 'Allocation Rejected'
              : 'Revisions Requested on Resource Plan',
          stages: meta.stages.map((st, idx) =>
            idx === 0 ? { ...st, state: 'blocked' as const } : st
          ),
        };
      }
    } else {
      if (decision === 'Approved') {
        nextSupplierOrResource = {
          ...meta,
          currentStateLabel:
            meta.kind === 'inspection'
              ? 'QA Clearance Approved'
              : 'Variation Approved · Ready for Site Execution',
          stages: meta.stages.map((st, idx) => {
            if (idx < meta.stages.length - 1) return { ...st, state: 'done' as const };
            return { ...st, state: 'current' as const };
          }),
        };
      } else {
        nextSupplierOrResource = {
          ...meta,
          currentStateLabel:
            decision === 'Rejected' ? 'Request Rejected' : 'Changes Requested',
          stages: meta.stages.map((st) =>
            st.state === 'current' ? { ...st, state: 'blocked' as const } : st
          ),
        };
      }
    }
  }

  const nextWaitingActivity =
    decision === 'Approved'
      ? record.category === 'Purchase Requests'
        ? 'Procurement approval cleared — now awaiting vendor PO confirmation, dispatch, and site receipt.'
        : record.category === 'Resource Requests'
        ? 'Resource allocation approved — awaiting site mobilisation and induction.'
        : 'Approval cleared — operational execution unblocked.'
      : decision === 'Rejected'
      ? `Rejected (${trimmedNote || 'Decision recorded'}) — alternative path required before proceeding.`
      : `Revisions requested (${trimmedNote || 'Clarification required'}) — waiting on updated submission.`;

  const actionVerb =
    decision === 'Approved'
      ? 'Approved request'
      : decision === 'Rejected'
      ? 'Rejected request'
      : 'Requested changes';

  return {
    ...record,
    status: decision,
    decidedDate: decision === 'Approved' || decision === 'Rejected' ? TODAY_ISO : undefined,
    decisionReason: trimmedNote || record.decisionReason,
    waitingActivity: nextWaitingActivity,
    supplierOrResource: nextSupplierOrResource,
    workflowSteps: nextWorkflowSteps,
    history: [
      {
        id: `${record.id}-h-${Date.now()}`,
        timestamp: 'Just now',
        actor,
        action:
          decision === 'Approved' && record.category === 'Purchase Requests'
            ? 'Approved purchase request (status moved to Awaiting Supplier Confirmation)'
            : actionVerb,
        note: trimmedNote || undefined,
      },
      ...record.history,
    ],
  };
};

/**
 * Propagate an approval decision into the linked ConstructionProject record
 * (tasks, procurement documents, resources, activity log) and recalculate
 * project operational status.
 */
export const applyApprovalDecisionToProject = (
  project: ConstructionProject,
  approval: OperationalApproval,
  decision: 'Approved' | 'Rejected' | 'Changes Requested',
  comment: string,
  actor: string = CURRENT_USER_NAME
): ConstructionProject => {
  if (project.id !== approval.projectId) return project;

  const updatedTasks = project.tasks.map((task) => {
    if (task.id !== approval.linkedTaskId) return task;

    if (decision === 'Approved') {
      // Only unblock tasks that were specifically blocked on Pending approval or Resource unavailability.
      // For Purchase Requests currently blocked on Material delay, approval clears the PO gate while
      // accurately preserving that material has not yet been received on site.
      const shouldUnblock =
        task.group === 'Blocked' &&
        (task.blockerReason === 'Pending approval' ||
          (approval.category === 'Resource Requests' &&
            task.blockerReason === 'Resource unavailability') ||
          (approval.category === 'Quality & Inspections' &&
            task.blockerReason === 'Technical issue'));

      const nextGroup: TaskStatusGroup = shouldUnblock ? 'In Progress' : task.group;
      const nextProgress = shouldUnblock ? Math.max(task.progressPct, 55) : task.progressPct;
      const logMessage =
        approval.category === 'Purchase Requests'
          ? `${approval.code} approved — PO cleared for supplier confirmation (material receipt still pending)`
          : `${approval.code} approved — operational hold cleared`;

      return {
        ...task,
        group: nextGroup,
        progressPct: nextProgress,
        blockerReason: shouldUnblock ? undefined : task.blockerReason,
        dueLabel: computeDueLabel(task.dueDate, nextGroup),
        overdue: isTaskOverdue({ dueDate: task.dueDate, group: nextGroup }),
        activityLog: [
          {
            id: `${task.id}-aplog-${Date.now()}`,
            timestamp: 'Just now',
            actor,
            message: logMessage,
          },
          ...task.activityLog,
        ],
      };
    }

    if (decision === 'Rejected' || decision === 'Changes Requested') {
      const nextGroup: TaskStatusGroup = task.group === 'Done' ? 'Done' : 'Blocked';
      return {
        ...task,
        group: nextGroup,
        blockerReason:
          nextGroup === 'Blocked' ? ('Pending approval' as const) : undefined,
        dueLabel: computeDueLabel(task.dueDate, nextGroup),
        overdue: isTaskOverdue({ dueDate: task.dueDate, group: nextGroup }),
        activityLog: [
          {
            id: `${task.id}-aplog-${Date.now()}`,
            timestamp: 'Just now',
            actor,
            message: `${approval.code} ${decision.toLowerCase()}${comment.trim() ? `: ${comment.trim()}` : ''}`,
          },
          ...task.activityLog,
        ],
      };
    }

    return task;
  });

  // Update matching project documents or resource status cleanly
  const updatedDocuments = project.documents.map((doc) => {
    if (
      decision === 'Approved' &&
      approval.category === 'Purchase Requests' &&
      doc.category === 'Procurement' &&
      doc.status !== 'Approved'
    ) {
      return { ...doc, status: 'Approved' as const, updatedAt: 'Just now' };
    }
    if (
      decision === 'Approved' &&
      approval.category === 'Quality & Inspections' &&
      doc.status === 'Pending Sign-off'
    ) {
      return { ...doc, status: 'Approved' as const, updatedAt: 'Just now' };
    }
    return doc;
  });

  const updatedResources = project.resources.map((res) => {
    if (
      decision === 'Approved' &&
      approval.category === 'Resource Requests' &&
      (res.status === 'Overbooked' || res.status === 'Delayed')
    ) {
      return { ...res, status: 'Active' as const };
    }
    return res;
  });

  const actionText =
    decision === 'Approved'
      ? approval.category === 'Purchase Requests'
        ? `Approved ${approval.code} (awaiting supplier confirmation)`
        : `Approved ${approval.code}`
      : decision === 'Rejected'
      ? `Rejected ${approval.code}`
      : `Requested changes on ${approval.code}`;

  return recalculateProjectFromTasks({
    ...project,
    tasks: updatedTasks,
    documents: updatedDocuments,
    resources: updatedResources,
    activity: [
      {
        id: `${project.id}-apac-${Date.now()}`,
        timestamp: 'Just now',
        actor,
        action: actionText,
        target: approval.title,
        status:
          decision === 'Approved'
            ? 'Completed'
            : decision === 'Rejected'
            ? 'Delayed'
            : 'Ongoing',
      },
      ...project.activity,
    ],
    updatedAgo: 'Just now',
  });
};

export const buildDefaultSupplierMeta = (
  category: ApprovalCategory,
  code: string
): OperationalApproval['supplierOrResource'] => {
  if (category === 'Purchase Requests') {
    return {
      kind: 'procurement',
      entityLabel: 'Supplier Order',
      entityName: 'Purchase order awaiting approval',
      referenceCode: `PO-${code}`,
      detailLine: 'Waiting for budget sign-off before sending the order to the supplier',
      currentStateLabel: 'Order Approval Pending',
      stages: [
        { key: 'approval', label: 'Order Approval', state: 'current' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
        { key: 'dispatch', label: 'Warehouse Shipping', state: 'upcoming' },
        { key: 'receipt', label: 'Delivered to Site', state: 'upcoming' },
      ],
    };
  }
  if (category === 'Resource Requests') {
    return {
      kind: 'resource',
      entityLabel: 'Team & Equipment Request',
      entityName: 'Crew / Equipment Allocation',
      referenceCode: `RES-${code}`,
      detailLine: 'Waiting for manager sign-off before assigning to site',
      currentStateLabel: 'Allocation Approval Pending',
      stages: [
        { key: 'approval', label: 'Manager Approval', state: 'current' },
        { key: 'roster', label: 'Safety & Readiness Check', state: 'upcoming' },
        { key: 'mobilise', label: 'Active on Site', state: 'upcoming' },
      ],
    };
  }
  if (category === 'Budget Variations') {
    return {
      kind: 'variation',
      entityLabel: 'Budget Change',
      entityName: 'Project Cost & Scope Update',
      referenceCode: `VO-${code}`,
      detailLine: 'Submitted for budget approval before starting extra work',
      currentStateLabel: 'Cost Update Under Review',
      stages: [
        { key: 'tech', label: 'Request Logged', state: 'done' },
        { key: 'commercial', label: 'Budget Approval', state: 'current' },
        { key: 'exec', label: 'Work Cleared to Start', state: 'upcoming' },
      ],
    };
  }
  return {
    kind: 'inspection',
    entityLabel: 'Quality & Safety Check',
    entityName: 'Site Safety & Quality Review',
    referenceCode: `QIR-${code}`,
    detailLine: 'Waiting for quality sign-off before moving to the next phase',
    currentStateLabel: 'Quality Sign-off Pending',
    stages: [
      { key: 'test', label: 'Inspection Logged', state: 'done' },
      { key: 'qa', label: 'Quality Sign-off', state: 'current' },
      { key: 'release', label: 'Next Phase Cleared', state: 'upcoming' },
    ],
  };
};

/**
 * Recalculate project operational status & progress whenever its tasks mutate.
 */
export const recalculateProjectFromTasks = (
  project: ConstructionProject
): ConstructionProject => {
  if (project.tasks.length === 0) return project;

  const avgProgress = Math.round(
    project.tasks.reduce((sum, t) => sum + t.progressPct, 0) / project.tasks.length
  );

  const blockedTasks = project.tasks.filter((t) => t.group === 'Blocked');
  const overdueTasks = project.tasks.filter((t) => isTaskOverdue(t));
  const allDone = project.tasks.every((t) => t.group === 'Done');

  let nextStatus: ProjectStatus = project.status;
  if (allDone) {
    nextStatus = 'Completed';
  } else if (blockedTasks.length > 0 && overdueTasks.length >= 2) {
    nextStatus = 'At Risk';
  } else if (blockedTasks.length > 0 || overdueTasks.length > 0) {
    nextStatus = 'Attention';
  } else {
    nextStatus = 'On Track';
  }

  const primaryBlocker = blockedTasks[0];
  const delayCallout = primaryBlocker
    ? `${primaryBlocker.title} (${primaryBlocker.blockerReason ?? 'Blocked'})`
    : undefined;

  return {
    ...project,
    progressPct: allDone ? 100 : Math.max(8, avgProgress),
    status: nextStatus,
    delayCallout,
    updatedAgo: 'Just now',
  };
};

export const evaluateProjectByRules = (
  project: ConstructionProject,
  rules: OperationalRulesConfig = DEFAULT_OPERATIONAL_RULES
): {
  healthScore: number;
  budgetVariancePct: number;
  hasBudgetWarning: boolean;
  maxTaskSlipDays: number;
  derivedBucket: 'normal' | 'attention' | 'critical';
} => {
  const blockedCount = project.tasks.filter((t) => t.group === 'Blocked').length;
  const overdueTasks = project.tasks.filter((t) =>
    isTaskOverdue(t, rules.overdueTaskThresholdDays)
  );
  const maxTaskSlipDays = project.tasks.reduce((maxSlip, t) => {
    if (t.group === 'Done') return maxSlip;
    const diff = parseIsoDayDiff(t.dueDate);
    return diff < 0 ? Math.max(maxSlip, Math.abs(diff)) : maxSlip;
  }, 0);

  const spentPct =
    project.budgetAllocatedCr > 0
      ? (project.budgetSpentCr / project.budgetAllocatedCr) * 100
      : 0;
  const budgetVariancePct = Number(
    Math.max(0, spentPct - project.progressPct).toFixed(1)
  );
  const hasBudgetWarning = budgetVariancePct >= rules.budgetVarianceWarningPct;

  const baseFromStatus =
    project.status === 'On Track'
      ? 92
      : project.status === 'Attention'
      ? 74
      : 52;

  const score = Math.max(
    32,
    Math.min(
      98,
      Math.round(
        baseFromStatus -
          overdueTasks.length * 4 -
          blockedCount * 6 -
          (hasBudgetWarning ? 7 : 0) -
          (maxTaskSlipDays >= rules.criticalProjectDelayDays ? 8 : 0)
      )
    )
  );

  let derivedBucket: 'normal' | 'attention' | 'critical' = 'normal';
  if (
    score < rules.healthCriticalThreshold ||
    (blockedCount > 0 && maxTaskSlipDays >= rules.criticalProjectDelayDays)
  ) {
    derivedBucket = 'critical';
  } else if (
    score < rules.healthWarningThreshold ||
    hasBudgetWarning ||
    overdueTasks.length > 0 ||
    blockedCount > 0
  ) {
    derivedBucket = 'attention';
  }

  return {
    healthScore: score,
    budgetVariancePct,
    hasBudgetWarning,
    maxTaskSlipDays,
    derivedBucket,
  };
};

export const computeOverviewIndicators = (
  projects: ConstructionProject[],
  organisation: OrganisationName | 'All Organisations' = 'ApexBuild Constructions',
  approvals?: OperationalApproval[],
  resources?: EnterpriseResource[],
  rules: OperationalRulesConfig = DEFAULT_OPERATIONAL_RULES
): OverviewOperationalIndicators => {
  const scopedProjects =
    organisation === 'All Organisations'
      ? projects
      : projects.filter((p) => p.organisation === organisation);

  const active = scopedProjects.filter((p) => p.status !== 'Completed');

  let normalProjects = 0;
  let attentionProjects = 0;
  let criticalProjects = 0;
  let budgetVarianceWarningsCount = 0;
  let projectScoreSum = 0;

  for (const proj of active) {
    const evalResult = evaluateProjectByRules(proj, rules);
    projectScoreSum += evalResult.healthScore;
    if (evalResult.hasBudgetWarning) budgetVarianceWarningsCount += 1;
    if (evalResult.derivedBucket === 'critical') criticalProjects += 1;
    else if (evalResult.derivedBucket === 'attention') attentionProjects += 1;
    else normalProjects += 1;
  }

  const tasks = getAllEnrichedTasks(scopedProjects, undefined, rules);
  const overdueTasksCount = tasks.filter((t) => t.isOverdue).length;

  const totalTasks = tasks.length || 1;
  const delayedOrBlockedCount = tasks.filter(
    (t) => t.isOverdue || t.group === 'Blocked'
  ).length;
  const onTimeTasks = totalTasks - delayedOrBlockedCount;
  const onTimeCompletionPct = Number(
    Math.min(99.5, Math.max(45, (onTimeTasks / totalTasks) * 100)).toFixed(1)
  );

  const enrichedApprovals = approvals
    ? getAllEnrichedApprovals(approvals, projects, organisation, rules)
    : [];
  const approvalMetrics = approvals ? computeApprovalSummary(enrichedApprovals) : null;
  const overdueApprovalPenalty = approvalMetrics ? approvalMetrics.overdueReviews * 1.1 : 0;

  const enrichedResources = resources
    ? getAllEnrichedResources(resources, projects, organisation)
    : [];
  const resourceMetrics = resources ? computeResourceSummary(enrichedResources) : null;
  const effectiveConflictsCount = rules.resourceConflictDetection
    ? resourceMetrics?.conflictCount ?? 0
    : 0;
  const resourceConflictPenalty = effectiveConflictsCount * 1.4;

  const activeCount = active.length || 1;
  const avgProjectScore = projectScoreSum / activeCount;
  const rawHealth =
    avgProjectScore -
    overdueApprovalPenalty -
    resourceConflictPenalty;
  const healthScore = Math.max(38, Math.min(98, Math.round(rawHealth)));

  return {
    activeProjectsCount: active.length,
    overdueTasksCount,
    onTimeCompletionPct,
    healthScore,
    normalProjects,
    attentionProjects,
    criticalProjects,
    pendingApprovalsCount: approvalMetrics?.pendingApproval,
    overdueApprovalsCount: approvalMetrics?.overdueReviews,
    resourceUtilisationPct: resourceMetrics?.avgUtilisationPct,
    resourceConflictsCount: effectiveConflictsCount,
    budgetVarianceWarningsCount,
  };
};

// ============================================================================
// Resource Allocation, Overlap Detection, Utilisation & Intelligence Engine
// ============================================================================

export interface EnrichedAssignment extends ResourceAllocation {
  projectName: string;
  projectShortName: string;
  projectStatus: ProjectStatus;
  isConflict: boolean;
  conflictReason?: string;
  linkedTaskTitle?: string;
  linkedTaskCode?: string;
  downstreamCount: number;
}

export interface ResourceGapInterval {
  startDate: string;
  endDate: string;
  days: number;
}

export interface EnrichedResource extends EnterpriseResource {
  enrichedAssignments: EnrichedAssignment[];
  activeUtilisationPct: number;
  peakUtilisationPct: number;
  availabilityStatus: ComputedResourceAvailability;
  hasOverlapConflict: boolean;
  hasMaintenanceConflict: boolean;
  conflictSummary?: string;
  primaryProjectId?: string;
  primaryProjectName?: string;
  gaps: ResourceGapInterval[];
  affectedTasks: EnrichedTask[];
  downstreamRippleCount: number;
}

export interface ResourceSummaryMetrics {
  totalPersonnel: number;
  trackedPeopleCount: number;
  activeEquipment: number;
  totalEquipmentEntries: number;
  contractorCount: number;
  contractorWorkforce: number;
  avgUtilisationPct: number;
  conflictCount: number;
  underutilisedCount: number;
}

export interface ResourceConflictCheckResult {
  hasConflict: boolean;
  severity: 'error' | 'warning' | 'none';
  message: string;
  conflictingProjectName?: string;
  suggestedStartDate?: string;
}

export interface ResourceIntelligenceAlert {
  id: string;
  category:
    | 'double-booked'
    | 'maintenance-conflict'
    | 'underutilised'
    | 'project-shortage';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  resourceId?: string;
  resourceName?: string;
  projectId?: string;
  projectName?: string;
  linkedTaskId?: string;
}

export const addDaysIso = (iso: string, deltaDays: number): string => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const utc = Date.UTC(y, m - 1, d + deltaDays);
  const dt = new Date(utc);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
};

export const datesOverlap = (
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean => startA <= endB && startB <= endA;

const shortenProjectName = (name: string): string => {
  if (name.length <= 24) return name;
  const dashSplit = name.split('—');
  if (dashSplit.length === 2) {
    return `${dashSplit[0].trim().split(' ')[0]} · ${dashSplit[1].trim()}`;
  }
  return `${name.slice(0, 22).trim()}…`;
};

/**
 * Evaluate whether adding or modifying an assignment would create an overlapping
 * double-booking (>100% allocation or overlapping equipment booking) or clash
 * with scheduled equipment maintenance.
 */
export const checkAssignmentConflict = (
  resource: EnterpriseResource,
  candidate: {
    projectId: string;
    startDate: string;
    endDate: string;
    allocationPct: number;
  },
  projects: ConstructionProject[],
  excludeAssignmentId?: string
): ResourceConflictCheckResult => {
  const projectById = new Map(projects.map((p) => [p.id, p]));

  if (!candidate.startDate || !candidate.endDate || candidate.endDate < candidate.startDate) {
    return {
      hasConflict: true,
      severity: 'error',
      message: 'End date must be on or after the start date.',
    };
  }

  // 1. Check scheduled equipment maintenance clash
  if (
    resource.kind === 'Equipment' &&
    resource.maintenanceDate &&
    datesOverlap(
      candidate.startDate,
      candidate.endDate,
      resource.maintenanceDate,
      resource.maintenanceEndDate ?? resource.maintenanceDate
    )
  ) {
    const maintEnd = resource.maintenanceEndDate ?? resource.maintenanceDate;
    return {
      hasConflict: true,
      severity: 'error',
      message: `${resource.name} has scheduled maintenance from ${formatShortDate(
        resource.maintenanceDate
      )} to ${formatShortDate(maintEnd)}. Schedule outside the service window.`,
      suggestedStartDate: addDaysIso(maintEnd, 1),
    };
  }

  // 2. Check overlapping existing assignments
  const otherAssignments = resource.assignments.filter(
    (a) => a.id !== excludeAssignmentId
  );

  for (const existing of otherAssignments) {
    if (!datesOverlap(candidate.startDate, candidate.endDate, existing.startDate, existing.endDate)) {
      continue;
    }

    const combinedPct = existing.allocationPct + candidate.allocationPct;
    const isEquipmentDoubleBook = resource.kind === 'Equipment';
    if (isEquipmentDoubleBook || combinedPct > 100) {
      const conflictProject = projectById.get(existing.projectId);
      const conflictName = conflictProject?.name ?? existing.projectId;
      return {
        hasConflict: true,
        severity: 'error',
        conflictingProjectName: conflictName,
        suggestedStartDate: addDaysIso(existing.endDate, 1),
        message: isEquipmentDoubleBook
          ? `${resource.name} is already deployed on ${conflictName} (${formatShortDate(
              existing.startDate
            )} – ${formatShortDate(existing.endDate)}). Double-booking plant is prevented.`
          : `${resource.name} is already allocated ${existing.allocationPct}% to ${conflictName} (${formatShortDate(
              existing.startDate
            )} – ${formatShortDate(existing.endDate)}). Adding ${
              candidate.allocationPct
            }% would reach ${combinedPct}% overallocation.`,
      };
    }
  }

  return {
    hasConflict: false,
    severity: 'none',
    message: 'Schedule window is clear with no allocation conflicts.',
  };
};

/**
 * Enrich central EnterpriseResource records with computed utilisation,
 * automatic overlap & maintenance conflict detection, availability gaps,
 * and downstream Ripple task impact.
 */
export const getAllEnrichedResources = (
  resources: EnterpriseResource[],
  projects: ConstructionProject[],
  organisationFilter?: OrganisationName | 'All Organisations'
): EnrichedResource[] => {
  const scoped =
    organisationFilter && organisationFilter !== 'All Organisations'
      ? resources.filter((r) => r.organisation === organisationFilter)
      : resources;

  const projectById = new Map(projects.map((p) => [p.id, p]));
  const allTasks = getAllEnrichedTasks(projects, 'All Organisations');
  const taskById = new Map(allTasks.map((t) => [t.id, t]));

  return scoped.map((resource) => {
    const sorted = [...resource.assignments].sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );

    let hasOverlapConflict = false;
    let hasMaintenanceConflict = false;
    let conflictSummary: string | undefined;

    const maintStart = resource.maintenanceDate;
    const maintEnd = resource.maintenanceEndDate ?? resource.maintenanceDate;

    const enrichedAssignments: EnrichedAssignment[] = sorted.map((asn) => {
      const project = projectById.get(asn.projectId);
      const projectName = project?.name ?? asn.projectId;
      const projectStatus = project?.status ?? 'On Track';

      // Detect overlap with any sibling assignment exceeding 100% capacity
      const overlappingSiblings = sorted.filter(
        (other) =>
          other.id !== asn.id &&
          datesOverlap(asn.startDate, asn.endDate, other.startDate, other.endDate)
      );
      const concurrentPct =
        asn.allocationPct +
        overlappingSiblings.reduce((sum, s) => sum + s.allocationPct, 0);

      const overlapClash =
        overlappingSiblings.length > 0 &&
        (resource.kind === 'Equipment' || concurrentPct > 100);

      const maintClash =
        resource.kind === 'Equipment' &&
        Boolean(maintStart) &&
        datesOverlap(asn.startDate, asn.endDate, maintStart!, maintEnd!);

      let conflictReason: string | undefined;
      if (overlapClash) {
        hasOverlapConflict = true;
        const otherNames = overlappingSiblings
          .map((o) => shortenProjectName(projectById.get(o.projectId)?.name ?? o.projectId))
          .join(', ');
        conflictReason = `Overlaps with ${otherNames} (${concurrentPct}% combined load)`;
        if (!conflictSummary) {
          conflictSummary = `Double-booked across ${shortenProjectName(projectName)} & ${otherNames} (${concurrentPct}%)`;
        }
      } else if (maintClash) {
        hasMaintenanceConflict = true;
        conflictReason = `Clashes with scheduled maintenance (${formatShortDate(
          maintStart!
        )} – ${formatShortDate(maintEnd!)})`;
        if (!conflictSummary) {
          conflictSummary = `Assigned during maintenance window (${formatShortDate(
            maintStart!
          )} – ${formatShortDate(maintEnd!)})`;
        }
      }

      const linkedTask = asn.linkedTaskId ? taskById.get(asn.linkedTaskId) : undefined;
      const downstreamCount = linkedTask
        ? Math.max(0, computeDownstreamRipple(linkedTask.id, allTasks).length - 1)
        : 0;

      return {
        ...asn,
        projectName,
        projectShortName: shortenProjectName(projectName),
        projectStatus,
        isConflict: overlapClash || maintClash,
        conflictReason,
        linkedTaskTitle: linkedTask?.title,
        linkedTaskCode: linkedTask?.code,
        downstreamCount,
      };
    });

    // Compute active utilisation on TODAY_ISO from actual overlapping assignments
    const activeToday = enrichedAssignments.filter(
      (a) => a.startDate <= TODAY_ISO && a.endDate >= TODAY_ISO
    );
    const activeUtilisationPct = activeToday.reduce(
      (sum, a) => sum + a.allocationPct,
      0
    );

    // Peak utilisation across scheduled assignment start dates
    let peakUtilisationPct = activeUtilisationPct;
    for (const a of enrichedAssignments) {
      const concurrentOnStart = enrichedAssignments
        .filter((b) => b.startDate <= a.startDate && b.endDate >= a.startDate)
        .reduce((sum, b) => sum + b.allocationPct, 0);
      if (concurrentOnStart > peakUtilisationPct) {
        peakUtilisationPct = concurrentOnStart;
      }
    }

    // Compute availability gaps between non-overlapping consecutive assignments
    const gaps: ResourceGapInterval[] = [];
    for (let i = 0; i < enrichedAssignments.length - 1; i += 1) {
      const current = enrichedAssignments[i];
      const next = enrichedAssignments[i + 1];
      const gapDays = parseIsoDayDiff(next.startDate, current.endDate) - 1;
      if (gapDays >= 3) {
        gaps.push({
          startDate: addDaysIso(current.endDate, 1),
          endDate: addDaysIso(next.startDate, -1),
          days: gapDays,
        });
      }
    }

    // Determine computed availability status
    let availabilityStatus: ComputedResourceAvailability;
    if (resource.availabilityOverride === 'Maintenance') {
      availabilityStatus = 'Maintenance';
    } else if (resource.availabilityOverride === 'On Leave') {
      availabilityStatus = 'On Leave';
    } else if (hasOverlapConflict || activeUtilisationPct > 100) {
      availabilityStatus = 'Overallocated';
    } else if (
      resource.kind === 'Equipment' &&
      maintStart &&
      TODAY_ISO >= maintStart &&
      TODAY_ISO <= maintEnd!
    ) {
      availabilityStatus = 'Maintenance';
    } else if (activeToday.length > 0 && resource.availabilityOverride !== 'Available') {
      availabilityStatus = 'Assigned';
    } else {
      availabilityStatus = 'Available';
    }

    // Primary project (active today first, else next upcoming)
    const primaryAsn = activeToday[0] ?? enrichedAssignments[0];

    // Affected tasks & Ripple exposure if this resource becomes unavailable
    const affectedTaskMap = new Map<string, EnrichedTask>();
    for (const asn of enrichedAssignments) {
      if (asn.linkedTaskId) {
        const linked = taskById.get(asn.linkedTaskId);
        if (linked) affectedTaskMap.set(linked.id, linked);
      }
    }
    if (resource.kind === 'People') {
      for (const task of allTasks) {
        if (task.assignee === resource.name && task.group !== 'Done') {
          affectedTaskMap.set(task.id, task);
        }
      }
    }
    const affectedTasks = Array.from(affectedTaskMap.values());
    const downstreamSet = new Set<string>();
    for (const task of affectedTasks) {
      const chain = computeDownstreamRipple(task.id, allTasks).slice(1);
      for (const node of chain) downstreamSet.add(node.task.id);
    }

    return {
      ...resource,
      enrichedAssignments,
      activeUtilisationPct,
      peakUtilisationPct,
      availabilityStatus,
      hasOverlapConflict,
      hasMaintenanceConflict,
      conflictSummary,
      primaryProjectId: primaryAsn?.projectId,
      primaryProjectName: primaryAsn?.projectName,
      gaps,
      affectedTasks,
      downstreamRippleCount: downstreamSet.size,
    };
  });
};

export const computeResourceSummary = (
  resources: EnrichedResource[]
): ResourceSummaryMetrics => {
  const people = resources.filter((r) => r.kind === 'People');
  const equipment = resources.filter((r) => r.kind === 'Equipment');
  const contractors = resources.filter((r) => r.kind === 'Contractors');

  const totalPersonnel = people.reduce((sum, p) => sum + (p.crewSize ?? 1), 0);
  const contractorWorkforce = contractors.reduce(
    (sum, c) => sum + (c.workforceSize ?? 0),
    0
  );
  const activeEquipment = equipment
    .filter((e) => e.availabilityStatus !== 'Maintenance')
    .reduce((sum, e) => sum + (e.unitCount ?? 1), 0);

  const conflictCount = resources.filter(
    (r) => r.hasOverlapConflict || r.hasMaintenanceConflict
  ).length;

  const underutilisedCount = resources.filter(
    (r) =>
      r.availabilityStatus !== 'Maintenance' &&
      r.availabilityStatus !== 'On Leave' &&
      r.activeUtilisationPct < 50
  ).length;

  // Utilisation calculated strictly from actual active assignment capacity (capped at 100% per unit for average capacity utilisation)
  const activePool = resources.filter(
    (r) => r.availabilityStatus !== 'Maintenance' && r.availabilityStatus !== 'On Leave'
  );
  const avgUtilisationPct =
    activePool.length > 0
      ? Math.round(
          activePool.reduce(
            (sum, r) => sum + Math.min(100, r.activeUtilisationPct),
            0
          ) / activePool.length
        )
      : 0;

  return {
    totalPersonnel,
    trackedPeopleCount: people.length,
    activeEquipment,
    totalEquipmentEntries: equipment.length,
    contractorCount: contractors.length,
    contractorWorkforce,
    avgUtilisationPct,
    conflictCount,
    underutilisedCount,
  };
};

/**
 * Compute Ordyne Resource Intelligence alerts across the 4 core operational checks:
 * double-booked resources, equipment maintenance conflicts, underutilised workforce,
 * and project resource shortages.
 */
export const computeResourceIntelligence = (
  resources: EnrichedResource[],
  projects: ConstructionProject[],
  organisationFilter?: OrganisationName | 'All Organisations'
): ResourceIntelligenceAlert[] => {
  const alerts: ResourceIntelligenceAlert[] = [];

  // 1. Double-booked resources
  for (const res of resources) {
    if (res.hasOverlapConflict) {
      const firstConflictAsn = res.enrichedAssignments.find((a) => a.isConflict);
      alerts.push({
        id: `intel-overlap-${res.id}`,
        category: 'double-booked',
        severity: 'critical',
        title: `${res.name} double-booked (${res.peakUtilisationPct}%)`,
        detail:
          res.conflictSummary ??
          'Overlapping project assignments detected in the active schedule.',
        resourceId: res.id,
        resourceName: res.name,
        projectId: firstConflictAsn?.projectId,
        projectName: firstConflictAsn?.projectName,
        linkedTaskId: firstConflictAsn?.linkedTaskId ?? res.affectedTasks[0]?.id,
      });
    }
  }

  // 2. Equipment maintenance conflicts
  for (const res of resources) {
    if (res.hasMaintenanceConflict) {
      const clashAsn = res.enrichedAssignments.find((a) => a.isConflict);
      alerts.push({
        id: `intel-maint-${res.id}`,
        category: 'maintenance-conflict',
        severity: 'critical',
        title: `${res.name} maintenance clash`,
        detail:
          res.conflictSummary ??
          `Scheduled maintenance overlaps active deployment on ${
            clashAsn?.projectName ?? 'site'
          }.`,
        resourceId: res.id,
        resourceName: res.name,
        projectId: clashAsn?.projectId,
        projectName: clashAsn?.projectName,
        linkedTaskId: clashAsn?.linkedTaskId,
      });
    }
  }

  // 3. Underutilised workforce & available standby capacity
  const underutilised = resources.filter(
    (r) =>
      r.kind === 'People' &&
      r.availabilityStatus !== 'On Leave' &&
      r.activeUtilisationPct < 50
  );
  for (const res of underutilised.slice(0, 2)) {
    alerts.push({
      id: `intel-under-${res.id}`,
      category: 'underutilised',
      severity: 'info',
      title: `${res.name} at ${res.activeUtilisationPct}% active load`,
      detail:
        res.activeUtilisationPct === 0
          ? `${res.role ?? 'Engineer'} is currently unassigned and available for immediate site reallocation.`
          : `${res.role ?? 'Engineer'} has ${
              100 - res.activeUtilisationPct
            }% spare capacity available to support at-risk sites.`,
      resourceId: res.id,
      resourceName: res.name,
      projectId: res.primaryProjectId,
      projectName: res.primaryProjectName,
    });
  }

  // 4. Project resource shortages (At Risk / Attention projects with low assigned count or conflicted resource)
  const scopedProjects =
    organisationFilter && organisationFilter !== 'All Organisations'
      ? projects.filter((p) => p.organisation === organisationFilter)
      : projects;

  const activeProjects = scopedProjects.filter((p) => p.status !== 'Completed');
  for (const proj of activeProjects) {
    const assignedToProject = resources.filter((r) =>
      r.enrichedAssignments.some(
        (a) => a.projectId === proj.id && a.endDate >= TODAY_ISO
      )
    );
    const hasConflictedResource = assignedToProject.some(
      (r) => r.hasOverlapConflict || r.hasMaintenanceConflict
    );
    const lowStaffing =
      (proj.status === 'At Risk' || proj.status === 'Attention') &&
      assignedToProject.length <= 2;

    if (hasConflictedResource || lowStaffing) {
      const keyResource =
        assignedToProject.find((r) => r.hasOverlapConflict || r.hasMaintenanceConflict) ??
        assignedToProject[0];
      alerts.push({
        id: `intel-shortage-${proj.id}`,
        category: 'project-shortage',
        severity: proj.status === 'At Risk' ? 'warning' : 'info',
        title: `${shortenProjectName(proj.name)} resource exposure`,
        detail: hasConflictedResource
          ? `Key allocation (${keyResource?.name}) is contested across sites while milestone "${proj.nextMilestone}" is active.`
          : `Only ${assignedToProject.length} active resource group(s) allocated to this ${proj.status.toLowerCase()} project.`,
        resourceId: keyResource?.id,
        resourceName: keyResource?.name,
        projectId: proj.id,
        projectName: proj.name,
        linkedTaskId: proj.tasks.find((t) => t.group === 'Blocked')?.id ?? proj.tasks[0]?.id,
      });
    }
  }

  return alerts.slice(0, 6);
};

