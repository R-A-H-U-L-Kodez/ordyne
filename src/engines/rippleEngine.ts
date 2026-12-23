import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  OrganisationName,
  formatInrAmount,
} from '../data/operationsData';
import {
  TODAY_ISO,
  addDaysIso,
  formatShortDate,
  getAllEnrichedResources,
  parseIsoDayDiff,
} from './operationsEngine';

export type RippleRecordType =
  | 'Procurement'
  | 'Purchase Approval'
  | 'Task'
  | 'Resource'
  | 'Inspection'
  | 'Milestone';

export const RIPPLE_RECORD_TYPES: RippleRecordType[] = [
  'Procurement',
  'Purchase Approval',
  'Task',
  'Resource',
  'Inspection',
  'Milestone',
];

export type RippleEdgeKind = 'blocking' | 'conditional' | 'completed';

export type RippleNodeStatus =
  | 'Blocked'
  | 'At Risk'
  | 'Pending'
  | 'Conflict'
  | 'In Progress'
  | 'Scheduled'
  | 'Completed';

export type RippleImpactSeverity =
  | 'source'
  | 'confirmed-blocker'
  | 'potential-risk'
  | 'absorbed'
  | 'completed'
  | 'neutral';

export interface RippleGraphNodeData {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  recordType: RippleRecordType;
  projectId: string;
  projectName: string;
  status: RippleNodeStatus;
  owner: string;
  plannedDate: string; // YYYY-MM-DD
  forecastDate: string; // YYYY-MM-DD
  delayDays: number;
  floatDays: number;
  impactSeverity: RippleImpactSeverity;
  depth: number; // 0 = source, 1 = direct, >=2 = indirect, -1 = upstream / independent
  isSource: boolean;
  isCriticalPath: boolean;
  isBlockerConfirmed: boolean;
  delaySummary: string;
  description: string;
  metaLine?: string;
  linkedTaskId?: string;
  linkedApprovalId?: string;
  linkedResourceId?: string;
  linkedMilestoneId?: string;
  column: number; // Left-to-right stage index (0..3)
  lane: number; // Vertical lane index within column
}

export interface RippleGraphEdgeData {
  id: string;
  source: string;
  target: string;
  dependencyType: RippleEdgeKind;
  label: string;
  isActivePropagation: boolean;
  isCriticalPath: boolean;
  propagatedDelayDays: number;
}

export interface RippleDisruptionEvent {
  id: string;
  title: string;
  shortLabel: string;
  projectId: string;
  projectName: string;
  organisation: OrganisationName;
  sourceNodeId: string;
  sourceRecordType: RippleRecordType;
  categoryLabel: string;
  severity: 'critical' | 'warning';
  summary: string;
  liveDelayDays: number;
  isResolved: boolean;
  linkedTaskId?: string;
  linkedApprovalId?: string;
  linkedResourceId?: string;
}

export interface RippleImpactMetrics {
  directlyAffectedTasks: number;
  directlyAffectedAll: number;
  indirectlyAffectedActivities: number;
  confirmedBlockersCount: number;
  potentialRisksCount: number;
  floatAbsorbedCount: number;
  milestoneMovementDays: number;
  maxScheduleImpactDays: number;
  criticalPathLength: number;
  affectedMilestoneName: string;
  affectedMilestonePlannedDate: string;
  affectedMilestoneForecastDate: string;
}

export interface RippleAnalysisResult {
  disruption: RippleDisruptionEvent;
  project: ConstructionProject;
  nodes: RippleGraphNodeData[];
  edges: RippleGraphEdgeData[];
  metrics: RippleImpactMetrics;
  criticalPathNodeIds: string[];
  confirmedBlockers: RippleGraphNodeData[];
  potentialRisks: RippleGraphNodeData[];
  relevantApprovalBlockers: RippleGraphNodeData[];
  relevantResourceBlockers: RippleGraphNodeData[];
}

export interface RippleSimulationOverrides {
  sourceDelayDays?: number;
  additionalFloatDays?: number;
  clearApprovalBlocker?: boolean;
  resolveResourceConflict?: boolean;
}

interface RawNodeBlueprint {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  recordType: RippleRecordType;
  status: RippleNodeStatus;
  owner: string;
  plannedDate: string;
  floatDays: number;
  description: string;
  metaLine?: string;
  linkedTaskId?: string;
  linkedApprovalId?: string;
  linkedResourceId?: string;
  linkedMilestoneId?: string;
  column: number;
  lane: number;
  intrinsicDelayDays?: number;
}

interface RawEdgeBlueprint {
  id: string;
  source: string;
  target: string;
  dependencyType: RippleEdgeKind;
  label: string;
}

const mapTaskStatusToRipple = (
  group: string,
  overdue?: boolean
): RippleNodeStatus => {
  if (group === 'Done') return 'Completed';
  if (group === 'Blocked') return 'Blocked';
  if (overdue) return 'At Risk';
  if (group === 'In Progress') return 'In Progress';
  return 'Scheduled';
};

const mapApprovalStatusToRipple = (status: OperationalApproval['status']): RippleNodeStatus => {
  if (status === 'Approved') return 'Completed';
  if (status === 'Rejected') return 'Blocked';
  return 'Pending';
};

const computeTaskLiveDelay = (
  task: { group: string; dueDate: string; blockerReason?: string } | undefined,
  fallbackDays: number
): number => {
  if (!task) return fallbackDays;
  if (task.group === 'Done') return 0;
  const diff = parseIsoDayDiff(task.dueDate, TODAY_ISO);
  if (diff < 0) return Math.abs(diff);
  if (task.group === 'Blocked') return Math.max(2, fallbackDays);
  return 0;
};

/**
 * Build the structured catalog of live operational disruption events backed by
 * actual projects, tasks, approvals, and resources in the central store.
 */
export const getRippleDisruptionEvents = (
  projects: ConstructionProject[],
  approvals: OperationalApproval[],
  resources: EnterpriseResource[],
  organisationFilter?: OrganisationName | 'All Organisations'
): RippleDisruptionEvent[] => {
  const scopedProjects =
    organisationFilter && organisationFilter !== 'All Organisations'
      ? projects.filter((p) => p.organisation === organisationFilter)
      : projects;

  const projectById = new Map(scopedProjects.map((p) => [p.id, p]));
  const approvalById = new Map(approvals.map((a) => [a.id, a]));
  const enrichedResources = getAllEnrichedResources(resources, projects, 'All Organisations');
  const resourceById = new Map(enrichedResources.map((r) => [r.id, r]));

  const events: RippleDisruptionEvent[] = [];

  // 1. Signature Demo Scenario: Key component shipment delayed by 3 days (APX-201)
  const apx201 = projectById.get('APX-201');
  if (apx201) {
    const t1 = apx201.tasks.find((t) => t.id === 'APX-201-t1');
    const delay = computeTaskLiveDelay(t1, 3);
    events.push({
      id: 'disruption-cable-delay',
      title: delay > 0 ? `Key component shipment delayed by ${delay} days` : 'Key component shipment cleared (back on schedule)',
      shortLabel: 'Component shipment delayed',
      projectId: apx201.id,
      projectName: apx201.name,
      organisation: apx201.organisation,
      sourceNodeId: 'apx201-proc-cable',
      sourceRecordType: 'Procurement',
      categoryLabel: 'Supply delay',
      severity: delay > 0 ? 'critical' : 'warning',
      summary:
        'Core component batch from Apex Components is delayed in transit; backup order with Nova Supply Co. is awaiting finance approval.',
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-201-t1',
      linkedApprovalId: 'APR-401',
    });
  }

  // 2. Purchase approval pending (APX-204)
  const apx204 = projectById.get('APX-204');
  if (apx204) {
    const apr402 = approvalById.get('APR-402');
    const t1 = apx204.tasks.find((t) => t.id === 'APX-204-t1');
    const approvalPending = apr402 ? apr402.status !== 'Approved' : true;
    const delay = approvalPending ? Math.max(2, computeTaskLiveDelay(t1, 2)) : 0;
    events.push({
      id: 'disruption-hvac-approval',
      title: approvalPending
        ? 'Purchase approval pending — Automated sorting units'
        : 'Automated sorting units purchase approval cleared',
      shortLabel: 'Purchase approval pending',
      projectId: apx204.id,
      projectName: apx204.name,
      organisation: apx204.organisation,
      sourceNodeId: 'apx204-apr-hvac',
      sourceRecordType: 'Purchase Approval',
      categoryLabel: 'Pending approval',
      severity: delay > 0 ? 'critical' : 'warning',
      summary: `Purchase order sign-off (APR-402 · ${formatInrAmount(6420000)}) is holding up Kinetix Automation sorting units and Zone B conveyor delivery.`,
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-204-t1',
      linkedApprovalId: 'APR-402',
    });
  }

  // 3. Resource scheduling conflict (APX-211)
  const apx211 = projectById.get('APX-211');
  if (apx211) {
    const crane = resourceById.get('RES-E01');
    const t1 = apx211.tasks.find((t) => t.id === 'APX-211-t1');
    const hasConflict = crane ? crane.hasOverlapConflict : true;
    const delay = hasConflict ? Math.max(4, computeTaskLiveDelay(t1, 4)) : computeTaskLiveDelay(t1, 0);
    events.push({
      id: 'disruption-crane-conflict',
      title: hasConflict
        ? 'Shared specialist unit double-booked — Assembly Unit #02'
        : 'Automated Assembly Unit #02 scheduling conflict resolved',
      shortLabel: 'Shared unit double-booked',
      projectId: apx211.id,
      projectName: apx211.name,
      organisation: apx211.organisation,
      sourceNodeId: 'apx211-res-crane',
      sourceRecordType: 'Resource',
      categoryLabel: 'Resource conflict',
      severity: delay > 0 ? 'critical' : 'warning',
      summary:
        'Automated Assembly Unit #02 is booked across two hubs at once (Zone 3 Upgrade and Production Line A) while night-shift approval APR-403 is pending.',
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-211-t1',
      linkedApprovalId: 'APR-403',
      linkedResourceId: 'RES-E01',
    });
  }

  // 4. Equipment unavailable — Packaging Line Unit #02 maintenance clash (APX-207)
  const apx207 = projectById.get('APX-207');
  if (apx207) {
    const mixer = resourceById.get('RES-E02');
    const hasMaintClash = mixer
      ? mixer.hasMaintenanceConflict || mixer.availabilityStatus === 'Maintenance'
      : true;
    const delay = hasMaintClash ? 3 : 0;
    events.push({
      id: 'disruption-mixer-unavailable',
      title: hasMaintClash
        ? 'Critical equipment under maintenance — Packaging Unit #02'
        : 'Packaging Line Unit #02 back in service',
      shortLabel: 'Equipment maintenance clash',
      projectId: apx207.id,
      projectName: apx207.name,
      organisation: apx207.organisation,
      sourceNodeId: 'apx207-res-mixer',
      sourceRecordType: 'Resource',
      categoryLabel: 'Maintenance clash',
      severity: delay > 0 ? 'warning' : 'warning',
      summary:
        'Packaging Line Unit #02 is scheduled for a 3-day service window (10–12 Dec) right during the Plant B pilot production batch.',
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-207-t1',
      linkedApprovalId: 'APR-404',
      linkedResourceId: 'RES-E02',
    });
  }

  // 5. Compliance & quality sign-off delayed (APX-218)
  const apx218 = projectById.get('APX-218');
  if (apx218) {
    const apr405 = approvalById.get('APR-405');
    const t1 = apx218.tasks.find((t) => t.id === 'APX-218-t1');
    const pendingQa = apr405 ? apr405.status !== 'Approved' : true;
    const delay = pendingQa ? Math.max(2, computeTaskLiveDelay(t1, 2)) : 0;
    events.push({
      id: 'disruption-qa-signoff',
      title: pendingQa
        ? 'Compliance sign-off delayed — Backup Power Hub'
        : 'Backup Power Hub compliance sign-off cleared',
      shortLabel: 'Compliance sign-off delayed',
      projectId: apx218.id,
      projectName: apx218.name,
      organisation: apx218.organisation,
      sourceNodeId: 'apx218-apr-qa',
      sourceRecordType: 'Purchase Approval',
      categoryLabel: 'Compliance audit',
      severity: delay > 0 ? 'warning' : 'warning',
      summary:
        'Compliance sign-off APR-405 for backup power control units is holding up regulatory inspection and facility go-live.',
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-218-t1',
      linkedApprovalId: 'APR-405',
    });
  }

  // 6. Crestline Global scenario (VNG-305)
  const vng305 = projectById.get('VNG-305');
  if (vng305) {
    const apr411 = approvalById.get('APR-411');
    const pendingPo = apr411 ? apr411.status !== 'Approved' : true;
    const delay = pendingPo ? 3 : 0;
    events.push({
      id: 'disruption-vng-strand',
      title: pendingPo
        ? 'Vendor order approval delayed — Fleet Tracking Hardware'
        : 'Fleet tracking hardware order cleared',
      shortLabel: 'Hardware order delayed',
      projectId: vng305.id,
      projectName: vng305.name,
      organisation: vng305.organisation,
      sourceNodeId: 'vng305-apr-strand',
      sourceRecordType: 'Purchase Approval',
      categoryLabel: 'Order approval',
      severity: delay > 0 ? 'critical' : 'warning',
      summary: `Order approval for fleet telemetry hardware (APR-411 · ${formatInrAmount(8850000)}) is overdue while Mobile Diagnostics Unit #01 has a scheduled service overlap.`,
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'VNG-305-t1',
      linkedApprovalId: 'APR-411',
      linkedResourceId: 'RES-VE01',
    });
  }

  return events;
};

/**
 * Resolve which disruption event corresponds to a focused task or approval ID
 * when navigating into Ripple from Tasks, Approvals, or Resources.
 */
export const findDisruptionForFocus = (
  events: RippleDisruptionEvent[],
  focusedTaskId?: string | null,
  focusedApprovalId?: string | null
): RippleDisruptionEvent | null => {
  if (focusedApprovalId) {
    const byApr = events.find((e) => e.linkedApprovalId === focusedApprovalId);
    if (byApr) return byApr;
  }
  if (focusedTaskId) {
    const projectPrefix = focusedTaskId.split('-t')[0];
    const exact = events.find((e) => e.linkedTaskId === focusedTaskId);
    if (exact) return exact;
    const byProject = events.find((e) => e.projectId === projectPrefix);
    if (byProject) return byProject;
  }
  return events[0] ?? null;
};

/**
 * Construct structured left-to-right nodes and typed dependency edges for a
 * given disruption event from real live records in projects/approvals/resources.
 */
const buildGraphBlueprint = (
  disruption: RippleDisruptionEvent,
  project: ConstructionProject,
  approvals: OperationalApproval[],
  resources: EnterpriseResource[]
): { nodes: RawNodeBlueprint[]; edges: RawEdgeBlueprint[] } => {
  const approvalById = new Map(approvals.map((a) => [a.id, a]));
  const enrichedResources = getAllEnrichedResources(resources, [project], 'All Organisations');
  const resourceById = new Map(enrichedResources.map((r) => [r.id, r]));
  const taskById = new Map(project.tasks.map((t) => [t.id, t]));

  // 1. SIGNATURE DEMO SCENARIO: Product Launch — Production Line A (APX-201)
  if (disruption.id === 'disruption-cable-delay') {
    const t1 = taskById.get('APX-201-t1');
    const t2 = taskById.get('APX-201-t2');
    const t3 = taskById.get('APX-201-t3');
    const t4 = taskById.get('APX-201-t4');
    const apr401 = approvalById.get('APR-401');
    const resKarthik = resourceById.get('RES-P01');

    const aprStatus = apr401 ? mapApprovalStatusToRipple(apr401.status) : 'Pending';
    const resConflict = resKarthik?.hasOverlapConflict ?? true;

    return {
      nodes: [
        {
          id: 'apx201-proc-cable',
          code: t1?.code ?? 'APX-201-14',
          title: 'Key Component Shipment',
          subtitle: 'Apex Components Batch #44 · Core modules',
          recordType: 'Procurement',
          status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'Blocked',
          owner: t1?.assignee ?? 'Zeus Calder',
          plannedDate: t1?.dueDate ?? '2026-12-05',
          floatDays: 0,
          description:
            t1?.description ??
            'Deliver certified core components and quality paperwork to the North Hub intake dock.',
          metaLine: 'Order #084 · Supply delay (+3d)',
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx201-apr-kei',
          code: apr401?.code ?? 'APR-401',
          title: 'Backup Supplier Approval (Nova Supply)',
          subtitle: apr401 ? `${formatInrAmount(apr401.amountInr)} · Budget sign-off` : 'Budget sign-off',
          recordType: 'Purchase Approval',
          status: aprStatus,
          owner: apr401?.requestedBy ?? 'Marcus Vance',
          plannedDate: apr401?.dueDate ?? '2026-12-06',
          floatDays: 0,
          description:
            apr401?.description ??
            'Approval to switch the delayed component order to backup supplier Nova Supply Co. for express delivery.',
          metaLine: apr401 ? `${apr401.status} · ${formatInrAmount(apr401.amountInr)}` : 'Pending approval',
          linkedApprovalId: apr401?.id,
          linkedTaskId: t1?.id,
          column: 0,
          lane: 1,
          intrinsicDelayDays: aprStatus === 'Completed' ? 0 : 2,
        },
        {
          id: 'apx201-task-safety',
          code: t4?.code ?? 'APX-201-27',
          title: 'Weekly Operations & Safety Check',
          subtitle: 'Line A workplace safety verified',
          recordType: 'Task',
          status: 'Completed',
          owner: t4?.assignee ?? 'Ethan Cole',
          plannedDate: t4?.dueDate ?? '2026-12-03',
          floatDays: 0,
          description:
            t4?.description ?? 'Production Line A weekly equipment safety audit signed off with zero issues.',
          metaLine: 'Signed off · 0 issues',
          linkedTaskId: t4?.id,
          column: 0,
          lane: 2,
        },
        {
          id: 'apx201-task-elec',
          code: t2?.code ?? 'APX-201-19',
          title: 'Line A Final Assembly',
          subtitle: 'Core unit assembly & control integration',
          recordType: 'Task',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'At Risk',
          owner: t2?.assignee ?? 'Lucas Carter',
          plannedDate: t2?.dueDate ?? '2026-12-09',
          floatDays: 0,
          description:
            t2?.description ??
            'Complete final unit assembly on Production Line A and run initial system diagnostics.',
          metaLine: `${t2?.progressPct ?? 48}% complete · No buffer days`,
          linkedTaskId: t2?.id,
          column: 1,
          lane: 1,
        },
        {
          id: 'apx201-res-karthik',
          code: resKarthik?.code ?? 'PER-101',
          title: 'Gabriel Novak · Systems Integration Lead',
          subtitle: resConflict ? 'Double-booked Line A + Zone B (180%)' : 'Assigned to Line A',
          recordType: 'Resource',
          status: resConflict ? 'Conflict' : 'In Progress',
          owner: resKarthik?.name ?? 'Gabriel Novak',
          plannedDate: '2026-12-08',
          floatDays: 1,
          description:
            'Systems lead and 18-person integration team booked across both Production Line A and Distribution Center Zone B at the same time.',
          metaLine: resConflict ? '180% peak workload · Overlap risk' : 'Schedule clear',
          linkedResourceId: resKarthik?.id ?? 'RES-P01',
          linkedTaskId: t2?.id,
          column: 1,
          lane: 2,
          intrinsicDelayDays: resConflict ? 2 : 0,
        },
        {
          id: 'apx201-task-conduit',
          code: 'APX-201-21',
          title: 'Line A Workstation Staging',
          subtitle: 'Flexible prep work (5d buffer)',
          recordType: 'Task',
          status: 'In Progress',
          owner: 'Lucas Carter',
          plannedDate: '2026-12-13',
          floatDays: 5,
          description:
            'Pre-staging assembly workstations and tooling jigs ahead of time with 5 extra days of schedule buffer.',
          metaLine: '5d buffer absorbs up to 5d delay',
          linkedTaskId: t2?.id,
          column: 1,
          lane: 0,
        },
        {
          id: 'apx201-insp-floor6',
          code: t3?.code ?? 'APX-201-23',
          title: 'Quality & Readiness Sign-Off',
          subtitle: 'Compliance & QA release review',
          recordType: 'Inspection',
          status: t3 ? mapTaskStatusToRipple(t3.group, t3.overdue) : 'Scheduled',
          owner: t3?.assignee ?? 'Marcus Vance',
          plannedDate: t3?.dueDate ?? '2026-12-14',
          floatDays: 0,
          description:
            t3?.description ??
            'Joint quality assurance sign-off before clearing Line A output for commercial distribution.',
          metaLine: 'Required before launch · No buffer',
          linkedTaskId: t3?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx201-ms-handover',
          code: 'MS-APX201-05',
          title: 'Q1 Product Launch Milestone',
          subtitle: 'Full commercial rollout target',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-22',
          floatDays: 1,
          description:
            'Release initial Production Line A inventory into regional distribution channels (1 day buffer).',
          metaLine: 'Key launch milestone · 1d buffer',
          linkedMilestoneId: 'APX-201-m4',
          column: 3,
          lane: 1,
        },
      ],
      edges: [
        {
          id: 'e-cable-elec',
          source: 'apx201-proc-cable',
          target: 'apx201-task-elec',
          dependencyType: 'blocking',
          label: 'Components required',
        },
        {
          id: 'e-apr-elec',
          source: 'apx201-apr-kei',
          target: 'apx201-task-elec',
          dependencyType: aprStatus === 'Completed' ? 'completed' : 'conditional',
          label: aprStatus === 'Completed' ? 'Order approved' : 'Backup order needed',
        },
        {
          id: 'e-safety-elec',
          source: 'apx201-task-safety',
          target: 'apx201-task-elec',
          dependencyType: 'completed',
          label: 'Safety cleared',
        },
        {
          id: 'e-cable-conduit',
          source: 'apx201-proc-cable',
          target: 'apx201-task-conduit',
          dependencyType: 'conditional',
          label: 'Flexible · 5d buffer',
        },
        {
          id: 'e-elec-insp',
          source: 'apx201-task-elec',
          target: 'apx201-insp-floor6',
          dependencyType: 'blocking',
          label: 'Required QA check',
        },
        {
          id: 'e-res-insp',
          source: 'apx201-res-karthik',
          target: 'apx201-insp-floor6',
          dependencyType: 'conditional',
          label: 'Lead needed',
        },
        {
          id: 'e-conduit-ms',
          source: 'apx201-task-conduit',
          target: 'apx201-ms-handover',
          dependencyType: 'conditional',
          label: 'Station readiness',
        },
        {
          id: 'e-insp-ms',
          source: 'apx201-insp-floor6',
          target: 'apx201-ms-handover',
          dependencyType: 'blocking',
          label: 'Launch clearance',
        },
      ],
    };
  }

  // 2. Purchase approval pending — Automated Sorting Units (APX-204)
  if (disruption.id === 'disruption-hvac-approval') {
    const t1 = taskById.get('APX-204-t1');
    const t2 = taskById.get('APX-204-t2');
    const t3 = taskById.get('APX-204-t3');
    const t4 = taskById.get('APX-204-t4');
    const apr402 = approvalById.get('APR-402');
    const resHvac = resourceById.get('RES-C02');

    return {
      nodes: [
        {
          id: 'apx204-apr-hvac',
          code: apr402?.code ?? 'APR-402',
          title: 'Automated Sorting Units Order Approval',
          subtitle: apr402 ? `${formatInrAmount(apr402.amountInr)} · Budget hold` : 'Budget hold',
          recordType: 'Purchase Approval',
          status: apr402 ? mapApprovalStatusToRipple(apr402.status) : 'Pending',
          owner: apr402?.requestedBy ?? 'Claire Bennett',
          plannedDate: apr402?.dueDate ?? '2026-12-07',
          floatDays: 0,
          description:
            apr402?.description ?? 'Finance sign-off needed to release the Kinetix Automation sorting units and conveyor order.',
          metaLine: `${apr402?.status ?? 'Pending'} · Order #112`,
          linkedApprovalId: apr402?.id,
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx204-task-cube',
          code: t4?.code ?? 'APX-204-27',
          title: 'Loading Bay Capacity Certification',
          subtitle: 'Zone B docks passed load check',
          recordType: 'Inspection',
          status: 'Completed',
          owner: t4?.assignee ?? 'Lucas Carter',
          plannedDate: t4?.dueDate ?? '2026-12-02',
          floatDays: 0,
          description: t4?.description ?? 'Capacity audit confirmed Zone B loading docks are ready for automated sorters.',
          metaLine: 'Completed · Passed',
          linkedTaskId: t4?.id,
          column: 1,
          lane: 2,
        },
        {
          id: 'apx204-proc-bluestar',
          code: 'PO-APX204-112',
          title: 'Sorting System & Conveyor Delivery',
          subtitle: 'Kinetix Automation vendor dispatch slot',
          recordType: 'Procurement',
          status: apr402?.status === 'Approved' ? 'In Progress' : 'Blocked',
          owner: 'Claire Bennett',
          plannedDate: '2026-12-09',
          floatDays: 0,
          description: '2 high-speed sorting units plus main routing conveyors for Central Hub Zone B.',
          metaLine: 'Waiting for purchase approval',
          linkedTaskId: t1?.id,
          column: 1,
          lane: 1,
        },
        {
          id: 'apx204-res-syndicate',
          code: resHvac?.code ?? 'CTR-302',
          title: 'Kinetix Deployment Partner Crew',
          subtitle: '32 specialists · Standby risk',
          recordType: 'Resource',
          status: 'In Progress',
          owner: 'Claire Bennett',
          plannedDate: '2026-12-10',
          floatDays: 4,
          description: 'Deployment crew has 4 days of flexible prep work in secondary lanes before running out of tasks.',
          metaLine: '4d buffer · Can prep secondary lanes',
          linkedResourceId: resHvac?.id ?? 'RES-C02',
          column: 1,
          lane: 0,
        },
        {
          id: 'apx204-task-duct',
          code: t2?.code ?? 'APX-204-19',
          title: 'Zone B Conveyor Setup',
          subtitle: 'Inbound & outbound routing lines',
          recordType: 'Task',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'At Risk',
          owner: t2?.assignee ?? 'Zeus Calder',
          plannedDate: t2?.dueDate ?? '2026-12-11',
          floatDays: 0,
          description: t2?.description ?? 'Install main sorting units and high-speed conveyors across Zone B.',
          metaLine: `${t2?.progressPct ?? 52}% complete · Critical path`,
          linkedTaskId: t2?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx204-insp-ceiling',
          code: t3?.code ?? 'APX-204-23',
          title: 'Throughput Readiness Test',
          subtitle: 'Peak-volume routing & accuracy trial',
          recordType: 'Inspection',
          status: t3 ? mapTaskStatusToRipple(t3.group, t3.overdue) : 'Scheduled',
          owner: t3?.assignee ?? 'Sofia Alvarez',
          plannedDate: t3?.dueDate ?? '2026-12-16',
          floatDays: 0,
          description: t3?.description ?? 'Verify peak parcel routing throughput and scanner accuracy before launch.',
          metaLine: 'Required operational sign-off',
          linkedTaskId: t3?.id,
          column: 3,
          lane: 1,
        },
        {
          id: 'apx204-ms-mep',
          code: 'MS-APX204-04',
          title: 'Peak-Season Launch Milestone',
          subtitle: 'Central Hub expansion go-live gate',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-21',
          floatDays: 0,
          description: 'Open Zone B automated sorting capacity for peak regional fulfillment.',
          metaLine: 'Zero-buffer launch milestone',
          linkedMilestoneId: 'APX-204-m4',
          column: 4,
          lane: 1,
        },
      ],
      edges: [
        {
          id: 'e-hvac-1',
          source: 'apx204-apr-hvac',
          target: 'apx204-proc-bluestar',
          dependencyType: apr402?.status === 'Approved' ? 'completed' : 'blocking',
          label: 'Order approval gate',
        },
        {
          id: 'e-hvac-2',
          source: 'apx204-apr-hvac',
          target: 'apx204-res-syndicate',
          dependencyType: 'conditional',
          label: 'Crew standby · 4d buffer',
        },
        {
          id: 'e-hvac-3',
          source: 'apx204-task-cube',
          target: 'apx204-task-duct',
          dependencyType: 'completed',
          label: 'Docks certified',
        },
        {
          id: 'e-hvac-4',
          source: 'apx204-proc-bluestar',
          target: 'apx204-task-duct',
          dependencyType: 'blocking',
          label: 'Equipment needed',
        },
        {
          id: 'e-hvac-5',
          source: 'apx204-task-duct',
          target: 'apx204-insp-ceiling',
          dependencyType: 'blocking',
          label: 'Pre-launch trial',
        },
        {
          id: 'e-hvac-6',
          source: 'apx204-insp-ceiling',
          target: 'apx204-ms-mep',
          dependencyType: 'blocking',
          label: 'Go-live clearance',
        },
      ],
    };
  }

  // 3. Resource scheduling conflict — Automated Assembly Unit #02 (APX-211)
  if (disruption.id === 'disruption-crane-conflict') {
    const t1 = taskById.get('APX-211-t1');
    const t2 = taskById.get('APX-211-t2');
    const t3 = taskById.get('APX-211-t3');
    const t4 = taskById.get('APX-211-t4');
    const apr403 = approvalById.get('APR-403');
    const crane = resourceById.get('RES-E01');
    const boom = resourceById.get('RES-E04');

    return {
      nodes: [
        {
          id: 'apx211-res-crane',
          code: crane?.code ?? 'EQP-201',
          title: 'Automated Assembly Unit #02',
          subtitle: crane?.hasOverlapConflict ? 'Double-booked Zone 3 + Line A' : 'Dedicated to Zone 3',
          recordType: 'Resource',
          status: crane?.hasOverlapConflict ? 'Conflict' : 'In Progress',
          owner: 'Owen Gallagher',
          plannedDate: '2026-12-04',
          floatDays: 0,
          description:
            'Shared specialist unit booked at the same time for Zone 3 warehouse upgrade and Production Line A integration.',
          metaLine: crane?.conflictSummary ?? '200% overlapping equipment demand',
          linkedResourceId: crane?.id ?? 'RES-E01',
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx211-apr-rigging',
          code: apr403?.code ?? 'APR-403',
          title: 'Night-Shift Automation Lead & Crew',
          subtitle: apr403 ? `${formatInrAmount(apr403.amountInr)} · Extra shift relief` : 'Extra shift request',
          recordType: 'Purchase Approval',
          status: apr403 ? mapApprovalStatusToRipple(apr403.status) : 'Pending',
          owner: apr403?.requestedBy ?? 'Owen Gallagher',
          plannedDate: apr403?.dueDate ?? '2026-12-05',
          floatDays: 0,
          description: apr403?.description ?? 'Bring on 6 setup specialists and a night-shift lead to clear the Zone 3 backlog.',
          metaLine: `${apr403?.status ?? 'Pending'} · +34 extra setups/wk`,
          linkedApprovalId: apr403?.id,
          column: 0,
          lane: 1,
        },
        {
          id: 'apx211-task-anchor',
          code: t4?.code ?? 'APX-211-27',
          title: 'Zone 2 Safety Interlock Check',
          subtitle: '12 bay safety sensors verified',
          recordType: 'Inspection',
          status: 'Completed',
          owner: t4?.assignee ?? 'Lucas Carter',
          plannedDate: t4?.dueDate ?? '2026-12-01',
          floatDays: 0,
          description: t4?.description ?? 'Safety interlock verification completed across all 12 Zone 2 automated bays.',
          metaLine: 'Completed · Passed',
          linkedTaskId: t4?.id,
          column: 0,
          lane: 2,
        },
        {
          id: 'apx211-task-rebar',
          code: t2?.code ?? 'APX-211-19',
          title: 'Zone 3 System Calibration',
          subtitle: 'Storage modules & positioning sensors',
          recordType: 'Task',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'At Risk',
          owner: t2?.assignee ?? 'Ethan Cole',
          plannedDate: t2?.dueDate ?? '2026-12-08',
          floatDays: 0,
          description: t2?.description ?? 'Mount automated storage modules and calibrate positioning sensors across Zone 3.',
          metaLine: `${t2?.progressPct ?? 42}% complete · Waiting on unit`,
          linkedTaskId: t2?.id,
          column: 1,
          lane: 1,
        },
        {
          id: 'apx211-res-boom',
          code: boom?.code ?? 'EQP-204',
          title: 'High-Speed Sorting Unit #01',
          subtitle: 'Standby sorting unit (5d buffer)',
          recordType: 'Resource',
          status: 'Scheduled',
          owner: 'Shared Asset Pool',
          plannedDate: '2026-12-12',
          floatDays: 5,
          description: 'Sorting unit reserved for Zone 3 stress testing with a flexible 5-day rescheduling window.',
          metaLine: '5d equipment buffer',
          linkedResourceId: boom?.id ?? 'RES-E04',
          column: 1,
          lane: 0,
        },
        {
          id: 'apx211-insp-pour',
          code: t3?.code ?? 'APX-211-23',
          title: 'Full-Load Stress Test & QA',
          subtitle: 'End-to-end fulfillment load trial',
          recordType: 'Inspection',
          status: t3 ? mapTaskStatusToRipple(t3.group, t3.overdue) : 'Scheduled',
          owner: t3?.assignee ?? 'Zeus Calder',
          plannedDate: t3?.dueDate ?? '2026-12-13',
          floatDays: 1,
          description: t3?.description ?? 'Run full-load stress tests and safety checks across Zone 3 bays.',
          metaLine: 'Test batch + quality sign-off · 1d buffer',
          linkedTaskId: t3?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx211-ms-core',
          code: 'MS-APX211-04',
          title: 'Zone 3 Go-Live Milestone',
          subtitle: 'Automated warehouse expansion launch',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-18',
          floatDays: 0,
          description: 'Bring Zone 3 automated fulfillment capacity online for East Region orders.',
          metaLine: 'Zero-buffer launch milestone',
          linkedMilestoneId: 'APX-211-m4',
          column: 3,
          lane: 1,
        },
      ],
      edges: [
        {
          id: 'e-crane-1',
          source: 'apx211-res-crane',
          target: 'apx211-task-rebar',
          dependencyType: 'blocking',
          label: 'Unit capacity needed',
        },
        {
          id: 'e-crane-2',
          source: 'apx211-apr-rigging',
          target: 'apx211-task-rebar',
          dependencyType: apr403?.status === 'Approved' ? 'completed' : 'conditional',
          label: 'Night-shift relief',
        },
        {
          id: 'e-crane-3',
          source: 'apx211-task-anchor',
          target: 'apx211-task-rebar',
          dependencyType: 'completed',
          label: 'Sensors verified',
        },
        {
          id: 'e-crane-4',
          source: 'apx211-res-crane',
          target: 'apx211-res-boom',
          dependencyType: 'conditional',
          label: 'Test window · 5d buffer',
        },
        {
          id: 'e-crane-5',
          source: 'apx211-task-rebar',
          target: 'apx211-insp-pour',
          dependencyType: 'blocking',
          label: 'Calibration locked',
        },
        {
          id: 'e-crane-6',
          source: 'apx211-insp-pour',
          target: 'apx211-ms-core',
          dependencyType: 'blocking',
          label: 'Go-live gate',
        },
      ],
    };
  }

  // 4. Equipment unavailable — Packaging Line Unit #02 (APX-207)
  if (disruption.id === 'disruption-mixer-unavailable') {
    const t1 = taskById.get('APX-207-t1');
    const t2 = taskById.get('APX-207-t2');
    const apr404 = approvalById.get('APR-404');
    const mixer = resourceById.get('RES-E02');

    return {
      nodes: [
        {
          id: 'apx207-res-mixer',
          code: mixer?.code ?? 'EQP-202',
          title: 'Packaging Line Unit #02 Maintenance',
          subtitle: 'Scheduled service · 10–12 Dec',
          recordType: 'Resource',
          status: mixer?.hasMaintenanceConflict ? 'Conflict' : 'In Progress',
          owner: 'Liam Mercer',
          plannedDate: '2026-12-10',
          floatDays: 0,
          description:
            'Mandatory 3-day preventive service and calibration overlapping the Plant B pilot packaging run.',
          metaLine: 'Service Due · 3d downtime',
          linkedResourceId: mixer?.id ?? 'RES-E02',
          column: 0,
          lane: 0,
        },
        {
          id: 'apx207-apr-m50',
          code: apr404?.code ?? 'APR-404',
          title: 'High-Durability Stock Upgrade Approval',
          subtitle: apr404 ? `${formatInrAmount(apr404.amountInr)} · Material upgrade` : 'Budget update',
          recordType: 'Purchase Approval',
          status: apr404 ? mapApprovalStatusToRipple(apr404.status) : 'Pending',
          owner: apr404?.requestedBy ?? 'Liam Mercer',
          plannedDate: apr404?.dueDate ?? '2026-12-10',
          floatDays: 1,
          description: apr404?.description ?? 'Upgrade Plant B pilot stock to moisture-resistant recyclable packaging.',
          metaLine: `${apr404?.status ?? 'Pending'} · Change Order #008`,
          linkedApprovalId: apr404?.id,
          column: 0,
          lane: 1,
        },
        {
          id: 'apx207-task-pour',
          code: t1?.code ?? 'APX-207-14',
          title: 'Pilot Production Batch',
          subtitle: 'Plant B packaging line trial run',
          recordType: 'Task',
          status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'At Risk',
          owner: t1?.assignee ?? 'Liam Mercer',
          plannedDate: t1?.dueDate ?? '2026-12-11',
          floatDays: 0,
          description: t1?.description ?? 'Execute Plant B pilot packaging run ahead of quality certification.',
          metaLine: 'Depends on Packaging Unit #02',
          linkedTaskId: t1?.id,
          column: 1,
          lane: 0,
        },
        {
          id: 'apx207-insp-ndt',
          code: t2?.code ?? 'APX-207-19',
          title: 'Output & Quality Audit',
          subtitle: 'Independent seal & durability check',
          recordType: 'Inspection',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'In Progress',
          owner: t2?.assignee ?? 'Zeus Calder',
          plannedDate: t2?.dueDate ?? '2026-12-14',
          floatDays: 1,
          description: t2?.description ?? 'Independent quality audit confirming output speed and transit durability.',
          metaLine: '1d review buffer',
          linkedTaskId: t2?.id,
          column: 2,
          lane: 0,
        },
        {
          id: 'apx207-ms-podium',
          code: 'MS-APX207-04',
          title: 'Full Production Handover',
          subtitle: 'Plant B modernized line launch',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-20',
          floatDays: 2,
          description: 'Hand over modernized packaging line to full daily plant production (2 days buffer).',
          metaLine: '2d schedule buffer',
          linkedMilestoneId: 'APX-207-m4',
          column: 3,
          lane: 0,
        },
      ],
      edges: [
        {
          id: 'e-mix-1',
          source: 'apx207-res-mixer',
          target: 'apx207-task-pour',
          dependencyType: 'blocking',
          label: 'Equipment required',
        },
        {
          id: 'e-mix-2',
          source: 'apx207-apr-m50',
          target: 'apx207-task-pour',
          dependencyType: apr404?.status === 'Approved' ? 'completed' : 'conditional',
          label: 'Material sign-off',
        },
        {
          id: 'e-mix-3',
          source: 'apx207-task-pour',
          target: 'apx207-insp-ndt',
          dependencyType: 'blocking',
          label: 'Post-run audit',
        },
        {
          id: 'e-mix-4',
          source: 'apx207-insp-ndt',
          target: 'apx207-ms-podium',
          dependencyType: 'conditional',
          label: '2d milestone buffer',
        },
      ],
    };
  }

  // 5. Compliance & quality sign-off delayed (APX-218)
  if (disruption.id === 'disruption-qa-signoff') {
    const t1 = taskById.get('APX-218-t1');
    const t2 = taskById.get('APX-218-t2');
    const t3 = taskById.get('APX-218-t3');
    const apr405 = approvalById.get('APR-405');

    return {
      nodes: [
        {
          id: 'apx218-apr-qa',
          code: apr405?.code ?? 'APR-405',
          title: 'Backup Systems Compliance Sign-Off',
          subtitle: 'Factory audit & failover load report',
          recordType: 'Purchase Approval',
          status: apr405 ? mapApprovalStatusToRipple(apr405.status) : 'Pending',
          owner: apr405?.requestedBy ?? 'Hannah Lin',
          plannedDate: apr405?.dueDate ?? '2026-12-07',
          floatDays: 0,
          description: apr405?.description ?? 'Compliance approval on factory audit reports for GridCore backup power units.',
          metaLine: `${apr405?.status ?? 'Pending'} · Audit Report #031`,
          linkedApprovalId: apr405?.id,
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx218-proc-gis',
          code: t1?.code ?? 'APX-218-14',
          title: 'Control Panel Handover',
          subtitle: 'Backup units #1–#6 dispatch & setup',
          recordType: 'Procurement',
          status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'Blocked',
          owner: t1?.assignee ?? 'Marcus Vance',
          plannedDate: t1?.dueDate ?? '2026-12-08',
          floatDays: 0,
          description: t1?.description ?? 'Release backup power control units to South Hub once compliance sign-off clears.',
          metaLine: 'On hold pending compliance sign-off',
          linkedTaskId: t1?.id,
          column: 1,
          lane: 0,
        },
        {
          id: 'apx218-insp-ndt',
          code: t2?.code ?? 'APX-218-19',
          title: 'Regulatory Readiness Check',
          subtitle: 'External compliance & failover load audit',
          recordType: 'Inspection',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'In Progress',
          owner: t2?.assignee ?? 'Zeus Calder',
          plannedDate: t2?.dueDate ?? '2026-12-11',
          floatDays: 0,
          description: t2?.description ?? 'Verify automatic failover switching and full-load backup stability with external auditors.',
          metaLine: 'Required regulatory sign-off',
          linkedTaskId: t2?.id,
          column: 2,
          lane: 0,
        },
        {
          id: 'apx218-task-boq',
          code: t3?.code ?? 'APX-218-23',
          title: 'Operations Cost Plan Update',
          subtitle: 'Budget & spare-parts check (4d buffer)',
          recordType: 'Task',
          status: 'Scheduled',
          owner: t3?.assignee ?? 'Sofia Alvarez',
          plannedDate: t3?.dueDate ?? '2026-12-16',
          floatDays: 4,
          description: t3?.description ?? 'Reconcile spare-parts and operations budget allocations with 4 days of buffer.',
          metaLine: '4d buffer absorbs up to 4d delay',
          linkedTaskId: t3?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx218-ms-sub',
          code: 'MS-APX218-04',
          title: 'Facility Go-Live Milestone',
          subtitle: 'South Hub backup operations activation',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-19',
          floatDays: 0,
          description: 'Activate live failover protection for South Hub enterprise operations.',
          metaLine: 'Zero-buffer activation milestone',
          linkedMilestoneId: 'APX-218-m4',
          column: 3,
          lane: 0,
        },
      ],
      edges: [
        {
          id: 'e-qa-1',
          source: 'apx218-apr-qa',
          target: 'apx218-proc-gis',
          dependencyType: apr405?.status === 'Approved' ? 'completed' : 'blocking',
          label: 'Compliance clearance',
        },
        {
          id: 'e-qa-2',
          source: 'apx218-proc-gis',
          target: 'apx218-insp-ndt',
          dependencyType: 'blocking',
          label: 'System handover',
        },
        {
          id: 'e-qa-3',
          source: 'apx218-proc-gis',
          target: 'apx218-task-boq',
          dependencyType: 'conditional',
          label: 'Cost check · 4d buffer',
        },
        {
          id: 'e-qa-4',
          source: 'apx218-insp-ndt',
          target: 'apx218-ms-sub',
          dependencyType: 'blocking',
          label: 'Regulatory release',
        },
      ],
    };
  }

  // 6. Crestline Global — Cross-Region Fulfillment Network Rollout (VNG-305)
  const t1 = taskById.get('VNG-305-t1');
  const t2 = taskById.get('VNG-305-t2');
  const apr411 = approvalById.get('APR-411');
  const crane = resourceById.get('RES-VE01');

  return {
    nodes: [
      {
        id: 'vng305-apr-strand',
        code: apr411?.code ?? 'APR-411',
        title: 'Fleet Tracking Hardware Order Approval',
        subtitle: apr411 ? `${formatInrAmount(apr411.amountInr)} · Telemetry suite` : 'Order approval',
        recordType: 'Purchase Approval',
        status: apr411 ? mapApprovalStatusToRipple(apr411.status) : 'Pending',
        owner: apr411?.requestedBy ?? 'Maya Sterling',
        plannedDate: apr411?.dueDate ?? '2026-12-07',
        floatDays: 0,
        description: apr411?.description ?? 'Order approval for 280 smart fleet telemetry modules and regional gateway kits.',
        metaLine: `${apr411?.status ?? 'Pending'} · Order #047`,
        linkedApprovalId: apr411?.id,
        linkedTaskId: t1?.id,
        column: 0,
        lane: 0,
      },
      {
        id: 'vng305-res-crane',
        code: crane?.code ?? 'EQP-401',
        title: 'Mobile Diagnostics Unit #01',
        subtitle: 'Scheduled service · 11–13 Dec',
        recordType: 'Resource',
        status: crane?.hasMaintenanceConflict ? 'Conflict' : 'In Progress',
        owner: 'Maya Sterling',
        plannedDate: '2026-12-11',
        floatDays: 1,
        description: 'Field diagnostics rig required for regional network calibration has a scheduled service overlap.',
        metaLine: 'Scheduled maintenance overlap',
        linkedResourceId: crane?.id ?? 'RES-VE01',
        column: 1,
        lane: 1,
      },
      {
        id: 'vng305-proc-strand',
        code: t1?.code ?? 'VNG-305-14',
        title: 'Telemetry Hardware Delivery',
        subtitle: 'Firmware QA & regional hub delivery',
        recordType: 'Procurement',
        status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'Blocked',
        owner: t1?.assignee ?? 'Maya Sterling',
        plannedDate: t1?.dueDate ?? '2026-12-09',
        floatDays: 0,
        description: t1?.description ?? 'Deliver validated telemetry modules and gateways to Metro District hubs.',
        metaLine: 'Waiting for order approval',
        linkedTaskId: t1?.id,
        column: 1,
        lane: 0,
      },
      {
        id: 'vng305-insp-stress',
        code: t2?.code ?? 'VNG-305-19',
        title: 'Network Integration Audit',
        subtitle: 'Live fleet telemetry & sync verification',
        recordType: 'Inspection',
        status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'In Progress',
        owner: t2?.assignee ?? 'Lucas Carter',
        plannedDate: t2?.dueDate ?? '2026-12-13',
        floatDays: 0,
        description: t2?.description ?? 'Verify real-time fleet tracking accuracy and gateway failover before rollout.',
        metaLine: 'Required pre-launch check',
        linkedTaskId: t2?.id,
        column: 2,
        lane: 0,
      },
      {
        id: 'vng305-ms-gantry',
        code: 'MS-VNG305-04',
        title: 'Regional Network Launch',
        subtitle: 'Cross-region fulfillment go-live',
        recordType: 'Milestone',
        status: 'Scheduled',
        owner: project.manager,
        plannedDate: '2026-12-20',
        floatDays: 0,
        description: 'Go live with real-time fleet telemetry across the Metro District fulfillment network.',
        metaLine: 'Zero-buffer launch milestone',
        linkedMilestoneId: 'VNG-305-m4',
        column: 3,
        lane: 0,
      },
    ],
    edges: [
      {
        id: 'e-vng-1',
        source: 'vng305-apr-strand',
        target: 'vng305-proc-strand',
        dependencyType: apr411?.status === 'Approved' ? 'completed' : 'blocking',
        label: 'Order approval gate',
      },
      {
        id: 'e-vng-2',
        source: 'vng305-proc-strand',
        target: 'vng305-insp-stress',
        dependencyType: 'blocking',
        label: 'Hardware setup',
      },
      {
        id: 'e-vng-3',
        source: 'vng305-res-crane',
        target: 'vng305-insp-stress',
        dependencyType: 'conditional',
        label: 'Diagnostics availability',
      },
      {
        id: 'e-vng-4',
        source: 'vng305-insp-stress',
        target: 'vng305-ms-gantry',
        dependencyType: 'blocking',
        label: 'Network clearance',
      },
    ],
  };
};

/**
 * Deterministic Ripple propagation engine:
 * Evaluates downstream propagation respecting dependency type (blocking,
 * conditional, completed) and node float buffers. Returns enriched graph nodes,
 * typed edges, critical path IDs, and strictly calculated impact metrics.
 */
export const evaluateRippleDisruption = (
  disruption: RippleDisruptionEvent,
  projects: ConstructionProject[],
  approvals: OperationalApproval[],
  resources: EnterpriseResource[],
  overrides?: RippleSimulationOverrides
): RippleAnalysisResult => {
  const project =
    projects.find((p) => p.id === disruption.projectId) ?? projects[0];
  const blueprint = buildGraphBlueprint(disruption, project, approvals, resources);

  const effectiveSourceDelay =
    overrides?.sourceDelayDays !== undefined
      ? Math.max(0, overrides.sourceDelayDays)
      : disruption.liveDelayDays;
  const extraFloat = overrides?.additionalFloatDays ?? 0;

  // Build mutable node map initialized to neutral/baseline
  const nodeMap = new Map<string, RippleGraphNodeData>();
  for (const raw of blueprint.nodes) {
    let adjustedStatus = raw.status;
    if (
      overrides?.clearApprovalBlocker &&
      raw.recordType === 'Purchase Approval' &&
      raw.status !== 'Completed'
    ) {
      adjustedStatus = 'Completed';
    }
    if (
      overrides?.resolveResourceConflict &&
      raw.recordType === 'Resource' &&
      raw.status === 'Conflict'
    ) {
      adjustedStatus = 'In Progress';
    }

    const totalFloat =
      raw.id === disruption.sourceNodeId
        ? 0
        : raw.floatDays + (raw.recordType === 'Task' || raw.recordType === 'Milestone' ? extraFloat : 0);

    const isCompleted = adjustedStatus === 'Completed';

    nodeMap.set(raw.id, {
      id: raw.id,
      code: raw.code,
      title: raw.title,
      subtitle: raw.subtitle,
      recordType: raw.recordType,
      projectId: project.id,
      projectName: project.name,
      status: adjustedStatus,
      owner: raw.owner,
      plannedDate: raw.plannedDate,
      forecastDate: raw.plannedDate,
      delayDays: 0,
      floatDays: totalFloat,
      impactSeverity: isCompleted ? 'completed' : 'neutral',
      depth: -1,
      isSource: raw.id === disruption.sourceNodeId,
      isCriticalPath: false,
      isBlockerConfirmed: false,
      delaySummary: isCompleted
        ? 'Completed'
        : totalFloat > 0
        ? `On schedule · ${totalFloat}d float`
        : 'On schedule',
      description: raw.description,
      metaLine: raw.metaLine,
      linkedTaskId: raw.linkedTaskId,
      linkedApprovalId: raw.linkedApprovalId,
      linkedResourceId: raw.linkedResourceId,
      linkedMilestoneId: raw.linkedMilestoneId,
      column: raw.column,
      lane: raw.lane,
    });
  }

  // Initialize source disruption node
  const sourceNode = nodeMap.get(disruption.sourceNodeId);
  if (sourceNode) {
    sourceNode.depth = 0;
    sourceNode.isSource = true;
    sourceNode.delayDays = effectiveSourceDelay;
    sourceNode.forecastDate = addDaysIso(sourceNode.plannedDate, effectiveSourceDelay);
    sourceNode.impactSeverity = effectiveSourceDelay > 0 ? 'source' : 'completed';
    sourceNode.isBlockerConfirmed = effectiveSourceDelay > 0;
    sourceNode.delaySummary =
      effectiveSourceDelay > 0
        ? `Source disruption · +${effectiveSourceDelay}d`
        : 'Disruption cleared · 0d impact';
  }

  // Build adjacency list & adjust edge dependency types if approval/resource mitigated in simulator
  const outgoing = new Map<string, RawEdgeBlueprint[]>();
  const resolvedEdges: RawEdgeBlueprint[] = blueprint.edges.map((edge) => {
    const src = nodeMap.get(edge.source);
    if (src && src.status === 'Completed' && edge.dependencyType !== 'completed') {
      return { ...edge, dependencyType: 'completed' };
    }
    return edge;
  });

  for (const edge of resolvedEdges) {
    const list = outgoing.get(edge.source) ?? [];
    list.push(edge);
    outgoing.set(edge.source, list);
  }

  // Track best predecessor on critical path for backtracking
  const bestParent = new Map<string, string>();
  const edgePropagationMap = new Map<
    string,
    { active: boolean; propagatedDelay: number }
  >();

  // Multi-pass relaxation (DAG topological propagation) from source node
  const queue: string[] = sourceNode ? [sourceNode.id] : [];
  let iterations = 0;
  while (queue.length > 0 && iterations < 120) {
    iterations += 1;
    const currentId = queue.shift()!;
    const current = nodeMap.get(currentId);
    if (!current || current.depth < 0) continue;

    const edgesFromCurrent = outgoing.get(currentId) ?? [];
    for (const edge of edgesFromCurrent) {
      const target = nodeMap.get(edge.target);
      if (!target) continue;

      if (edge.dependencyType === 'completed' || target.status === 'Completed') {
        edgePropagationMap.set(edge.id, { active: false, propagatedDelay: 0 });
        continue;
      }

      const incomingDelay = current.delayDays;
      const nextDepth = current.depth + 1;

      if (incomingDelay <= 0) {
        edgePropagationMap.set(edge.id, { active: false, propagatedDelay: 0 });
        continue;
      }

      const netDelay = Math.max(0, incomingDelay - target.floatDays);
      edgePropagationMap.set(edge.id, {
        active: true,
        propagatedDelay: netDelay,
      });

      const prevDepth = target.depth;
      const prevDelay = target.delayDays;

      if (prevDepth === -1 || nextDepth < prevDepth) {
        target.depth = nextDepth;
      }

      if (netDelay === 0) {
        // Float absorbed the delay — do not propagate further!
        if (target.impactSeverity === 'neutral') {
          target.impactSeverity = 'absorbed';
          target.delaySummary = `0d slip · Absorbed by ${target.floatDays}d float`;
        }
        continue;
      }

      const isConfirmed =
        edge.dependencyType === 'blocking' &&
        (current.isBlockerConfirmed || current.isSource);

      if (netDelay > prevDelay || (netDelay === prevDelay && isConfirmed && !target.isBlockerConfirmed)) {
        target.delayDays = netDelay;
        target.forecastDate = addDaysIso(target.plannedDate, netDelay);
        target.isBlockerConfirmed = isConfirmed;
        target.impactSeverity = isConfirmed ? 'confirmed-blocker' : 'potential-risk';
        if (isConfirmed) {
          if (target.recordType === 'Inspection') {
            target.status = 'Blocked';
            target.delaySummary = `Blocked · +${netDelay}d forecast`;
          } else if (target.recordType === 'Milestone') {
            target.status = 'At Risk';
            target.delaySummary = `Handover +${netDelay}d${target.floatDays > 0 ? ` (${target.floatDays}d buffer used)` : ''}`;
          } else {
            target.status = target.depth === 1 ? 'At Risk' : 'Blocked';
            target.delaySummary = `+${netDelay}d slip · Confirmed blocker`;
          }
        } else {
          target.status = 'At Risk';
          target.delaySummary = `+${netDelay}d potential risk`;
        }
        bestParent.set(target.id, current.id);
        queue.push(target.id);
      }
    }
  }

  // Flag secondary upstream/parallel approval or resource blockers clearly even when not downstream of source
  for (const node of nodeMap.values()) {
    if (node.depth === -1 && node.status !== 'Completed') {
      if (node.recordType === 'Purchase Approval' && (node.status === 'Pending' || node.status === 'Blocked')) {
        node.impactSeverity = 'potential-risk';
        node.delaySummary = `${node.status} approval gate`;
      } else if (node.recordType === 'Resource' && node.status === 'Conflict') {
        node.impactSeverity = 'potential-risk';
        node.delaySummary = 'Concurrent resource conflict';
      }
    }
  }

  // Identify critical path: highest delay path reaching the milestone (or deepest impacted node)
  const nodesArray = Array.from(nodeMap.values());
  const milestoneNodes = nodesArray.filter((n) => n.recordType === 'Milestone');
  const impactedNodes = nodesArray.filter(
    (n) =>
      n.depth >= 1 &&
      (n.impactSeverity === 'confirmed-blocker' ||
        n.impactSeverity === 'potential-risk')
  );

  let criticalTerminal: RippleGraphNodeData | undefined = milestoneNodes.find(
    (m) => m.delayDays > 0
  );
  if (!criticalTerminal && impactedNodes.length > 0) {
    criticalTerminal = [...impactedNodes].sort(
      (a, b) => b.depth - a.depth || b.delayDays - a.delayDays
    )[0];
  }

  const criticalPathSet = new Set<string>();
  const criticalPathNodeIds: string[] = [];
  if (criticalTerminal && effectiveSourceDelay > 0) {
    let cursor: string | undefined = criticalTerminal.id;
    let guard = 0;
    while (cursor && guard < 20) {
      guard += 1;
      criticalPathSet.add(cursor);
      criticalPathNodeIds.unshift(cursor);
      cursor = bestParent.get(cursor);
    }
  } else if (sourceNode && effectiveSourceDelay > 0) {
    criticalPathSet.add(sourceNode.id);
    criticalPathNodeIds.push(sourceNode.id);
  }

  for (const node of nodesArray) {
    node.isCriticalPath = criticalPathSet.has(node.id);
  }

  const edges: RippleGraphEdgeData[] = resolvedEdges.map((edge) => {
    const prop = edgePropagationMap.get(edge.id);
    const isCritical =
      criticalPathSet.has(edge.source) &&
      criticalPathSet.has(edge.target) &&
      bestParent.get(edge.target) === edge.source;
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      dependencyType: edge.dependencyType,
      label: edge.label,
      isActivePropagation: Boolean(prop?.active),
      isCriticalPath: isCritical,
      propagatedDelayDays: prop?.propagatedDelay ?? 0,
    };
  });

  // Strictly derived Impact Analysis Metrics
  const directlyAffectedAllNodes = impactedNodes.filter((n) => n.depth === 1);
  const directlyAffectedTasks = directlyAffectedAllNodes.filter(
    (n) => n.recordType === 'Task' || n.recordType === 'Procurement'
  ).length;
  const indirectlyAffectedActivities = impactedNodes.filter(
    (n) => n.depth >= 2
  ).length;

  const confirmedBlockers = nodesArray.filter(
    (n) => n.impactSeverity === 'confirmed-blocker'
  );
  const potentialRisks = nodesArray.filter(
    (n) => n.impactSeverity === 'potential-risk'
  );
  const floatAbsorbedCount = nodesArray.filter(
    (n) => n.impactSeverity === 'absorbed'
  ).length;

  const primaryMilestone = milestoneNodes[0];
  const milestoneMovementDays = primaryMilestone?.delayDays ?? 0;
  const maxScheduleImpactDays = Math.max(
    effectiveSourceDelay,
    ...impactedNodes.map((n) => n.delayDays),
    0
  );

  const relevantApprovalBlockers = nodesArray.filter(
    (n) =>
      n.recordType === 'Purchase Approval' &&
      (n.status === 'Pending' || n.status === 'Blocked')
  );
  const relevantResourceBlockers = nodesArray.filter(
    (n) =>
      n.recordType === 'Resource' &&
      (n.status === 'Conflict' || n.impactSeverity === 'confirmed-blocker' || n.impactSeverity === 'potential-risk')
  );

  return {
    disruption: {
      ...disruption,
      liveDelayDays: effectiveSourceDelay,
      isResolved: effectiveSourceDelay === 0,
    },
    project,
    nodes: nodesArray,
    edges,
    metrics: {
      directlyAffectedTasks: directlyAffectedTasks || directlyAffectedAllNodes.length,
      directlyAffectedAll: directlyAffectedAllNodes.length,
      indirectlyAffectedActivities,
      confirmedBlockersCount: confirmedBlockers.length,
      potentialRisksCount: potentialRisks.length,
      floatAbsorbedCount,
      milestoneMovementDays,
      maxScheduleImpactDays,
      criticalPathLength: criticalPathNodeIds.length,
      affectedMilestoneName: primaryMilestone?.title ?? project.nextMilestone,
      affectedMilestonePlannedDate: primaryMilestone
        ? formatShortDate(primaryMilestone.plannedDate)
        : project.expectedCompletion,
      affectedMilestoneForecastDate: primaryMilestone
        ? formatShortDate(primaryMilestone.forecastDate)
        : project.expectedCompletion,
    },
    criticalPathNodeIds,
    confirmedBlockers,
    potentialRisks,
    relevantApprovalBlockers,
    relevantResourceBlockers,
  };
};
