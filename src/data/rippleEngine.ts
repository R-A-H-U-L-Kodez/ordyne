import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  OrganisationName,
  formatInrAmount,
} from './operationsData';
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

  // 1. Signature Demo Scenario: Electrical cable delivery delayed by 3 days (APX-201)
  const apx201 = projectById.get('APX-201');
  if (apx201) {
    const t1 = apx201.tasks.find((t) => t.id === 'APX-201-t1');
    const delay = computeTaskLiveDelay(t1, 3);
    events.push({
      id: 'disruption-cable-delay',
      title: delay > 0 ? `Electrical cable delivery delayed by ${delay} days` : 'Electrical cable delivery cleared (back on schedule)',
      shortLabel: 'Cable delivery delayed',
      projectId: apx201.id,
      projectName: apx201.name,
      organisation: apx201.organisation,
      sourceNodeId: 'apx201-proc-cable',
      sourceRecordType: 'Procurement',
      categoryLabel: 'Material delay',
      severity: delay > 0 ? 'critical' : 'warning',
      summary:
        'Main power cable shipment from Polycab is delayed in transit; backup order with KEI Cables is awaiting approval.',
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
        ? 'Purchase approval pending — Tower B cooling units'
        : 'Cooling units purchase approval cleared',
      shortLabel: 'Purchase approval pending',
      projectId: apx204.id,
      projectName: apx204.name,
      organisation: apx204.organisation,
      sourceNodeId: 'apx204-apr-hvac',
      sourceRecordType: 'Purchase Approval',
      categoryLabel: 'Pending approval',
      severity: delay > 0 ? 'critical' : 'warning',
      summary:
        'Purchase order sign-off (APR-402 · ₹64.2 L) is holding up Blue Star cooling units and Floor 8 air-duct delivery.',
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
        ? 'Equipment double-booked — Main Tower Crane #02'
        : 'Main Tower Crane #02 scheduling conflict resolved',
      shortLabel: 'Equipment double-booked',
      projectId: apx211.id,
      projectName: apx211.name,
      organisation: apx211.organisation,
      sourceNodeId: 'apx211-res-crane',
      sourceRecordType: 'Resource',
      categoryLabel: 'Resource conflict',
      severity: delay > 0 ? 'critical' : 'warning',
      summary:
        'Main Tower Crane #02 is booked on two sites at the same time (Sector 3 Office Tower and Tower A) while night-shift approval APR-403 is pending.',
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-211-t1',
      linkedApprovalId: 'APR-403',
      linkedResourceId: 'RES-E01',
    });
  }

  // 4. Equipment unavailable — Heavy Concrete Mixer #02 maintenance clash (APX-207)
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
        ? 'Equipment under repair — Concrete Mixer #02'
        : 'Concrete Mixer #02 back in service',
      shortLabel: 'Equipment under repair',
      projectId: apx207.id,
      projectName: apx207.name,
      organisation: apx207.organisation,
      sourceNodeId: 'apx207-res-mixer',
      sourceRecordType: 'Resource',
      categoryLabel: 'Maintenance clash',
      severity: delay > 0 ? 'warning' : 'warning',
      summary:
        'Heavy Concrete Mixer #02 is scheduled for a 3-day repair (10–12 Dec) right during the Bandra courtyard floor pour.',
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-207-t1',
      linkedApprovalId: 'APR-404',
      linkedResourceId: 'RES-E02',
    });
  }

  // 5. Safety & quality sign-off delayed (APX-218)
  const apx218 = projectById.get('APX-218');
  if (apx218) {
    const apr405 = approvalById.get('APR-405');
    const t1 = apx218.tasks.find((t) => t.id === 'APX-218-t1');
    const pendingQa = apr405 ? apr405.status !== 'Approved' : true;
    const delay = pendingQa ? Math.max(2, computeTaskLiveDelay(t1, 2)) : 0;
    events.push({
      id: 'disruption-qa-signoff',
      title: pendingQa
        ? 'Safety sign-off delayed — Power & Utility Center'
        : 'Power & Utility Center safety sign-off cleared',
      shortLabel: 'Safety sign-off delayed',
      projectId: apx218.id,
      projectName: apx218.name,
      organisation: apx218.organisation,
      sourceNodeId: 'apx218-apr-qa',
      sourceRecordType: 'Purchase Approval',
      categoryLabel: 'Quality check',
      severity: delay > 0 ? 'warning' : 'warning',
      summary:
        'Quality approval APR-405 for main power panels is holding up the site safety inspection and final power switch-on.',
      liveDelayDays: delay,
      isResolved: delay === 0,
      linkedTaskId: 'APX-218-t1',
      linkedApprovalId: 'APR-405',
    });
  }

  // 6. Vanguard Infra India scenario (VNG-305)
  const vng305 = projectById.get('VNG-305');
  if (vng305) {
    const apr411 = approvalById.get('APR-411');
    const pendingPo = apr411 ? apr411.status !== 'Approved' : true;
    const delay = pendingPo ? 3 : 0;
    events.push({
      id: 'disruption-vng-strand',
      title: pendingPo
        ? 'Bridge steel cables order delayed — Overpass'
        : 'Bridge steel cables order cleared',
      shortLabel: 'Bridge order delayed',
      projectId: vng305.id,
      projectName: vng305.name,
      organisation: vng305.organisation,
      sourceNodeId: 'vng305-apr-strand',
      sourceRecordType: 'Purchase Approval',
      categoryLabel: 'Order approval',
      severity: delay > 0 ? 'critical' : 'warning',
      summary:
        'Order approval for heavy bridge support cables (APR-411 · ₹88.5 L) is overdue while the heavy track crane is scheduled for maintenance.',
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

  // 1. SIGNATURE DEMO SCENARIO: Skyline Residences — Tower A (APX-201)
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
          title: 'Main Power Cable Delivery',
          subtitle: 'Polycab Batch #44 · Main building cables',
          recordType: 'Procurement',
          status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'Blocked',
          owner: t1?.assignee ?? 'Rahul Balaskandan',
          plannedDate: t1?.dueDate ?? '2026-12-05',
          floatDays: 0,
          description:
            t1?.description ??
            'Deliver main power cables and safety test paperwork to the Whitefield site store.',
          metaLine: 'Order #084 · Material delay (+3d)',
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx201-apr-kei',
          code: apr401?.code ?? 'APR-401',
          title: 'Backup Cable Supplier Order (KEI)',
          subtitle: apr401 ? `${formatInrAmount(apr401.amountInr)} · Budget sign-off` : 'Budget sign-off',
          recordType: 'Purchase Approval',
          status: aprStatus,
          owner: apr401?.requestedBy ?? 'Vikram Deshmukh',
          plannedDate: apr401?.dueDate ?? '2026-12-06',
          floatDays: 0,
          description:
            apr401?.description ??
            'Approval to switch the delayed cable order to backup supplier KEI Cables for faster delivery.',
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
          title: 'Weekly Crane & Site Safety Check',
          subtitle: 'Tower A safety clearance verified',
          recordType: 'Task',
          status: 'Completed',
          owner: t4?.assignee ?? 'Deepak Verma',
          plannedDate: t4?.dueDate ?? '2026-12-03',
          floatDays: 0,
          description:
            t4?.description ?? 'Tower A weekly crane and site lift safety log signed off with no issues.',
          metaLine: 'Signed off · 0 issues',
          linkedTaskId: t4?.id,
          column: 0,
          lane: 2,
        },
        {
          id: 'apx201-task-elec',
          code: t2?.code ?? 'APX-201-19',
          title: 'Floor 6 Electrical Wiring',
          subtitle: 'Main power lines & breaker panels',
          recordType: 'Task',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'At Risk',
          owner: t2?.assignee ?? 'Suresh Nair',
          plannedDate: t2?.dueDate ?? '2026-12-09',
          floatDays: 0,
          description:
            t2?.description ??
            'Run main power cables across Floor 6 and connect all apartment breaker panels.',
          metaLine: `${t2?.progressPct ?? 48}% complete · No buffer days`,
          linkedTaskId: t2?.id,
          column: 1,
          lane: 1,
        },
        {
          id: 'apx201-res-karthik',
          code: resKarthik?.code ?? 'PER-101',
          title: 'Karthik Reddy · Electrical Team',
          subtitle: resConflict ? 'Double-booked Tower A + B (180%)' : 'Assigned to Tower A',
          recordType: 'Resource',
          status: resConflict ? 'Conflict' : 'In Progress',
          owner: resKarthik?.name ?? 'Karthik Reddy',
          plannedDate: '2026-12-08',
          floatDays: 1,
          description:
            'Electrical lead and 18-person wiring team booked on both Skyline Tower A and Whitefield Tower B at the same time.',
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
          title: 'Floor 6 Cable Tray Preparation',
          subtitle: 'Flexible hallway prep work (5d buffer)',
          recordType: 'Task',
          status: 'In Progress',
          owner: 'Suresh Nair',
          plannedDate: '2026-12-13',
          floatDays: 5,
          description:
            'Mounting hallway cable trays and brackets ahead of time with 5 extra days of schedule buffer.',
          metaLine: '5d buffer absorbs up to 5d delay',
          linkedTaskId: t2?.id,
          column: 1,
          lane: 0,
        },
        {
          id: 'apx201-insp-floor6',
          code: t3?.code ?? 'APX-201-23',
          title: 'Floor 6 Electrical Safety Inspection',
          subtitle: 'City inspector & quality sign-off',
          recordType: 'Inspection',
          status: t3 ? mapTaskStatusToRipple(t3.group, t3.overdue) : 'Scheduled',
          owner: t3?.assignee ?? 'Vikram Deshmukh',
          plannedDate: t3?.dueDate ?? '2026-12-14',
          floatDays: 0,
          description:
            t3?.description ??
            'Joint safety sign-off with the city electrical inspector before closing up Floor 6 ceilings.',
          metaLine: 'Required before ceiling closure · No buffer',
          linkedTaskId: t3?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx201-ms-handover',
          code: 'MS-APX201-05',
          title: 'Tower A Handover Target',
          subtitle: 'Floor 6–10 utilities & final handover',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-22',
          floatDays: 1,
          description:
            'Turn on power for Floors 6–10, complete exterior finishing, and hand over Tower A (1 day buffer).',
          metaLine: 'Key handover milestone · 1d buffer',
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
          label: 'Cables required',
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
          label: 'Required check',
        },
        {
          id: 'e-res-insp',
          source: 'apx201-res-karthik',
          target: 'apx201-insp-floor6',
          dependencyType: 'conditional',
          label: 'Supervisor needed',
        },
        {
          id: 'e-conduit-ms',
          source: 'apx201-task-conduit',
          target: 'apx201-ms-handover',
          dependencyType: 'conditional',
          label: 'Hallway readiness',
        },
        {
          id: 'e-insp-ms',
          source: 'apx201-insp-floor6',
          target: 'apx201-ms-handover',
          dependencyType: 'blocking',
          label: 'Power clearance',
        },
      ],
    };
  }

  // 2. Purchase approval pending — Tower B Cooling Units (APX-204)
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
          title: 'Tower B Cooling Units Order Approval',
          subtitle: apr402 ? `${formatInrAmount(apr402.amountInr)} · Budget hold` : 'Budget hold',
          recordType: 'Purchase Approval',
          status: apr402 ? mapApprovalStatusToRipple(apr402.status) : 'Pending',
          owner: apr402?.requestedBy ?? 'Ananya Iyer',
          plannedDate: apr402?.dueDate ?? '2026-12-07',
          floatDays: 0,
          description:
            apr402?.description ?? 'Finance sign-off needed to release the Blue Star cooling units and air-duct order.',
          metaLine: `${apr402?.status ?? 'Pending'} · Order #112`,
          linkedApprovalId: apr402?.id,
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx204-task-cube',
          code: t4?.code ?? 'APX-204-27',
          title: 'Floor 9 Concrete Strength Check',
          subtitle: 'Floor 9 slab passed strength test',
          recordType: 'Inspection',
          status: 'Completed',
          owner: t4?.assignee ?? 'Suresh Nair',
          plannedDate: t4?.dueDate ?? '2026-12-02',
          floatDays: 0,
          description: t4?.description ?? 'Lab test confirmed Floor 9 concrete slab has reached full strength.',
          metaLine: 'Completed · Passed',
          linkedTaskId: t4?.id,
          column: 1,
          lane: 2,
        },
        {
          id: 'apx204-proc-bluestar',
          code: 'PO-APX204-112',
          title: 'Blue Star Cooling Units & Air Ducts',
          subtitle: 'Factory build & delivery slot',
          recordType: 'Procurement',
          status: apr402?.status === 'Approved' ? 'In Progress' : 'Blocked',
          owner: 'Ananya Iyer',
          plannedDate: '2026-12-09',
          floatDays: 0,
          description: '2 main building cooling units plus insulated main air ducts for Floor 8.',
          metaLine: 'Waiting for purchase approval',
          linkedTaskId: t1?.id,
          column: 1,
          lane: 1,
        },
        {
          id: 'apx204-res-syndicate',
          code: resHvac?.code ?? 'CTR-302',
          title: 'BlueStar Air-Conditioning Contractors',
          subtitle: '32 technicians · Idle standby risk',
          recordType: 'Resource',
          status: 'In Progress',
          owner: 'Ananya Iyer',
          plannedDate: '2026-12-10',
          floatDays: 4,
          description: 'On-site installation crew has 4 days of flexible prep work on side wings before running out of tasks.',
          metaLine: '4d buffer · Can work on side rooms',
          linkedResourceId: resHvac?.id ?? 'RES-C02',
          column: 1,
          lane: 0,
        },
        {
          id: 'apx204-task-duct',
          code: t2?.code ?? 'APX-204-19',
          title: 'Floor 8 Main Air-Duct Installation',
          subtitle: 'East & west wing main air lines',
          recordType: 'Task',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'At Risk',
          owner: t2?.assignee ?? 'Rahul Balaskandan',
          plannedDate: t2?.dueDate ?? '2026-12-11',
          floatDays: 0,
          description: t2?.description ?? 'Install main insulated air ducts and fire safety vents across Floor 8.',
          metaLine: `${t2?.progressPct ?? 52}% complete · Critical path`,
          linkedTaskId: t2?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx204-insp-ceiling',
          code: t3?.code ?? 'APX-204-23',
          title: 'Ceiling Closure & Airflow Test',
          subtitle: 'Airflow balance & noise check',
          recordType: 'Inspection',
          status: t3 ? mapTaskStatusToRipple(t3.group, t3.overdue) : 'Scheduled',
          owner: t3?.assignee ?? 'Kavita Joshi',
          plannedDate: t3?.dueDate ?? '2026-12-16',
          floatDays: 0,
          description: t3?.description ?? 'Test airflow balance across vents and close up Floor 8 ceiling tiles.',
          metaLine: 'Required safety & airflow check',
          linkedTaskId: t3?.id,
          column: 3,
          lane: 1,
        },
        {
          id: 'apx204-ms-mep',
          code: 'MS-APX204-04',
          title: 'Tower B Utilities & Ceiling Handover',
          subtitle: 'Phase 4 office fit-out gate',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-21',
          floatDays: 0,
          description: 'Complete Floor 8 cooling system testing and hand over finished ceilings.',
          metaLine: 'Zero-buffer project milestone',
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
          label: 'Floor cured',
        },
        {
          id: 'e-hvac-4',
          source: 'apx204-proc-bluestar',
          target: 'apx204-task-duct',
          dependencyType: 'blocking',
          label: 'Air ducts needed',
        },
        {
          id: 'e-hvac-5',
          source: 'apx204-task-duct',
          target: 'apx204-insp-ceiling',
          dependencyType: 'blocking',
          label: 'Pre-closure test',
        },
        {
          id: 'e-hvac-6',
          source: 'apx204-insp-ceiling',
          target: 'apx204-ms-mep',
          dependencyType: 'blocking',
          label: 'Handover clearance',
        },
      ],
    };
  }

  // 3. Resource scheduling conflict — Main Tower Crane #02 (APX-211)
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
          title: 'Main Tower Crane #02',
          subtitle: crane?.hasOverlapConflict ? 'Double-booked Sector 3 + Tower A' : 'Dedicated to Sector 3',
          recordType: 'Resource',
          status: crane?.hasOverlapConflict ? 'Conflict' : 'In Progress',
          owner: 'Siddharth Rao',
          plannedDate: '2026-12-04',
          floatDays: 0,
          description:
            'Primary tower crane booked at the same time for Sector 3 Floor 14 steel lifts and Tower A wall panel hoisting.',
          metaLine: crane?.conflictSummary ?? '200% overlapping equipment demand',
          linkedResourceId: crane?.id ?? 'RES-E01',
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx211-apr-rigging',
          code: apr403?.code ?? 'APR-403',
          title: 'Night-Shift Crane Operator & Lifting Crew',
          subtitle: apr403 ? `${formatInrAmount(apr403.amountInr)} · Extra shift relief` : 'Extra shift request',
          recordType: 'Purchase Approval',
          status: apr403 ? mapApprovalStatusToRipple(apr403.status) : 'Pending',
          owner: apr403?.requestedBy ?? 'Siddharth Rao',
          plannedDate: apr403?.dueDate ?? '2026-12-05',
          floatDays: 0,
          description: apr403?.description ?? 'Hire 6 certified crane helpers and a night-shift operator to clear the lift backlog.',
          metaLine: `${apr403?.status ?? 'Pending'} · +34 extra lifts/day`,
          linkedApprovalId: apr403?.id,
          column: 0,
          lane: 1,
        },
        {
          id: 'apx211-task-anchor',
          code: t4?.code ?? 'APX-211-27',
          title: 'Floor 13 Crane Anchor Safety Check',
          subtitle: '12 wall tie-in anchors certified',
          recordType: 'Inspection',
          status: 'Completed',
          owner: t4?.assignee ?? 'Suresh Nair',
          plannedDate: t4?.dueDate ?? '2026-12-01',
          floatDays: 0,
          description: t4?.description ?? 'Load safety test completed on all 12 Floor 13 crane wall anchors.',
          metaLine: 'Completed · Passed',
          linkedTaskId: t4?.id,
          column: 0,
          lane: 2,
        },
        {
          id: 'apx211-task-rebar',
          code: t2?.code ?? 'APX-211-19',
          title: 'Floor 14 Steel Frame Lifting',
          subtitle: 'Wall steel frames & concrete molds',
          recordType: 'Task',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'At Risk',
          owner: t2?.assignee ?? 'Deepak Verma',
          plannedDate: t2?.dueDate ?? '2026-12-08',
          floatDays: 0,
          description: t2?.description ?? 'Lift pre-built steel wall frames into place and lock Floor 14 concrete molds.',
          metaLine: `${t2?.progressPct ?? 42}% complete · Waiting on crane`,
          linkedTaskId: t2?.id,
          column: 1,
          lane: 1,
        },
        {
          id: 'apx211-res-boom',
          code: boom?.code ?? 'EQP-204',
          title: 'High-Reach Concrete Pump #01',
          subtitle: 'Standby concrete pump (5d buffer)',
          recordType: 'Resource',
          status: 'Scheduled',
          owner: 'Site Equipment Pool',
          plannedDate: '2026-12-12',
          floatDays: 5,
          description: 'Concrete pump reserved for Floor 14 pour with a flexible 5-day rescheduling window.',
          metaLine: '5d equipment buffer',
          linkedResourceId: boom?.id ?? 'RES-E04',
          column: 1,
          lane: 0,
        },
        {
          id: 'apx211-insp-pour',
          code: t3?.code ?? 'APX-211-23',
          title: 'Floor 14 Concrete Pour & Quality Check',
          subtitle: 'Main floor concrete batch inspection',
          recordType: 'Inspection',
          status: t3 ? mapTaskStatusToRipple(t3.group, t3.overdue) : 'Scheduled',
          owner: t3?.assignee ?? 'Rahul Balaskandan',
          plannedDate: t3?.dueDate ?? '2026-12-13',
          floatDays: 1,
          description: t3?.description ?? 'Pre-pour safety inspection and full concrete pour for Floor 14 core walls.',
          metaLine: 'Delivery slot + quality sign-off · 1d buffer',
          linkedTaskId: t3?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx211-ms-core',
          code: 'MS-APX211-04',
          title: 'Floor 14 Core Complete & Move Up',
          subtitle: 'Key vertical building milestone',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-18',
          floatDays: 0,
          description: 'Finish Floor 14 core walls and raise lifting molds to start Floor 15.',
          metaLine: 'Zero-buffer structural milestone',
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
          label: 'Crane time needed',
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
          label: 'Anchors verified',
        },
        {
          id: 'e-crane-4',
          source: 'apx211-res-crane',
          target: 'apx211-res-boom',
          dependencyType: 'conditional',
          label: 'Pour window · 5d buffer',
        },
        {
          id: 'e-crane-5',
          source: 'apx211-task-rebar',
          target: 'apx211-insp-pour',
          dependencyType: 'blocking',
          label: 'Molds locked',
        },
        {
          id: 'e-crane-6',
          source: 'apx211-insp-pour',
          target: 'apx211-ms-core',
          dependencyType: 'blocking',
          label: 'Next-floor gate',
        },
      ],
    };
  }

  // 4. Equipment unavailable — Heavy Concrete Mixer #02 (APX-207)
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
          title: 'Heavy Concrete Mixer #02 Maintenance',
          subtitle: 'Scheduled repair · 10–12 Dec',
          recordType: 'Resource',
          status: mixer?.hasMaintenanceConflict ? 'Conflict' : 'In Progress',
          owner: 'Rohan Kulkarni',
          plannedDate: '2026-12-10',
          floatDays: 0,
          description:
            'Mandatory 3-day drum repair and calibration overlapping the Bandra courtyard concrete pour.',
          metaLine: 'Service Due · 3d downtime',
          linkedResourceId: mixer?.id ?? 'RES-E02',
          column: 0,
          lane: 0,
        },
        {
          id: 'apx207-apr-m50',
          code: apr404?.code ?? 'APR-404',
          title: 'Weatherproof Concrete Upgrade Approval',
          subtitle: apr404 ? `${formatInrAmount(apr404.amountInr)} · Coastal protection` : 'Budget update',
          recordType: 'Purchase Approval',
          status: apr404 ? mapApprovalStatusToRipple(apr404.status) : 'Pending',
          owner: apr404?.requestedBy ?? 'Rohan Kulkarni',
          plannedDate: apr404?.dueDate ?? '2026-12-10',
          floatDays: 1,
          description: apr404?.description ?? 'Upgrade courtyard concrete mix to salt-resistant grade for coastal weather.',
          metaLine: `${apr404?.status ?? 'Pending'} · Change Order #008`,
          linkedApprovalId: apr404?.id,
          column: 0,
          lane: 1,
        },
        {
          id: 'apx207-task-pour',
          code: t1?.code ?? 'APX-207-14',
          title: 'Courtyard Floor Leveling & Pour',
          subtitle: 'West courtyard main floor pour',
          recordType: 'Task',
          status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'At Risk',
          owner: t1?.assignee ?? 'Rohan Kulkarni',
          plannedDate: t1?.dueDate ?? '2026-12-11',
          floatDays: 0,
          description: t1?.description ?? 'Pour and level the west courtyard floor ahead of waterproofing.',
          metaLine: 'Depends on Concrete Mixer #02',
          linkedTaskId: t1?.id,
          column: 1,
          lane: 0,
        },
        {
          id: 'apx207-insp-ndt',
          code: t2?.code ?? 'APX-207-19',
          title: 'Concrete Strength & Quality Check',
          subtitle: 'Independent lab strength inspection',
          recordType: 'Inspection',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'In Progress',
          owner: t2?.assignee ?? 'Rahul Balaskandan',
          plannedDate: t2?.dueDate ?? '2026-12-14',
          floatDays: 1,
          description: t2?.description ?? 'Independent lab check to confirm the new courtyard floor meets strength standards.',
          metaLine: '1d drying buffer',
          linkedTaskId: t2?.id,
          column: 2,
          lane: 0,
        },
        {
          id: 'apx207-ms-podium',
          code: 'MS-APX207-04',
          title: 'Courtyard Waterproofing & Tiling',
          subtitle: 'Phase 4 outdoor deck handover',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-20',
          floatDays: 2,
          description: 'Open courtyard deck for waterproofing and outdoor stone tiling (2 days buffer).',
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
          label: 'Mixer required',
        },
        {
          id: 'e-mix-2',
          source: 'apx207-apr-m50',
          target: 'apx207-task-pour',
          dependencyType: apr404?.status === 'Approved' ? 'completed' : 'conditional',
          label: 'Mix grade sign-off',
        },
        {
          id: 'e-mix-3',
          source: 'apx207-task-pour',
          target: 'apx207-insp-ndt',
          dependencyType: 'blocking',
          label: 'Post-pour audit',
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

  // 5. Safety & quality sign-off delayed (APX-218)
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
          title: 'Main Power Panel Quality Sign-Off',
          subtitle: 'Factory safety test & grounding report',
          recordType: 'Purchase Approval',
          status: apr405 ? mapApprovalStatusToRipple(apr405.status) : 'Pending',
          owner: apr405?.requestedBy ?? 'Meera Nair',
          plannedDate: apr405?.dueDate ?? '2026-12-07',
          floatDays: 0,
          description: apr405?.description ?? 'Engineering sign-off on factory safety tests for the ABB main power panels.',
          metaLine: `${apr405?.status ?? 'Pending'} · Quality Report #031`,
          linkedApprovalId: apr405?.id,
          linkedTaskId: t1?.id,
          column: 0,
          lane: 0,
        },
        {
          id: 'apx218-proc-gis',
          code: t1?.code ?? 'APX-218-14',
          title: 'ABB Main Power Panel Delivery',
          subtitle: 'Panels #1–#6 shipping & placement',
          recordType: 'Procurement',
          status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'Blocked',
          owner: t1?.assignee ?? 'Vikram Deshmukh',
          plannedDate: t1?.dueDate ?? '2026-12-08',
          floatDays: 0,
          description: t1?.description ?? 'Ship main power panels to site once factory quality sign-off is cleared.',
          metaLine: 'On hold pending quality sign-off',
          linkedTaskId: t1?.id,
          column: 1,
          lane: 0,
        },
        {
          id: 'apx218-insp-ndt',
          code: t2?.code ?? 'APX-218-19',
          title: 'Grounding & Utility Safety Inspection',
          subtitle: 'Local power company load check',
          recordType: 'Inspection',
          status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'In Progress',
          owner: t2?.assignee ?? 'Rahul Balaskandan',
          plannedDate: t2?.dueDate ?? '2026-12-11',
          floatDays: 0,
          description: t2?.description ?? 'Check safety grounding lines and full-load power readiness with utility inspectors.',
          metaLine: 'Required utility sign-off',
          linkedTaskId: t2?.id,
          column: 2,
          lane: 0,
        },
        {
          id: 'apx218-task-boq',
          code: t3?.code ?? 'APX-218-23',
          title: 'Utility Shaft Material Count Update',
          subtitle: 'Cost & quantity check (4d buffer)',
          recordType: 'Task',
          status: 'Scheduled',
          owner: t3?.assignee ?? 'Kavita Joshi',
          plannedDate: t3?.dueDate ?? '2026-12-16',
          floatDays: 4,
          description: t3?.description ?? 'Double-check utility pipe and cable quantities with 4 days of schedule buffer.',
          metaLine: '4d buffer absorbs up to 4d delay',
          linkedTaskId: t3?.id,
          column: 2,
          lane: 1,
        },
        {
          id: 'apx218-ms-sub',
          code: 'MS-APX218-04',
          title: 'Power Center Switch-On Milestone',
          subtitle: 'Main building power activation',
          recordType: 'Milestone',
          status: 'Scheduled',
          owner: project.manager,
          plannedDate: '2026-12-19',
          floatDays: 0,
          description: 'Turn on main power transformers for the Gurugram business park.',
          metaLine: 'Zero-buffer power-on milestone',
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
          label: 'Quality clearance',
        },
        {
          id: 'e-qa-2',
          source: 'apx218-proc-gis',
          target: 'apx218-insp-ndt',
          dependencyType: 'blocking',
          label: 'Panel installation',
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
          label: 'Utility release',
        },
      ],
    };
  }

  // 6. Vanguard Infra India — Pune Ring Road Overpass (VNG-305)
  const t1 = taskById.get('VNG-305-t1');
  const t2 = taskById.get('VNG-305-t2');
  const apr411 = approvalById.get('APR-411');
  const crane = resourceById.get('RES-VE01');

  return {
    nodes: [
      {
        id: 'vng305-apr-strand',
        code: apr411?.code ?? 'APR-411',
        title: 'Bridge Support Cables Order Approval',
        subtitle: apr411 ? `${formatInrAmount(apr411.amountInr)} · Heavy steel cables` : 'Order approval',
        recordType: 'Purchase Approval',
        status: apr411 ? mapApprovalStatusToRipple(apr411.status) : 'Pending',
        owner: apr411?.requestedBy ?? 'Neha Choudhary',
        plannedDate: apr411?.dueDate ?? '2026-12-07',
        floatDays: 0,
        description: apr411?.description ?? 'Order approval for 28 tonnes of heavy-duty bridge support steel cables.',
        metaLine: `${apr411?.status ?? 'Pending'} · Order #047`,
        linkedApprovalId: apr411?.id,
        linkedTaskId: t1?.id,
        column: 0,
        lane: 0,
      },
      {
        id: 'vng305-res-crane',
        code: crane?.code ?? 'EQP-401',
        title: 'Heavy Track Crane #01',
        subtitle: 'Scheduled service · 11–13 Dec',
        recordType: 'Resource',
        status: crane?.hasMaintenanceConflict ? 'Conflict' : 'In Progress',
        owner: 'Neha Choudhary',
        plannedDate: '2026-12-11',
        floatDays: 1,
        description: 'Heavy lifting crane used for bridge beam placement has a scheduled service overlap.',
        metaLine: 'Scheduled maintenance overlap',
        linkedResourceId: crane?.id ?? 'RES-VE01',
        column: 1,
        lane: 1,
      },
      {
        id: 'vng305-proc-strand',
        code: t1?.code ?? 'VNG-305-14',
        title: 'Bridge Steel Cables Delivery',
        subtitle: 'Factory testing & site delivery',
        recordType: 'Procurement',
        status: t1 ? mapTaskStatusToRipple(t1.group, t1.overdue) : 'Blocked',
        owner: t1?.assignee ?? 'Neha Choudhary',
        plannedDate: t1?.dueDate ?? '2026-12-09',
        floatDays: 0,
        description: t1?.description ?? 'Deliver tested heavy-duty support cables to the Pune Ring Road overpass site.',
        metaLine: 'Waiting for order approval',
        linkedTaskId: t1?.id,
        column: 1,
        lane: 0,
      },
      {
        id: 'vng305-insp-stress',
        code: t2?.code ?? 'VNG-305-19',
        title: 'Bridge Pillar Strength & Tension Audit',
        subtitle: 'Highway authority safety check',
        recordType: 'Inspection',
        status: t2 ? mapTaskStatusToRipple(t2.group, t2.overdue) : 'In Progress',
        owner: t2?.assignee ?? 'Suresh Nair',
        plannedDate: t2?.dueDate ?? '2026-12-13',
        floatDays: 0,
        description: t2?.description ?? 'Confirm concrete pillar strength and cable tension before lifting road decks.',
        metaLine: 'Required pre-lift safety check',
        linkedTaskId: t2?.id,
        column: 2,
        lane: 0,
      },
      {
        id: 'vng305-ms-gantry',
        code: 'MS-VNG305-04',
        title: 'Overpass Section 14 Beam Placement',
        subtitle: 'Main bridge deck placement milestone',
        recordType: 'Milestone',
        status: 'Scheduled',
        owner: project.manager,
        plannedDate: '2026-12-20',
        floatDays: 0,
        description: 'Lift and lock the concrete road deck beams onto Overpass Section 14.',
        metaLine: 'Zero-buffer bridge milestone',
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
        label: 'Cable installation',
      },
      {
        id: 'e-vng-3',
        source: 'vng305-res-crane',
        target: 'vng305-insp-stress',
        dependencyType: 'conditional',
        label: 'Crane availability',
      },
      {
        id: 'e-vng-4',
        source: 'vng305-insp-stress',
        target: 'vng305-ms-gantry',
        dependencyType: 'blocking',
        label: 'Lift clearance',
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
