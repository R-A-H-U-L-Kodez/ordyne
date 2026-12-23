export type ProjectStatus = 'On Track' | 'Attention' | 'At Risk' | 'Completed';

export type OrganisationName =
  | 'Stratos Operations'
  | 'Crestline Global';

export interface ProjectMilestone {
  id: string;
  title: string;
  phase: string;
  targetDate: string;
  status: 'Done' | 'Active' | 'Delayed' | 'Upcoming';
  owner: string;
  note?: string;
}

export type TaskStatusGroup = 'In Progress' | 'Blocked' | 'To Do' | 'Done';

export type BlockerReason =
  | 'Material delay'
  | 'Pending approval'
  | 'Resource unavailability'
  | 'Technical issue'
  | 'External dependency';

export const BLOCKER_REASONS: BlockerReason[] = [
  'Material delay',
  'Pending approval',
  'Resource unavailability',
  'Technical issue',
  'External dependency',
];

export interface TaskActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  message: string;
}

export interface ProjectTask {
  id: string;
  code: string;
  title: string;
  description: string;
  group: TaskStatusGroup;
  priority: 'High' | 'Medium' | 'Low';
  assignee: string;
  assigneeInitials: string;
  startDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  dueLabel: string;
  overdue?: boolean;
  progressPct: number;
  blockerReason?: BlockerReason;
  dependsOnIds?: string[];
  activityLog: TaskActivityEntry[];
  subtasks?: { id: string; code: string; title: string; done: boolean }[];
}

export interface ProjectResource {
  id: string;
  name: string;
  category: 'Workforce' | 'Heavy Plant' | 'Subcontractor' | 'Material Lot';
  allocation: string;
  utilisationPct: number;
  lead: string;
  status: 'Active' | 'Overbooked' | 'Delayed' | 'Standby';
}

export interface ProjectDocument {
  id: string;
  code: string;
  title: string;
  category: 'Drawing' | 'BOQ' | 'Permit' | 'Procurement';
  revision: string;
  updatedAt: string;
  size: string;
  status: 'Approved' | 'Under Review' | 'Pending Sign-off';
}

export interface ProjectRisk {
  id: string;
  code: string;
  title: string;
  category: 'Procurement' | 'Schedule' | 'Resource' | 'Safety';
  severity: 'High' | 'Medium' | 'Low';
  impact: string;
  mitigation: string;
  owner: string;
  status: 'Open' | 'Mitigating' | 'Closed';
}

export interface ProjectActivity {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  status: 'Completed' | 'Delayed' | 'Ongoing';
}

export interface ConstructionProject {
  id: string;
  name: string;
  organisation: OrganisationName;
  sector: 'Manufacturing' | 'Supply Chain' | 'Retail & Distribution' | 'Energy & Operations';
  location: string;
  manager: string;
  managerInitials: string;
  progressPct: number;
  status: ProjectStatus;
  budgetAllocatedCr: number;
  budgetSpentCr: number;
  startDate: string;
  startYear: number;
  expectedCompletion: string;
  completionYear: number;
  nextMilestone: string;
  nextMilestoneDue: string;
  delayCallout?: string;
  teamMembers: { initials: string; name: string; tone: string }[];
  updatedAgo: string;
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  resources: ProjectResource[];
  documents: ProjectDocument[];
  risks: ProjectRisk[];
  activity: ProjectActivity[];
}

export const ORGANISATIONS: OrganisationName[] = [
  'Stratos Operations',
  'Crestline Global',
];

export const SITE_TEAM_DIRECTORY: string[] = [
  'Zeus Calder',
  'Marcus Vance',
  'Claire Bennett',
  'Liam Mercer',
  'Owen Gallagher',
  'Hannah Lin',
  'Nadia Okafor',
  'Lucas Carter',
  'Sofia Alvarez',
  'Ethan Cole',
  'Gabriel Novak',
  'Julian Reid',
  'Maya Sterling',
];

export const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'OR';

export const formatCrores = (val: number): string => {
  if (activeDisplayCurrency === 'INR') {
    return `₹${val.toFixed(1)} Cr`;
  }
  return formatInrAmount(val * 10_000_000);
};

const buildSeededTasks = (
  id: string,
  name: string,
  manager: string,
  managerInitials: string,
  status: ProjectStatus,
  nextMilestone: string
): ProjectTask[] => {
  const isCompleted = status === 'Completed';
  const isDelayed = status === 'At Risk' || status === 'Attention';

  // Signature Ordyne Ripple chain: Component shipment -> Line A final assembly -> Quality & readiness sign-off
  if (id === 'APX-201') {
    return [
      {
        id: 'APX-201-t1',
        code: 'APX-201-14',
        title: 'Key component shipment for Line A',
        description:
          'Confirm supplier quality check, shipping papers, and deliver the core component batch to the North Hub intake dock.',
        group: 'Blocked',
        priority: 'High',
        assignee: 'Zeus Calder',
        assigneeInitials: 'ZC',
        startDate: '2026-11-26',
        dueDate: '2026-12-05',
        dueLabel: 'Overdue 3d',
        overdue: true,
        progressPct: 35,
        blockerReason: 'Material delay',
        dependsOnIds: [],
        activityLog: [
          {
            id: 'APX-201-t1-a1',
            timestamp: 'Today, 09:30 AM',
            actor: 'Zeus Calder',
            message: 'Marked Blocked — Material delay (key component shipment delayed by 3 days)',
          },
          {
            id: 'APX-201-t1-a2',
            timestamp: '04 Dec, 04:15 PM',
            actor: 'Marcus Vance',
            message: 'Approved priority dock receiving slot for Line A batch',
          },
        ],
        subtasks: [
          {
            id: 'APX-201-st1',
            code: 'APX-201-14A',
            title: 'Confirm supplier quality certificate & shipping receipt',
            done: true,
          },
          {
            id: 'APX-201-st2',
            code: 'APX-201-14B',
            title: 'Update assembly floor schedule for batch handover',
            done: false,
          },
        ],
      },
      {
        id: 'APX-201-t2',
        code: 'APX-201-19',
        title: 'Line A final assembly & integration',
        description:
          'Complete core unit assembly on Production Line A, connect control modules, and run initial diagnostics.',
        group: 'In Progress',
        priority: 'High',
        assignee: 'Lucas Carter',
        assigneeInitials: 'LC',
        startDate: '2026-12-01',
        dueDate: '2026-12-07',
        dueLabel: 'Overdue 1d',
        overdue: true,
        progressPct: 48,
        dependsOnIds: ['APX-201-t1'],
        activityLog: [
          {
            id: 'APX-201-t2-a1',
            timestamp: 'Today, 10:12 AM',
            actor: 'Lucas Carter',
            message: 'Workstations are staged; waiting on component shipment from APX-201-14',
          },
        ],
      },
      {
        id: 'APX-201-t3',
        code: 'APX-201-23',
        title: 'Quality & launch readiness sign-off',
        description:
          'Final compliance review with the quality assurance team before clearing Line A for full-scale launch.',
        group: 'To Do',
        priority: 'High',
        assignee: 'Marcus Vance',
        assigneeInitials: 'MV',
        startDate: '2026-12-10',
        dueDate: '2026-12-14',
        dueLabel: 'Due 14 Dec',
        overdue: false,
        progressPct: 0,
        dependsOnIds: ['APX-201-t2'],
        activityLog: [
          {
            id: 'APX-201-t3-a1',
            timestamp: 'Yesterday, 05:20 PM',
            actor: 'Marcus Vance',
            message: 'Quality audit slot booked, waiting on Line A assembly to finish',
          },
        ],
      },
      {
        id: 'APX-201-t4',
        code: 'APX-201-27',
        title: 'Weekly operations & workplace safety check',
        description:
          'Complete Production Line A weekly equipment safety audit and update the compliance log.',
        group: 'Done',
        priority: 'Low',
        assignee: 'Ethan Cole',
        assigneeInitials: 'EC',
        startDate: '2026-11-28',
        dueDate: '2026-12-03',
        dueLabel: 'Completed',
        overdue: false,
        progressPct: 100,
        dependsOnIds: [],
        activityLog: [
          {
            id: 'APX-201-t4-a1',
            timestamp: '03 Dec, 02:10 PM',
            actor: 'Ethan Cole',
            message: 'Signed off weekly safety log with no issues found',
          },
        ],
      },
    ];
  }

  // Secondary Ripple chain: Purchase approval -> Sorting system setup -> Throughput readiness test
  if (id === 'APX-204') {
    return [
      {
        id: 'APX-204-t1',
        code: 'APX-204-14',
        title: 'Purchase approval for automated sorting units',
        description:
          'Get final finance sign-off on the updated automated sorting units and conveyor equipment quote.',
        group: 'Blocked',
        priority: 'High',
        assignee: 'Claire Bennett',
        assigneeInitials: 'CB',
        startDate: '2026-11-27',
        dueDate: '2026-12-06',
        dueLabel: 'Overdue 2d',
        overdue: true,
        progressPct: 40,
        blockerReason: 'Pending approval',
        dependsOnIds: [],
        activityLog: [
          {
            id: 'APX-204-t1-a1',
            timestamp: 'Today, 08:45 AM',
            actor: 'Claire Bennett',
            message: 'Marked Blocked — Pending approval from finance review team',
          },
        ],
      },
      {
        id: 'APX-204-t2',
        code: 'APX-204-19',
        title: 'Zone B conveyor & sorting line installation',
        description:
          'Install main sorting units and routing conveyors across Zone B inbound and outbound lanes.',
        group: 'In Progress',
        priority: 'High',
        assignee: 'Zeus Calder',
        assigneeInitials: 'ZC',
        startDate: '2026-12-01',
        dueDate: '2026-12-07',
        dueLabel: 'Overdue 1d',
        overdue: true,
        progressPct: 52,
        dependsOnIds: ['APX-204-t1'],
        activityLog: [
          {
            id: 'APX-204-t2-a1',
            timestamp: 'Yesterday, 06:05 PM',
            actor: 'Zeus Calder',
            message: 'Floor tracks are mounted; sorting units waiting on purchase order approval',
          },
        ],
      },
      {
        id: 'APX-204-t3',
        code: 'APX-204-23',
        title: 'Zone B throughput & readiness test',
        description:
          'Run peak-volume package routing trials and confirm sorting accuracy before going live.',
        group: 'To Do',
        priority: 'Medium',
        assignee: 'Sofia Alvarez',
        assigneeInitials: 'SA',
        startDate: '2026-12-11',
        dueDate: '2026-12-16',
        dueLabel: 'Due 16 Dec',
        overdue: false,
        progressPct: 0,
        dependsOnIds: ['APX-204-t2'],
        activityLog: [
          {
            id: 'APX-204-t3-a1',
            timestamp: '05 Dec, 11:30 AM',
            actor: 'Sofia Alvarez',
            message: 'Operations testing team scheduled once sorting installation finishes',
          },
        ],
      },
      {
        id: 'APX-204-t4',
        code: 'APX-204-27',
        title: 'Loading bay floor & capacity certification',
        description: 'Verify load-bearing capacity and scanner calibration results for Zone B docks.',
        group: 'Done',
        priority: 'Medium',
        assignee: 'Lucas Carter',
        assigneeInitials: 'LC',
        startDate: '2026-11-24',
        dueDate: '2026-12-02',
        dueLabel: 'Completed',
        overdue: false,
        progressPct: 100,
        dependsOnIds: [],
        activityLog: [
          {
            id: 'APX-204-t4-a1',
            timestamp: '02 Dec, 03:40 PM',
            actor: 'Lucas Carter',
            message: 'Uploaded passing capacity certification report',
          },
        ],
      },
    ];
  }

  // Third Ripple chain: Shared specialist unit conflict -> Zone 3 calibration -> Full load stress test
  if (id === 'APX-211') {
    return [
      {
        id: 'APX-211-t1',
        code: 'APX-211-14',
        title: 'Assign Automated Assembly Unit #02 & shift crew',
        description:
          'Assign a certified operations team and resolve the double-booked equipment schedule at East Region Zone 3.',
        group: 'Blocked',
        priority: 'High',
        assignee: 'Owen Gallagher',
        assigneeInitials: 'OG',
        startDate: '2026-11-25',
        dueDate: '2026-12-04',
        dueLabel: 'Overdue 4d',
        overdue: true,
        progressPct: 25,
        blockerReason: 'Resource unavailability',
        dependsOnIds: [],
        activityLog: [
          {
            id: 'APX-211-t1-a1',
            timestamp: 'Today, 09:05 AM',
            actor: 'Owen Gallagher',
            message: 'Marked Blocked — Resource unavailability (specialist unit booked on two hubs)',
          },
        ],
      },
      {
        id: 'APX-211-t2',
        code: 'APX-211-19',
        title: 'Zone 3 automation modules & calibration',
        description:
          'Mount automated storage modules and calibrate positioning sensors across Zone 3 bays.',
        group: 'In Progress',
        priority: 'High',
        assignee: 'Ethan Cole',
        assigneeInitials: 'EC',
        startDate: '2026-12-02',
        dueDate: '2026-12-07',
        dueLabel: 'Overdue 1d',
        overdue: true,
        progressPct: 42,
        dependsOnIds: ['APX-211-t1'],
        activityLog: [
          {
            id: 'APX-211-t2-a1',
            timestamp: 'Yesterday, 05:10 PM',
            actor: 'Ethan Cole',
            message: '40% of storage bays staged; remaining setups waiting on specialist unit and crew',
          },
        ],
      },
      {
        id: 'APX-211-t3',
        code: 'APX-211-23',
        title: 'Zone 3 full-load stress test & quality check',
        description:
          'Run end-to-end automated fulfillment load tests with backup power and monitoring active.',
        group: 'To Do',
        priority: 'High',
        assignee: 'Zeus Calder',
        assigneeInitials: 'ZC',
        startDate: '2026-12-10',
        dueDate: '2026-12-13',
        dueLabel: 'Due in 5d',
        overdue: false,
        progressPct: 0,
        dependsOnIds: ['APX-211-t2'],
        activityLog: [
          {
            id: 'APX-211-t3-a1',
            timestamp: '06 Dec, 01:15 PM',
            actor: 'Zeus Calder',
            message: 'Test batch reserved, waiting on Zone 3 module calibration',
          },
        ],
      },
      {
        id: 'APX-211-t4',
        code: 'APX-211-27',
        title: 'Safety check on Zone 2 rack locks & sensors',
        description: 'Complete and log safety interlock verification across Zone 2 automated bays.',
        group: 'Done',
        priority: 'Medium',
        assignee: 'Lucas Carter',
        assigneeInitials: 'LC',
        startDate: '2026-11-26',
        dueDate: '2026-12-01',
        dueLabel: 'Completed',
        overdue: false,
        progressPct: 100,
        dependsOnIds: [],
        activityLog: [
          {
            id: 'APX-211-t4-a1',
            timestamp: '01 Dec, 04:50 PM',
            actor: 'Lucas Carter',
            message: 'All 12 bay safety interlocks passed verification checks',
          },
        ],
      },
    ];
  }

  // Generic deterministic tasks for remaining projects
  const isBlockedProject = id === 'APX-218' || id === 'APX-228' || id === 'VNG-305';
  const blockerReasonForProject: BlockerReason | undefined =
    id === 'APX-218'
      ? 'Technical issue'
      : id === 'APX-228'
      ? 'External dependency'
      : id === 'VNG-305'
      ? 'Pending approval'
      : undefined;

  const t1Due = isCompleted ? '2026-11-20' : isBlockedProject ? '2026-12-06' : '2026-12-11';
  const t2Due = isCompleted ? '2026-11-24' : '2026-12-10';
  const t3Due = isCompleted ? '2026-11-28' : '2026-12-16';
  const t4Due = '2026-12-02';

  const assignT2ToCurrentUser = id === 'APX-207' || id === 'APX-218' || id === 'APX-225';

  return [
    {
      id: `${id}-t1`,
      code: `${id}-14`,
      title: `Confirm vendor delivery for ${nextMilestone.toLowerCase()}`,
      description: `Coordinate delivery timing, intake staging, and quality check readiness for ${name}.`,
      group: isCompleted ? 'Done' : isBlockedProject ? 'Blocked' : 'In Progress',
      priority: isDelayed ? 'High' : 'Medium',
      assignee: manager,
      assigneeInitials: managerInitials,
      startDate: '2026-11-28',
      dueDate: t1Due,
      dueLabel: isCompleted ? 'Completed' : isBlockedProject ? 'Overdue 2d' : 'Due in 3d',
      overdue: !isCompleted && isBlockedProject,
      progressPct: isCompleted ? 100 : isBlockedProject ? 35 : 64,
      blockerReason: isCompleted ? undefined : blockerReasonForProject,
      dependsOnIds: [],
      activityLog: [
        {
          id: `${id}-t1-a1`,
          timestamp: 'Yesterday, 03:15 PM',
          actor: manager,
          message: isBlockedProject
            ? `Flagged blocker (${blockerReasonForProject}) and alerted procurement desk`
            : 'Confirmed inventory readiness with regional operations lead',
        },
      ],
      subtasks: [
        {
          id: `${id}-st1`,
          code: `${id}-14A`,
          title: 'Confirm supplier quality certificate & dispatch receipt',
          done: true,
        },
        {
          id: `${id}-st2`,
          code: `${id}-14B`,
          title: 'Update operations shift schedule for area handover',
          done: isCompleted,
        },
      ],
    },
    {
      id: `${id}-t2`,
      code: `${id}-19`,
      title: 'Complete independent output & quality audit',
      description: `Run standard performance, reliability, and quality assurance checks across active zones on ${name}.`,
      group: isCompleted ? 'Done' : 'In Progress',
      priority: 'High',
      assignee: assignT2ToCurrentUser ? 'Zeus Calder' : 'Lucas Carter',
      assigneeInitials: assignT2ToCurrentUser ? 'ZC' : 'LC',
      startDate: '2026-12-03',
      dueDate: t2Due,
      dueLabel: isCompleted ? 'Completed' : 'Due in 2d',
      overdue: false,
      progressPct: isCompleted ? 100 : 58,
      dependsOnIds: isBlockedProject ? [`${id}-t1`] : [],
      activityLog: [
        {
          id: `${id}-t2-a1`,
          timestamp: 'Today, 10:05 AM',
          actor: assignT2ToCurrentUser ? 'Zeus Calder' : 'Lucas Carter',
          message: 'Audit checkpoints prepared across active zones; quality review scheduled',
        },
      ],
    },
    {
      id: `${id}-t3`,
      code: `${id}-23`,
      title: 'Approve updated equipment & rollout cost plan',
      description: `Review updated resource quantities and sign off the revised budget note for ${name}.`,
      group: isCompleted ? 'Done' : 'To Do',
      priority: 'Medium',
      assignee: 'Sofia Alvarez',
      assigneeInitials: 'SA',
      startDate: '2026-12-10',
      dueDate: t3Due,
      dueLabel: isCompleted ? 'Completed' : 'Due 16 Dec',
      overdue: false,
      progressPct: isCompleted ? 100 : 0,
      dependsOnIds: isBlockedProject ? [`${id}-t2`] : [],
      activityLog: [
        {
          id: `${id}-t3-a1`,
          timestamp: '05 Dec, 11:00 AM',
          actor: 'Sofia Alvarez',
          message: 'Updated operational cost sheet ready for review',
        },
      ],
    },
    {
      id: `${id}-t4`,
      code: `${id}-27`,
      title: 'Weekly equipment & compliance check',
      description: `Review equipment readiness, floor safety, and operational compliance at ${name}.`,
      group: 'Done',
      priority: 'Low',
      assignee: 'Ethan Cole',
      assigneeInitials: 'EC',
      startDate: '2026-11-26',
      dueDate: t4Due,
      dueLabel: 'Completed',
      overdue: false,
      progressPct: 100,
      dependsOnIds: [],
      activityLog: [
        {
          id: `${id}-t4-a1`,
          timestamp: '02 Dec, 04:45 PM',
          actor: 'Ethan Cole',
          message: 'Weekly compliance checklist completed and filed',
        },
      ],
    },
  ];
};

const buildDefaultWorkspace = (
  id: string,
  name: string,
  manager: string,
  managerInitials: string,
  status: ProjectStatus,
  progressPct: number,
  nextMilestone: string,
  delayCallout?: string
): Pick<
  ConstructionProject,
  'milestones' | 'tasks' | 'resources' | 'documents' | 'risks' | 'activity'
> => {
  const isCompleted = status === 'Completed';
  const isDelayed = status === 'At Risk' || status === 'Attention';

  return {
    milestones: [
      {
        id: `${id}-m1`,
        title: 'Program charter & readiness assessment',
        phase: 'Phase 1 · Planning',
        targetDate: '18 Mar 2025',
        status: 'Done',
        owner: manager,
      },
      {
        id: `${id}-m2`,
        title: 'Core infrastructure & vendor onboarding',
        phase: 'Phase 2 · Setup',
        targetDate: '22 Jul 2025',
        status: 'Done',
        owner: 'Lucas Carter',
      },
      {
        id: `${id}-m3`,
        title: 'Primary systems deployment & staging',
        phase: 'Phase 3 · Rollout',
        targetDate: '14 Feb 2026',
        status: progressPct >= 75 ? 'Done' : 'Active',
        owner: manager,
      },
      {
        id: `${id}-m4`,
        title: nextMilestone,
        phase: 'Phase 4 · Integration & QA',
        targetDate: '28 Aug 2026',
        status: isCompleted ? 'Done' : isDelayed ? 'Delayed' : 'Active',
        owner: 'Gabriel Novak',
        note: delayCallout,
      },
      {
        id: `${id}-m5`,
        title: 'Final readiness sign-off & full go-live',
        phase: 'Phase 5 · Handover',
        targetDate: '19 Nov 2026',
        status: isCompleted ? 'Done' : 'Upcoming',
        owner: manager,
      },
    ],
    tasks: buildSeededTasks(
      id,
      name,
      manager,
      managerInitials,
      status,
      nextMilestone
    ),
    resources: [
      {
        id: `${id}-r1`,
        name: 'Core Operations Team (48 staff)',
        category: 'Workforce',
        allocation: '48 / 50 active',
        utilisationPct: isCompleted ? 0 : 86,
        lead: manager,
        status: isCompleted ? 'Standby' : 'Active',
      },
      {
        id: `${id}-r2`,
        name: 'Systems Integration Partner Team',
        category: 'Subcontractor',
        allocation: '18 specialists',
        utilisationPct: isCompleted ? 0 : isDelayed ? 94 : 74,
        lead: 'CoreSystems Partners',
        status: isCompleted ? 'Standby' : isDelayed ? 'Overbooked' : 'Active',
      },
      {
        id: `${id}-r3`,
        name: 'Automated Assembly Unit #02',
        category: 'Heavy Plant',
        allocation: '2 shifts / day',
        utilisationPct: isCompleted ? 0 : 82,
        lead: 'Shared Asset Pool',
        status: isCompleted ? 'Standby' : 'Active',
      },
      {
        id: `${id}-r4`,
        name: 'Core Component & Module Batch #44',
        category: 'Material Lot',
        allocation: 'Full rollout batch',
        utilisationPct: isDelayed ? 40 : 100,
        lead: 'Procurement Desk',
        status: isDelayed ? 'Delayed' : 'Active',
      },
    ],
    documents: [
      {
        id: `${id}-d1`,
        code: `PLN-${id.slice(-3)}-OP`,
        title: `${name} — Operational Rollout Blueprint`,
        category: 'Drawing',
        revision: 'Rev 4',
        updatedAt: '2 days ago',
        size: '6.4 MB',
        status: 'Approved',
      },
      {
        id: `${id}-d2`,
        code: `EST-${id.slice(-3)}-09`,
        title: 'Updated Equipment & Deployment Budget Plan (Q3)',
        category: 'BOQ',
        revision: 'Rev 2',
        updatedAt: '5 days ago',
        size: '1.8 MB',
        status: isDelayed ? 'Pending Sign-off' : 'Approved',
      },
      {
        id: `${id}-d3`,
        code: `PO-${id.slice(-3)}-412`,
        title: 'Vendor Purchase Order — Core Components & Control Units',
        category: 'Procurement',
        revision: 'v1.2',
        updatedAt: '1 week ago',
        size: '920 KB',
        status: 'Under Review',
      },
      {
        id: `${id}-d4`,
        code: `CMP-${id.slice(-3)}-QA`,
        title: 'Safety, Quality & Regulatory Readiness Certificate',
        category: 'Permit',
        revision: 'Final',
        updatedAt: '12 days ago',
        size: '2.1 MB',
        status: 'Approved',
      },
    ],
    risks: [
      {
        id: `${id}-rk1`,
        code: `RSK-${id.slice(-3)}-01`,
        title:
          delayCallout ??
          'Inbound vendor transit delay risk for key equipment modules',
        category: isDelayed ? 'Procurement' : 'Schedule',
        severity: status === 'At Risk' ? 'High' : isDelayed ? 'Medium' : 'Low',
        impact:
          status === 'At Risk'
            ? '3–5 day delay to readiness sign-off and launch milestone'
            : 'Minor 1–2 day schedule buffer used',
        mitigation:
          'Split the order with an express backup supplier and stage parallel prep work early.',
        owner: manager,
        status: isCompleted ? 'Closed' : isDelayed ? 'Open' : 'Mitigating',
      },
      {
        id: `${id}-rk2`,
        code: `RSK-${id.slice(-3)}-02`,
        title: 'Shared specialist equipment overlap during peak shift windows',
        category: 'Resource',
        severity: 'Medium',
        impact: 'Up to 4 hours of shift idle time across connected hubs',
        mitigation: 'Shifted secondary equipment calibration runs to the 6:00–9:00 AM window.',
        owner: 'Ethan Cole',
        status: isCompleted ? 'Closed' : 'Mitigating',
      },
    ],
    activity: [
      {
        id: `${id}-ac1`,
        timestamp: 'Today, 10:42 AM',
        actor: manager,
        action: 'Updated milestone progress & readiness notes',
        target: nextMilestone,
        status: isDelayed ? 'Delayed' : 'Ongoing',
      },
      {
        id: `${id}-ac2`,
        timestamp: 'Yesterday, 04:15 PM',
        actor: 'Lucas Carter',
        action: 'Uploaded passing quality & performance audit report',
        target: 'Operations Quality Check',
        status: 'Completed',
      },
      {
        id: `${id}-ac3`,
        timestamp: '2 days ago',
        actor: 'Sofia Alvarez',
        action: 'Sent updated vendor cost plan for executive approval',
        target: `EST-${id.slice(-3)}-09`,
        status: isDelayed ? 'Delayed' : 'Completed',
      },
    ],
  };
};

const TEAM_PALETTE = [
  'bg-[#0F766E] text-white',
  'bg-[#E8663A] text-white',
  'bg-[#3B6D8C] text-white',
  'bg-[#52525B] text-white',
];

const makeProject = (
  base: Omit<
    ConstructionProject,
    'milestones' | 'tasks' | 'resources' | 'documents' | 'risks' | 'activity' | 'teamMembers'
  >
): ConstructionProject => ({
  ...base,
  teamMembers: [
    { initials: base.managerInitials, name: base.manager, tone: TEAM_PALETTE[0] },
    { initials: 'LC', name: 'Lucas Carter', tone: TEAM_PALETTE[1] },
    { initials: 'SA', name: 'Sofia Alvarez', tone: TEAM_PALETTE[2] },
    { initials: 'EC', name: 'Ethan Cole', tone: TEAM_PALETTE[3] },
  ],
  ...buildDefaultWorkspace(
    base.id,
    base.name,
    base.manager,
    base.managerInitials,
    base.status,
    base.progressPct,
    base.nextMilestone,
    base.delayCallout
  ),
});

export const INITIAL_OPERATIONS_PROJECTS: ConstructionProject[] = [
  // Stratos Operations — 12 active (7 On Track, 3 Attention, 2 At Risk) + 2 Completed = 14 total
  makeProject({
    id: 'APX-201',
    name: 'Product Launch — Production Line A',
    organisation: 'Stratos Operations',
    sector: 'Manufacturing',
    location: 'North Hub',
    manager: 'Marcus Vance',
    managerInitials: 'MV',
    progressPct: 74,
    status: 'At Risk',
    budgetAllocatedCr: 64.0,
    budgetSpentCr: 49.3,
    startDate: '12 Jan 2025',
    startYear: 2025,
    expectedCompletion: '30 Nov 2026',
    completionYear: 2026,
    nextMilestone: 'Line A assembly & quality readiness check',
    nextMilestoneDue: '12d',
    delayCallout: 'Key component shipment delayed by 3 days',
    updatedAgo: '18m ago',
  }),
  makeProject({
    id: 'APX-204',
    name: 'Regional Distribution Center Expansion',
    organisation: 'Stratos Operations',
    sector: 'Supply Chain',
    location: 'Central Hub',
    manager: 'Claire Bennett',
    managerInitials: 'CB',
    progressPct: 68,
    status: 'Attention',
    budgetAllocatedCr: 92.5,
    budgetSpentCr: 61.2,
    startDate: '04 Feb 2025',
    startYear: 2025,
    expectedCompletion: '18 Dec 2026',
    completionYear: 2026,
    nextMilestone: 'Automated sorting & conveyor launch',
    nextMilestoneDue: '9d',
    delayCallout: 'Purchase approval pending for sorting units',
    updatedAgo: '42m ago',
  }),
  makeProject({
    id: 'APX-207',
    name: 'Packaging Line Modernization — Plant B',
    organisation: 'Stratos Operations',
    sector: 'Manufacturing',
    location: 'West Region',
    manager: 'Liam Mercer',
    managerInitials: 'LM',
    progressPct: 88,
    status: 'On Track',
    budgetAllocatedCr: 54.0,
    budgetSpentCr: 45.9,
    startDate: '19 Nov 2024',
    startYear: 2024,
    expectedCompletion: '24 Sep 2026',
    completionYear: 2026,
    nextMilestone: 'Pilot packaging batch & quality audit',
    nextMilestoneDue: '16d',
    updatedAgo: '1h ago',
  }),
  makeProject({
    id: 'APX-211',
    name: 'Automated Warehouse Upgrade — Zone 3',
    organisation: 'Stratos Operations',
    sector: 'Supply Chain',
    location: 'East Region',
    manager: 'Owen Gallagher',
    managerInitials: 'OG',
    progressPct: 52,
    status: 'At Risk',
    budgetAllocatedCr: 71.0,
    budgetSpentCr: 44.8,
    startDate: '10 May 2025',
    startYear: 2025,
    expectedCompletion: '15 Mar 2027',
    completionYear: 2027,
    nextMilestone: 'Zone 3 calibration & load stress test',
    nextMilestoneDue: '6d',
    delayCallout: 'Schedule conflict for shared automation unit',
    updatedAgo: '2h ago',
  }),
  makeProject({
    id: 'APX-214',
    name: 'Flagship Store Rollout — Wave 2',
    organisation: 'Stratos Operations',
    sector: 'Retail & Distribution',
    location: 'Metro District',
    manager: 'Hannah Lin',
    managerInitials: 'HL',
    progressPct: 84,
    status: 'On Track',
    budgetAllocatedCr: 38.5,
    budgetSpentCr: 31.1,
    startDate: '22 Jan 2025',
    startYear: 2025,
    expectedCompletion: '12 Oct 2026',
    completionYear: 2026,
    nextMilestone: 'Store fixture setup & POS readiness',
    nextMilestoneDue: '14d',
    updatedAgo: '2h ago',
  }),
  makeProject({
    id: 'APX-218',
    name: 'Regional Operations & Backup Power Hub',
    organisation: 'Stratos Operations',
    sector: 'Energy & Operations',
    location: 'South Hub',
    manager: 'Marcus Vance',
    managerInitials: 'MV',
    progressPct: 61,
    status: 'Attention',
    budgetAllocatedCr: 29.0,
    budgetSpentCr: 19.4,
    startDate: '03 Jun 2025',
    startYear: 2025,
    expectedCompletion: '20 Jan 2027',
    completionYear: 2027,
    nextMilestone: 'Backup power compliance & load check',
    nextMilestoneDue: '11d',
    delayCallout: 'Compliance sign-off pushed back by 2 days',
    updatedAgo: '3h ago',
  }),
  makeProject({
    id: 'APX-221',
    name: 'Smart Assembly Wing — Phase 3',
    organisation: 'Stratos Operations',
    sector: 'Manufacturing',
    location: 'West Region',
    manager: 'Liam Mercer',
    managerInitials: 'LM',
    progressPct: 78,
    status: 'On Track',
    budgetAllocatedCr: 58.0,
    budgetSpentCr: 43.5,
    startDate: '15 Feb 2025',
    startYear: 2025,
    expectedCompletion: '05 Dec 2026',
    completionYear: 2026,
    nextMilestone: 'Robotic workstation alignment & handoff',
    nextMilestoneDue: '21d',
    updatedAgo: '4h ago',
  }),
  makeProject({
    id: 'APX-225',
    name: 'Automated Fleet Depot Expansion',
    organisation: 'Stratos Operations',
    sector: 'Supply Chain',
    location: 'North Hub',
    manager: 'Nadia Okafor',
    managerInitials: 'NO',
    progressPct: 76,
    status: 'On Track',
    budgetAllocatedCr: 34.2,
    budgetSpentCr: 24.6,
    startDate: '08 Apr 2025',
    startYear: 2025,
    expectedCompletion: '10 Nov 2026',
    completionYear: 2026,
    nextMilestone: 'Charging bay activation & route sync',
    nextMilestoneDue: '19d',
    updatedAgo: '5h ago',
  }),
  makeProject({
    id: 'APX-228',
    name: 'Campus Fiber & Connectivity Upgrade',
    organisation: 'Stratos Operations',
    sector: 'Energy & Operations',
    location: 'Central Hub',
    manager: 'Claire Bennett',
    managerInitials: 'CB',
    progressPct: 64,
    status: 'Attention',
    budgetAllocatedCr: 22.8,
    budgetSpentCr: 15.7,
    startDate: '19 Jul 2025',
    startYear: 2025,
    expectedCompletion: '28 Feb 2027',
    completionYear: 2027,
    nextMilestone: 'Network backbone cutover & failover check',
    nextMilestoneDue: '8d',
    delayCallout: 'External access clearance pending',
    updatedAgo: '6h ago',
  }),
  makeProject({
    id: 'APX-231',
    name: 'Facility Water & Sustainability Upgrade',
    organisation: 'Stratos Operations',
    sector: 'Energy & Operations',
    location: 'South Hub',
    manager: 'Nadia Okafor',
    managerInitials: 'NO',
    progressPct: 92,
    status: 'On Track',
    budgetAllocatedCr: 18.5,
    budgetSpentCr: 16.4,
    startDate: '10 Oct 2024',
    startYear: 2024,
    expectedCompletion: '14 Aug 2026',
    completionYear: 2026,
    nextMilestone: 'Efficiency audit & sustainability sign-off',
    nextMilestoneDue: '7d',
    updatedAgo: 'Yesterday',
  }),
  makeProject({
    id: 'APX-234',
    name: 'Customer Experience Center — Hub B',
    organisation: 'Stratos Operations',
    sector: 'Retail & Distribution',
    location: 'Coastal Hub',
    manager: 'Hannah Lin',
    managerInitials: 'HL',
    progressPct: 81,
    status: 'On Track',
    budgetAllocatedCr: 47.0,
    budgetSpentCr: 36.8,
    startDate: '27 Jan 2025',
    startYear: 2025,
    expectedCompletion: '22 Nov 2026',
    completionYear: 2026,
    nextMilestone: 'Showcase floor readiness & launch prep',
    nextMilestoneDue: '15d',
    updatedAgo: 'Yesterday',
  }),
  makeProject({
    id: 'APX-238',
    name: 'R&D Prototyping & Testing Lab',
    organisation: 'Stratos Operations',
    sector: 'Manufacturing',
    location: 'East Region',
    manager: 'Owen Gallagher',
    managerInitials: 'OG',
    progressPct: 72,
    status: 'On Track',
    budgetAllocatedCr: 62.0,
    budgetSpentCr: 42.1,
    startDate: '14 Mar 2025',
    startYear: 2025,
    expectedCompletion: '18 Apr 2027',
    completionYear: 2027,
    nextMilestone: 'Climate control & test bench calibration',
    nextMilestoneDue: '24d',
    updatedAgo: 'Yesterday',
  }),
  makeProject({
    id: 'APX-189',
    name: 'Regional Service Center Rollout',
    organisation: 'Stratos Operations',
    sector: 'Retail & Distribution',
    location: 'Central Hub',
    manager: 'Hannah Lin',
    managerInitials: 'HL',
    progressPct: 100,
    status: 'Completed',
    budgetAllocatedCr: 31.0,
    budgetSpentCr: 29.8,
    startDate: '06 Mar 2024',
    startYear: 2024,
    expectedCompletion: '28 Feb 2026',
    completionYear: 2026,
    nextMilestone: 'Full service launch & handover complete',
    nextMilestoneDue: 'Done',
    updatedAgo: '14d ago',
  }),
  makeProject({
    id: 'APX-192',
    name: 'Omnichannel Pickup Hub Launch',
    organisation: 'Stratos Operations',
    sector: 'Retail & Distribution',
    location: 'Metro District',
    manager: 'Liam Mercer',
    managerInitials: 'LM',
    progressPct: 100,
    status: 'Completed',
    budgetAllocatedCr: 42.5,
    budgetSpentCr: 41.2,
    startDate: '18 Apr 2024',
    startYear: 2024,
    expectedCompletion: '15 Apr 2026',
    completionYear: 2026,
    nextMilestone: 'Post-launch review & program close',
    nextMilestoneDue: 'Done',
    updatedAgo: '21d ago',
  }),

  // Crestline Global — secondary organisation for working org switcher
  makeProject({
    id: 'VNG-302',
    name: 'Global Logistics Hub — Bay 4',
    organisation: 'Crestline Global',
    sector: 'Supply Chain',
    location: 'Coastal Hub',
    manager: 'Julian Reid',
    managerInitials: 'JR',
    progressPct: 79,
    status: 'On Track',
    budgetAllocatedCr: 84.0,
    budgetSpentCr: 64.5,
    startDate: '11 Feb 2025',
    startYear: 2025,
    expectedCompletion: '30 Dec 2026',
    completionYear: 2026,
    nextMilestone: 'High-density storage bay readiness check',
    nextMilestoneDue: '10d',
    updatedAgo: '1h ago',
  }),
  makeProject({
    id: 'VNG-305',
    name: 'Cross-Region Fulfillment Network Rollout',
    organisation: 'Crestline Global',
    sector: 'Retail & Distribution',
    location: 'Metro District',
    manager: 'Maya Sterling',
    managerInitials: 'MS',
    progressPct: 58,
    status: 'Attention',
    budgetAllocatedCr: 118.0,
    budgetSpentCr: 74.2,
    startDate: '02 May 2025',
    startYear: 2025,
    expectedCompletion: '15 Jun 2027',
    completionYear: 2027,
    nextMilestone: 'Fleet tracking hardware & network sync',
    nextMilestoneDue: '13d',
    delayCallout: 'Hardware order approval & unit check queued',
    updatedAgo: '3h ago',
  }),
  makeProject({
    id: 'VNG-309',
    name: 'Cold-Chain Fulfillment Center',
    organisation: 'Crestline Global',
    sector: 'Supply Chain',
    location: 'South Hub',
    manager: 'Julian Reid',
    managerInitials: 'JR',
    progressPct: 100,
    status: 'Completed',
    budgetAllocatedCr: 52.0,
    budgetSpentCr: 50.6,
    startDate: '12 Jan 2024',
    startYear: 2024,
    expectedCompletion: '20 Mar 2026',
    completionYear: 2026,
    nextMilestone: 'Final testing & handover complete',
    nextMilestoneDue: 'Done',
    updatedAgo: '18d ago',
  }),
];

export type ApprovalCategory =
  | 'Purchase Requests'
  | 'Budget Variations'
  | 'Quality & Inspections'
  | 'Resource Requests';

export const APPROVAL_CATEGORIES: ApprovalCategory[] = [
  'Purchase Requests',
  'Budget Variations',
  'Quality & Inspections',
  'Resource Requests',
];

export type ApprovalStatus =
  | 'Pending'
  | 'Changes Requested'
  | 'Approved'
  | 'Rejected';

export interface ApprovalDocumentAttachment {
  id: string;
  code: string;
  name: string;
  docType: 'Vendor Quote' | 'Budget Change' | 'Inspection Report' | 'Submittal' | 'Resource Plan';
  revision: string;
  size: string;
  uploadedAt: string;
  summary: string;
  highlights: { label: string; value: string }[];
}

export interface ApprovalWorkflowStep {
  id: string;
  role: string;
  approver: string;
  status: 'Approved' | 'Pending' | 'Rejected' | 'Changes Requested' | 'Waiting';
  timestamp?: string;
  note?: string;
}

export interface ApprovalHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  note?: string;
}

export interface LifecycleStageItem {
  key: string;
  label: string;
  state: 'done' | 'current' | 'upcoming' | 'blocked';
}

export interface ApprovalSupplierResourceMeta {
  kind: 'procurement' | 'resource' | 'variation' | 'inspection';
  entityLabel: string;
  entityName: string;
  referenceCode: string;
  detailLine: string;
  currentStateLabel: string;
  stages: LifecycleStageItem[];
}

export interface OperationalApproval {
  id: string;
  code: string;
  title: string;
  category: ApprovalCategory;
  projectId: string;
  requestedBy: string;
  amountInr?: number;
  submittedDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  decidedDate?: string; // YYYY-MM-DD
  status: ApprovalStatus;
  description: string;
  justification: string;
  linkedTaskId?: string;
  linkedMilestoneTitle?: string;
  waitingActivity: string;
  potentialDelayImpact: string;
  supplierOrResource?: ApprovalSupplierResourceMeta;
  documents: ApprovalDocumentAttachment[];
  workflowSteps: ApprovalWorkflowStep[];
  history: ApprovalHistoryEntry[];
  decisionReason?: string;
}

export type DisplayCurrencyCode = 'INR' | 'USD' | 'AED' | 'GBP' | 'EUR';

let activeDisplayCurrency: DisplayCurrencyCode = 'INR';

const CURRENCY_CONFIG: Record<
  DisplayCurrencyCode,
  { symbol: string; perInr: number; locale: string; compactIndian: boolean }
> = {
  INR: { symbol: '₹', perInr: 1, locale: 'en-IN', compactIndian: true },
  USD: { symbol: '$', perInr: 1 / 84, locale: 'en-US', compactIndian: false },
  EUR: { symbol: '€', perInr: 1 / 91, locale: 'en-IE', compactIndian: false },
  GBP: { symbol: '£', perInr: 1 / 106, locale: 'en-GB', compactIndian: false },
  AED: { symbol: 'AED ', perInr: 1 / 22.85, locale: 'en-AE', compactIndian: false },
};

export const setActiveDisplayCurrency = (currency: DisplayCurrencyCode) => {
  activeDisplayCurrency = currency in CURRENCY_CONFIG ? currency : 'INR';
};

export const getActiveDisplayCurrency = (): DisplayCurrencyCode =>
  activeDisplayCurrency;

export const getActiveCurrencySymbol = (): string =>
  CURRENCY_CONFIG[activeDisplayCurrency].symbol.trim();

export const convertInrToDisplayAmount = (amountInr: number): number =>
  Math.round(amountInr * CURRENCY_CONFIG[activeDisplayCurrency].perInr);

export const convertDisplayAmountToInr = (displayAmount: number): number =>
  Math.round(displayAmount / CURRENCY_CONFIG[activeDisplayCurrency].perInr);

export const formatInrAmount = (amountInr?: number): string => {
  if (amountInr === undefined || amountInr === null || Number.isNaN(amountInr)) {
    return '—';
  }
  const cfg = CURRENCY_CONFIG[activeDisplayCurrency];
  const converted = amountInr * cfg.perInr;
  const absVal = Math.abs(converted);
  const sign = converted < 0 ? '-' : '';

  if (cfg.compactIndian) {
    if (absVal >= 10000000) {
      return `${sign}${cfg.symbol}${(absVal / 10000000).toFixed(2)} Cr`;
    }
    if (absVal >= 100000) {
      return `${sign}${cfg.symbol}${(absVal / 100000).toFixed(1)} L`;
    }
    return `${sign}${cfg.symbol}${Math.round(absVal).toLocaleString(cfg.locale)}`;
  }

  if (absVal >= 1000000) {
    return `${sign}${cfg.symbol}${(absVal / 1000000).toFixed(2)}M`;
  }
  if (absVal >= 1000) {
    return `${sign}${cfg.symbol}${(absVal / 1000).toFixed(1)}K`;
  }
  return `${sign}${cfg.symbol}${Math.round(absVal).toLocaleString(cfg.locale)}`;
};

export const formatCurrencyText = (text: string): string => {
  if (activeDisplayCurrency === 'INR' || !text.includes('₹')) {
    return text;
  }
  return text.replace(
    /([+-]?)₹\s?([\d.,]+)\s*(Cr|L)\b/g,
    (_match, sign: string, numStr: string, unit: string) => {
      const numeric = parseFloat(numStr.replace(/,/g, ''));
      if (Number.isNaN(numeric)) return _match;
      const inr = unit === 'Cr' ? numeric * 10_000_000 : numeric * 100_000;
      return `${sign}${formatInrAmount(inr)}`;
    }
  );
};

export const getBudgetInputMeta = () => {
  const cfg = CURRENCY_CONFIG[activeDisplayCurrency];
  if (activeDisplayCurrency === 'INR') {
    return {
      unitLabel: '₹ Cr',
      defaultValue: '45',
      min: 5,
      step: 0.5,
      toCrores: (val: number) => Math.max(5, val),
    };
  }
  const sym = cfg.symbol.trim();
  const suffix = sym === 'AED' ? 'AED M' : `${sym}M`;
  return {
    unitLabel: suffix,
    defaultValue: ((45 * 10_000_000 * cfg.perInr) / 1_000_000).toFixed(1),
    min: 0.5,
    step: 0.1,
    toCrores: (val: number) =>
      Math.max(1, Number((((val * 1_000_000) / cfg.perInr) / 10_000_000).toFixed(1))),
  };
};

export const getApprovalInputMeta = () => {
  const cfg = CURRENCY_CONFIG[activeDisplayCurrency];
  if (activeDisplayCurrency === 'INR') {
    return {
      unitLabel: '₹ Lakhs',
      placeholder: 'e.g., 18.5',
      toInr: (val: number) => Math.round(val * 100_000),
    };
  }
  const sym = cfg.symbol.trim();
  const suffix = sym === 'AED' ? 'AED K' : `${sym}K`;
  return {
    unitLabel: suffix,
    placeholder: 'e.g., 25',
    toInr: (val: number) => Math.round((val * 1_000) / cfg.perInr),
  };
};

export const INITIAL_OPERATIONAL_APPROVALS: OperationalApproval[] = [
  {
    id: 'APR-401',
    code: 'APR-401',
    title: 'Backup component supplier approval (Apex Components → Nova Supply Co.)',
    category: 'Purchase Requests',
    projectId: 'APX-201',
    requestedBy: 'Marcus Vance',
    amountInr: 2860000,
    submittedDate: '2026-12-03',
    dueDate: '2026-12-06',
    status: 'Pending',
    description:
      'Approval to switch the Production Line A core component order from Apex Components (currently backordered) to Nova Supply Co., which has certified inventory ready to ship.',
    justification:
      'The primary supplier is 3 days behind schedule with no confirmed dispatch slot. Nova Supply Co. has certified stock ready for express shipment at +5% cost, preventing assembly line downtime.',
    linkedTaskId: 'APX-201-t1',
    linkedMilestoneTitle: 'Line A assembly & quality readiness check',
    waitingActivity:
      'Backup component purchase order cannot be released to Nova Supply Co. until finance approves.',
    potentialDelayImpact:
      'If approval slips further, component arrival will push Line A assembly behind schedule and put the Q1 product launch milestone at risk.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Proposed Supplier',
      entityName: 'Nova Supply Co. — Express Hub',
      referenceCode: 'PO-APX201-084',
      detailLine: 'Full Line A core component batch · Quality certified stock',
      currentStateLabel: 'Purchase Approval Pending',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'current' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
        { key: 'dispatch', label: 'Hub Dispatch', state: 'upcoming' },
        { key: 'receipt', label: 'Delivered to Facility', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-401-d1',
        code: 'QT-NOV-2026-19',
        name: 'Nova Supply Co. Price Comparison & Stock Confirmation.pdf',
        docType: 'Vendor Quote',
        revision: 'Rev 2',
        size: '1.8 MB',
        uploadedAt: '03 Dec 2026',
        summary:
          'Side-by-side price comparison against the original supplier order, confirming quality standards and ready-to-ship stock.',
        highlights: [
          { label: 'Quoted Total (incl. Tax)', value: '₹28.6 L' },
          { label: 'Cost Difference vs Original', value: '+₹1.4 L (+5.1%)' },
          { label: 'Estimated Delivery After Approval', value: '48 hours after confirmation' },
        ],
      },
      {
        id: 'apr-401-d2',
        code: 'QC-COMP-044',
        name: 'Component Quality & Compliance Test Certificate.pdf',
        docType: 'Submittal',
        revision: 'Rev 1',
        size: '2.4 MB',
        uploadedAt: '03 Dec 2026',
        summary:
          'Standard component durability and quality test results verified by operations lead Lucas Carter.',
        highlights: [
          { label: 'Quality Check', value: 'Verified by Operations Lead' },
          { label: 'Shipment Size', value: '6 full assembly pallets' },
          { label: 'Receiving Dock', value: 'North Hub Intake Dock 2' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Operations Procurement',
        approver: 'Marcus Vance',
        status: 'Approved',
        timestamp: '03 Dec, 11:20 AM',
        note: 'Quality standards and hub inventory verified.',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Pending',
        note: 'Waiting for final purchase sign-off.',
      },
      {
        id: 's3',
        role: 'Procurement Desk',
        approver: 'Sofia Alvarez',
        status: 'Waiting',
        note: 'Release order to supplier right after approval.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '06 Dec, 06:00 PM',
        actor: 'Ordyne Alerts',
        action: 'Marked overdue past target decision date (06 Dec 2026)',
      },
      {
        id: 'h2',
        timestamp: '04 Dec, 02:15 PM',
        actor: 'Lucas Carter',
        action: 'Confirmed Nova Supply batch matches Line A quality specifications',
      },
      {
        id: 'h3',
        timestamp: '03 Dec, 11:20 AM',
        actor: 'Marcus Vance',
        action: 'Submitted backup supplier purchase request',
      },
    ],
  },
  {
    id: 'APR-402',
    code: 'APR-402',
    title: 'Automated sorting units & conveyor system order',
    category: 'Purchase Requests',
    projectId: 'APX-204',
    requestedBy: 'Claire Bennett',
    amountInr: 6420000,
    submittedDate: '2026-12-02',
    dueDate: '2026-12-07',
    status: 'Pending',
    description:
      'Release the main purchase order for Kinetix Automation sorting units and high-speed conveyors for Central Hub Zone B.',
    justification:
      'Floor tracks in Zone B are ready and the integration crew is standing by. Delaying this order holds up vendor dispatch and peak-season launch.',
    linkedTaskId: 'APX-204-t1',
    linkedMilestoneTitle: 'Automated sorting & conveyor launch',
    waitingActivity:
      'Purchase order for automated sorting units and conveyors is currently on hold.',
    potentialDelayImpact:
      'Delayed approval could push back equipment delivery, holding up Zone B conveyor installation and peak-season throughput trials.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Proposed Supplier',
      entityName: 'Kinetix Automation Systems',
      referenceCode: 'PO-APX204-112',
      detailLine: '2 High-Speed Sorting Units + Full Zone B Conveyor Package',
      currentStateLabel: 'Purchase Approval Pending',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'current' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
        { key: 'dispatch', label: 'Vendor Dispatch', state: 'upcoming' },
        { key: 'receipt', label: 'Delivered to Facility', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-402-d1',
        code: 'EST-SRT-204-R3',
        name: 'Zone B Sorting System Cost Summary & Discount Note.pdf',
        docType: 'Budget Change',
        revision: 'Rev 3',
        size: '3.1 MB',
        uploadedAt: '02 Dec 2026',
        summary:
          'Negotiated vendor quote lowering the initial price by 4.8% with phased payments tied to delivery milestones.',
        highlights: [
          { label: 'Negotiated Value', value: '₹64.2 L' },
          { label: 'Upfront Deposit', value: '15% upon order confirmation' },
          { label: 'Target Delivery Window', value: '6 working days after confirmation' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Program Manager',
        approver: 'Claire Bennett',
        status: 'Approved',
        timestamp: '02 Dec, 04:05 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Pending',
        note: 'High-value capital orders require executive sign-off.',
      },
      {
        id: 's3',
        role: 'Procurement Desk',
        approver: 'Sofia Alvarez',
        status: 'Waiting',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '07 Dec, 06:30 PM',
        actor: 'Ordyne Alerts',
        action: 'Flagged review overdue (due 07 Dec 2026)',
      },
      {
        id: 'h2',
        timestamp: '02 Dec, 04:05 PM',
        actor: 'Claire Bennett',
        action: 'Submitted automated sorting & conveyor purchase request',
      },
    ],
  },
  {
    id: 'APR-403',
    code: 'APR-403',
    title: 'Extra night-shift automation lead & setup crew',
    category: 'Resource Requests',
    projectId: 'APX-211',
    requestedBy: 'Owen Gallagher',
    amountInr: 940000,
    submittedDate: '2026-12-01',
    dueDate: '2026-12-05',
    status: 'Pending',
    description:
      'Bring on a dedicated 6-person setup team and certified night-shift automation lead for 45 days at East Region Zone 3.',
    justification:
      'The single daytime crew is split between receiving modules and calibrating Zone 3 bays, leaving equipment queued in staging.',
    linkedTaskId: 'APX-211-t1',
    linkedMilestoneTitle: 'Zone 3 calibration & load stress test',
    waitingActivity:
      'Work order for the extra night-shift automation lead and setup crew is awaiting approval.',
    potentialDelayImpact:
      'Without a second shift, Zone 3 calibration will stay behind schedule and put the planned full-load go-live date at risk.',
    supplierOrResource: {
      kind: 'resource',
      entityLabel: 'Operations Partner',
      entityName: 'Velocity Industrial Staffing',
      referenceCode: 'RES-APX211-019',
      detailLine: '1 Certified Automation Lead + 6 Setup Specialists · 45-Day Night Shift',
      currentStateLabel: 'Team Approval Pending',
      stages: [
        { key: 'approval', label: 'Team Approval', state: 'current' },
        { key: 'roster', label: 'Safety & Credential Check', state: 'upcoming' },
        { key: 'mobilise', label: 'Start On Floor', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-403-d1',
        code: 'RES-PLAN-211',
        name: 'Zone 3 Two-Shift Rollout Schedule & Safety Checklist.pdf',
        docType: 'Resource Plan',
        revision: 'Rev 1',
        size: '1.2 MB',
        uploadedAt: '01 Dec 2026',
        summary:
          'Two-shift work schedule, specialist certifications, and night-shift operations handover checklist.',
        highlights: [
          { label: '45-Day Contract Cost', value: '₹9.4 L' },
          { label: 'Extra Daily Output', value: '+34 bay setups per week' },
          { label: 'Safety Standard', value: 'Certified automation specialists' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Operations Manager',
        approver: 'Owen Gallagher',
        status: 'Approved',
        timestamp: '01 Dec, 01:40 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Pending',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '05 Dec, 07:00 PM',
        actor: 'Ordyne Alerts',
        action: 'Escalated — review overdue by 3 days',
      },
      {
        id: 'h2',
        timestamp: '01 Dec, 01:40 PM',
        actor: 'Owen Gallagher',
        action: 'Requested dedicated setup crew & night-shift automation lead',
      },
    ],
  },
  {
    id: 'APR-404',
    code: 'APR-404',
    title: 'High-durability packaging material upgrade for Plant B',
    category: 'Budget Variations',
    projectId: 'APX-207',
    requestedBy: 'Liam Mercer',
    amountInr: 4680000,
    submittedDate: '2026-12-05',
    dueDate: '2026-12-10',
    status: 'Pending',
    description:
      'Approve quality team recommendation to upgrade to moisture-resistant recyclable packaging stock for the Packaging Line Modernization rollout.',
    justification:
      'Humidity and transit tests showed higher wear on standard stock during long-haul shipping. Upgrading now cuts transit damage and meets sustainability targets.',
    linkedTaskId: 'APX-207-t1',
    linkedMilestoneTitle: 'Pilot packaging batch & quality audit',
    waitingActivity:
      'Updated packaging stock order is paused until the budget adjustment is approved.',
    potentialDelayImpact:
      'If this decision goes past 10 Dec, supplier production slots may shift into next week and delay the Plant B pilot batch.',
    supplierOrResource: {
      kind: 'variation',
      entityLabel: 'Budget Package',
      entityName: 'High-Durability Stock — PrimePack Systems',
      referenceCode: 'VO-APX207-008',
      detailLine: 'Moisture-resistant recyclable packaging stock for Plant B pilot run',
      currentStateLabel: 'Budget Change Under Review',
      stages: [
        { key: 'tech', label: 'Quality Recommended', state: 'done' },
        { key: 'commercial', label: 'Budget Change Approval', state: 'current' },
        { key: 'batch', label: 'Release Updated Stock Order', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-404-d1',
        code: 'VO-207-008',
        name: 'Packaging Material Upgrade & Transit Durability Report.pdf',
        docType: 'Budget Change',
        revision: 'Rev 1',
        size: '2.9 MB',
        uploadedAt: '05 Dec 2026',
        summary:
          'Budget change note with total cost impact compared against program reserve funds.',
        highlights: [
          { label: 'Additional Cost', value: '₹46.8 L' },
          { label: 'Budget Impact', value: '0.32% of program budget' },
          { label: 'Primary Supplier', value: 'PrimePack Systems — West Regional Depot' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Program Lead',
        approver: 'Liam Mercer',
        status: 'Approved',
        timestamp: '05 Dec, 10:15 AM',
      },
      {
        id: 's2',
        role: 'Cost Controller',
        approver: 'Sofia Alvarez',
        status: 'Approved',
        timestamp: '06 Dec, 03:30 PM',
        note: 'Supplier rates checked against regional benchmarks.',
      },
      {
        id: 's3',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Pending',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '06 Dec, 03:30 PM',
        actor: 'Sofia Alvarez',
        action: 'Verified supplier prices and sent for final approval',
      },
      {
        id: 'h2',
        timestamp: '05 Dec, 10:15 AM',
        actor: 'Liam Mercer',
        action: 'Submitted high-durability packaging material upgrade request',
      },
    ],
  },
  {
    id: 'APR-405',
    code: 'APR-405',
    title: 'Backup power control system & compliance sign-off',
    category: 'Quality & Inspections',
    projectId: 'APX-218',
    requestedBy: 'Hannah Lin',
    submittedDate: '2026-12-03',
    dueDate: '2026-12-07',
    status: 'Pending',
    description:
      'Compliance sign-off on the GridCore backup power factory audit report and failover load tests at the South Hub Operations Center.',
    justification:
      'Factory checks and failover load measurements passed all safety limits. Formal approval is needed before scheduling the regulatory readiness audit.',
    linkedTaskId: 'APX-218-t1',
    linkedMilestoneTitle: 'Backup power compliance & load check',
    waitingActivity:
      'Control panel handover and regulatory readiness audit booking are waiting for quality sign-off.',
    potentialDelayImpact:
      'Holding quality sign-off delays the regulatory check and pushes back the facility go-live milestone.',
    supplierOrResource: {
      kind: 'inspection',
      entityLabel: 'Audit Team',
      entityName: 'Internal Quality Team + Independent Compliance Auditor',
      referenceCode: 'QIR-APX218-031',
      detailLine: 'Backup Control Units #1–#6 · Failover Load Check Passed',
      currentStateLabel: 'Compliance Sign-off Pending',
      stages: [
        { key: 'fat', label: 'Factory Audit', state: 'done' },
        { key: 'qa', label: 'Compliance Sign-off', state: 'current' },
        { key: 'utility', label: 'Regulatory Readiness Check', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-405-d1',
        code: 'QC-PWR-09',
        name: 'GridCore Backup Power Audit & Failover Test Report.pdf',
        docType: 'Inspection Report',
        revision: 'Rev 2',
        size: '4.6 MB',
        uploadedAt: '03 Dec 2026',
        summary:
          'Complete failover response, load balance, and safety test results signed by the independent compliance auditor.',
        highlights: [
          { label: 'Failover Switchover', value: 'Passed (within target SLA)' },
          { label: 'Peak Load Stress Test', value: 'Passed full safety check' },
          { label: 'Open Audit Issues', value: '0 issues remaining' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Operations Lead',
        approver: 'Hannah Lin',
        status: 'Approved',
        timestamp: '03 Dec, 05:10 PM',
      },
      {
        id: 's2',
        role: 'Quality & Compliance Approver',
        approver: 'Zeus Calder',
        status: 'Pending',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '07 Dec, 06:15 PM',
        actor: 'Ordyne Alerts',
        action: 'Flagged compliance review overdue (due 07 Dec 2026)',
      },
      {
        id: 'h2',
        timestamp: '03 Dec, 05:10 PM',
        actor: 'Hannah Lin',
        action: 'Uploaded factory audit & failover report for final sign-off',
      },
    ],
  },
  {
    id: 'APR-406',
    code: 'APR-406',
    title: 'Additional network failover routing & hardware budget',
    category: 'Budget Variations',
    projectId: 'APX-228',
    requestedBy: 'Gabriel Novak',
    amountInr: 1950000,
    submittedDate: '2026-12-04',
    dueDate: '2026-12-08',
    status: 'Changes Requested',
    description:
      'Additional redundancy switches, backup fiber routing, and weatherproof enclosures along the Central Hub connectivity upgrade.',
    justification:
      'Audit uncovered a single point of failure in the secondary hub link. Adding redundant routing keeps enterprise operations online during outages.',
    linkedTaskId: 'APX-228-t1',
    linkedMilestoneTitle: 'Network backbone cutover & failover check',
    waitingActivity:
      'Updated quote needs a clearer cost breakdown between hardware and installation before final sign-off.',
    potentialDelayImpact:
      'Until the revised cost breakdown is approved, secondary hub routing remains paused, which may delay network cutover.',
    supplierOrResource: {
      kind: 'variation',
      entityLabel: 'Extra Scope',
      entityName: 'Redundant Fiber Routing & Failover Switches — Central Hub',
      referenceCode: 'VO-APX228-004',
      detailLine: 'Redundancy Hardware Pack + 21-Day Managed Cutover Support',
      currentStateLabel: 'Updates Requested by Finance',
      stages: [
        { key: 'submit', label: 'Extra Scope Submitted', state: 'done' },
        { key: 'revise', label: 'Cost Breakdown Requested', state: 'blocked' },
        { key: 'approve', label: 'Final Budget Approval', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-406-d1',
        code: 'VO-228-004',
        name: 'Network Redundancy Assessment & Hardware Estimate.pdf',
        docType: 'Budget Change',
        revision: 'Rev 1',
        size: '2.1 MB',
        uploadedAt: '04 Dec 2026',
        summary:
          'Failover architecture diagram along with switch hardware and managed support costs.',
        highlights: [
          { label: 'Requested Budget', value: '₹19.5 L' },
          { label: 'Reviewer Note', value: 'Separate hardware purchase from support fees' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Systems Lead',
        approver: 'Gabriel Novak',
        status: 'Approved',
        timestamp: '04 Dec, 11:00 AM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Changes Requested',
        timestamp: '06 Dec, 01:45 PM',
        note: 'Please separate hardware purchase costs from managed support fees and attach vendor quotes.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '06 Dec, 01:45 PM',
        actor: 'Zeus Calder',
        action: 'Requested changes on extra budget estimate',
        note: 'Please separate hardware purchase costs from managed support fees and attach vendor quotes.',
      },
      {
        id: 'h2',
        timestamp: '04 Dec, 11:00 AM',
        actor: 'Gabriel Novak',
        action: 'Submitted network redundancy & failover budget request',
      },
    ],
    decisionReason:
      'Please separate hardware purchase costs from managed support fees and attach vendor quotes.',
  },
  {
    id: 'APR-407',
    code: 'APR-407',
    title: 'Retail store POS security & fixture readiness sign-off',
    category: 'Quality & Inspections',
    projectId: 'APX-214',
    requestedBy: 'Nadia Okafor',
    submittedDate: '2026-12-01',
    dueDate: '2026-12-04',
    decidedDate: '2026-12-03',
    status: 'Approved',
    description:
      'Readiness sign-off on point-of-sale checkout security checks and fixture safety tests across Flagship Store Rollout Wave 2.',
    justification:
      'Independent retail compliance checks and 24 random checkout terminal audits all passed above the required reliability threshold.',
    linkedTaskId: 'APX-214-t4',
    linkedMilestoneTitle: 'Store fixture setup & POS readiness',
    waitingActivity: 'Approved — Wave 2 flagship locations cleared for final merchandising.',
    potentialDelayImpact: 'No active delay. Store launch crew is working on schedule.',
    supplierOrResource: {
      kind: 'inspection',
      entityLabel: 'Readiness Package',
      entityName: 'OmniRetail Store Fixture & POS Suite',
      referenceCode: 'SUB-APX214-022',
      detailLine: 'Checkout Security & Store Fixture Compliance Package',
      currentStateLabel: 'Quality Approved',
      stages: [
        { key: 'test', label: 'Security & Load Audits', state: 'done' },
        { key: 'qa', label: 'Quality Approval', state: 'done' },
        { key: 'install', label: 'Store Merchandising', state: 'current' },
      ],
    },
    documents: [
      {
        id: 'apr-407-d1',
        code: 'SUB-214-022',
        name: 'Flagship Store POS Security & Fixture Audit Report.pdf',
        docType: 'Submittal',
        revision: 'Rev 2',
        size: '3.8 MB',
        uploadedAt: '01 Dec 2026',
        summary: 'Approved checkout compliance test results and store fixture inspection logs.',
        highlights: [
          { label: 'Compliance Score', value: 'Passed full readiness margin' },
          { label: 'Terminals Audited', value: '24 / 24 units' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Retail Operations Lead',
        approver: 'Nadia Okafor',
        status: 'Approved',
        timestamp: '01 Dec, 02:20 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Approved',
        timestamp: '03 Dec, 11:05 AM',
        note: 'Cleared for Wave 2 store merchandising and staff onboarding.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '03 Dec, 11:05 AM',
        actor: 'Zeus Calder',
        action: 'Approved retail readiness report',
        note: 'Cleared for Wave 2 store merchandising and staff onboarding.',
      },
      {
        id: 'h2',
        timestamp: '01 Dec, 02:20 PM',
        actor: 'Nadia Okafor',
        action: 'Submitted store POS security & fixture audit report',
      },
    ],
  },
  {
    id: 'APR-408',
    code: 'APR-408',
    title: 'Robotic workstation sensor & actuator restock order',
    category: 'Purchase Requests',
    projectId: 'APX-221',
    requestedBy: 'Lucas Carter',
    amountInr: 3400000,
    submittedDate: '2026-12-02',
    dueDate: '2026-12-05',
    decidedDate: '2026-12-04',
    status: 'Approved',
    description:
      'Order 52 precision sensor and actuator kits for Smart Assembly Wing — Phase 3 workstations.',
    justification:
      'Restocks plant inventory ahead of Phase 3 alignment using our pre-agreed quarterly fixed rate with Vertex Components.',
    linkedTaskId: 'APX-221-t1',
    linkedMilestoneTitle: 'Robotic workstation alignment & handoff',
    waitingActivity:
      'Order approved; waiting on supplier dispatch and West Region hub delivery.',
    potentialDelayImpact:
      'Approval complete. Delivery now depends on scheduled dispatch from the Vertex Regional Depot.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Confirmed Supplier',
      entityName: 'Vertex Components — Regional Depot',
      referenceCode: 'PO-APX221-061',
      detailLine: '52 Precision Sensor & Actuator Kits · Quality Certified',
      currentStateLabel: 'Supplier Confirmed · Shipping Soon',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'done' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'done' },
        { key: 'dispatch', label: 'Depot Dispatch', state: 'current' },
        { key: 'receipt', label: 'Delivered to Facility', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-408-d1',
        code: 'PO-221-061',
        name: 'Vertex Components Fixed-Rate Order & Spec Sheet.pdf',
        docType: 'Vendor Quote',
        revision: 'Rev 1',
        size: '1.6 MB',
        uploadedAt: '02 Dec 2026',
        summary: 'Component restock order placed under our quarterly fixed-price contract.',
        highlights: [
          { label: 'Order Value', value: '₹34.0 L' },
          { label: 'Quantity', value: '52 Complete Kits' },
          { label: 'Delivery Status', value: 'Confirmed · Dispatch scheduled' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Manufacturing Lead',
        approver: 'Lucas Carter',
        status: 'Approved',
        timestamp: '02 Dec, 09:40 AM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Approved',
        timestamp: '04 Dec, 10:15 AM',
        note: 'Approved within planned Phase 3 equipment budget. Proceed with supplier.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '05 Dec, 09:30 AM',
        actor: 'Sofia Alvarez',
        action: 'Supplier confirmed order; delivery scheduled for 09 Dec',
      },
      {
        id: 'h2',
        timestamp: '04 Dec, 10:15 AM',
        actor: 'Zeus Calder',
        action: 'Approved component restock purchase request',
      },
    ],
  },
  {
    id: 'APR-409',
    code: 'APR-409',
    title: 'Mobile fleet charging units & backup power lease',
    category: 'Resource Requests',
    projectId: 'APX-225',
    requestedBy: 'Ethan Cole',
    amountInr: 1180000,
    submittedDate: '2026-11-30',
    dueDate: '2026-12-03',
    decidedDate: '2026-12-02',
    status: 'Approved',
    description:
      'Lease two fast-charge fleet docks and a low-noise backup power unit for the North Hub Automated Fleet Depot expansion.',
    justification:
      'Temporary charging capacity keeps daily delivery routes uninterrupted while permanent charging bays are activated.',
    linkedTaskId: 'APX-225-t1',
    linkedMilestoneTitle: 'Charging bay activation & route sync',
    waitingActivity: 'Approved; leased equipment is now active at the fleet depot.',
    potentialDelayImpact: 'Approval complete. Charging docks and backup power are operating smoothly.',
    supplierOrResource: {
      kind: 'resource',
      entityLabel: 'Equipment Partner',
      entityName: 'PowerFlex Fleet Rentals — North Hub',
      referenceCode: 'RES-APX225-014',
      detailLine: '2 Fast-Charge Fleet Docks + 1 Backup Power Unit (60 Days)',
      currentStateLabel: 'Active at Facility',
      stages: [
        { key: 'approval', label: 'Lease Approval', state: 'done' },
        { key: 'roster', label: 'Safety & Setup Check', state: 'done' },
        { key: 'mobilise', label: 'Active at Facility', state: 'done' },
      ],
    },
    documents: [
      {
        id: 'apr-409-d1',
        code: 'RES-225-014',
        name: 'Fleet Charging Dock & Backup Power Lease Quote.pdf',
        docType: 'Resource Plan',
        revision: 'Rev 1',
        size: '1.1 MB',
        uploadedAt: '30 Nov 2026',
        summary: '60-day equipment lease quote and bay layout for keeping fleet routes running.',
        highlights: [
          { label: 'Approved Lease', value: '₹11.8 L' },
          { label: 'Status', value: 'Active at facility' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Operations Specialist',
        approver: 'Ethan Cole',
        status: 'Approved',
        timestamp: '30 Nov, 04:00 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Approved',
        timestamp: '02 Dec, 03:20 PM',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '03 Dec, 11:00 AM',
        actor: 'Ethan Cole',
        action: 'Confirmed charging docks and backup unit are running at the depot',
      },
      {
        id: 'h2',
        timestamp: '02 Dec, 03:20 PM',
        actor: 'Zeus Calder',
        action: 'Approved equipment lease request',
      },
    ],
  },
  {
    id: 'APR-410',
    code: 'APR-410',
    title: 'Custom imported display kiosks for Customer Experience Center',
    category: 'Budget Variations',
    projectId: 'APX-234',
    requestedBy: 'Sofia Alvarez',
    amountInr: 2240000,
    submittedDate: '2026-11-29',
    dueDate: '2026-12-02',
    decidedDate: '2026-12-01',
    status: 'Rejected',
    description:
      'Optional upgrade replacing regional interactive displays with custom imported kiosks for Customer Experience Center — Hub B.',
    justification:
      'Suggested for a bespoke showcase look, but adds a 6-week overseas shipping wait and unplanned capital spend.',
    linkedTaskId: 'APX-234-t1',
    linkedMilestoneTitle: 'Showcase floor readiness & launch prep',
    waitingActivity: 'Rejected — team will continue with the approved regional display suite.',
    potentialDelayImpact: 'Rejected to protect the launch deadline from a 6-week shipping delay.',
    documents: [
      {
        id: 'apr-410-d1',
        code: 'VO-234-011',
        name: 'Interactive Kiosk Upgrade Cost & Lead-Time Comparison.pdf',
        docType: 'Budget Change',
        revision: 'Rev 1',
        size: '1.5 MB',
        uploadedAt: '29 Nov 2026',
        summary: 'Comparison of regional vs custom imported display costs and shipping lead time.',
        highlights: [
          { label: 'Extra Cost', value: '₹22.4 L' },
          { label: 'Shipping Wait', value: '6 weeks overseas customs clearance' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Cost Coordinator',
        approver: 'Sofia Alvarez',
        status: 'Approved',
        timestamp: '29 Nov, 05:10 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Rejected',
        timestamp: '01 Dec, 12:30 PM',
        note: '6-week import wait threatens Q1 launch. Keep the approved regional display suite.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '01 Dec, 12:30 PM',
        actor: 'Zeus Calder',
        action: 'Rejected budget upgrade',
        note: '6-week import wait threatens Q1 launch. Keep the approved regional display suite.',
      },
      {
        id: 'h2',
        timestamp: '29 Nov, 05:10 PM',
        actor: 'Sofia Alvarez',
        action: 'Submitted interactive kiosk upgrade request',
      },
    ],
    decisionReason:
      '6-week import wait threatens Q1 launch. Keep the approved regional display suite.',
  },
  {
    id: 'APR-411',
    code: 'APR-411',
    title: 'Fleet tracking & telemetry hardware order (FleetLink Systems)',
    category: 'Purchase Requests',
    projectId: 'VNG-305',
    requestedBy: 'Maya Sterling',
    amountInr: 8850000,
    submittedDate: '2026-12-03',
    dueDate: '2026-12-07',
    status: 'Pending',
    description:
      'Purchase order for smart fleet telemetry sensors and gateway hubs for the Cross-Region Fulfillment Network Rollout.',
    justification:
      'Regional depot staging is 70% ready. Approving early lets the vendor finish firmware validation and ship on time.',
    linkedTaskId: 'VNG-305-t1',
    linkedMilestoneTitle: 'Fleet tracking hardware & network sync',
    waitingActivity:
      'Purchase order for fleet tracking hardware is awaiting finance sign-off.',
    potentialDelayImpact:
      'Delaying approval may push back hardware delivery and hold up network integration testing.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Proposed Supplier',
      entityName: 'FleetLink Hardware Systems',
      referenceCode: 'PO-VNG305-047',
      detailLine: '280 Smart Telemetry Modules + 120 Regional Gateway Kits',
      currentStateLabel: 'Purchase Approval Pending',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'current' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
        { key: 'dispatch', label: 'Factory Dispatch', state: 'upcoming' },
        { key: 'receipt', label: 'Delivered to Hub', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-411-d1',
        code: 'QT-FLT-305',
        name: 'FleetLink Telemetry Hardware & Gateway Quote.pdf',
        docType: 'Vendor Quote',
        revision: 'Rev 2',
        size: '2.7 MB',
        uploadedAt: '03 Dec 2026',
        summary: 'Certified fleet hardware quote including sensor calibration certificates.',
        highlights: [
          { label: 'Order Value', value: '₹88.5 L' },
          { label: 'Compliance Rating', value: 'Enterprise Fleet Certified' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Network Program Manager',
        approver: 'Maya Sterling',
        status: 'Approved',
        timestamp: '03 Dec, 10:30 AM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Zeus Calder',
        status: 'Pending',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '07 Dec, 06:00 PM',
        actor: 'Ordyne Alerts',
        action: 'Marked overdue past target decision date (07 Dec 2026)',
      },
      {
        id: 'h2',
        timestamp: '03 Dec, 10:30 AM',
        actor: 'Maya Sterling',
        action: 'Submitted fleet tracking hardware purchase request',
      },
    ],
  },
  {
    id: 'APR-412',
    code: 'APR-412',
    title: 'Logistics Hub Bay 4 storage & scanner readiness sign-off',
    category: 'Quality & Inspections',
    projectId: 'VNG-302',
    requestedBy: 'Julian Reid',
    submittedDate: '2026-12-02',
    dueDate: '2026-12-06',
    decidedDate: '2026-12-05',
    status: 'Approved',
    description:
      'Final storage rack load certification and barcode scanner accuracy audit for Global Logistics Hub — Bay 4.',
    justification:
      'Independent audit confirmed 99.1% scan accuracy and full rack load compliance across all 14 fulfillment aisles.',
    linkedTaskId: 'VNG-302-t4',
    linkedMilestoneTitle: 'High-density storage bay readiness check',
    waitingActivity: 'Approved — Bay 4 high-density inventory intake is cleared to begin.',
    potentialDelayImpact: 'No active delay.',
    documents: [
      {
        id: 'apr-412-d1',
        code: 'QA-BAY-302',
        name: 'Logistics Hub Bay 4 Readiness & Accuracy Certificate.pdf',
        docType: 'Inspection Report',
        revision: 'Rev 1',
        size: '2.0 MB',
        uploadedAt: '02 Dec 2026',
        summary: 'Verified aisle-by-aisle readiness report for automated pallet handling.',
        highlights: [
          { label: 'Audit Accuracy', value: '99.1% pass rate' },
          { label: 'Aisles Certified', value: '14 / 14 aisles' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Operations Manager',
        approver: 'Julian Reid',
        status: 'Approved',
        timestamp: '02 Dec, 03:00 PM',
      },
      {
        id: 's2',
        role: 'Quality Director',
        approver: 'Zeus Calder',
        status: 'Approved',
        timestamp: '05 Dec, 10:40 AM',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '05 Dec, 10:40 AM',
        actor: 'Zeus Calder',
        action: 'Approved Bay 4 storage & scanner readiness certification',
      },
    ],
  },
];

// ============================================================================
// Central Enterprise Resource Pool & Allocation Schedule (People, Equipment, Contractors)
// ============================================================================

export type ResourceKind = 'People' | 'Equipment' | 'Contractors';

export const RESOURCE_KINDS: ResourceKind[] = ['People', 'Equipment', 'Contractors'];

export type ResourceAvailabilityOverride = 'Auto' | 'Available' | 'Maintenance' | 'On Leave';

export type ComputedResourceAvailability =
  | 'Available'
  | 'Assigned'
  | 'Overallocated'
  | 'Maintenance'
  | 'On Leave';

export type EquipmentCondition = 'Excellent' | 'Good' | 'Service Due';

export type ContractorContractStatus = 'Active' | 'Renewal Due' | 'Mobilising';

export interface ResourceAllocation {
  id: string;
  projectId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  allocationPct: number; // 0..100 per assignment (sum > 100 on overlapping days = conflict)
  roleOrScope: string;
  linkedTaskId?: string;
}

export interface EnterpriseResource {
  id: string;
  code: string;
  name: string;
  kind: ResourceKind;
  organisation: OrganisationName;
  // People fields
  role?: string;
  contact?: string;
  crewSize?: number; // Number of operational personnel under this resource entry (default 1)
  // Equipment fields
  equipmentCategory?: string;
  condition?: EquipmentCondition;
  maintenanceDate?: string; // YYYY-MM-DD start of scheduled maintenance
  maintenanceEndDate?: string; // YYYY-MM-DD end of scheduled maintenance
  unitCount?: number; // Number of fleet units represented (default 1)
  // Contractor fields
  trade?: string;
  workforceSize?: number;
  contractStatus?: ContractorContractStatus;
  // Scheduling & manual status override
  availabilityOverride?: ResourceAvailabilityOverride;
  assignments: ResourceAllocation[];
}

export const INITIAL_ENTERPRISE_RESOURCES: EnterpriseResource[] = [
  // ---------------- PEOPLE (Stratos Operations) ----------------
  {
    id: 'RES-P01',
    code: 'PER-101',
    name: 'Gabriel Novak',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Systems Integration Lead',
    contact: 'gabriel.n@stratosops.com · Ext. 2104',
    crewSize: 18,
    assignments: [
      {
        id: 'ASN-01',
        projectId: 'APX-201',
        startDate: '2026-12-02',
        endDate: '2026-12-16',
        allocationPct: 100,
        roleOrScope: 'Production Line A final assembly & control integration',
        linkedTaskId: 'APX-201-t2',
      },
      {
        id: 'ASN-02',
        projectId: 'APX-204',
        startDate: '2026-12-07',
        endDate: '2026-12-19',
        allocationPct: 80,
        roleOrScope: 'Zone B automated sorting control setup',
        linkedTaskId: 'APX-204-t1',
      },
      {
        id: 'ASN-03',
        projectId: 'APX-218',
        startDate: '2026-12-28',
        endDate: '2027-02-12',
        allocationPct: 90,
        roleOrScope: 'Backup power hub failover & compliance testing',
      },
    ],
  },
  {
    id: 'RES-P02',
    code: 'PER-102',
    name: 'Marcus Vance',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Senior Operations Lead',
    contact: 'marcus.v@stratosops.com · Ext. 2110',
    crewSize: 22,
    assignments: [
      {
        id: 'ASN-04',
        projectId: 'APX-201',
        startDate: '2026-12-01',
        endDate: '2026-12-14',
        allocationPct: 100,
        roleOrScope: 'Line A launch readiness & quality sign-off lead',
        linkedTaskId: 'APX-201-t3',
      },
      {
        id: 'ASN-05',
        projectId: 'APX-218',
        startDate: '2026-12-21',
        endDate: '2027-01-30',
        allocationPct: 85,
        roleOrScope: 'Backup power hub audit & readiness sign-off',
      },
    ],
  },
  {
    id: 'RES-P03',
    code: 'PER-103',
    name: 'Nadia Okafor',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Quality & Compliance Officer',
    contact: 'nadia.o@stratosops.com · Ext. 2118',
    crewSize: 12,
    assignments: [
      {
        id: 'ASN-06',
        projectId: 'APX-225',
        startDate: '2026-12-01',
        endDate: '2026-12-18',
        allocationPct: 90,
        roleOrScope: 'Fleet depot charging safety & compliance audit',
      },
      {
        id: 'ASN-07',
        projectId: 'APX-231',
        startDate: '2026-12-26',
        endDate: '2027-01-22',
        allocationPct: 80,
        roleOrScope: 'Facility sustainability & efficiency audit',
      },
    ],
  },
  {
    id: 'RES-P04',
    code: 'PER-104',
    name: 'Lucas Carter',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Production Operations Specialist',
    contact: 'lucas.c@stratosops.com · Ext. 2124',
    crewSize: 20,
    assignments: [
      {
        id: 'ASN-08',
        projectId: 'APX-201',
        startDate: '2026-12-03',
        endDate: '2026-12-22',
        allocationPct: 100,
        roleOrScope: 'Line A assembly line integration & diagnostics',
        linkedTaskId: 'APX-201-t2',
      },
      {
        id: 'ASN-09',
        projectId: 'APX-228',
        startDate: '2027-01-05',
        endDate: '2027-02-20',
        allocationPct: 90,
        roleOrScope: 'Central Hub connectivity cutover & failover check',
      },
    ],
  },
  {
    id: 'RES-P05',
    code: 'PER-105',
    name: 'Claire Bennett',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Supply Chain Operations Lead',
    contact: 'claire.b@stratosops.com · Ext. 2130',
    crewSize: 16,
    assignments: [
      {
        id: 'ASN-10',
        projectId: 'APX-204',
        startDate: '2026-12-01',
        endDate: '2026-12-24',
        allocationPct: 100,
        roleOrScope: 'Zone B automated sorting & conveyor rollout',
        linkedTaskId: 'APX-204-t2',
      },
      {
        id: 'ASN-11',
        projectId: 'APX-238',
        startDate: '2027-01-12',
        endDate: '2027-03-08',
        allocationPct: 85,
        roleOrScope: 'R&D lab climate control & equipment onboarding',
      },
    ],
  },
  {
    id: 'RES-P06',
    code: 'PER-106',
    name: 'Owen Gallagher',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Automation Program Manager',
    contact: 'owen.g@stratosops.com · Ext. 2136',
    crewSize: 24,
    assignments: [
      {
        id: 'ASN-12',
        projectId: 'APX-211',
        startDate: '2026-12-01',
        endDate: '2026-12-28',
        allocationPct: 100,
        roleOrScope: 'Zone 3 automated warehouse upgrade & stress testing',
        linkedTaskId: 'APX-211-t1',
      },
    ],
  },
  {
    id: 'RES-P07',
    code: 'PER-107',
    name: 'Hannah Lin',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Retail & Experience Lead',
    contact: 'hannah.l@stratosops.com · Ext. 2142',
    crewSize: 14,
    assignments: [
      {
        id: 'ASN-13',
        projectId: 'APX-214',
        startDate: '2026-12-04',
        endDate: '2026-12-12',
        allocationPct: 40,
        roleOrScope: 'Flagship Store Wave 2 fixture & POS readiness checks',
      },
      {
        id: 'ASN-14',
        projectId: 'APX-234',
        startDate: '2027-01-06',
        endDate: '2027-02-18',
        allocationPct: 75,
        roleOrScope: 'Customer Experience Center showcase setup & QA',
      },
    ],
  },
  {
    id: 'RES-P08',
    code: 'PER-108',
    name: 'Ethan Cole',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Deployment Operations Specialist',
    contact: 'ethan.c@stratosops.com · Ext. 2148',
    crewSize: 15,
    assignments: [
      {
        id: 'ASN-15',
        projectId: 'APX-221',
        startDate: '2026-12-22',
        endDate: '2027-02-10',
        allocationPct: 80,
        roleOrScope: 'Smart Assembly Wing workstation calibration & handoff',
      },
    ],
  },
  {
    id: 'RES-P09',
    code: 'PER-109',
    name: 'Liam Mercer',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Plant Operations Lead',
    contact: 'liam.m@stratosops.com · Ext. 2154',
    crewSize: 19,
    assignments: [
      {
        id: 'ASN-16',
        projectId: 'APX-207',
        startDate: '2026-12-01',
        endDate: '2026-12-19',
        allocationPct: 95,
        roleOrScope: 'Plant B packaging line modernization & pilot handover',
      },
      {
        id: 'ASN-17',
        projectId: 'APX-221',
        startDate: '2027-01-04',
        endDate: '2027-02-24',
        allocationPct: 90,
        roleOrScope: 'Smart Assembly Wing Phase 3 production sign-off',
      },
    ],
  },
  {
    id: 'RES-P10',
    code: 'PER-110',
    name: 'Sofia Alvarez',
    kind: 'People',
    organisation: 'Stratos Operations',
    role: 'Planning & Cost Manager',
    contact: 'sofia.a@stratosops.com · Ext. 2160',
    crewSize: 10,
    assignments: [
      {
        id: 'ASN-18',
        projectId: 'APX-204',
        startDate: '2026-12-03',
        endDate: '2026-12-15',
        allocationPct: 45,
        roleOrScope: 'Distribution Center vendor quote review & budget tracking',
      },
    ],
  },

  // ---------------- EQUIPMENT (Stratos Operations) ----------------
  {
    id: 'RES-E01',
    code: 'EQP-201',
    name: 'Automated Assembly Unit #02',
    kind: 'Equipment',
    organisation: 'Stratos Operations',
    equipmentCategory: 'Automation Rig',
    condition: 'Good',
    maintenanceDate: '2027-01-14',
    maintenanceEndDate: '2027-01-16',
    unitCount: 6,
    assignments: [
      {
        id: 'ASN-19',
        projectId: 'APX-211',
        startDate: '2026-12-01',
        endDate: '2026-12-18',
        allocationPct: 100,
        roleOrScope: 'Zone 3 automated storage module mounting & calibration',
        linkedTaskId: 'APX-211-t1',
      },
      {
        id: 'ASN-20',
        projectId: 'APX-201',
        startDate: '2026-12-08',
        endDate: '2026-12-14',
        allocationPct: 100,
        roleOrScope: 'Production Line A precision integration (overlapping booking)',
        linkedTaskId: 'APX-201-t1',
      },
    ],
  },
  {
    id: 'RES-E02',
    code: 'EQP-202',
    name: 'Packaging Line Unit #02',
    kind: 'Equipment',
    organisation: 'Stratos Operations',
    equipmentCategory: 'Packaging System',
    condition: 'Service Due',
    maintenanceDate: '2026-12-10',
    maintenanceEndDate: '2026-12-12',
    unitCount: 8,
    assignments: [
      {
        id: 'ASN-21',
        projectId: 'APX-207',
        startDate: '2026-12-03',
        endDate: '2026-12-15',
        allocationPct: 100,
        roleOrScope: 'Plant B pilot packaging batch & sealing run',
      },
      {
        id: 'ASN-22',
        projectId: 'APX-221',
        startDate: '2026-12-23',
        endDate: '2027-01-25',
        allocationPct: 85,
        roleOrScope: 'Smart Assembly Wing end-of-line packaging support',
      },
    ],
  },
  {
    id: 'RES-E03',
    code: 'EQP-203',
    name: 'Automated Pallet Loader #04',
    kind: 'Equipment',
    organisation: 'Stratos Operations',
    equipmentCategory: 'Material Handling',
    condition: 'Excellent',
    maintenanceDate: '2027-01-22',
    maintenanceEndDate: '2027-01-23',
    unitCount: 7,
    assignments: [
      {
        id: 'ASN-23',
        projectId: 'APX-228',
        startDate: '2026-12-02',
        endDate: '2026-12-20',
        allocationPct: 95,
        roleOrScope: 'Central Hub hardware staging & rack deployment',
      },
      {
        id: 'ASN-24',
        projectId: 'APX-225',
        startDate: '2027-01-03',
        endDate: '2027-02-05',
        allocationPct: 90,
        roleOrScope: 'Fleet depot bay equipment staging & movement',
      },
    ],
  },
  {
    id: 'RES-E04',
    code: 'EQP-204',
    name: 'High-Speed Sorting Unit #01',
    kind: 'Equipment',
    organisation: 'Stratos Operations',
    equipmentCategory: 'Sorting System',
    condition: 'Good',
    maintenanceDate: '2027-02-04',
    maintenanceEndDate: '2027-02-06',
    unitCount: 5,
    assignments: [
      {
        id: 'ASN-25',
        projectId: 'APX-211',
        startDate: '2026-12-05',
        endDate: '2026-12-17',
        allocationPct: 90,
        roleOrScope: 'Zone 3 high-volume routing & load stress trial',
        linkedTaskId: 'APX-211-t2',
      },
    ],
  },
  {
    id: 'RES-E05',
    code: 'EQP-205',
    name: 'Backup Power Unit #03',
    kind: 'Equipment',
    organisation: 'Stratos Operations',
    equipmentCategory: 'Energy & Power',
    condition: 'Excellent',
    maintenanceDate: '2027-02-15',
    maintenanceEndDate: '2027-02-16',
    unitCount: 6,
    assignments: [
      {
        id: 'ASN-26',
        projectId: 'APX-218',
        startDate: '2026-12-24',
        endDate: '2027-02-02',
        allocationPct: 75,
        roleOrScope: 'Failover load testing for South Hub Operations Center',
      },
    ],
  },
  {
    id: 'RES-E06',
    code: 'EQP-206',
    name: 'Warehouse Lift System #05',
    kind: 'Equipment',
    organisation: 'Stratos Operations',
    equipmentCategory: 'Vertical Handling',
    condition: 'Good',
    maintenanceDate: '2027-01-28',
    maintenanceEndDate: '2027-01-29',
    unitCount: 4,
    assignments: [
      {
        id: 'ASN-27',
        projectId: 'APX-204',
        startDate: '2026-12-01',
        endDate: '2027-01-18',
        allocationPct: 100,
        roleOrScope: 'Zone B conveyor module placement & bay staging',
      },
    ],
  },

  // ---------------- CONTRACTORS / SERVICE PARTNERS (Stratos Operations) ----------------
  {
    id: 'RES-C01',
    code: 'CTR-301',
    name: 'CoreSystems Integration Partners',
    kind: 'Contractors',
    organisation: 'Stratos Operations',
    trade: 'Systems & Controls Integration',
    workforceSize: 44,
    contractStatus: 'Active',
    contact: 'Graham Fletcher · partners@coresystems.io',
    assignments: [
      {
        id: 'ASN-28',
        projectId: 'APX-201',
        startDate: '2026-12-01',
        endDate: '2026-12-26',
        allocationPct: 95,
        roleOrScope: 'Line A assembly controls & QA instrumentation',
        linkedTaskId: 'APX-201-t2',
      },
      {
        id: 'ASN-29',
        projectId: 'APX-218',
        startDate: '2027-01-05',
        endDate: '2027-03-01',
        allocationPct: 90,
        roleOrScope: 'Backup power hub control panel integration',
      },
    ],
  },
  {
    id: 'RES-C02',
    code: 'CTR-302',
    name: 'Kinetix Automation Deployment Team',
    kind: 'Contractors',
    organisation: 'Stratos Operations',
    trade: 'Sorting & Conveyor Rollout',
    workforceSize: 32,
    contractStatus: 'Active',
    contact: 'Victor Lindholm · deploy@kinetixauto.io',
    assignments: [
      {
        id: 'ASN-30',
        projectId: 'APX-204',
        startDate: '2026-12-02',
        endDate: '2026-12-22',
        allocationPct: 90,
        roleOrScope: 'Zone B automated sorting units & conveyor lines',
        linkedTaskId: 'APX-204-t1',
      },
      {
        id: 'ASN-31',
        projectId: 'APX-238',
        startDate: '2027-01-04',
        endDate: '2027-02-28',
        allocationPct: 85,
        roleOrScope: 'R&D lab precision test-bench setup',
      },
    ],
  },
  {
    id: 'RES-C03',
    code: 'CTR-303',
    name: 'Velocity Industrial Deployment Crew',
    kind: 'Contractors',
    organisation: 'Stratos Operations',
    trade: 'Warehouse & Line Setup',
    workforceSize: 56,
    contractStatus: 'Renewal Due',
    contact: 'Derek Holloway · ops@velocityindustrial.io',
    assignments: [
      {
        id: 'ASN-32',
        projectId: 'APX-211',
        startDate: '2026-12-01',
        endDate: '2026-12-29',
        allocationPct: 100,
        roleOrScope: 'Zone 3 automated bay installation & calibration',
        linkedTaskId: 'APX-211-t1',
      },
    ],
  },
  {
    id: 'RES-C04',
    code: 'CTR-304',
    name: 'OmniRetail Store Rollout Partners',
    kind: 'Contractors',
    organisation: 'Stratos Operations',
    trade: 'Retail Fixtures & POS Rollout',
    workforceSize: 28,
    contractStatus: 'Mobilising',
    contact: 'Samuel Park · rollout@omniretail.io',
    assignments: [
      {
        id: 'ASN-33',
        projectId: 'APX-214',
        startDate: '2026-12-14',
        endDate: '2027-01-30',
        allocationPct: 80,
        roleOrScope: 'Flagship Store Wave 2 fixture setup & checkout launch',
      },
    ],
  },

  // ---------------- HORIZON GLOBAL (Secondary Org Switcher) ----------------
  {
    id: 'RES-VP01',
    code: 'PER-401',
    name: 'Julian Reid',
    kind: 'People',
    organisation: 'Crestline Global',
    role: 'Global Logistics Lead',
    contact: 'julian.r@crestlineglobal.com · Ext. 3102',
    crewSize: 20,
    assignments: [
      {
        id: 'ASN-V1',
        projectId: 'VNG-302',
        startDate: '2026-12-01',
        endDate: '2026-12-24',
        allocationPct: 95,
        roleOrScope: 'Logistics Hub Bay 4 readiness check & handover',
      },
    ],
  },
  {
    id: 'RES-VP02',
    code: 'PER-402',
    name: 'Maya Sterling',
    kind: 'People',
    organisation: 'Crestline Global',
    role: 'Network Rollout Manager',
    contact: 'maya.s@crestlineglobal.com · Ext. 3108',
    crewSize: 26,
    assignments: [
      {
        id: 'ASN-V2',
        projectId: 'VNG-305',
        startDate: '2026-12-01',
        endDate: '2027-01-20',
        allocationPct: 100,
        roleOrScope: 'Cross-region fulfillment network telemetry & sync',
        linkedTaskId: 'VNG-305-t1',
      },
    ],
  },
  {
    id: 'RES-VE01',
    code: 'EQP-401',
    name: 'Mobile Diagnostics Unit #01',
    kind: 'Equipment',
    organisation: 'Crestline Global',
    equipmentCategory: 'Field Diagnostics',
    condition: 'Good',
    maintenanceDate: '2026-12-11',
    maintenanceEndDate: '2026-12-13',
    unitCount: 6,
    assignments: [
      {
        id: 'ASN-V3',
        projectId: 'VNG-305',
        startDate: '2026-12-03',
        endDate: '2026-12-20',
        allocationPct: 100,
        roleOrScope: 'Fulfillment network hardware testing & calibration',
        linkedTaskId: 'VNG-305-t1',
      },
    ],
  },
  {
    id: 'RES-VC01',
    code: 'CTR-401',
    name: 'FleetLink Deployment Crew',
    kind: 'Contractors',
    organisation: 'Crestline Global',
    trade: 'Fleet Telemetry & Network Sync',
    workforceSize: 34,
    contractStatus: 'Active',
    contact: 'Arthur Bellamy · deploy@fleetlink.io',
    assignments: [
      {
        id: 'ASN-V4',
        projectId: 'VNG-305',
        startDate: '2026-12-04',
        endDate: '2027-01-15',
        allocationPct: 90,
        roleOrScope: 'Fleet telemetry installation & regional sync testing',
        linkedTaskId: 'VNG-305-t1',
      },
    ],
  },
];

// ============================================================================
// Enterprise Settings Types, Seeded Defaults & Local Persistence Helpers
// ============================================================================

export type SettingsSectionId =
  | 'organisation'
  | 'users'
  | 'notifications'
  | 'rules'
  | 'integrations'
  | 'security'
  | 'preferences';

export type TeamMemberRole =
  | 'Operations Director'
  | 'Project Manager'
  | 'Operations Specialist'
  | 'Procurement Lead'
  | 'Safety & QA Officer'
  | 'Viewer';

export type TeamMemberStatus = 'Active' | 'Invited' | 'Deactivated';

export interface WorkspaceTeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  status: TeamMemberStatus;
  lastActive: string;
}

export interface OrganisationSettings {
  companyName: string;
  logoDataUrl: string | null;
  logoMonogram: string;
  industry: string;
  address: string;
  timezone: string;
  currency: 'INR' | 'USD' | 'AED' | 'GBP' | 'EUR';
  financialYear:
    | 'April – March'
    | 'January – December'
    | 'July – June'
    | 'October – September';
}

export type NotificationEventKey =
  | 'overdueTasks'
  | 'delayedMaterials'
  | 'pendingApprovals'
  | 'resourceConflicts'
  | 'projectHealthChanges';

export interface NotificationChannelConfig {
  enabled: boolean;
  inApp: boolean;
  email: boolean;
  escalation: boolean;
}

export interface NotificationSettings {
  events: Record<NotificationEventKey, NotificationChannelConfig>;
  digestTime: string;
}

export interface OperationalRulesConfig {
  overdueTaskThresholdDays: number;
  criticalProjectDelayDays: number;
  approvalEscalationDays: number;
  healthWarningThreshold: number;
  healthCriticalThreshold: number;
  budgetVarianceWarningPct: number;
  resourceConflictDetection: boolean;
}

export type IntegrationCategory = 'Email' | 'Document Storage' | 'Project Tools';

export interface DemoIntegrationItem {
  id: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  demoConnected: boolean;
  demoSyncNote: string;
}

export interface SecurityDemoSettings {
  sessionTimeoutMinutes: 15 | 30 | 60 | 240 | 480;
  minPasswordLength: 8 | 10 | 12 | 14;
  requireMixedCaseAndNumber: boolean;
  requireSpecialChar: boolean;
  passwordRotationDays: 0 | 90 | 180;
  requireMfaForApprovals: boolean;
  restrictCorporateIp: boolean;
  auditRetentionPeriod: '90 days' | '1 year' | '3 years';
}

export type UiThemeMode =
  | 'ordyne-silk'
  | 'neutral-surface'
  | 'crisp-pearl'
  | 'ordyne-dark';
export type DateFormatOption =
  | 'DD MMM YYYY'
  | 'DD/MM/YYYY'
  | 'MM/DD/YYYY'
  | 'YYYY-MM-DD';
export type TimeFormatOption = '12h' | '24h';
export type LandingPageOption =
  | 'overview'
  | 'operations'
  | 'tasks'
  | 'approvals'
  | 'resources'
  | 'ripple'
  | 'simulator'
  | 'intelligence'
  | 'settings';

export interface UiPreferencesSettings {
  theme: UiThemeMode;
  dateFormat: DateFormatOption;
  timeFormat: TimeFormatOption;
  defaultLandingPage: LandingPageOption;
}

export interface OrdyneSettingsState {
  organisation: OrganisationSettings;
  users: WorkspaceTeamMember[];
  notifications: NotificationSettings;
  operationalRules: OperationalRulesConfig;
  integrations: DemoIntegrationItem[];
  security: SecurityDemoSettings;
  preferences: UiPreferencesSettings;
}

export const DEFAULT_OPERATIONAL_RULES: OperationalRulesConfig = {
  overdueTaskThresholdDays: 0,
  criticalProjectDelayDays: 3,
  approvalEscalationDays: 2,
  healthWarningThreshold: 78,
  healthCriticalThreshold: 58,
  budgetVarianceWarningPct: 10,
  resourceConflictDetection: true,
};

export const DEFAULT_ORDYNE_SETTINGS: OrdyneSettingsState = {
  organisation: {
    companyName: 'Stratos Operations Group',
    logoDataUrl: null,
    logoMonogram: 'SO',
    industry: 'Multi-Sector Enterprise Operations',
    address: 'Suite 1200, Central Operations Campus, North Hub',
    timezone: 'UTC+00:00 (Global Operations)',
    currency: 'INR',
    financialYear: 'April – March',
  },
  users: [
    {
      id: 'USR-01',
      name: 'Zeus Calder',
      email: 'zeus.c@stratosops.com',
      role: 'Operations Director',
      status: 'Active',
      lastActive: 'Active now',
    },
    {
      id: 'USR-02',
      name: 'Noah Sinclair',
      email: 'noah.sinclair@stratosops.com',
      role: 'Project Manager',
      status: 'Active',
      lastActive: '14 mins ago',
    },
    {
      id: 'USR-03',
      name: 'Elena Rostova',
      email: 'elena.rostova@stratosops.com',
      role: 'Safety & QA Officer',
      status: 'Active',
      lastActive: '42 mins ago',
    },
    {
      id: 'USR-04',
      name: 'Marcus Vance',
      email: 'marcus.v@stratosops.com',
      role: 'Procurement Lead',
      status: 'Active',
      lastActive: '2 hours ago',
    },
    {
      id: 'USR-05',
      name: 'Gabriel Novak',
      email: 'gabriel.n@stratosops.com',
      role: 'Operations Specialist',
      status: 'Active',
      lastActive: 'Today, 09:15',
    },
    {
      id: 'USR-06',
      name: 'Tessa Morales',
      email: 'tessa.morales@stratosops.com',
      role: 'Viewer',
      status: 'Deactivated',
      lastActive: '18 Nov 2026',
    },
  ],
  notifications: {
    events: {
      overdueTasks: { enabled: true, inApp: true, email: true, escalation: true },
      delayedMaterials: { enabled: true, inApp: true, email: true, escalation: true },
      pendingApprovals: { enabled: true, inApp: true, email: true, escalation: false },
      resourceConflicts: { enabled: true, inApp: true, email: false, escalation: true },
      projectHealthChanges: { enabled: true, inApp: true, email: true, escalation: false },
    },
    digestTime: '07:30',
  },
  operationalRules: { ...DEFAULT_OPERATIONAL_RULES },
  integrations: [
    {
      id: 'INT-M365',
      name: 'Microsoft 365 Outlook Mail',
      category: 'Email',
      description: 'Sends daily operations updates and delay alerts to program managers.',
      demoConnected: true,
      demoSyncNote: 'Demo state · Last simulated sync 12 mins ago',
    },
    {
      id: 'INT-GMAIL',
      name: 'Google Workspace Gmail',
      category: 'Email',
      description: 'Backup email channel for supplier order updates and executive alerts.',
      demoConnected: false,
      demoSyncNote: 'Demo state · Not linked',
    },
    {
      id: 'INT-SHAREPOINT',
      name: 'SharePoint Document Vault',
      category: 'Document Storage',
      description: 'Stores operational plans, budget sheets, and compliance audit reports.',
      demoConnected: true,
      demoSyncNote: 'Demo state · 42 sample documents indexed',
    },
    {
      id: 'INT-GDRIVE',
      name: 'Google Drive Workspace',
      category: 'Document Storage',
      description: 'Syncs shared rollout blueprints, vendor proposals, and QA records.',
      demoConnected: false,
      demoSyncNote: 'Demo state · Not linked',
    },
    {
      id: 'INT-JIRA',
      name: 'Jira & Asana Work Plans',
      category: 'Project Tools',
      description: 'Syncs master program timelines, schedule buffers, and task dependencies.',
      demoConnected: true,
      demoSyncNote: 'Demo state · Baseline snapshot loaded',
    },
    {
      id: 'INT-SERVICENOW',
      name: 'ServiceNow Field Operations',
      category: 'Project Tools',
      description: 'Imports shift staffing logs, equipment maintenance, and compliance checklists.',
      demoConnected: false,
      demoSyncNote: 'Demo state · Not linked',
    },
    {
      id: 'INT-SAP',
      name: 'SAP ERP & Procurement',
      category: 'Project Tools',
      description: 'Tracks supplier purchase orders, delivery dates, and departmental budgets.',
      demoConnected: true,
      demoSyncNote: 'Demo state · 14 sample orders tracked',
    },
  ],
  security: {
    sessionTimeoutMinutes: 60,
    minPasswordLength: 12,
    requireMixedCaseAndNumber: true,
    requireSpecialChar: true,
    passwordRotationDays: 90,
    requireMfaForApprovals: true,
    restrictCorporateIp: false,
    auditRetentionPeriod: '1 year',
  },
  preferences: {
    theme: 'ordyne-silk',
    dateFormat: 'DD MMM YYYY',
    timeFormat: '12h',
    defaultLandingPage: 'overview',
  },
};

export const ORDYNE_SETTINGS_STORAGE_KEY = 'ordyne_enterprise_settings_v5';

export const loadPersistedOrdyneSettings = (): OrdyneSettingsState => {
  if (typeof window === 'undefined') {
    return structuredClone(DEFAULT_ORDYNE_SETTINGS);
  }
  try {
    const raw = window.localStorage.getItem(ORDYNE_SETTINGS_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_ORDYNE_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<OrdyneSettingsState>;
    return {
      organisation: {
        ...DEFAULT_ORDYNE_SETTINGS.organisation,
        ...(parsed.organisation ?? {}),
      },
      users:
        Array.isArray(parsed.users) && parsed.users.length > 0
          ? parsed.users
          : structuredClone(DEFAULT_ORDYNE_SETTINGS.users),
      notifications: {
        digestTime:
          parsed.notifications?.digestTime ??
          DEFAULT_ORDYNE_SETTINGS.notifications.digestTime,
        events: {
          ...DEFAULT_ORDYNE_SETTINGS.notifications.events,
          ...(parsed.notifications?.events ?? {}),
        },
      },
      operationalRules: {
        ...DEFAULT_ORDYNE_SETTINGS.operationalRules,
        ...(parsed.operationalRules ?? {}),
      },
      integrations:
        Array.isArray(parsed.integrations) && parsed.integrations.length > 0
          ? parsed.integrations
          : structuredClone(DEFAULT_ORDYNE_SETTINGS.integrations),
      security: {
        ...DEFAULT_ORDYNE_SETTINGS.security,
        ...(parsed.security ?? {}),
      },
      preferences: {
        ...DEFAULT_ORDYNE_SETTINGS.preferences,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_ORDYNE_SETTINGS);
  }
};

export const persistOrdyneSettings = (settings: OrdyneSettingsState): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ORDYNE_SETTINGS_STORAGE_KEY,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
};


