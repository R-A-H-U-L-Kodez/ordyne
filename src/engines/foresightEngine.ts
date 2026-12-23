import {
  ApprovalCategory,
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  formatInrAmount,
} from '../data/operationsData';
import {
  TODAY_ISO,
  addDaysIso,
  checkAssignmentConflict,
  computeResourceSummary,
  formatShortDate,
  getAllEnrichedResources,
  parseIsoDayDiff,
} from './operationsEngine';
import {
  RippleAnalysisResult,
  RippleDisruptionEvent,
  RippleGraphNodeData,
  evaluateRippleDisruption,
  getRippleDisruptionEvents,
} from './rippleEngine';

export type InterventionType =
  | 'alternate-supplier'
  | 'additional-workforce'
  | 'equipment-reassignment'
  | 'overtime'
  | 'task-resequencing';

export const INTERVENTION_OPTIONS: {
  id: InterventionType;
  label: string;
  shortLabel: string;
  summary: string;
}[] = [
  {
    id: 'alternate-supplier',
    label: 'Backup Supplier',
    shortLabel: 'Supplier',
    summary: 'Switch the delayed order to a supplier with stock ready to ship',
  },
  {
    id: 'additional-workforce',
    label: 'Additional Staff',
    shortLabel: 'Workforce',
    summary: 'Bring in extra specialists to speed up affected tasks',
  },
  {
    id: 'equipment-reassignment',
    label: 'Reassign Equipment',
    shortLabel: 'Equipment',
    summary: 'Shift a shared unit or specialist system from another hub to clear the bottleneck',
  },
  {
    id: 'overtime',
    label: 'Extended Shifts',
    shortLabel: 'Overtime',
    summary: 'Add extra shift hours across active operating days',
  },
  {
    id: 'task-resequencing',
    label: 'Reorder Tasks',
    shortLabel: 'Resequence',
    summary: 'Safely overlap or reorder prep work while waiting on blocked items',
  },
];

export interface SupplierOption {
  id: string;
  name: string;
  materialScope: string;
  projectIds: string[];
  defaultDeliveryDate: string;
  defaultAdditionalCostInr: number;
  leadNote: string;
}

export const ALTERNATE_SUPPLIER_CATALOG: SupplierOption[] = [
  {
    id: 'sup-kei',
    name: 'Nova Supply Co. — Express Hub',
    materialScope: 'Core product launch components (Batch A)',
    projectIds: ['APX-201'],
    defaultDeliveryDate: '2026-12-06',
    defaultAdditionalCostInr: 140000,
    leadNote: 'Certified stock ready for 24-hour express dispatch (+₹1.4 L extra cost).',
  },
  {
    id: 'sup-finolex',
    name: 'Vertex Components — Regional Depot',
    materialScope: 'Core product launch components (Batch A)',
    projectIds: ['APX-201'],
    defaultDeliveryDate: '2026-12-07',
    defaultAdditionalCostInr: 95000,
    leadNote: 'Regional warehouse inventory with 48-hour shipping after standard quality verification.',
  },
  {
    id: 'sup-voltas',
    name: 'Kinetix Express Supply — Central Depot',
    materialScope: 'Automated sorting units & conveyor modules',
    projectIds: ['APX-204'],
    defaultDeliveryDate: '2026-12-08',
    defaultAdditionalCostInr: 220000,
    leadNote: 'Pre-configured conveyor modules ready for immediate staged delivery.',
  },
  {
    id: 'sup-ultratech',
    name: 'PrimePack Systems — Mobile Support',
    materialScope: 'High-durability packaging stock & mobile sealing unit',
    projectIds: ['APX-207', 'APX-211'],
    defaultDeliveryDate: '2026-12-09',
    defaultAdditionalCostInr: 165000,
    leadNote: 'Dedicated standby packaging support so production continues while Packaging Line #02 is serviced.',
  },
  {
    id: 'sup-siemens',
    name: 'GridCore Systems — Express Panels',
    materialScope: 'Pre-tested backup power control modules',
    projectIds: ['APX-218'],
    defaultDeliveryDate: '2026-12-08',
    defaultAdditionalCostInr: 310000,
    leadNote: 'Factory-tested backup power modules with fast-track compliance verification.',
  },
  {
    id: 'sup-ushamartin',
    name: 'FleetLink Hardware — Direct Supply',
    materialScope: 'Smart fleet telemetry sensors & gateway kits',
    projectIds: ['VNG-305'],
    defaultDeliveryDate: '2026-12-08',
    defaultAdditionalCostInr: 185000,
    leadNote: 'Pre-calibrated tracking hardware ready for immediate shipment to the regional distribution network.',
  },
];

export interface AlternateSupplierInputs {
  supplierId: string;
  expectedDeliveryDate: string;
  additionalCostInr: number;
}

export interface AdditionalWorkforceInputs {
  additionalWorkers: number;
  startDate: string;
  durationDays: number;
  additionalCostInr: number;
}

export interface EquipmentReassignmentInputs {
  equipmentId: string;
  newStartDate: string;
  newEndDate: string;
  additionalCostInr: number;
}

export interface OvertimeInputs {
  additionalHoursPerDay: number;
  numberOfDays: number;
  estimatedCostInr: number;
}

export type ResequencingStrategy =
  | 'overlap-parallel'
  | 'fast-track-staging'
  | 'reorder-sequence';

export interface TaskResequencingInputs {
  selectedTaskIds: string[];
  strategy: ResequencingStrategy;
  sequenceOrder: string[];
}

export type ScenarioStatus = 'Draft' | 'Saved' | 'Submitted for Approval';

export interface SimulatorScenario {
  id: string;
  name: string;
  projectId: string;
  disruptionId: string;
  interventionType: InterventionType;
  combinedOvertimeBoost?: {
    additionalHoursPerDay: number;
    numberOfDays: number;
    estimatedCostInr: number;
  };
  alternateSupplier: AlternateSupplierInputs;
  additionalWorkforce: AdditionalWorkforceInputs;
  equipmentReassignment: EquipmentReassignmentInputs;
  overtime: OvertimeInputs;
  taskResequencing: TaskResequencingInputs;
  status: ScenarioStatus;
  linkedApprovalId?: string;
  updatedAt: string;
  notes?: string;
}

export interface ScenarioTaskTimelineRow {
  id: string;
  code: string;
  title: string;
  recordType: RippleGraphNodeData['recordType'];
  owner: string;
  floatDays: number;
  baselineStart: string;
  baselineEnd: string;
  forecastStart: string;
  forecastEnd: string;
  forecastDelayDays: number;
  proposedStart: string;
  proposedEnd: string;
  proposedDelayDays: number;
  deltaVsForecastDays: number;
  statusLabel: string;
  isCritical: boolean;
}

export interface ScenarioSnapshotSummary {
  completionDate: string;
  milestoneName: string;
  milestoneDate: string;
  scheduleDelayDays: number;
  additionalCostInr: number;
  resourceUtilisationPct: number;
  confirmedBlockers: number;
}

export interface ScenarioRiskTradeoff {
  title: string;
  severity: 'High' | 'Medium' | 'Low';
  detail: string;
}

export interface ScenarioEvaluationResult {
  scenario: SimulatorScenario;
  project: ConstructionProject;
  disruption: RippleDisruptionEvent;
  baselineRipple: RippleAnalysisResult;
  forecastRipple: RippleAnalysisResult;
  proposedRipple: RippleAnalysisResult;
  baseline: ScenarioSnapshotSummary;
  currentForecast: ScenarioSnapshotSummary;
  proposed: ScenarioSnapshotSummary & {
    timeRecoveredVsForecastDays: number;
    utilisationDeltaPct: number;
  };
  timelineRows: ScenarioTaskTimelineRow[];
  timelineWindowStart: string;
  timelineWindowEnd: string;
  impact: {
    timeRecoveredDays: number;
    additionalExpenditureInr: number;
    resourceChanges: string[];
    affectedTaskCount: number;
    affectedMilestone: {
      name: string;
      baselineDate: string;
      forecastDate: string;
      proposedDate: string;
      movementVsBaselineDays: number;
      recoveredVsForecastDays: number;
    };
    dependencyValidation: {
      valid: boolean;
      messages: string[];
    };
    equipmentAvailabilityCheck?: {
      equipmentName: string;
      hasConflict: boolean;
      hasMaintenanceClash: boolean;
      message: string;
    };
    rationale: string;
    risksAndTradeoffs: ScenarioRiskTradeoff[];
  };
}

export const addWorkingDaysIso = (iso: string, workingDays: number): string => {
  if (workingDays === 0) return iso;
  const step = workingDays > 0 ? 1 : -1;
  let remaining = Math.abs(workingDays);
  let cursor = iso;
  let guard = 0;
  while (remaining > 0 && guard < 60) {
    guard += 1;
    cursor = addDaysIso(cursor, step);
    const [y, m, d] = cursor.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (dow !== 0) {
      remaining -= 1;
    }
  }
  return cursor;
};

export const getSuppliersForProject = (projectId: string): SupplierOption[] => {
  const matched = ALTERNATE_SUPPLIER_CATALOG.filter((s) =>
    s.projectIds.includes(projectId)
  );
  return matched.length > 0 ? matched : ALTERNATE_SUPPLIER_CATALOG;
};

export const buildDefaultScenarioInputs = (
  project: ConstructionProject,
  disruption: RippleDisruptionEvent,
  resources: EnterpriseResource[]
): Omit<
  SimulatorScenario,
  'id' | 'name' | 'status' | 'updatedAt' | 'interventionType'
> => {
  const suppliers = getSuppliersForProject(project.id);
  const defaultSupplier = suppliers[0] ?? ALTERNATE_SUPPLIER_CATALOG[0];

  const equipmentPool = resources.filter((r) => r.kind === 'Equipment');
  const preferredEquipment =
    equipmentPool.find((e) => e.assignments.some((a) => a.projectId === project.id)) ??
    equipmentPool[0];

  const projectTaskIds = project.tasks
    .filter((t) => t.group !== 'Done')
    .map((t) => t.id);

  return {
    projectId: project.id,
    disruptionId: disruption.id,
    alternateSupplier: {
      supplierId: defaultSupplier.id,
      expectedDeliveryDate: defaultSupplier.defaultDeliveryDate,
      additionalCostInr: defaultSupplier.defaultAdditionalCostInr,
    },
    additionalWorkforce: {
      additionalWorkers: 8,
      startDate: '2026-12-09',
      durationDays: 5,
      additionalCostInr: 180000,
    },
    equipmentReassignment: {
      equipmentId: preferredEquipment?.id ?? 'RES-E04',
      newStartDate: '2026-12-09',
      newEndDate: '2026-12-13',
      additionalCostInr: 125000,
    },
    overtime: {
      additionalHoursPerDay: 3,
      numberOfDays: 4,
      estimatedCostInr: 112000,
    },
    taskResequencing: {
      selectedTaskIds: projectTaskIds.slice(0, 3),
      strategy: 'overlap-parallel',
      sequenceOrder: projectTaskIds.slice(0, 3),
    },
  };
};

export const INITIAL_SAVED_SCENARIOS: SimulatorScenario[] = [
  {
    id: 'SCN-101',
    name: 'Backup supplier (Nova Supply express stock)',
    projectId: 'APX-201',
    disruptionId: 'disruption-cable-delay',
    interventionType: 'alternate-supplier',
    alternateSupplier: {
      supplierId: 'sup-kei',
      expectedDeliveryDate: '2026-12-06',
      additionalCostInr: 140000,
    },
    additionalWorkforce: {
      additionalWorkers: 8,
      startDate: '2026-12-09',
      durationDays: 5,
      additionalCostInr: 180000,
    },
    equipmentReassignment: {
      equipmentId: 'RES-E04',
      newStartDate: '2026-12-09',
      newEndDate: '2026-12-13',
      additionalCostInr: 125000,
    },
    overtime: {
      additionalHoursPerDay: 3,
      numberOfDays: 4,
      estimatedCostInr: 112000,
    },
    taskResequencing: {
      selectedTaskIds: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
      strategy: 'overlap-parallel',
      sequenceOrder: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
    },
    status: 'Saved',
    updatedAt: 'Today, 10:12 AM',
    notes: 'Switches the delayed component batch to Nova Supply Co. for next-day express delivery.',
  },
  {
    id: 'SCN-102',
    name: 'Additional staff (+10 assembly specialists)',
    projectId: 'APX-201',
    disruptionId: 'disruption-cable-delay',
    interventionType: 'additional-workforce',
    alternateSupplier: {
      supplierId: 'sup-kei',
      expectedDeliveryDate: '2026-12-06',
      additionalCostInr: 140000,
    },
    additionalWorkforce: {
      additionalWorkers: 10,
      startDate: '2026-12-09',
      durationDays: 6,
      additionalCostInr: 225000,
    },
    equipmentReassignment: {
      equipmentId: 'RES-E04',
      newStartDate: '2026-12-09',
      newEndDate: '2026-12-13',
      additionalCostInr: 125000,
    },
    overtime: {
      additionalHoursPerDay: 3,
      numberOfDays: 4,
      estimatedCostInr: 112000,
    },
    taskResequencing: {
      selectedTaskIds: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
      strategy: 'overlap-parallel',
      sequenceOrder: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
    },
    status: 'Saved',
    updatedAt: 'Today, 09:48 AM',
    notes: 'Brings in 10 extra certified specialists to accelerate Line A final assembly.',
  },
  {
    id: 'SCN-103',
    name: 'Extended shifts (3h × 5 days)',
    projectId: 'APX-201',
    disruptionId: 'disruption-cable-delay',
    interventionType: 'overtime',
    alternateSupplier: {
      supplierId: 'sup-kei',
      expectedDeliveryDate: '2026-12-06',
      additionalCostInr: 140000,
    },
    additionalWorkforce: {
      additionalWorkers: 8,
      startDate: '2026-12-09',
      durationDays: 5,
      additionalCostInr: 180000,
    },
    equipmentReassignment: {
      equipmentId: 'RES-E04',
      newStartDate: '2026-12-09',
      newEndDate: '2026-12-13',
      additionalCostInr: 125000,
    },
    overtime: {
      additionalHoursPerDay: 3,
      numberOfDays: 5,
      estimatedCostInr: 138000,
    },
    taskResequencing: {
      selectedTaskIds: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
      strategy: 'overlap-parallel',
      sequenceOrder: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
    },
    status: 'Saved',
    updatedAt: 'Yesterday, 06:20 PM',
    notes: 'Adds 3 extended shift hours per day for the active production team once components arrive.',
  },
  {
    id: 'SCN-104',
    name: 'Combined plan (Backup supplier + Extended shifts)',
    projectId: 'APX-201',
    disruptionId: 'disruption-cable-delay',
    interventionType: 'alternate-supplier',
    combinedOvertimeBoost: {
      additionalHoursPerDay: 2,
      numberOfDays: 4,
      estimatedCostInr: 72000,
    },
    alternateSupplier: {
      supplierId: 'sup-kei',
      expectedDeliveryDate: '2026-12-06',
      additionalCostInr: 140000,
    },
    additionalWorkforce: {
      additionalWorkers: 8,
      startDate: '2026-12-09',
      durationDays: 5,
      additionalCostInr: 180000,
    },
    equipmentReassignment: {
      equipmentId: 'RES-E04',
      newStartDate: '2026-12-09',
      newEndDate: '2026-12-13',
      additionalCostInr: 125000,
    },
    overtime: {
      additionalHoursPerDay: 2,
      numberOfDays: 4,
      estimatedCostInr: 72000,
    },
    taskResequencing: {
      selectedTaskIds: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
      strategy: 'overlap-parallel',
      sequenceOrder: ['APX-201-t1', 'APX-201-t2', 'APX-201-t3'],
    },
    status: 'Saved',
    updatedAt: 'Today, 10:35 AM',
    notes: 'Combines express dispatch from Nova Supply Co. with 2 hours/day of extended shifts to protect the Q1 launch date.',
  },
];

export const validateTaskSequence = (
  project: ConstructionProject,
  sequenceOrder: string[],
  strategy: ResequencingStrategy
): { valid: boolean; messages: string[] } => {
  const taskById = new Map(project.tasks.map((t) => [t.id, t]));
  const indexMap = new Map(sequenceOrder.map((id, idx) => [id, idx]));
  const messages: string[] = [];

  for (const id of sequenceOrder) {
    const task = taskById.get(id);
    if (!task) continue;
    const pos = indexMap.get(id) ?? 0;

    for (const depId of task.dependsOnIds ?? []) {
      const depPos = indexMap.get(depId);
      const depTask = taskById.get(depId);
      if (depPos !== undefined && depPos > pos) {
        messages.push(
          `Dependency conflict: "${task.title}" (${task.code}) cannot start before required step "${depTask?.title ?? depId}" (${depTask?.code ?? depId}).`
        );
      }
    }
  }

  if (sequenceOrder.length < 2) {
    messages.push('Select at least two tasks to test reordering.');
  } else if (messages.length === 0) {
    if (strategy === 'overlap-parallel') {
      messages.push(
        'Order respects required steps; prep work can run at the same time across open zones.'
      );
    } else if (strategy === 'fast-track-staging') {
      messages.push(
        'Parallel prep and compliance paperwork can move ahead early while keeping quality gates in order.'
      );
    } else {
      messages.push(
        'Proposed task order respects every required dependency in the operating schedule.'
      );
    }
  }

  return {
    valid: messages.every((m) => !m.startsWith('Dependency conflict') && !m.startsWith('Select at least')),
    messages,
  };
};

const resolveNodeStartDate = (
  node: RippleGraphNodeData,
  project: ConstructionProject
): string => {
  if (node.linkedTaskId) {
    const task = project.tasks.find((t) => t.id === node.linkedTaskId);
    if (task && task.startDate && task.startDate <= node.plannedDate) {
      return task.startDate;
    }
  }
  const defaultDur =
    node.recordType === 'Milestone'
      ? 1
      : node.recordType === 'Inspection'
      ? 2
      : node.recordType === 'Purchase Approval'
      ? 2
      : 4;
  return addWorkingDaysIso(node.plannedDate, -defaultDur);
};

export const evaluateSimulatorScenario = (
  scenario: SimulatorScenario,
  projects: ConstructionProject[],
  approvals: OperationalApproval[],
  resources: EnterpriseResource[]
): ScenarioEvaluationResult | null => {
  const project =
    projects.find((p) => p.id === scenario.projectId) ?? projects[0];
  if (!project) return null;

  const allDisruptions = getRippleDisruptionEvents(
    projects,
    approvals,
    resources,
    'All Organisations'
  );
  const disruption =
    allDisruptions.find((d) => d.id === scenario.disruptionId) ??
    allDisruptions.find((d) => d.projectId === project.id) ??
    allDisruptions[0];

  if (!disruption) return null;

  const baselineRipple = evaluateRippleDisruption(
    disruption,
    projects,
    approvals,
    resources,
    {
      sourceDelayDays: 0,
      additionalFloatDays: 0,
      clearApprovalBlocker: true,
      resolveResourceConflict: true,
    }
  );

  const forecastRipple = evaluateRippleDisruption(
    disruption,
    projects,
    approvals,
    resources
  );

  const enrichedResources = getAllEnrichedResources(
    resources,
    projects,
    project.organisation
  );
  const baseResourceSummary = computeResourceSummary(enrichedResources);
  const baselineUtilPct = baseResourceSummary.avgUtilisationPct;

  const liveDelay = Math.max(0, disruption.liveDelayDays);
  const sourceNode = forecastRipple.nodes.find((n) => n.isSource);
  const sourcePlannedDate = sourceNode?.plannedDate ?? TODAY_ISO;
  const sourceForecastDate = sourceNode?.forecastDate ?? addDaysIso(sourcePlannedDate, liveDelay);

  let proposedSourceDelay = liveDelay;
  let addedFloatDays = 0;
  let clearApprovalBlocker = false;
  let resolveResourceConflict = false;
  let additionalCostInr = 0;
  let utilisationDeltaPct = 0;
  const resourceChanges: string[] = [];
  const risksAndTradeoffs: ScenarioRiskTradeoff[] = [];
  let rationale = '';
  let dependencyValidation: { valid: boolean; messages: string[] } = {
    valid: true,
    messages: ['All task dependency constraints satisfied.'],
  };
  let equipmentAvailabilityCheck:
    | {
        equipmentName: string;
        hasConflict: boolean;
        hasMaintenanceClash: boolean;
        message: string;
      }
    | undefined;

  if (scenario.interventionType === 'alternate-supplier') {
    const sup =
      ALTERNATE_SUPPLIER_CATALOG.find(
        (s) => s.id === scenario.alternateSupplier.supplierId
      ) ?? getSuppliersForProject(project.id)[0];

    const deliveryDate = scenario.alternateSupplier.expectedDeliveryDate;
    const slipVsPlanned = Math.max(0, parseIsoDayDiff(deliveryDate, sourcePlannedDate));
    proposedSourceDelay = Math.min(liveDelay + 4, slipVsPlanned);
    clearApprovalBlocker = true;
    additionalCostInr = Math.max(0, scenario.alternateSupplier.additionalCostInr);
    utilisationDeltaPct = 0;

    resourceChanges.push(
      `Supplier switch: ${sup?.name ?? 'Backup supplier'} targeted for ${formatShortDate(deliveryDate)}.`
    );
    resourceChanges.push(
      'Active operations team stays on normal hours with no overtime needed.'
    );

    rationale = `Switching the order to ${sup?.name ?? 'the backup supplier'} for delivery on ${formatShortDate(deliveryDate)} moves the starting bottleneck from ${formatShortDate(sourceForecastDate)} to ${formatShortDate(addDaysIso(sourcePlannedDate, proposedSourceDelay))}, easing delays across all dependent tasks.`;

    risksAndTradeoffs.push({
      title: 'Order approval & quality check time',
      severity: 'Medium',
      detail:
        'A backup purchase order still needs budget sign-off and a quick receiving inspection before stock enters production.',
    });
    if (additionalCostInr > 150000) {
      risksAndTradeoffs.push({
        title: 'Higher price than original budget',
        severity: 'Medium',
        detail: `Extra spend of ${formatInrAmount(additionalCostInr)} is above the standard 1% supply buffer.`,
      });
    }
  } else if (scenario.interventionType === 'additional-workforce') {
    const { additionalWorkers, startDate, durationDays, additionalCostInr: labourCost } =
      scenario.additionalWorkforce;

    const startOffset = parseIsoDayDiff(startDate, TODAY_ISO);
    const mobilizationPenalty = startOffset > 3 ? 1 : 0;
    const workerDays = Math.max(0, additionalWorkers * durationDays);
    const rawCompression =
      workerDays >= 45 ? 3 : workerDays >= 24 ? 2 : workerDays >= 10 ? 1 : 0;
    addedFloatDays = Math.max(0, rawCompression - mobilizationPenalty);
    additionalCostInr = Math.max(0, labourCost);
    utilisationDeltaPct = Math.min(14, Math.max(2, Math.round(additionalWorkers * 0.7)));

    resourceChanges.push(
      `+${additionalWorkers} additional specialists onboarded on ${formatShortDate(startDate)} for ${durationDays} working days.`
    );
    resourceChanges.push(
      `Team workload expected to rise from ${baselineUtilPct}% to ${Math.min(100, baselineUtilPct + utilisationDeltaPct)}%.`
    );

    rationale = `Adding ${additionalWorkers} extra specialists starting ${formatShortDate(startDate)} for ${durationDays} days can trim about ${addedFloatDays} working ${addedFloatDays === 1 ? 'day' : 'days'} off execution time once supplies arrive, though it cannot remove an earlier delivery delay by itself.`;

    risksAndTradeoffs.push({
      title: 'Workspace congestion & supervision',
      severity: additionalWorkers >= 10 ? 'High' : 'Medium',
      detail:
        'Adding more staff to active operating zones requires extra onboarding briefings and closer shift supervision.',
    });
    if (startOffset > 3) {
      risksAndTradeoffs.push({
        title: 'Late team start date',
        severity: 'Medium',
        detail: `Starting on ${formatShortDate(startDate)} leaves less time to catch up before the next required readiness audit.`,
      });
    }
  } else if (scenario.interventionType === 'equipment-reassignment') {
    const { equipmentId, newStartDate, newEndDate, additionalCostInr: mobCost } =
      scenario.equipmentReassignment;

    const targetEqp = resources.find((r) => r.id === equipmentId);
    const conflictCheck = targetEqp
      ? checkAssignmentConflict(
          targetEqp,
          {
            projectId: project.id,
            startDate: newStartDate,
            endDate: newEndDate,
            allocationPct: 100,
          },
          projects
        )
      : { hasConflict: false, severity: 'none' as const, message: '' };

    const eqpName = targetEqp?.name ?? 'Selected Equipment';
    const hasConflict = conflictCheck.hasConflict;
    const hasMaintenanceClash =
      hasConflict && conflictCheck.message.toLowerCase().includes('maintenance');

    equipmentAvailabilityCheck = {
      equipmentName: eqpName,
      hasConflict,
      hasMaintenanceClash,
      message: hasConflict
        ? conflictCheck.message
        : `${eqpName} is free to move here from ${formatShortDate(newStartDate)} to ${formatShortDate(newEndDate)}.`,
    };

    const windowDays = Math.max(1, parseIsoDayDiff(newEndDate, newStartDate) + 1);
    additionalCostInr = Math.max(0, mobCost);

    if (!hasConflict) {
      resolveResourceConflict = true;
      if (disruption.sourceRecordType === 'Resource') {
        proposedSourceDelay = Math.max(0, liveDelay - Math.min(liveDelay, windowDays >= 4 ? 3 : 2));
      } else {
        addedFloatDays = windowDays >= 4 ? 2 : 1;
      }
      utilisationDeltaPct = 4;
      resourceChanges.push(
        `Reassign ${eqpName} to ${project.name} (${formatShortDate(newStartDate)} – ${formatShortDate(newEndDate)}).`
      );
      resourceChanges.push('Removes the equipment bottleneck without causing another double-booking.');
      rationale = `Reassigning ${eqpName} into the schedule from ${formatShortDate(newStartDate)} to ${formatShortDate(newEndDate)} clears the equipment bottleneck and recovers ${disruption.sourceRecordType === 'Resource' ? liveDelay - proposedSourceDelay : addedFloatDays} day(s) on the main timeline.`;
    } else {
      addedFloatDays = 0;
      utilisationDeltaPct = 9;
      resourceChanges.push(
        `Warning: ${eqpName} is already booked during ${formatShortDate(newStartDate)} – ${formatShortDate(newEndDate)}.`
      );
      rationale = `Because ${eqpName} has an existing ${hasMaintenanceClash ? 'scheduled service window' : 'booking on another initiative'} during those dates, moving it without picking new dates will not recover time and could delay another hub.`;
      risksAndTradeoffs.push({
        title: hasMaintenanceClash
          ? 'Scheduled maintenance conflict'
          : 'Double-booked across two initiatives',
        severity: 'High',
        detail: equipmentAvailabilityCheck.message,
      });
    }

    risksAndTradeoffs.push({
      title: 'Transfer & calibration time',
      severity: 'Low',
      detail:
        'Moving shared equipment between hubs requires a quick calibration check and operator handover before operations resume.',
    });
  } else if (scenario.interventionType === 'overtime') {
    const { additionalHoursPerDay, numberOfDays, estimatedCostInr } = scenario.overtime;
    const totalExtraHours = Math.max(0, additionalHoursPerDay * numberOfDays);
    const effectiveDaysRecovered = Math.min(
      3,
      Math.floor((totalExtraHours * 0.8) / 8)
    );
    addedFloatDays = effectiveDaysRecovered;
    additionalCostInr = Math.max(0, estimatedCostInr);
    utilisationDeltaPct = Math.min(12, Math.round(additionalHoursPerDay * 2.5));

    resourceChanges.push(
      `Current team works +${additionalHoursPerDay} extra hrs/day for ${numberOfDays} days (${totalExtraHours} total extra hours).`
    );
    resourceChanges.push(
      `Team workload rises by +${utilisationDeltaPct}% (accounting for slight fatigue during extended shifts).`
    );

    rationale = `Approving +${additionalHoursPerDay} extended shift hours per day over ${numberOfDays} working days (${totalExtraHours} extra hours) can win back up to ${effectiveDaysRecovered} working ${effectiveDaysRecovered === 1 ? 'day' : 'days'} without bringing in external service partners.`;

    risksAndTradeoffs.push({
      title: 'Team fatigue & quality checks',
      severity: additionalHoursPerDay >= 4 || numberOfDays >= 6 ? 'High' : 'Medium',
      detail:
        'Working longer than 10 hours/day increases the risk of errors and requires a quality lead on duty at the facility.',
    });
    risksAndTradeoffs.push({
      title: 'Extended shift compliance rules',
      severity: 'Low',
      detail:
        'Operating past 8:00 PM requires extended shift compliance sign-off and overnight support coverage.',
    });
  } else {
    const { sequenceOrder, strategy } = scenario.taskResequencing;
    dependencyValidation = validateTaskSequence(project, sequenceOrder, strategy);
    additionalCostInr = 0;
    utilisationDeltaPct = dependencyValidation.valid ? 2 : 0;

    if (dependencyValidation.valid) {
      addedFloatDays = strategy === 'overlap-parallel' ? 2 : 1;
      resourceChanges.push(
        `Reordered ${sequenceOrder.length} tasks using ${strategy === 'overlap-parallel' ? 'parallel prep work' : strategy === 'fast-track-staging' ? 'early parallel prep' : 'safe task reordering'}.`
      );
      resourceChanges.push('No extra budget, supplies, or overtime cost required.');
      rationale = `Reordering ${sequenceOrder.length} tasks while keeping required steps in sequence can save up to ${addedFloatDays} working ${addedFloatDays === 1 ? 'day' : 'days'} by finishing prep work in open zones while waiting on the bottleneck.`;
      risksAndTradeoffs.push({
        title: 'Closer team coordination needed',
        severity: strategy === 'overlap-parallel' ? 'Medium' : 'Low',
        detail:
          'Running prep work alongside active rollout needs tighter handoffs between teams to avoid rework.',
      });
    } else {
      addedFloatDays = 0;
      resourceChanges.push(
        'Cannot reorder because a required earlier step is placed after a dependent task — adjust the order.'
      );
      rationale =
        'This task order breaks a required dependency in the operating schedule; fix the order first to see potential time savings.';
      risksAndTradeoffs.push({
        title: 'Required step out of order',
        severity: 'High',
        detail: dependencyValidation.messages[0] ?? 'Task order conflicts with a required earlier step.',
      });
    }
  }

  // Paired secondary boost: extended shift overtime can be stacked onto any non-overtime intervention
  if (
    scenario.interventionType !== 'overtime' &&
    scenario.combinedOvertimeBoost
  ) {
    const ot = scenario.combinedOvertimeBoost;
    const otFloat = Math.min(
      2,
      Math.max(1, Math.floor((ot.additionalHoursPerDay * ot.numberOfDays) / 6))
    );
    addedFloatDays += otFloat;
    additionalCostInr += Math.max(0, ot.estimatedCostInr);
    utilisationDeltaPct += Math.min(8, Math.round(ot.additionalHoursPerDay * 2));
    resourceChanges.push(
      `Combined overtime boost: +${ot.additionalHoursPerDay}h/day for ${ot.numberOfDays} days (+${formatInrAmount(ot.estimatedCostInr)}).`
    );
    rationale = `${rationale} Adding +${ot.additionalHoursPerDay}h/day of overtime for ${ot.numberOfDays} days saves up to ${otFloat} more working ${otFloat === 1 ? 'day' : 'days'} on remaining follow-up work.`;
    risksAndTradeoffs.push({
      title: 'Combined shift fatigue & supervision',
      severity: ot.additionalHoursPerDay >= 4 ? 'High' : 'Low',
      detail: `Pairing overtime (+${ot.additionalHoursPerDay}h/day) with the main fix raises team workload and needs extended supervisor coverage.`,
    });
  }

  const proposedRipple = evaluateRippleDisruption(
    disruption,
    projects,
    approvals,
    resources,
    {
      sourceDelayDays: proposedSourceDelay,
      additionalFloatDays: addedFloatDays,
      clearApprovalBlocker,
      resolveResourceConflict,
    }
  );

  const timelineRows: ScenarioTaskTimelineRow[] = proposedRipple.nodes.map((propNode) => {
    const baseNode =
      baselineRipple.nodes.find((n) => n.id === propNode.id) ?? propNode;
    const fcNode =
      forecastRipple.nodes.find((n) => n.id === propNode.id) ?? propNode;

    const baselineStart = resolveNodeStartDate(baseNode, project);
    const baselineEnd = baseNode.plannedDate;

    const forecastStart =
      fcNode.delayDays > 0
        ? addWorkingDaysIso(baselineStart, fcNode.delayDays)
        : baselineStart;
    const forecastEnd = fcNode.forecastDate;

    const proposedStart =
      propNode.delayDays > 0
        ? addWorkingDaysIso(baselineStart, propNode.delayDays)
        : baselineStart;
    const proposedEnd = propNode.forecastDate;

    const deltaVsForecastDays = propNode.delayDays - fcNode.delayDays;

    const statusLabel =
      propNode.impactSeverity === 'confirmed-blocker'
        ? `Blocked (+${propNode.delayDays}d)`
        : propNode.impactSeverity === 'potential-risk'
        ? `At Risk${propNode.delayDays > 0 ? ` (+${propNode.delayDays}d)` : ''}`
        : propNode.impactSeverity === 'absorbed'
        ? 'Float absorbed'
        : propNode.isSource && propNode.delayDays > 0
        ? `Trigger (+${propNode.delayDays}d)`
        : 'On baseline';

    return {
      id: propNode.id,
      code: propNode.code,
      title: propNode.title,
      recordType: propNode.recordType,
      owner: propNode.owner,
      floatDays: propNode.floatDays,
      baselineStart,
      baselineEnd,
      forecastStart,
      forecastEnd,
      forecastDelayDays: fcNode.delayDays,
      proposedStart,
      proposedEnd,
      proposedDelayDays: propNode.delayDays,
      deltaVsForecastDays,
      statusLabel,
      isCritical: propNode.isCriticalPath || fcNode.isCriticalPath,
    };
  });

  const allDates: string[] = [];
  for (const row of timelineRows) {
    allDates.push(
      row.baselineStart,
      row.baselineEnd,
      row.forecastStart,
      row.forecastEnd,
      row.proposedStart,
      row.proposedEnd
    );
  }
  allDates.sort();
  const minDate = allDates[0] ?? '2026-12-01';
  const maxDate = allDates[allDates.length - 1] ?? '2026-12-26';
  const timelineWindowStart = addDaysIso(minDate, -1);
  const timelineWindowEnd = addDaysIso(maxDate, 2);

  const baseMs = baselineRipple.nodes.find((n) => n.recordType === 'Milestone');
  const fcMs = forecastRipple.nodes.find((n) => n.recordType === 'Milestone');
  const propMs = proposedRipple.nodes.find((n) => n.recordType === 'Milestone');

  const baseCompletionDate = baseMs?.plannedDate ?? '2026-12-22';
  const fcCompletionDate =
    fcMs?.forecastDate ??
    addDaysIso(baseCompletionDate, forecastRipple.metrics.milestoneMovementDays);
  const propCompletionDate =
    propMs?.forecastDate ??
    addDaysIso(baseCompletionDate, proposedRipple.metrics.milestoneMovementDays);

  const forecastDelayDays = forecastRipple.metrics.milestoneMovementDays;
  const proposedDelayDays = proposedRipple.metrics.milestoneMovementDays;
  const timeRecoveredVsForecastDays = forecastDelayDays - proposedDelayDays;
  const proposedUtilPct = Math.min(100, Math.max(0, baselineUtilPct + utilisationDeltaPct));

  return {
    scenario,
    project,
    disruption,
    baselineRipple,
    forecastRipple,
    proposedRipple,
    baseline: {
      completionDate: baseCompletionDate,
      milestoneName: baselineRipple.metrics.affectedMilestoneName,
      milestoneDate: baseCompletionDate,
      scheduleDelayDays: 0,
      additionalCostInr: 0,
      resourceUtilisationPct: baselineUtilPct,
      confirmedBlockers: 0,
    },
    currentForecast: {
      completionDate: fcCompletionDate,
      milestoneName: forecastRipple.metrics.affectedMilestoneName,
      milestoneDate: fcCompletionDate,
      scheduleDelayDays: forecastDelayDays,
      additionalCostInr: 0,
      resourceUtilisationPct: baselineUtilPct,
      confirmedBlockers: forecastRipple.metrics.confirmedBlockersCount,
    },
    proposed: {
      completionDate: propCompletionDate,
      milestoneName: proposedRipple.metrics.affectedMilestoneName,
      milestoneDate: propCompletionDate,
      scheduleDelayDays: proposedDelayDays,
      additionalCostInr,
      resourceUtilisationPct: proposedUtilPct,
      confirmedBlockers: proposedRipple.metrics.confirmedBlockersCount,
      timeRecoveredVsForecastDays,
      utilisationDeltaPct,
    },
    timelineRows,
    timelineWindowStart,
    timelineWindowEnd,
    impact: {
      timeRecoveredDays: timeRecoveredVsForecastDays,
      additionalExpenditureInr: additionalCostInr,
      resourceChanges,
      affectedTaskCount: timelineRows.filter(
        (r) => r.forecastDelayDays > 0 || r.proposedDelayDays > 0 || r.deltaVsForecastDays !== 0
      ).length,
      affectedMilestone: {
        name: proposedRipple.metrics.affectedMilestoneName,
        baselineDate: baseCompletionDate,
        forecastDate: fcCompletionDate,
        proposedDate: propCompletionDate,
        movementVsBaselineDays: proposedDelayDays,
        recoveredVsForecastDays: timeRecoveredVsForecastDays,
      },
      dependencyValidation,
      equipmentAvailabilityCheck,
      rationale,
      risksAndTradeoffs,
    },
  };
};

export const mapInterventionToApprovalCategory = (
  interventionType: InterventionType
): ApprovalCategory => {
  switch (interventionType) {
    case 'alternate-supplier':
      return 'Purchase Requests';
    case 'additional-workforce':
    case 'equipment-reassignment':
      return 'Resource Requests';
    case 'overtime':
      return 'Budget Variations';
    case 'task-resequencing':
      return 'Quality & Inspections';
  }
};
