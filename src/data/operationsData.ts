export type ProjectStatus = 'On Track' | 'Attention' | 'At Risk' | 'Completed';

export type OrganisationName =
  | 'ApexBuild Constructions'
  | 'Vanguard Infra India';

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
  sector: 'Residential' | 'Commercial' | 'Infrastructure' | 'MEP & Utilities';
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
  'ApexBuild Constructions',
  'Vanguard Infra India',
];

export const SITE_TEAM_DIRECTORY: string[] = [
  'Rahul Balaskandan',
  'Vikram Deshmukh',
  'Ananya Iyer',
  'Rohan Kulkarni',
  'Siddharth Rao',
  'Meera Nair',
  'Priya Menon',
  'Suresh Nair',
  'Kavita Joshi',
  'Deepak Verma',
  'Karthik Reddy',
  'Arjun Sengupta',
  'Neha Choudhary',
];

export const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'OR';

export const formatCrores = (val: number): string =>
  `₹${val.toFixed(1)} Cr`;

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

  // Signature Ordyne Ripple chain: Cable delivery -> Electrical wiring -> Floor 6 safety inspection
  if (id === 'APX-201') {
    return [
      {
        id: 'APX-201-t1',
        code: 'APX-201-14',
        title: 'Electrical cable delivery for Tower A',
        description:
          'Confirm supplier quality check, shipping papers, and deliver the main electrical cable shipment to the Whitefield site warehouse.',
        group: 'Blocked',
        priority: 'High',
        assignee: 'Rahul Balaskandan',
        assigneeInitials: 'RB',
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
            actor: 'Rahul Balaskandan',
            message: 'Marked Blocked — Material delay (supplier cable delivery delayed by 3 days)',
          },
          {
            id: 'APX-201-t1-a2',
            timestamp: '04 Dec, 04:15 PM',
            actor: 'Vikram Deshmukh',
            message: 'Approved updated delivery gate pass for Tower A',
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
            title: 'Update floor electrical team schedule for handover',
            done: false,
          },
        ],
      },
      {
        id: 'APX-201-t2',
        code: 'APX-201-19',
        title: 'Floor 6 electrical wiring & power setup',
        description:
          'Run main power cables on Floor 6, connect the power panels, and complete basic electrical safety checks.',
        group: 'In Progress',
        priority: 'High',
        assignee: 'Suresh Nair',
        assigneeInitials: 'SN',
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
            actor: 'Suresh Nair',
            message: 'Cable trays are ready; waiting on cable delivery from APX-201-14',
          },
        ],
      },
      {
        id: 'APX-201-t3',
        code: 'APX-201-23',
        title: 'Floor 6 electrical safety inspection',
        description:
          'Final safety walkthrough with the electrical inspector and quality team before closing the Floor 6 ceiling.',
        group: 'To Do',
        priority: 'High',
        assignee: 'Vikram Deshmukh',
        assigneeInitials: 'VD',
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
            actor: 'Vikram Deshmukh',
            message: 'Inspection slot booked, waiting on Floor 6 wiring to finish',
          },
        ],
      },
      {
        id: 'APX-201-t4',
        code: 'APX-201-27',
        title: 'Weekly crane & site safety check',
        description:
          'Complete Tower A weekly crane safety check and update the site safety log.',
        group: 'Done',
        priority: 'Low',
        assignee: 'Deepak Verma',
        assigneeInitials: 'DV',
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
            actor: 'Deepak Verma',
            message: 'Signed off weekly safety log with no issues found',
          },
        ],
      },
    ];
  }

  // Secondary Ripple chain: Air conditioning approval -> Cooling ducts -> Ceiling closure
  if (id === 'APX-204') {
    return [
      {
        id: 'APX-204-t1',
        code: 'APX-204-14',
        title: 'Purchase approval for Tower B air conditioning units',
        description:
          'Get final finance sign-off on the updated air conditioning equipment and ducting quote.',
        group: 'Blocked',
        priority: 'High',
        assignee: 'Ananya Iyer',
        assigneeInitials: 'AI',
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
            actor: 'Ananya Iyer',
            message: 'Marked Blocked — Pending approval from finance review team',
          },
        ],
      },
      {
        id: 'APX-204-t2',
        code: 'APX-204-19',
        title: 'Floor 8 air conditioning ducts & vents setup',
        description:
          'Install main cooling air ducts and safety vents across Floor 8 east and west wings in Tower B.',
        group: 'In Progress',
        priority: 'High',
        assignee: 'Rahul Balaskandan',
        assigneeInitials: 'RB',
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
            actor: 'Rahul Balaskandan',
            message: 'Ceiling mounts are up; main air ducts waiting on purchase order approval',
          },
        ],
      },
      {
        id: 'APX-204-t3',
        code: 'APX-204-23',
        title: 'Floor 8 ceiling panels & airflow test',
        description:
          'Check airflow balance and install the ceiling panels after the cooling ducts are inspected.',
        group: 'To Do',
        priority: 'Medium',
        assignee: 'Kavita Joshi',
        assigneeInitials: 'KJ',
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
            actor: 'Kavita Joshi',
            message: 'Ceiling installation team scheduled once cooling system passes check',
          },
        ],
      },
      {
        id: 'APX-204-t4',
        code: 'APX-204-27',
        title: 'Concrete quality & strength test report',
        description: 'Verify lab concrete strength test results for the Tower B Floor 9 slab.',
        group: 'Done',
        priority: 'Medium',
        assignee: 'Suresh Nair',
        assigneeInitials: 'SN',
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
            actor: 'Suresh Nair',
            message: 'Uploaded passing concrete lab strength report',
          },
        ],
      },
    ];
  }

  // Third Ripple chain: Crane crew conflict -> Floor 14 steel frame -> Concrete pouring
  if (id === 'APX-211') {
    return [
      {
        id: 'APX-211-t1',
        code: 'APX-211-14',
        title: 'Assign Tower Crane #2 operator & lifting crew',
        description:
          'Assign a certified lifting crew and resolve the double-booked crane schedule at the Noida Sector 3 site.',
        group: 'Blocked',
        priority: 'High',
        assignee: 'Siddharth Rao',
        assigneeInitials: 'SR',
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
            actor: 'Siddharth Rao',
            message: 'Marked Blocked — Resource unavailability (lifting crew assigned to another site)',
          },
        ],
      },
      {
        id: 'APX-211-t2',
        code: 'APX-211-19',
        title: 'Floor 14 steel frame lifting & wall molds',
        description:
          'Lift steel reinforcement frames into place and secure the Floor 14 wall molds before pouring concrete.',
        group: 'In Progress',
        priority: 'High',
        assignee: 'Deepak Verma',
        assigneeInitials: 'DV',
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
            actor: 'Deepak Verma',
            message: '40% of steel frames are staged; remaining lifts are waiting on the crane crew',
          },
        ],
      },
      {
        id: 'APX-211-t3',
        code: 'APX-211-23',
        title: 'Floor 14 concrete pouring & quality check',
        description:
          'Pour concrete for the Floor 14 main walls with backup concrete trucks and pump equipment on standby.',
        group: 'To Do',
        priority: 'High',
        assignee: 'Rahul Balaskandan',
        assigneeInitials: 'RB',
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
            actor: 'Rahul Balaskandan',
            message: 'Concrete supplier slot reserved, waiting on wall mold inspection',
          },
        ],
      },
      {
        id: 'APX-211-t4',
        code: 'APX-211-27',
        title: 'Safety check on Floor 13 support anchors',
        description: 'Complete and log pull-strength safety tests for the Floor 13 lift supports.',
        group: 'Done',
        priority: 'Medium',
        assignee: 'Suresh Nair',
        assigneeInitials: 'SN',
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
            actor: 'Suresh Nair',
            message: 'All 12 support anchors passed safety strength checks',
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
      title: `Confirm supplier delivery for ${nextMilestone.toLowerCase()}`,
      description: `Coordinate delivery timing, unloading space, and quality check readiness for ${name}.`,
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
            ? `Flagged blocker (${blockerReasonForProject}) and alerted purchasing team`
            : 'Confirmed material readiness with site warehouse lead',
        },
      ],
      subtasks: [
        {
          id: `${id}-st1`,
          code: `${id}-14A`,
          title: 'Confirm supplier quality certificate & shipping receipt',
          done: true,
        },
        {
          id: `${id}-st2`,
          code: `${id}-14B`,
          title: 'Update site crew schedule for area handover',
          done: isCompleted,
        },
      ],
    },
    {
      id: `${id}-t2`,
      code: `${id}-19`,
      title: 'Complete independent concrete quality inspection',
      description: `Run standard concrete strength and surface quality checks across active work zones on ${name}.`,
      group: isCompleted ? 'Done' : 'In Progress',
      priority: 'High',
      assignee: assignT2ToCurrentUser ? 'Rahul Balaskandan' : 'Suresh Nair',
      assigneeInitials: assignT2ToCurrentUser ? 'RB' : 'SN',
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
          actor: assignT2ToCurrentUser ? 'Rahul Balaskandan' : 'Suresh Nair',
          message: 'Test spots marked across active floors; inspector visit scheduled',
        },
      ],
    },
    {
      id: `${id}-t3`,
      code: `${id}-23`,
      title: 'Approve updated utility & wiring cost estimate',
      description: `Review updated material counts and sign off the revised budget note for ${name}.`,
      group: isCompleted ? 'Done' : 'To Do',
      priority: 'Medium',
      assignee: 'Kavita Joshi',
      assigneeInitials: 'KJ',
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
          actor: 'Kavita Joshi',
          message: 'Updated material cost sheet ready for review',
        },
      ],
    },
    {
      id: `${id}-t4`,
      code: `${id}-27`,
      title: 'Weekly crane & site safety check',
      description: `Review crane clearance, site cleanliness, and worker safety gear compliance at ${name}.`,
      group: 'Done',
      priority: 'Low',
      assignee: 'Deepak Verma',
      assigneeInitials: 'DV',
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
          actor: 'Deepak Verma',
          message: 'Weekly safety checklist completed and filed',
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
        title: 'Site setup & land survey',
        phase: 'Phase 1 · Preparation',
        targetDate: '18 Mar 2025',
        status: 'Done',
        owner: manager,
      },
      {
        id: `${id}-m2`,
        title: 'Foundation & ground work',
        phase: 'Phase 2 · Foundation',
        targetDate: '22 Jul 2025',
        status: 'Done',
        owner: 'Suresh Nair',
      },
      {
        id: `${id}-m3`,
        title: 'Main building frame & floors',
        phase: 'Phase 3 · Structure',
        targetDate: '14 Feb 2026',
        status: progressPct >= 75 ? 'Done' : 'Active',
        owner: manager,
      },
      {
        id: `${id}-m4`,
        title: nextMilestone,
        phase: 'Phase 4 · Utilities & Interiors',
        targetDate: '28 Aug 2026',
        status: isCompleted ? 'Done' : isDelayed ? 'Delayed' : 'Active',
        owner: 'Karthik Reddy',
        note: delayCallout,
      },
      {
        id: `${id}-m5`,
        title: 'Exterior glass, final checks & handover',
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
        name: 'Main Building Crew (48 workers)',
        category: 'Workforce',
        allocation: '48 / 50 active',
        utilisationPct: isCompleted ? 0 : 86,
        lead: manager,
        status: isCompleted ? 'Standby' : 'Active',
      },
      {
        id: `${id}-r2`,
        name: 'Electrical & Wiring Team',
        category: 'Subcontractor',
        allocation: '18 technicians',
        utilisationPct: isCompleted ? 0 : isDelayed ? 94 : 74,
        lead: 'Voltas Electrical Partners',
        status: isCompleted ? 'Standby' : isDelayed ? 'Overbooked' : 'Active',
      },
      {
        id: `${id}-r3`,
        name: 'Main Tower Crane #2',
        category: 'Heavy Plant',
        allocation: '2 shifts / day',
        utilisationPct: isCompleted ? 0 : 82,
        lead: 'Equipment Pool',
        status: isCompleted ? 'Standby' : 'Active',
      },
      {
        id: `${id}-r4`,
        name: 'Electrical Cable & Panel Shipment #44',
        category: 'Material Lot',
        allocation: 'Full site batch',
        utilisationPct: isDelayed ? 40 : 100,
        lead: 'Purchasing Team',
        status: isDelayed ? 'Delayed' : 'Active',
      },
    ],
    documents: [
      {
        id: `${id}-d1`,
        code: `DWG-${id.slice(-3)}-EL`,
        title: `${name} — Floor Electrical Layout Plan`,
        category: 'Drawing',
        revision: 'Rev 4',
        updatedAt: '2 days ago',
        size: '6.4 MB',
        status: 'Approved',
      },
      {
        id: `${id}-d2`,
        code: `EST-${id.slice(-3)}-09`,
        title: 'Updated Utilities & Interior Cost Estimate (Q3)',
        category: 'BOQ',
        revision: 'Rev 2',
        updatedAt: '5 days ago',
        size: '1.8 MB',
        status: isDelayed ? 'Pending Sign-off' : 'Approved',
      },
      {
        id: `${id}-d3`,
        code: `PO-${id.slice(-3)}-412`,
        title: 'Supplier Purchase Order — Power Cables & Breaker Panels',
        category: 'Procurement',
        revision: 'v1.2',
        updatedAt: '1 week ago',
        size: '920 KB',
        status: 'Under Review',
      },
      {
        id: `${id}-d4`,
        code: `PRM-${id.slice(-3)}-FS`,
        title: 'Fire Safety & Electrical Clearance Certificate',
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
          'Weather delay risk for concrete deliveries and drying time',
        category: isDelayed ? 'Procurement' : 'Schedule',
        severity: status === 'At Risk' ? 'High' : isDelayed ? 'Medium' : 'Low',
        impact:
          status === 'At Risk'
            ? '3–5 day delay to floor safety inspection and final handover'
            : 'Minor 1–2 day schedule buffer used',
        mitigation:
          'Split the order into a fast express delivery and prepare floor areas early.',
        owner: manager,
        status: isCompleted ? 'Closed' : isDelayed ? 'Open' : 'Mitigating',
      },
      {
        id: `${id}-rk2`,
        code: `RSK-${id.slice(-3)}-02`,
        title: 'Shared tower crane schedule overlap during busy lifting hours',
        category: 'Resource',
        severity: 'Medium',
        impact: 'Up to 4 hours of crew waiting time on upper floors',
        mitigation: 'Moved heavy material lifts to the 6:00–9:00 AM early shift.',
        owner: 'Deepak Verma',
        status: isCompleted ? 'Closed' : 'Mitigating',
      },
    ],
    activity: [
      {
        id: `${id}-ac1`,
        timestamp: 'Today, 10:42 AM',
        actor: manager,
        action: 'Updated milestone progress & inspection notes',
        target: nextMilestone,
        status: isDelayed ? 'Delayed' : 'Ongoing',
      },
      {
        id: `${id}-ac2`,
        timestamp: 'Yesterday, 04:15 PM',
        actor: 'Suresh Nair',
        action: 'Uploaded passing concrete strength test report',
        target: 'Building Quality Check',
        status: 'Completed',
      },
      {
        id: `${id}-ac3`,
        timestamp: '2 days ago',
        actor: 'Kavita Joshi',
        action: 'Sent updated supplier cost estimate for approval',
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
    { initials: 'SN', name: 'Suresh Nair', tone: TEAM_PALETTE[1] },
    { initials: 'KJ', name: 'Kavita Joshi', tone: TEAM_PALETTE[2] },
    { initials: 'DV', name: 'Deepak Verma', tone: TEAM_PALETTE[3] },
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
  // ApexBuild Constructions — 12 active (7 On Track, 3 Attention, 2 At Risk) + 2 Completed = 14 total
  makeProject({
    id: 'APX-201',
    name: 'Skyline Residences — Tower A',
    organisation: 'ApexBuild Constructions',
    sector: 'Residential',
    location: 'Whitefield, Bengaluru',
    manager: 'Vikram Deshmukh',
    managerInitials: 'VD',
    progressPct: 74,
    status: 'At Risk',
    budgetAllocatedCr: 64.0,
    budgetSpentCr: 49.3,
    startDate: '12 Jan 2025',
    startYear: 2025,
    expectedCompletion: '30 Nov 2026',
    completionYear: 2026,
    nextMilestone: 'Electrical wiring & floor safety check',
    nextMilestoneDue: '12d',
    delayCallout: 'Electrical cable delivery delayed by 3 days',
    updatedAgo: '18m ago',
  }),
  makeProject({
    id: 'APX-204',
    name: 'Whitefield Tech Park — Tower B',
    organisation: 'ApexBuild Constructions',
    sector: 'Commercial',
    location: 'Bengaluru, Karnataka',
    manager: 'Ananya Iyer',
    managerInitials: 'AI',
    progressPct: 68,
    status: 'Attention',
    budgetAllocatedCr: 92.5,
    budgetSpentCr: 61.2,
    startDate: '04 Feb 2025',
    startYear: 2025,
    expectedCompletion: '18 Dec 2026',
    completionYear: 2026,
    nextMilestone: 'Air conditioning ducts & ceiling setup',
    nextMilestoneDue: '9d',
    delayCallout: 'Purchase approval pending for cooling units',
    updatedAgo: '42m ago',
  }),
  makeProject({
    id: 'APX-207',
    name: 'Bandra Sea-View Apartments',
    organisation: 'ApexBuild Constructions',
    sector: 'Residential',
    location: 'Bandra West, Mumbai',
    manager: 'Rohan Kulkarni',
    managerInitials: 'RK',
    progressPct: 88,
    status: 'On Track',
    budgetAllocatedCr: 54.0,
    budgetSpentCr: 45.9,
    startDate: '19 Nov 2024',
    startYear: 2024,
    expectedCompletion: '24 Sep 2026',
    completionYear: 2026,
    nextMilestone: 'Terrace waterproofing & floor tiling',
    nextMilestoneDue: '16d',
    updatedAgo: '1h ago',
  }),
  makeProject({
    id: 'APX-211',
    name: 'Sector 3 Office Tower',
    organisation: 'ApexBuild Constructions',
    sector: 'Commercial',
    location: 'Noida Sector 62, UP',
    manager: 'Siddharth Rao',
    managerInitials: 'SR',
    progressPct: 52,
    status: 'At Risk',
    budgetAllocatedCr: 71.0,
    budgetSpentCr: 44.8,
    startDate: '10 May 2025',
    startYear: 2025,
    expectedCompletion: '15 Mar 2027',
    completionYear: 2027,
    nextMilestone: 'Floor 14 concrete pour & lift setup',
    nextMilestoneDue: '6d',
    delayCallout: 'Schedule conflict for crane lifting crews',
    updatedAgo: '2h ago',
  }),
  makeProject({
    id: 'APX-214',
    name: 'Outer Ring Road Office Exterior',
    organisation: 'ApexBuild Constructions',
    sector: 'Commercial',
    location: 'Outer Ring Road, Bengaluru',
    manager: 'Meera Nair',
    managerInitials: 'MN',
    progressPct: 84,
    status: 'On Track',
    budgetAllocatedCr: 38.5,
    budgetSpentCr: 31.1,
    startDate: '22 Jan 2025',
    startYear: 2025,
    expectedCompletion: '12 Oct 2026',
    completionYear: 2026,
    nextMilestone: 'Exterior glass panel sealing',
    nextMilestoneDue: '14d',
    updatedAgo: '2h ago',
  }),
  makeProject({
    id: 'APX-218',
    name: 'Gurugram Power & Utility Center',
    organisation: 'ApexBuild Constructions',
    sector: 'MEP & Utilities',
    location: 'Gurugram, Haryana',
    manager: 'Vikram Deshmukh',
    managerInitials: 'VD',
    progressPct: 61,
    status: 'Attention',
    budgetAllocatedCr: 29.0,
    budgetSpentCr: 19.4,
    startDate: '03 Jun 2025',
    startYear: 2025,
    expectedCompletion: '20 Jan 2027',
    completionYear: 2027,
    nextMilestone: 'Main power transformer grounding',
    nextMilestoneDue: '11d',
    delayCallout: 'Supplier equipment test pushed back by 2 days',
    updatedAgo: '3h ago',
  }),
  makeProject({
    id: 'APX-221',
    name: 'Hinjewadi Phase 3 Office Block',
    organisation: 'ApexBuild Constructions',
    sector: 'Commercial',
    location: 'Hinjewadi, Pune',
    manager: 'Rohan Kulkarni',
    managerInitials: 'RK',
    progressPct: 78,
    status: 'On Track',
    budgetAllocatedCr: 58.0,
    budgetSpentCr: 43.5,
    startDate: '15 Feb 2025',
    startYear: 2025,
    expectedCompletion: '05 Dec 2026',
    completionYear: 2026,
    nextMilestone: 'Interior walls & wall plastering',
    nextMilestoneDue: '21d',
    updatedAgo: '4h ago',
  }),
  makeProject({
    id: 'APX-225',
    name: 'Hebbal Underground Parking',
    organisation: 'ApexBuild Constructions',
    sector: 'Infrastructure',
    location: 'Hebbal, Bengaluru',
    manager: 'Priya Menon',
    managerInitials: 'PM',
    progressPct: 76,
    status: 'On Track',
    budgetAllocatedCr: 34.2,
    budgetSpentCr: 24.6,
    startDate: '08 Apr 2025',
    startYear: 2025,
    expectedCompletion: '10 Nov 2026',
    completionYear: 2026,
    nextMilestone: 'Entry ramp walls & air ventilation',
    nextMilestoneDue: '19d',
    updatedAgo: '5h ago',
  }),
  makeProject({
    id: 'APX-228',
    name: 'Manyata Underground Cable Route',
    organisation: 'ApexBuild Constructions',
    sector: 'MEP & Utilities',
    location: 'Nagavara, Bengaluru',
    manager: 'Ananya Iyer',
    managerInitials: 'AI',
    progressPct: 64,
    status: 'Attention',
    budgetAllocatedCr: 22.8,
    budgetSpentCr: 15.7,
    startDate: '19 Jul 2025',
    startYear: 2025,
    expectedCompletion: '28 Feb 2027',
    completionYear: 2027,
    nextMilestone: 'Underground cable trenches & access points',
    nextMilestoneDue: '8d',
    delayCallout: 'City road-digging permit pending',
    updatedAgo: '6h ago',
  }),
  makeProject({
    id: 'APX-231',
    name: 'Sarjapur Water & Drainage System',
    organisation: 'ApexBuild Constructions',
    sector: 'Infrastructure',
    location: 'Sarjapur Road, Bengaluru',
    manager: 'Priya Menon',
    managerInitials: 'PM',
    progressPct: 92,
    status: 'On Track',
    budgetAllocatedCr: 18.5,
    budgetSpentCr: 16.4,
    startDate: '10 Oct 2024',
    startYear: 2024,
    expectedCompletion: '14 Aug 2026',
    completionYear: 2026,
    nextMilestone: 'Water system leak test & environmental check',
    nextMilestoneDue: '7d',
    updatedAgo: 'Yesterday',
  }),
  makeProject({
    id: 'APX-234',
    name: 'Powai Lakeside Business Center',
    organisation: 'ApexBuild Constructions',
    sector: 'Commercial',
    location: 'Powai, Mumbai',
    manager: 'Meera Nair',
    managerInitials: 'MN',
    progressPct: 81,
    status: 'On Track',
    budgetAllocatedCr: 47.0,
    budgetSpentCr: 36.8,
    startDate: '27 Jan 2025',
    startYear: 2025,
    expectedCompletion: '22 Nov 2026',
    completionYear: 2026,
    nextMilestone: 'Lobby glass skylight roof setup',
    nextMilestoneDue: '15d',
    updatedAgo: 'Yesterday',
  }),
  makeProject({
    id: 'APX-238',
    name: 'Gachibowli Innovation Hub',
    organisation: 'ApexBuild Constructions',
    sector: 'Commercial',
    location: 'Gachibowli, Hyderabad',
    manager: 'Siddharth Rao',
    managerInitials: 'SR',
    progressPct: 72,
    status: 'On Track',
    budgetAllocatedCr: 62.0,
    budgetSpentCr: 42.1,
    startDate: '14 Mar 2025',
    startYear: 2025,
    expectedCompletion: '18 Apr 2027',
    completionYear: 2027,
    nextMilestone: 'Central cooling plant room setup',
    nextMilestoneDue: '24d',
    updatedAgo: 'Yesterday',
  }),
  makeProject({
    id: 'APX-189',
    name: 'Indiranagar Heritage Apartments',
    organisation: 'ApexBuild Constructions',
    sector: 'Residential',
    location: 'Indiranagar, Bengaluru',
    manager: 'Meera Nair',
    managerInitials: 'MN',
    progressPct: 100,
    status: 'Completed',
    budgetAllocatedCr: 31.0,
    budgetSpentCr: 29.8,
    startDate: '06 Mar 2024',
    startYear: 2024,
    expectedCompletion: '28 Feb 2026',
    completionYear: 2026,
    nextMilestone: 'Final move-in handover complete',
    nextMilestoneDue: 'Done',
    updatedAgo: '14d ago',
  }),
  makeProject({
    id: 'APX-192',
    name: 'Andheri East Retail Plaza',
    organisation: 'ApexBuild Constructions',
    sector: 'Commercial',
    location: 'Andheri East, Mumbai',
    manager: 'Rohan Kulkarni',
    managerInitials: 'RK',
    progressPct: 100,
    status: 'Completed',
    budgetAllocatedCr: 42.5,
    budgetSpentCr: 41.2,
    startDate: '18 Apr 2024',
    startYear: 2024,
    expectedCompletion: '15 Apr 2026',
    completionYear: 2026,
    nextMilestone: 'Final warranty check & project close',
    nextMilestoneDue: 'Done',
    updatedAgo: '21d ago',
  }),

  // Vanguard Infra India — secondary organisation for working org switcher
  makeProject({
    id: 'VNG-302',
    name: 'Navi Mumbai Logistics Park — Bay 4',
    organisation: 'Vanguard Infra India',
    sector: 'Infrastructure',
    location: 'Taloja, Navi Mumbai',
    manager: 'Arjun Sengupta',
    managerInitials: 'AS',
    progressPct: 79,
    status: 'On Track',
    budgetAllocatedCr: 84.0,
    budgetSpentCr: 64.5,
    startDate: '11 Feb 2025',
    startYear: 2025,
    expectedCompletion: '30 Dec 2026',
    completionYear: 2026,
    nextMilestone: 'Warehouse heavy-duty floor leveling',
    nextMilestoneDue: '10d',
    updatedAgo: '1h ago',
  }),
  makeProject({
    id: 'VNG-305',
    name: 'Pune Ring Road Overpass',
    organisation: 'Vanguard Infra India',
    sector: 'Infrastructure',
    location: 'Chakan, Pune',
    manager: 'Neha Choudhary',
    managerInitials: 'NC',
    progressPct: 58,
    status: 'Attention',
    budgetAllocatedCr: 118.0,
    budgetSpentCr: 74.2,
    startDate: '02 May 2025',
    startYear: 2025,
    expectedCompletion: '15 Jun 2027',
    completionYear: 2027,
    nextMilestone: 'Bridge support beam reinforcement',
    nextMilestoneDue: '13d',
    delayCallout: 'Bridge lifting equipment safety check queued',
    updatedAgo: '3h ago',
  }),
  makeProject({
    id: 'VNG-309',
    name: 'Chennai Port Cold Storage Hub',
    organisation: 'Vanguard Infra India',
    sector: 'Commercial',
    location: 'Ennore, Chennai',
    manager: 'Arjun Sengupta',
    managerInitials: 'AS',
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
  docType: 'Vendor Quote' | 'BOQ Variation' | 'Inspection Report' | 'Submittal' | 'Resource Plan';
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

export const INITIAL_OPERATIONAL_APPROVALS: OperationalApproval[] = [
  {
    id: 'APR-401',
    code: 'APR-401',
    title: 'Backup electrical cable supplier approval (Polycab → KEI Industries)',
    category: 'Purchase Requests',
    projectId: 'APX-201',
    requestedBy: 'Vikram Deshmukh',
    amountInr: 2860000,
    submittedDate: '2026-12-03',
    dueDate: '2026-12-06',
    status: 'Pending',
    description:
      'Approval to switch the Tower A main electrical cable order from Polycab (currently backordered) to KEI Industries, which has ready stock available.',
    justification:
      'The primary supplier is 3 days behind schedule with no confirmed delivery truck. KEI has certified stock ready to ship for +5% extra cost, avoiding crew downtime on Floor 6.',
    linkedTaskId: 'APX-201-t1',
    linkedMilestoneTitle: 'Floor 6 electrical wiring & safety inspection',
    waitingActivity:
      'Backup cable purchase order cannot be sent to KEI Industries until finance approves.',
    potentialDelayImpact:
      'If approval slips further, cable delivery will push Floor 6 wiring behind schedule and put the Floor 6 safety inspection at risk.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Proposed Supplier',
      entityName: 'KEI Industries — Regional Warehouse',
      referenceCode: 'PO-APX201-084',
      detailLine: 'Full Tower A electrical cable shipment · Safety certified stock',
      currentStateLabel: 'Purchase Approval Pending',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'current' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
        { key: 'dispatch', label: 'Warehouse Dispatch', state: 'upcoming' },
        { key: 'receipt', label: 'Delivered to Site', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-401-d1',
        code: 'QT-KEI-2026-19',
        name: 'KEI Industries Price Comparison & Stock Confirmation.pdf',
        docType: 'Vendor Quote',
        revision: 'Rev 2',
        size: '1.8 MB',
        uploadedAt: '03 Dec 2026',
        summary:
          'Side-by-side price comparison against the original supplier order, confirming safety standards and ready-to-ship stock.',
        highlights: [
          { label: 'Quoted Total (incl. Tax)', value: '₹28.6 L' },
          { label: 'Cost Difference vs Original', value: '+₹1.4 L (+5.1%)' },
          { label: 'Estimated Delivery After Approval', value: '48 hours after confirmation' },
        ],
      },
      {
        id: 'apr-401-d2',
        code: 'QC-CABLE-044',
        name: 'Electrical Safety & Quality Test Certificate.pdf',
        docType: 'Submittal',
        revision: 'Rev 1',
        size: '2.4 MB',
        uploadedAt: '03 Dec 2026',
        summary:
          'Standard electrical insulation and safety test results reviewed by site lead Suresh Nair.',
        highlights: [
          { label: 'Quality Check', value: 'Verified by Site Lead' },
          { label: 'Shipment Size', value: '6 full cable reels' },
          { label: 'Delivery Location', value: 'Whitefield Gate 2 Store' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Site Purchasing',
        approver: 'Vikram Deshmukh',
        status: 'Approved',
        timestamp: '03 Dec, 11:20 AM',
        note: 'Quality standards and warehouse stock verified.',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Pending',
        note: 'Waiting for final purchase sign-off.',
      },
      {
        id: 's3',
        role: 'Purchasing Desk',
        approver: 'Kavita Joshi',
        status: 'Waiting',
        note: 'Send order to supplier right after approval.',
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
        actor: 'Suresh Nair',
        action: 'Confirmed KEI cable shipment matches project quality specs',
      },
      {
        id: 'h3',
        timestamp: '03 Dec, 11:20 AM',
        actor: 'Vikram Deshmukh',
        action: 'Submitted backup supplier purchase request',
      },
    ],
  },
  {
    id: 'APR-402',
    code: 'APR-402',
    title: 'Tower B air conditioning units & cooling ducts order',
    category: 'Purchase Requests',
    projectId: 'APX-204',
    requestedBy: 'Ananya Iyer',
    amountInr: 6420000,
    submittedDate: '2026-12-02',
    dueDate: '2026-12-07',
    status: 'Pending',
    description:
      'Release the main purchase order for Blue Star cooling units and insulated air ducts for Tower B Floors 7–10.',
    justification:
      'Ceiling mounts on Floor 8 are finished and the installation team is ready. Delaying this order holds up factory production and delivery slots.',
    linkedTaskId: 'APX-204-t1',
    linkedMilestoneTitle: 'Floor 8 air conditioning ducts & ceiling setup',
    waitingActivity:
      'Purchase order for air conditioning units and ducts is currently on hold.',
    potentialDelayImpact:
      'Delayed approval could push back supplier delivery, holding up Floor 8 cooling duct setup and ceiling panel installation.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Proposed Supplier',
      entityName: 'Blue Star Commercial Cooling',
      referenceCode: 'PO-APX204-112',
      detailLine: '2 Main Cooling Units + Full Floor 7–10 Air Duct Package',
      currentStateLabel: 'Purchase Approval Pending',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'current' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
        { key: 'dispatch', label: 'Factory Dispatch', state: 'upcoming' },
        { key: 'receipt', label: 'Delivered to Site', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-402-d1',
        code: 'EST-AC-204-R3',
        name: 'Tower B Cooling System Cost Summary & Discount Note.pdf',
        docType: 'BOQ Variation',
        revision: 'Rev 3',
        size: '3.1 MB',
        uploadedAt: '02 Dec 2026',
        summary:
          'Negotiated supplier quote lowering the initial price by 4.8% with phased payments tied to delivery checks.',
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
        role: 'Project Manager',
        approver: 'Ananya Iyer',
        status: 'Approved',
        timestamp: '02 Dec, 04:05 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Pending',
        note: 'High-value orders require executive sign-off.',
      },
      {
        id: 's3',
        role: 'Purchasing Desk',
        approver: 'Kavita Joshi',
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
        actor: 'Ananya Iyer',
        action: 'Submitted air conditioning & cooling ducts purchase request',
      },
    ],
  },
  {
    id: 'APR-403',
    code: 'APR-403',
    title: 'Extra night-shift crane operator & lifting crew',
    category: 'Resource Requests',
    projectId: 'APX-211',
    requestedBy: 'Siddharth Rao',
    amountInr: 940000,
    submittedDate: '2026-12-01',
    dueDate: '2026-12-05',
    status: 'Pending',
    description:
      'Hire a dedicated 6-person lifting crew and licensed night-shift crane operator for 45 days at the Noida Sector 3 tower.',
    justification:
      'The single daytime crane crew is split between truck unloading and lifting steel frames for Floor 14, leaving materials waiting in the yard.',
    linkedTaskId: 'APX-211-t1',
    linkedMilestoneTitle: 'Floor 14 steel frame lifting & concrete pouring',
    waitingActivity:
      'Work order for the extra night-shift crane operator and lifting crew is awaiting approval.',
    potentialDelayImpact:
      'Without a second shift, Floor 14 steel frame lifting will stay behind schedule and put the planned concrete pour date at risk.',
    supplierOrResource: {
      kind: 'resource',
      entityLabel: 'Crew Partner',
      entityName: 'Shreeji Heavy Lift & Crane Services',
      referenceCode: 'RES-APX211-019',
      detailLine: '1 Licensed Crane Operator + 6 Lifting Staff · 45-Day Night Shift',
      currentStateLabel: 'Team Approval Pending',
      stages: [
        { key: 'approval', label: 'Team Approval', state: 'current' },
        { key: 'roster', label: 'Safety & License Check', state: 'upcoming' },
        { key: 'mobilise', label: 'Start On Site', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-403-d1',
        code: 'RES-PLAN-211',
        name: 'Tower Crane #2 Two-Shift Schedule & Safety Checklist.pdf',
        docType: 'Resource Plan',
        revision: 'Rev 1',
        size: '1.2 MB',
        uploadedAt: '01 Dec 2026',
        summary:
          'Two-shift work schedule, crane operator licenses, and night-shift lighting safety checklist.',
        highlights: [
          { label: '45-Day Contract Cost', value: '₹9.4 L' },
          { label: 'Extra Lifting Capacity', value: '+34 heavy lifts per day' },
          { label: 'Safety Standard', value: 'Certified crane operators' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Site Manager',
        approver: 'Siddharth Rao',
        status: 'Approved',
        timestamp: '01 Dec, 01:40 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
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
        actor: 'Siddharth Rao',
        action: 'Requested dedicated lifting crew & night-shift crane operator',
      },
    ],
  },
  {
    id: 'APR-404',
    code: 'APR-404',
    title: 'Weatherproof concrete upgrade for seaside apartments',
    category: 'Budget Variations',
    projectId: 'APX-207',
    requestedBy: 'Rohan Kulkarni',
    amountInr: 4680000,
    submittedDate: '2026-12-05',
    dueDate: '2026-12-10',
    status: 'Pending',
    description:
      'Approve engineer recommendation to upgrade to stronger salt-resistant waterproof concrete for the sea-facing terrace deck at Bandra Sea-View Apartments.',
    justification:
      'Coastal air and salt tests showed high weather wear on the west side. Upgrading the concrete mix now prevents costly future repairs and meets safety sign-off.',
    linkedTaskId: 'APX-207-t1',
    linkedMilestoneTitle: 'Terrace waterproofing & floor tiling',
    waitingActivity:
      'Updated concrete order for the supplier is paused until the budget increase is approved.',
    potentialDelayImpact:
      'If this decision goes past 10 Dec, concrete delivery slots may shift into next week and delay terrace work.',
    supplierOrResource: {
      kind: 'variation',
      entityLabel: 'Budget Package',
      entityName: 'Terrace & Ground Concrete — UltraTech Concrete',
      referenceCode: 'VO-APX207-008',
      detailLine: 'Upgraded waterproof concrete mix for west-side terrace deck',
      currentStateLabel: 'Budget Change Under Review',
      stages: [
        { key: 'tech', label: 'Engineer Recommended', state: 'done' },
        { key: 'commercial', label: 'Budget Change Approval', state: 'current' },
        { key: 'batch', label: 'Send Updated Concrete Order', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-404-d1',
        code: 'VO-207-008',
        name: 'Concrete Upgrade Request & Coastal Weather Test Report.pdf',
        docType: 'BOQ Variation',
        revision: 'Rev 1',
        size: '2.9 MB',
        uploadedAt: '05 Dec 2026',
        summary:
          'Engineer budget change note with cost impact compared against total project reserve funds.',
        highlights: [
          { label: 'Additional Cost', value: '₹46.8 L' },
          { label: 'Budget Impact', value: '0.32% of project budget' },
          { label: 'Concrete Supplier', value: 'UltraTech Concrete — Worli Plant' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Project Lead',
        approver: 'Rohan Kulkarni',
        status: 'Approved',
        timestamp: '05 Dec, 10:15 AM',
      },
      {
        id: 's2',
        role: 'Cost Controller',
        approver: 'Kavita Joshi',
        status: 'Approved',
        timestamp: '06 Dec, 03:30 PM',
        note: 'Supplier rates checked against regional market prices.',
      },
      {
        id: 's3',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Pending',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '06 Dec, 03:30 PM',
        actor: 'Kavita Joshi',
        action: 'Verified supplier prices and sent for final approval',
      },
      {
        id: 'h2',
        timestamp: '05 Dec, 10:15 AM',
        actor: 'Rohan Kulkarni',
        action: 'Submitted weatherproof concrete upgrade request',
      },
    ],
  },
  {
    id: 'APR-405',
    code: 'APR-405',
    title: 'Main power panel safety test & grounding sign-off',
    category: 'Quality & Inspections',
    projectId: 'APX-218',
    requestedBy: 'Meera Nair',
    submittedDate: '2026-12-03',
    dueDate: '2026-12-07',
    status: 'Pending',
    description:
      'Quality team sign-off on the main ABB power equipment factory test report and site grounding safety check at the Gurugram Power Center.',
    justification:
      'Factory checks and electrical grounding measurements passed all safety limits. Formal approval is needed before booking the city power inspection.',
    linkedTaskId: 'APX-218-t1',
    linkedMilestoneTitle: 'Main power transformer grounding',
    waitingActivity:
      'Power panel sign-off and city utility inspection booking are waiting for quality approval.',
    potentialDelayImpact:
      'Holding quality sign-off delays the city power inspection and pushes back final power testing.',
    supplierOrResource: {
      kind: 'inspection',
      entityLabel: 'Inspection Team',
      entityName: 'Internal Quality Team + Independent Safety Auditor',
      referenceCode: 'QIR-APX218-031',
      detailLine: 'Main Power Panels #1–#6 · Safety Grounding Passed',
      currentStateLabel: 'Quality Sign-off Pending',
      stages: [
        { key: 'fat', label: 'Factory Safety Test', state: 'done' },
        { key: 'qa', label: 'Quality Sign-off', state: 'current' },
        { key: 'utility', label: 'City Power Inspection', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-405-d1',
        code: 'QC-PWR-09',
        name: 'ABB Power Panel Factory Test & Grounding Report.pdf',
        docType: 'Inspection Report',
        revision: 'Rev 2',
        size: '4.6 MB',
        uploadedAt: '03 Dec 2026',
        summary:
          'Complete electrical safety, seal integrity, and grounding test results signed by the independent safety inspector.',
        highlights: [
          { label: 'Grounding Safety Check', value: 'Passed (well within safe limit)' },
          { label: 'Voltage Stress Test', value: 'Passed full safety check' },
          { label: 'Open Safety Issues', value: '0 issues remaining' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Utility Site Lead',
        approver: 'Meera Nair',
        status: 'Approved',
        timestamp: '03 Dec, 05:10 PM',
      },
      {
        id: 's2',
        role: 'Quality & Safety Approver',
        approver: 'Rahul Balaskandan',
        status: 'Pending',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '07 Dec, 06:15 PM',
        actor: 'Ordyne Alerts',
        action: 'Flagged quality review overdue (due 07 Dec 2026)',
      },
      {
        id: 'h2',
        timestamp: '03 Dec, 05:10 PM',
        actor: 'Meera Nair',
        action: 'Uploaded factory test & grounding report for final sign-off',
      },
    ],
  },
  {
    id: 'APR-406',
    code: 'APR-406',
    title: 'Extra water pumping & underground drain protection budget',
    category: 'Budget Variations',
    projectId: 'APX-228',
    requestedBy: 'Karthik Reddy',
    amountInr: 1950000,
    submittedDate: '2026-12-04',
    dueDate: '2026-12-08',
    status: 'Changes Requested',
    description:
      'Extra trench wall support, water pumping, and protection around an unmapped rainwater drain along the Manyata cable route.',
    justification:
      'Crew discovered an unmarked underground rainwater drain while digging. Temporary steel supports and water pumps are needed to safely lay the cables.',
    linkedTaskId: 'APX-228-t1',
    linkedMilestoneTitle: 'Underground cable trenches & access points',
    waitingActivity:
      'Updated quote needs a clearer cost breakdown before final sign-off.',
    potentialDelayImpact:
      'Until the revised cost breakdown is approved, digging along this section remains paused, which may delay cable laying and road repair.',
    supplierOrResource: {
      kind: 'variation',
      entityLabel: 'Extra Work Scope',
      entityName: 'Trench Wall Support & Water Pumping — Main Road Section',
      referenceCode: 'VO-APX228-004',
      detailLine: '170 m Trench Support + 21-Day Water Pump Rental',
      currentStateLabel: 'Updates Requested by Finance',
      stages: [
        { key: 'submit', label: 'Extra Work Submitted', state: 'done' },
        { key: 'revise', label: 'Cost Breakdown Requested', state: 'blocked' },
        { key: 'approve', label: 'Final Budget Approval', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-406-d1',
        code: 'VO-228-004',
        name: 'Underground Drain Survey & Water Pumping Estimate.pdf',
        docType: 'BOQ Variation',
        revision: 'Rev 1',
        size: '2.1 MB',
        uploadedAt: '04 Dec 2026',
        summary:
          'Site sketch of the underground rainwater drain along with pump and wall support rental costs.',
        highlights: [
          { label: 'Requested Budget', value: '₹19.5 L' },
          { label: 'Reviewer Note', value: 'Separate pump rental from wall support costs' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Project Engineer',
        approver: 'Karthik Reddy',
        status: 'Approved',
        timestamp: '04 Dec, 11:00 AM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Changes Requested',
        timestamp: '06 Dec, 01:45 PM',
        note: 'Please separate wall support rental from generator fuel costs and attach site photos.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '06 Dec, 01:45 PM',
        actor: 'Rahul Balaskandan',
        action: 'Requested changes on extra budget estimate',
        note: 'Please separate wall support rental from generator fuel costs and attach site photos.',
      },
      {
        id: 'h2',
        timestamp: '04 Dec, 11:00 AM',
        actor: 'Karthik Reddy',
        action: 'Submitted drain protection & water pumping budget request',
      },
    ],
    decisionReason:
      'Please separate wall support rental from generator fuel costs and attach site photos.',
  },
  {
    id: 'APR-407',
    code: 'APR-407',
    title: 'Exterior glass panel wind safety & anchor test sign-off',
    category: 'Quality & Inspections',
    projectId: 'APX-214',
    requestedBy: 'Priya Menon',
    submittedDate: '2026-12-01',
    dueDate: '2026-12-04',
    decidedDate: '2026-12-03',
    status: 'Approved',
    description:
      'Safety sign-off on wind-resistance checks and wall bracket pull tests for the double-glass exterior panels on Floors 4–12.',
    justification:
      'Independent wind safety checks and 24 random wall bracket tests all passed above the required safety margin.',
    linkedTaskId: 'APX-214-t4',
    linkedMilestoneTitle: 'Exterior glass panel sealing',
    waitingActivity: 'Approved — exterior glass panel installation cleared for Floors 4–12.',
    potentialDelayImpact: 'No active delay. Glass installation crew is working on schedule.',
    supplierOrResource: {
      kind: 'inspection',
      entityLabel: 'Safety Package',
      entityName: 'Saint-Gobain Double-Glass Exterior Panels',
      referenceCode: 'SUB-APX214-022',
      detailLine: 'Insulated Safety Glass · Certified for High Wind Loads',
      currentStateLabel: 'Quality Approved',
      stages: [
        { key: 'test', label: 'Wall Anchor Safety Tests', state: 'done' },
        { key: 'qa', label: 'Quality Approval', state: 'done' },
        { key: 'install', label: 'Glass Panel Installation', state: 'current' },
      ],
    },
    documents: [
      {
        id: 'apr-407-d1',
        code: 'SUB-214-022',
        name: 'Exterior Glass Wind Safety & Bracket Test Report.pdf',
        docType: 'Submittal',
        revision: 'Rev 2',
        size: '3.8 MB',
        uploadedAt: '01 Dec 2026',
        summary: 'Approved glass safety test results and wall bracket strength logs.',
        highlights: [
          { label: 'Wind Safety Rating', value: 'Passed full safety margin' },
          { label: 'Bracket Tests Passed', value: '24 / 24 samples' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Exterior Work Lead',
        approver: 'Priya Menon',
        status: 'Approved',
        timestamp: '01 Dec, 02:20 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Approved',
        timestamp: '03 Dec, 11:05 AM',
        note: 'Cleared for Floors 4–12 glass installation.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '03 Dec, 11:05 AM',
        actor: 'Rahul Balaskandan',
        action: 'Approved glass safety report',
        note: 'Cleared for Floors 4–12 glass installation.',
      },
      {
        id: 'h2',
        timestamp: '01 Dec, 02:20 PM',
        actor: 'Priya Menon',
        action: 'Submitted glass wind safety & bracket test report',
      },
    ],
  },
  {
    id: 'APR-408',
    code: 'APR-408',
    title: 'Reinforcement steel bars restock order (Tata Steel)',
    category: 'Purchase Requests',
    projectId: 'APX-221',
    requestedBy: 'Suresh Nair',
    amountInr: 3400000,
    submittedDate: '2026-12-02',
    dueDate: '2026-12-05',
    decidedDate: '2026-12-04',
    status: 'Approved',
    description:
      'Order 52 tons of structural steel reinforcement bars for Hinjewadi Phase 3 building columns.',
    justification:
      'Restocks the site steel yard ahead of Floor 6 column work using our pre-agreed fixed price with Tata Steel.',
    linkedTaskId: 'APX-221-t1',
    linkedMilestoneTitle: 'Interior walls & wall plastering',
    waitingActivity:
      'Order approved; waiting on supplier truck dispatch and site delivery.',
    potentialDelayImpact:
      'Approval complete. Delivery now depends on scheduled dispatch from the Tata Pune warehouse.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Confirmed Supplier',
      entityName: 'Tata Steel — Pune Warehouse',
      referenceCode: 'PO-APX221-061',
      detailLine: '52 Tons Structural Steel Bars · Quality Certified',
      currentStateLabel: 'Supplier Confirmed · Shipping Soon',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'done' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'done' },
        { key: 'dispatch', label: 'Warehouse Dispatch', state: 'current' },
        { key: 'receipt', label: 'Delivered to Site', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-408-d1',
        code: 'PO-221-061',
        name: 'Tata Steel Fixed-Rate Order & Cutting List.pdf',
        docType: 'Vendor Quote',
        revision: 'Rev 1',
        size: '1.6 MB',
        uploadedAt: '02 Dec 2026',
        summary: 'Steel restock order placed under our quarterly fixed-price contract.',
        highlights: [
          { label: 'Order Value', value: '₹34.0 L' },
          { label: 'Quantity', value: '52 Tons' },
          { label: 'Delivery Status', value: 'Confirmed · Dispatch scheduled' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Site Lead',
        approver: 'Suresh Nair',
        status: 'Approved',
        timestamp: '02 Dec, 09:40 AM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Approved',
        timestamp: '04 Dec, 10:15 AM',
        note: 'Approved within planned steel budget. Proceed with supplier.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '05 Dec, 09:30 AM',
        actor: 'Kavita Joshi',
        action: 'Supplier confirmed order; delivery scheduled for 09 Dec',
      },
      {
        id: 'h2',
        timestamp: '04 Dec, 10:15 AM',
        actor: 'Rahul Balaskandan',
        action: 'Approved steel restock purchase request',
      },
    ],
  },
  {
    id: 'APR-409',
    code: 'APR-409',
    title: 'Basement water pumps & backup power generator rental',
    category: 'Resource Requests',
    projectId: 'APX-225',
    requestedBy: 'Deepak Verma',
    amountInr: 1180000,
    submittedDate: '2026-11-30',
    dueDate: '2026-12-03',
    decidedDate: '2026-12-02',
    status: 'Approved',
    description:
      'Rent two heavy-duty water pumps and a quiet backup power generator for the Hebbal Underground Parking excavation area.',
    justification:
      'Groundwater seepage requires continuous pumping so the crew can keep the basement dry during waterproofing.',
    linkedTaskId: 'APX-225-t1',
    linkedMilestoneTitle: 'Entry ramp walls & air ventilation',
    waitingActivity: 'Approved; equipment is now running on site.',
    potentialDelayImpact: 'Approval complete. Water pumps and backup power are active on site.',
    supplierOrResource: {
      kind: 'resource',
      entityLabel: 'Equipment Partner',
      entityName: 'Kirloskar Equipment Rentals — Bengaluru North',
      referenceCode: 'RES-APX225-014',
      detailLine: '2 Heavy Water Pumps + 1 Quiet Backup Generator (60 Days)',
      currentStateLabel: 'Active On Site',
      stages: [
        { key: 'approval', label: 'Rental Approval', state: 'done' },
        { key: 'roster', label: 'Safety & Setup Check', state: 'done' },
        { key: 'mobilise', label: 'Running On Site', state: 'done' },
      ],
    },
    documents: [
      {
        id: 'apr-409-d1',
        code: 'RES-225-014',
        name: 'Basement Water Pump & Generator Rental Quote.pdf',
        docType: 'Resource Plan',
        revision: 'Rev 1',
        size: '1.1 MB',
        uploadedAt: '30 Nov 2026',
        summary: '60-day rental quote and drainage layout for keeping the parking basement dry.',
        highlights: [
          { label: 'Approved Rental', value: '₹11.8 L' },
          { label: 'Status', value: 'Running on site' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Site Engineer',
        approver: 'Deepak Verma',
        status: 'Approved',
        timestamp: '30 Nov, 04:00 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Approved',
        timestamp: '02 Dec, 03:20 PM',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '03 Dec, 11:00 AM',
        actor: 'Deepak Verma',
        action: 'Confirmed water pumps and backup generator are running on site',
      },
      {
        id: 'h2',
        timestamp: '02 Dec, 03:20 PM',
        actor: 'Rahul Balaskandan',
        action: 'Approved equipment rental request',
      },
    ],
  },
  {
    id: 'APR-410',
    code: 'APR-410',
    title: 'Imported Italian marble upgrade for main reception lobby',
    category: 'Budget Variations',
    projectId: 'APX-234',
    requestedBy: 'Kavita Joshi',
    amountInr: 2240000,
    submittedDate: '2026-11-29',
    dueDate: '2026-12-02',
    decidedDate: '2026-12-01',
    status: 'Rejected',
    description:
      'Optional interior upgrade replacing local stone with imported Italian marble for the Powai Lakeside main reception lobby.',
    justification:
      'Suggested by the interior designer for a premium finish, but adds a 6-week overseas shipping wait and extra cost.',
    linkedTaskId: 'APX-234-t1',
    linkedMilestoneTitle: 'Lobby glass skylight roof setup',
    waitingActivity: 'Rejected — team will continue with the approved local stone finish.',
    potentialDelayImpact: 'Rejected to protect the handover deadline from a 6-week shipping delay.',
    documents: [
      {
        id: 'apr-410-d1',
        code: 'VO-234-011',
        name: 'Lobby Stone Upgrade Cost & Shipping Time Comparison.pdf',
        docType: 'BOQ Variation',
        revision: 'Rev 1',
        size: '1.5 MB',
        uploadedAt: '29 Nov 2026',
        summary: 'Comparison of local vs imported marble cost and overseas shipping wait time.',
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
        approver: 'Kavita Joshi',
        status: 'Approved',
        timestamp: '29 Nov, 05:10 PM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
        status: 'Rejected',
        timestamp: '01 Dec, 12:30 PM',
        note: '6-week import wait threatens Q1 handover. Keep the approved local stone.',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '01 Dec, 12:30 PM',
        actor: 'Rahul Balaskandan',
        action: 'Rejected budget upgrade',
        note: '6-week import wait threatens Q1 handover. Keep the approved local stone.',
      },
      {
        id: 'h2',
        timestamp: '29 Nov, 05:10 PM',
        actor: 'Kavita Joshi',
        action: 'Submitted lobby marble upgrade request',
      },
    ],
    decisionReason:
      '6-week import wait threatens Q1 handover. Keep the approved local stone.',
  },
  {
    id: 'APR-411',
    code: 'APR-411',
    title: 'High-strength bridge tension cables order (Freyssinet)',
    category: 'Purchase Requests',
    projectId: 'VNG-305',
    requestedBy: 'Neha Choudhary',
    amountInr: 8850000,
    submittedDate: '2026-12-03',
    dueDate: '2026-12-07',
    status: 'Pending',
    description:
      'Purchase order for high-strength steel support cables and anchors for the Pune Ring Road Overpass bridge beams.',
    justification:
      'Bridge pillar molds are 70% ready. Approving early lets the supplier finish safety testing and ship on time.',
    linkedTaskId: 'VNG-305-t1',
    linkedMilestoneTitle: 'Bridge support beam reinforcement',
    waitingActivity:
      'Purchase order for bridge support cables is awaiting finance sign-off.',
    potentialDelayImpact:
      'Delaying approval may push back cable delivery and hold up bridge beam lifting.',
    supplierOrResource: {
      kind: 'procurement',
      entityLabel: 'Proposed Supplier',
      entityName: 'Freyssinet Bridge Systems India',
      referenceCode: 'PO-VNG305-047',
      detailLine: '28 Tons Bridge Tension Cables + 120 Anchor Kits',
      currentStateLabel: 'Purchase Approval Pending',
      stages: [
        { key: 'approval', label: 'Purchase Approval', state: 'current' },
        { key: 'supplier', label: 'Supplier Confirmation', state: 'upcoming' },
        { key: 'dispatch', label: 'Factory Dispatch', state: 'upcoming' },
        { key: 'receipt', label: 'Delivered to Site', state: 'upcoming' },
      ],
    },
    documents: [
      {
        id: 'apr-411-d1',
        code: 'QT-FREY-305',
        name: 'Freyssinet Bridge Cable & Anchor Price Quote.pdf',
        docType: 'Vendor Quote',
        revision: 'Rev 2',
        size: '2.7 MB',
        uploadedAt: '03 Dec 2026',
        summary: 'Certified bridge tension cable quote including equipment calibration certificates.',
        highlights: [
          { label: 'Order Value', value: '₹88.5 L' },
          { label: 'Quality Rating', value: 'Highway Bridge Certified' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Bridge Project Manager',
        approver: 'Neha Choudhary',
        status: 'Approved',
        timestamp: '03 Dec, 10:30 AM',
      },
      {
        id: 's2',
        role: 'Operations Director',
        approver: 'Rahul Balaskandan',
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
        actor: 'Neha Choudhary',
        action: 'Submitted bridge tension cables purchase request',
      },
    ],
  },
  {
    id: 'APR-412',
    code: 'APR-412',
    title: 'Warehouse floor flatness & quality sign-off',
    category: 'Quality & Inspections',
    projectId: 'VNG-302',
    requestedBy: 'Arjun Sengupta',
    submittedDate: '2026-12-02',
    dueDate: '2026-12-06',
    decidedDate: '2026-12-05',
    status: 'Approved',
    description:
      'Final floor levelness and smoothness certification for the high-storage shelving area at Navi Mumbai Logistics Park Bay 4.',
    justification:
      'Independent laser survey confirmed 99.1% floor flatness across all 14 warehouse storage aisles.',
    linkedTaskId: 'VNG-302-t4',
    linkedMilestoneTitle: 'Warehouse heavy-duty floor leveling',
    waitingActivity: 'Approved — warehouse shelving installation is cleared to begin.',
    potentialDelayImpact: 'No active delay.',
    documents: [
      {
        id: 'apr-412-d1',
        code: 'QA-FLR-302',
        name: 'Warehouse Floor Flatness Inspection Certificate.pdf',
        docType: 'Inspection Report',
        revision: 'Rev 1',
        size: '2.0 MB',
        uploadedAt: '02 Dec 2026',
        summary: 'Verified aisle-by-aisle floor smoothness report for heavy warehouse forklifts.',
        highlights: [
          { label: 'Pass Score', value: '99.1% accuracy' },
          { label: 'Aisles Checked', value: '14 / 14 aisles' },
        ],
      },
    ],
    workflowSteps: [
      {
        id: 's1',
        role: 'Project Manager',
        approver: 'Arjun Sengupta',
        status: 'Approved',
        timestamp: '02 Dec, 03:00 PM',
      },
      {
        id: 's2',
        role: 'Quality Director',
        approver: 'Rahul Balaskandan',
        status: 'Approved',
        timestamp: '05 Dec, 10:40 AM',
      },
    ],
    history: [
      {
        id: 'h1',
        timestamp: '05 Dec, 10:40 AM',
        actor: 'Rahul Balaskandan',
        action: 'Approved warehouse floor flatness certification',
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
  // ---------------- PEOPLE (ApexBuild Constructions) ----------------
  {
    id: 'RES-P01',
    code: 'PER-101',
    name: 'Karthik Reddy',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Electrical Supervisor',
    contact: '+91 98450 22194 · karthik.r@apexbuild.in',
    crewSize: 18,
    assignments: [
      {
        id: 'ASN-01',
        projectId: 'APX-201',
        startDate: '2026-12-02',
        endDate: '2026-12-16',
        allocationPct: 100,
        roleOrScope: 'Floor 6 electrical wiring & cable tray supervision',
        linkedTaskId: 'APX-201-t2',
      },
      {
        id: 'ASN-02',
        projectId: 'APX-204',
        startDate: '2026-12-07',
        endDate: '2026-12-19',
        allocationPct: 80,
        roleOrScope: 'Tower B air conditioning power panel setup',
        linkedTaskId: 'APX-204-t1',
      },
      {
        id: 'ASN-03',
        projectId: 'APX-218',
        startDate: '2026-12-28',
        endDate: '2027-02-12',
        allocationPct: 90,
        roleOrScope: 'Power center grounding & safety testing',
      },
    ],
  },
  {
    id: 'RES-P02',
    code: 'PER-102',
    name: 'Vikram Deshmukh',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Senior Project Engineer',
    contact: '+91 98201 44510 · vikram.d@apexbuild.in',
    crewSize: 22,
    assignments: [
      {
        id: 'ASN-04',
        projectId: 'APX-201',
        startDate: '2026-12-01',
        endDate: '2026-12-14',
        allocationPct: 100,
        roleOrScope: 'Tower A building & safety inspection lead',
        linkedTaskId: 'APX-201-t3',
      },
      {
        id: 'ASN-05',
        projectId: 'APX-218',
        startDate: '2026-12-21',
        endDate: '2027-01-30',
        allocationPct: 85,
        roleOrScope: 'Power center equipment test & transformer sign-off',
      },
    ],
  },
  {
    id: 'RES-P03',
    code: 'PER-103',
    name: 'Priya Menon',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Health & Safety Officer',
    contact: '+91 98452 77812 · priya.m@apexbuild.in',
    crewSize: 12,
    assignments: [
      {
        id: 'ASN-06',
        projectId: 'APX-225',
        startDate: '2026-12-01',
        endDate: '2026-12-18',
        allocationPct: 90,
        roleOrScope: 'Underground parking excavation & airflow safety audit',
      },
      {
        id: 'ASN-07',
        projectId: 'APX-231',
        startDate: '2026-12-26',
        endDate: '2027-01-22',
        allocationPct: 80,
        roleOrScope: 'Water system leak testing & environmental clearance',
      },
    ],
  },
  {
    id: 'RES-P04',
    code: 'PER-104',
    name: 'Suresh Nair',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Utilities Site Engineer',
    contact: '+91 97401 33489 · suresh.n@apexbuild.in',
    crewSize: 20,
    assignments: [
      {
        id: 'ASN-08',
        projectId: 'APX-201',
        startDate: '2026-12-03',
        endDate: '2026-12-22',
        allocationPct: 100,
        roleOrScope: 'Floor 6 electrical wiring & power safety checks',
        linkedTaskId: 'APX-201-t2',
      },
      {
        id: 'ASN-09',
        projectId: 'APX-228',
        startDate: '2027-01-05',
        endDate: '2027-02-20',
        allocationPct: 90,
        roleOrScope: 'Manyata underground cable laying & connection points',
      },
    ],
  },
  {
    id: 'RES-P05',
    code: 'PER-105',
    name: 'Ananya Iyer',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Cooling & Utilities Lead',
    contact: '+91 99002 61520 · ananya.i@apexbuild.in',
    crewSize: 16,
    assignments: [
      {
        id: 'ASN-10',
        projectId: 'APX-204',
        startDate: '2026-12-01',
        endDate: '2026-12-24',
        allocationPct: 100,
        roleOrScope: 'Tower B air conditioning ducts & ceiling setup',
        linkedTaskId: 'APX-204-t2',
      },
      {
        id: 'ASN-11',
        projectId: 'APX-238',
        startDate: '2027-01-12',
        endDate: '2027-03-08',
        allocationPct: 85,
        roleOrScope: 'Gachibowli central cooling room setup',
      },
    ],
  },
  {
    id: 'RES-P06',
    code: 'PER-106',
    name: 'Siddharth Rao',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Building Structure Manager',
    contact: '+91 98111 54092 · siddharth.r@apexbuild.in',
    crewSize: 24,
    assignments: [
      {
        id: 'ASN-12',
        projectId: 'APX-211',
        startDate: '2026-12-01',
        endDate: '2026-12-28',
        allocationPct: 100,
        roleOrScope: 'Floor 14 concrete pouring & wall mold supervision',
        linkedTaskId: 'APX-211-t1',
      },
    ],
  },
  {
    id: 'RES-P07',
    code: 'PER-107',
    name: 'Meera Nair',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Exterior & Quality Engineer',
    contact: '+91 98456 10924 · meera.n@apexbuild.in',
    crewSize: 14,
    assignments: [
      {
        id: 'ASN-13',
        projectId: 'APX-214',
        startDate: '2026-12-04',
        endDate: '2026-12-12',
        allocationPct: 40,
        roleOrScope: 'Exterior glass panel rain-seal & quality checks',
      },
      {
        id: 'ASN-14',
        projectId: 'APX-234',
        startDate: '2027-01-06',
        endDate: '2027-02-18',
        allocationPct: 75,
        roleOrScope: 'Powai lobby skylight glass & weather-seal check',
      },
    ],
  },
  {
    id: 'RES-P08',
    code: 'PER-108',
    name: 'Deepak Verma',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Interior Finishing Engineer',
    contact: '+91 98204 88217 · deepak.v@apexbuild.in',
    crewSize: 15,
    assignments: [
      {
        id: 'ASN-15',
        projectId: 'APX-221',
        startDate: '2026-12-22',
        endDate: '2027-02-10',
        allocationPct: 80,
        roleOrScope: 'Hinjewadi Phase 3 interior walls & plastering check',
      },
    ],
  },
  {
    id: 'RES-P09',
    code: 'PER-109',
    name: 'Rohan Kulkarni',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Senior Site Lead',
    contact: '+91 98220 71435 · rohan.k@apexbuild.in',
    crewSize: 19,
    assignments: [
      {
        id: 'ASN-16',
        projectId: 'APX-207',
        startDate: '2026-12-01',
        endDate: '2026-12-19',
        allocationPct: 95,
        roleOrScope: 'Bandra apartments terrace waterproofing & floor handover',
      },
      {
        id: 'ASN-17',
        projectId: 'APX-221',
        startDate: '2027-01-04',
        endDate: '2027-02-24',
        allocationPct: 90,
        roleOrScope: 'Hinjewadi office block structure sign-off',
      },
    ],
  },
  {
    id: 'RES-P10',
    code: 'PER-110',
    name: 'Kavita Joshi',
    kind: 'People',
    organisation: 'ApexBuild Constructions',
    role: 'Planning & Cost Manager',
    contact: '+91 98190 40318 · kavita.j@apexbuild.in',
    crewSize: 10,
    assignments: [
      {
        id: 'ASN-18',
        projectId: 'APX-204',
        startDate: '2026-12-03',
        endDate: '2026-12-15',
        allocationPct: 45,
        roleOrScope: 'Tower B contractor bill review & budget tracking',
      },
    ],
  },

  // ---------------- EQUIPMENT (ApexBuild Constructions) ----------------
  {
    id: 'RES-E01',
    code: 'EQP-201',
    name: 'Main Tower Crane #02',
    kind: 'Equipment',
    organisation: 'ApexBuild Constructions',
    equipmentCategory: 'Tower Crane',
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
        roleOrScope: 'Sector 3 Floor 14 steel frame & wall mold lifting',
        linkedTaskId: 'APX-211-t1',
      },
      {
        id: 'ASN-20',
        projectId: 'APX-201',
        startDate: '2026-12-08',
        endDate: '2026-12-14',
        allocationPct: 100,
        roleOrScope: 'Tower A exterior panel lifting (overlapping booking)',
        linkedTaskId: 'APX-201-t1',
      },
    ],
  },
  {
    id: 'RES-E02',
    code: 'EQP-202',
    name: 'Heavy Concrete Mixer #02',
    kind: 'Equipment',
    organisation: 'ApexBuild Constructions',
    equipmentCategory: 'Concrete Equipment',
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
        roleOrScope: 'Bandra terrace concrete mixing & pouring',
      },
      {
        id: 'ASN-22',
        projectId: 'APX-221',
        startDate: '2026-12-23',
        endDate: '2027-01-25',
        allocationPct: 85,
        roleOrScope: 'Hinjewadi Phase 3 floor concrete supply',
      },
    ],
  },
  {
    id: 'RES-E03',
    code: 'EQP-203',
    name: 'Heavy Digging Excavator #04',
    kind: 'Equipment',
    organisation: 'ApexBuild Constructions',
    equipmentCategory: 'Earthmoving',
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
        roleOrScope: 'Manyata underground cable trench digging',
      },
      {
        id: 'ASN-24',
        projectId: 'APX-225',
        startDate: '2027-01-03',
        endDate: '2027-02-05',
        allocationPct: 90,
        roleOrScope: 'Hebbal parking ramp soil leveling & drainage',
      },
    ],
  },
  {
    id: 'RES-E04',
    code: 'EQP-204',
    name: 'High-Reach Concrete Pump #01',
    kind: 'Equipment',
    organisation: 'ApexBuild Constructions',
    equipmentCategory: 'Concrete Pumping',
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
        roleOrScope: 'High-floor concrete pouring for tower walls',
        linkedTaskId: 'APX-211-t2',
      },
    ],
  },
  {
    id: 'RES-E05',
    code: 'EQP-205',
    name: 'Backup Power Generator #03',
    kind: 'Equipment',
    organisation: 'ApexBuild Constructions',
    equipmentCategory: 'Power & Utilities',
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
        roleOrScope: 'Backup testing power for Gurugram Power Center',
      },
    ],
  },
  {
    id: 'RES-E06',
    code: 'EQP-206',
    name: 'Building Material Lift #05',
    kind: 'Equipment',
    organisation: 'ApexBuild Constructions',
    equipmentCategory: 'Material Lift',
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
        roleOrScope: 'Tower B cooling ducts & glass panel lifting',
      },
    ],
  },

  // ---------------- CONTRACTORS (ApexBuild Constructions) ----------------
  {
    id: 'RES-C01',
    code: 'CTR-301',
    name: 'Sterling & Wilson Electrical Team',
    kind: 'Contractors',
    organisation: 'ApexBuild Constructions',
    trade: 'Electrical & Power Wiring',
    workforceSize: 44,
    contractStatus: 'Active',
    contact: 'Rakesh Sharma · +91 98451 90321',
    assignments: [
      {
        id: 'ASN-28',
        projectId: 'APX-201',
        startDate: '2026-12-01',
        endDate: '2026-12-26',
        allocationPct: 95,
        roleOrScope: 'Floor 4–8 power cable setup & electrical panels',
        linkedTaskId: 'APX-201-t2',
      },
      {
        id: 'ASN-29',
        projectId: 'APX-218',
        startDate: '2027-01-05',
        endDate: '2027-03-01',
        allocationPct: 90,
        roleOrScope: 'Power center cabling & safety testing',
      },
    ],
  },
  {
    id: 'RES-C02',
    code: 'CTR-302',
    name: 'BlueStar Cooling & Ducting Team',
    kind: 'Contractors',
    organisation: 'ApexBuild Constructions',
    trade: 'Air Conditioning & Cooling',
    workforceSize: 32,
    contractStatus: 'Active',
    contact: 'Manoj Tiwari · +91 98209 44120',
    assignments: [
      {
        id: 'ASN-30',
        projectId: 'APX-204',
        startDate: '2026-12-02',
        endDate: '2026-12-22',
        allocationPct: 90,
        roleOrScope: 'Tower B cooling pipes & insulated air ducts',
        linkedTaskId: 'APX-204-t1',
      },
      {
        id: 'ASN-31',
        projectId: 'APX-238',
        startDate: '2027-01-04',
        endDate: '2027-02-28',
        allocationPct: 85,
        roleOrScope: 'Gachibowli central cooling room setup',
      },
    ],
  },
  {
    id: 'RES-C03',
    code: 'CTR-303',
    name: 'Doka Structural & Concrete Crew',
    kind: 'Contractors',
    organisation: 'ApexBuild Constructions',
    trade: 'Building Frame & Concrete',
    workforceSize: 56,
    contractStatus: 'Renewal Due',
    contact: 'Harish Patil · +91 98114 77603',
    assignments: [
      {
        id: 'ASN-32',
        projectId: 'APX-211',
        startDate: '2026-12-01',
        endDate: '2026-12-29',
        allocationPct: 100,
        roleOrScope: 'Floor 14–16 wall molds & concrete framing',
        linkedTaskId: 'APX-211-t1',
      },
    ],
  },
  {
    id: 'RES-C04',
    code: 'CTR-304',
    name: 'GlassWall Exterior Panel Crew',
    kind: 'Contractors',
    organisation: 'ApexBuild Constructions',
    trade: 'Exterior Glass & Sealing',
    workforceSize: 28,
    contractStatus: 'Mobilising',
    contact: 'Nitin Deshpande · +91 98458 31094',
    assignments: [
      {
        id: 'ASN-33',
        projectId: 'APX-214',
        startDate: '2026-12-14',
        endDate: '2027-01-30',
        allocationPct: 80,
        roleOrScope: 'Outer Ring Road office glass panel installation & sealing',
      },
    ],
  },

  // ---------------- VANGUARD INFRA INDIA (Secondary Org Switcher) ----------------
  {
    id: 'RES-VP01',
    code: 'PER-401',
    name: 'Arjun Sengupta',
    kind: 'People',
    organisation: 'Vanguard Infra India',
    role: 'Infrastructure Lead',
    contact: '+91 98301 55219 · arjun.s@vanguardinfra.in',
    crewSize: 20,
    assignments: [
      {
        id: 'ASN-V1',
        projectId: 'VNG-302',
        startDate: '2026-12-01',
        endDate: '2026-12-24',
        allocationPct: 95,
        roleOrScope: 'Bay 4 warehouse floor leveling check & handover',
      },
    ],
  },
  {
    id: 'RES-VP02',
    code: 'PER-402',
    name: 'Neha Choudhary',
    kind: 'People',
    organisation: 'Vanguard Infra India',
    role: 'Bridge Project Engineer',
    contact: '+91 98230 91822 · neha.c@vanguardinfra.in',
    crewSize: 26,
    assignments: [
      {
        id: 'ASN-V2',
        projectId: 'VNG-305',
        startDate: '2026-12-01',
        endDate: '2027-01-20',
        allocationPct: 100,
        roleOrScope: 'Bridge support beam reinforcement & lifting check',
        linkedTaskId: 'VNG-305-t1',
      },
    ],
  },
  {
    id: 'RES-VE01',
    code: 'EQP-401',
    name: 'Heavy Track Crane #01',
    kind: 'Equipment',
    organisation: 'Vanguard Infra India',
    equipmentCategory: 'Heavy Crane',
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
        roleOrScope: 'Heavy concrete bridge beam lifting at Overpass',
        linkedTaskId: 'VNG-305-t1',
      },
    ],
  },
  {
    id: 'RES-VC01',
    code: 'CTR-401',
    name: 'Freyssinet Bridge Cable Crew',
    kind: 'Contractors',
    organisation: 'Vanguard Infra India',
    trade: 'Bridge Cables & Supports',
    workforceSize: 34,
    contractStatus: 'Active',
    contact: 'Prakash Kulkarni · +91 98231 64209',
    assignments: [
      {
        id: 'ASN-V4',
        projectId: 'VNG-305',
        startDate: '2026-12-04',
        endDate: '2027-01-15',
        allocationPct: 90,
        roleOrScope: 'Bridge steel cable installation & tension testing',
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
  | 'Site Engineer'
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

export type UiThemeMode = 'ordyne-silk' | 'neutral-surface' | 'crisp-pearl';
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
    companyName: 'ApexBuild Constructions Pvt. Ltd.',
    logoDataUrl: null,
    logoMonogram: 'AB',
    industry: 'Commercial & Infrastructure Construction',
    address: 'Level 14, One BKC Tower C, Bandra Kurla Complex, Mumbai 400051',
    timezone: 'Asia/Kolkata (IST · UTC+05:30)',
    currency: 'INR',
    financialYear: 'April – March',
  },
  users: [
    {
      id: 'USR-01',
      name: 'Rahul Balaskandan',
      email: 'rahul.b@apexbuild.in',
      role: 'Operations Director',
      status: 'Active',
      lastActive: 'Active now',
    },
    {
      id: 'USR-02',
      name: 'Arjun Menon',
      email: 'arjun.menon@apexbuild.in',
      role: 'Project Manager',
      status: 'Active',
      lastActive: '14 mins ago',
    },
    {
      id: 'USR-03',
      name: 'Priya Nair',
      email: 'priya.nair@apexbuild.in',
      role: 'Safety & QA Officer',
      status: 'Active',
      lastActive: '42 mins ago',
    },
    {
      id: 'USR-04',
      name: 'Vikram Deshmukh',
      email: 'vikram.d@apexbuild.in',
      role: 'Procurement Lead',
      status: 'Active',
      lastActive: '2 hours ago',
    },
    {
      id: 'USR-05',
      name: 'Karthik Reddy',
      email: 'karthik.r@apexbuild.in',
      role: 'Site Engineer',
      status: 'Active',
      lastActive: 'Today, 09:15',
    },
    {
      id: 'USR-06',
      name: 'Meera Iyer',
      email: 'meera.iyer@apexbuild.in',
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
      description: 'Sends daily project updates and delay alerts to site managers.',
      demoConnected: true,
      demoSyncNote: 'Demo state · Last simulated sync 12 mins ago',
    },
    {
      id: 'INT-GMAIL',
      name: 'Google Workspace Gmail',
      category: 'Email',
      description: 'Backup email channel for supplier order updates and notifications.',
      demoConnected: false,
      demoSyncNote: 'Demo state · Not linked',
    },
    {
      id: 'INT-SHAREPOINT',
      name: 'SharePoint Document Vault',
      category: 'Document Storage',
      description: 'Stores project plans, cost estimates, and safety inspection reports.',
      demoConnected: true,
      demoSyncNote: 'Demo state · 42 sample documents indexed',
    },
    {
      id: 'INT-ACC',
      name: 'Autodesk Construction Cloud',
      category: 'Document Storage',
      description: 'Holds 3D building models and shared site design files.',
      demoConnected: false,
      demoSyncNote: 'Demo state · Not linked',
    },
    {
      id: 'INT-P6',
      name: 'Oracle Primavera Schedule',
      category: 'Project Tools',
      description: 'Syncs master project timelines, buffer days, and task links.',
      demoConnected: true,
      demoSyncNote: 'Demo state · Baseline snapshot loaded',
    },
    {
      id: 'INT-PROCORE',
      name: 'Procore Daily Site Logs',
      category: 'Project Tools',
      description: 'Imports daily worker attendance, work progress, and safety checklists.',
      demoConnected: false,
      demoSyncNote: 'Demo state · Not linked',
    },
    {
      id: 'INT-SAP',
      name: 'SAP Purchasing & Budgets',
      category: 'Project Tools',
      description: 'Tracks supplier purchase orders, delivery dates, and project budgets.',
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

export const ORDYNE_SETTINGS_STORAGE_KEY = 'ordyne_enterprise_settings_v1';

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


