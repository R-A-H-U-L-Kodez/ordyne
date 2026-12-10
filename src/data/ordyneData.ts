export type ProjectStatus = 'On Track' | 'Attention' | 'At Risk';
export type IssueCategory = 'Material Delay' | 'Overdue Approval' | 'Resource Conflict';
export type IssueSeverity = 'Critical' | 'High' | 'Medium';
export type ActivityStatus = 'Completed' | 'In Review' | 'Delayed' | 'Scheduled';

export interface ProjectRecord {
  id: string;
  code: string;
  name: string;
  location: string;
  sector: string;
  status: ProjectStatus;
  progressPct: number;
  budgetCr: number;
  spentCr: number;
  siteLead: string;
  nextMilestone: string;
  targetDate: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  projectId: string;
  assignee: string;
  dueDate: string;
  overdue: boolean;
  daysOverdue: number;
  criticalPath: boolean;
  status: 'Open' | 'Completed';
}

export interface ApprovalRecord {
  id: string;
  code: string;
  title: string;
  projectId: string;
  requestedBy: string;
  amountLakhs: number;
  daysPending: number;
  slaDays: number;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface PriorityIssue {
  id: string;
  code: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  projectId: string;
  reason: string;
  downstreamImpact: string;
  exposureLakhs: number;
  scheduleImpactDays: number;
  owner: string;
  linkedApprovalId?: string;
  resolved: boolean;
}

export interface SiteActivityRecord {
  id: string;
  activity: string;
  projectId: string;
  responsible: string;
  timestamp: string;
  status: ActivityStatus;
}

export interface OrganisationData {
  id: string;
  name: string;
  region: string;
  projects: ProjectRecord[];
  tasks: TaskRecord[];
  approvals: ApprovalRecord[];
  issues: PriorityIssue[];
  activities: SiteActivityRecord[];
}

export interface HealthBreakdown {
  score: number;
  onTrackCount: number;
  attentionCount: number;
  atRiskCount: number;
  atRiskPenalty: number;
  attentionPenalty: number;
  overduePenalty: number;
  approvalPenalty: number;
  overdueTaskCount: number;
  overdueApprovalCount: number;
}

export interface IntelligenceInsight {
  ruleCode: string;
  headline: string;
  issueSummary: string;
  reason: string;
  consequences: string;
  totalExposureLakhs: number;
  slipDays: number;
  affectedProjectIds: string[];
  affectedIssueIds: string[];
  severity: 'High' | 'Moderate' | 'Nominal';
}

export const INITIAL_ORGANISATIONS: OrganisationData[] = [
  {
    id: 'apexbuild',
    name: 'ApexBuild Constructions',
    region: 'Maharashtra & Karnataka',
    projects: [
      {
        id: 'prj-101',
        code: 'AB-PUN-01',
        name: 'Kharadi Tech Park — Phase II',
        location: 'Pune, MH',
        sector: 'Commercial SEZ',
        status: 'At Risk',
        progressPct: 68,
        budgetCr: 42.0,
        spentCr: 34.4,
        siteLead: 'Rajesh Deshmukh',
        nextMilestone: 'Podium Slab L4 Concrete Pour',
        targetDate: '14 Dec 2026',
      },
      {
        id: 'prj-102',
        code: 'AB-NM-04',
        name: 'Navi Mumbai Freight Terminal',
        location: 'Panvel, MH',
        sector: 'Logistics Infra',
        status: 'Attention',
        progressPct: 54,
        budgetCr: 36.5,
        spentCr: 27.8,
        siteLead: 'Priya Nair',
        nextMilestone: 'Zone-C Foundation Piling Sign-Off',
        targetDate: '18 Dec 2026',
      },
      {
        id: 'prj-103',
        code: 'AB-PUN-09',
        name: 'Pune Ring Road Flyover Pkg-3',
        location: 'Hinjawadi, MH',
        sector: 'Elevated Highway',
        status: 'Attention',
        progressPct: 61,
        budgetCr: 28.0,
        spentCr: 21.2,
        siteLead: 'Vikram Kulkarni',
        nextMilestone: 'Pier Cap P-14 Segment Erection',
        targetDate: '16 Dec 2026',
      },
      {
        id: 'prj-104',
        code: 'AB-BLR-02',
        name: 'Whitefield Metro Concourse',
        location: 'Bengaluru, KA',
        sector: 'Urban Transit',
        status: 'On Track',
        progressPct: 79,
        budgetCr: 31.5,
        spentCr: 22.4,
        siteLead: 'Ananya Iyer',
        nextMilestone: 'Concourse Roof Truss Cladding',
        targetDate: '22 Dec 2026',
      },
      {
        id: 'prj-105',
        code: 'AB-PUN-12',
        name: 'Chakan Cold-Chain Logistics Hub',
        location: 'Chakan, MH',
        sector: 'Industrial',
        status: 'On Track',
        progressPct: 72,
        budgetCr: 18.0,
        spentCr: 12.1,
        siteLead: 'Suresh Patil',
        nextMilestone: 'Insulated Dock Bay Handover',
        targetDate: '27 Dec 2026',
      },
      {
        id: 'prj-106',
        code: 'AB-MUM-07',
        name: 'Thane Creek Utility Corridor',
        location: 'Thane, MH',
        sector: 'Municipal Infra',
        status: 'On Track',
        progressPct: 65,
        budgetCr: 22.0,
        spentCr: 14.8,
        siteLead: 'Meera Krishnan',
        nextMilestone: 'Duct Bank Hydro-Pressure Test',
        targetDate: '29 Dec 2026',
      },
      {
        id: 'prj-107',
        code: 'AB-PUN-15',
        name: 'Baner High-Rise Residences B4',
        location: 'Pune, MH',
        sector: 'Residential',
        status: 'On Track',
        progressPct: 58,
        budgetCr: 16.0,
        spentCr: 10.6,
        siteLead: 'Arjun Gokhale',
        nextMilestone: 'Core Wall Lift Shaft 14th Floor',
        targetDate: '30 Dec 2026',
      },
    ],
    tasks: [
      {
        id: 'tsk-1',
        title: 'Verify Fe-550D steel mill test certificate & alternate stock',
        projectId: 'prj-101',
        assignee: 'Rajesh Deshmukh',
        dueDate: '04 Dec',
        overdue: true,
        daysOverdue: 4,
        criticalPath: true,
        status: 'Open',
      },
      {
        id: 'tsk-2',
        title: 'Close Zone-C geotechnical bore log discrepancy',
        projectId: 'prj-102',
        assignee: 'Priya Nair',
        dueDate: '05 Dec',
        overdue: true,
        daysOverdue: 3,
        criticalPath: true,
        status: 'Open',
      },
      {
        id: 'tsk-3',
        title: 'Reassign Tower Crane TC-04 certified night shift crew',
        projectId: 'prj-103',
        assignee: 'Vikram Kulkarni',
        dueDate: '06 Dec',
        overdue: true,
        daysOverdue: 2,
        criticalPath: true,
        status: 'Open',
      },
      {
        id: 'tsk-4',
        title: 'Submit MEP fire-duct clash clearance drawing rev-4',
        projectId: 'prj-101',
        assignee: 'Nikhil Joshi',
        dueDate: '07 Dec',
        overdue: true,
        daysOverdue: 1,
        criticalPath: false,
        status: 'Open',
      },
      {
        id: 'tsk-5',
        title: 'Reconcile subcontractor November steel wastage sheet',
        projectId: 'prj-105',
        assignee: 'Suresh Patil',
        dueDate: '07 Dec',
        overdue: true,
        daysOverdue: 1,
        criticalPath: false,
        status: 'Open',
      },
      {
        id: 'tsk-6',
        title: 'Complete Whitefield concourse ultrasonic weld inspection',
        projectId: 'prj-104',
        assignee: 'Ananya Iyer',
        dueDate: '12 Dec',
        overdue: false,
        daysOverdue: 0,
        criticalPath: false,
        status: 'Open',
      },
      {
        id: 'tsk-7',
        title: 'Calibrate on-site RMC batching plant load cells',
        projectId: 'prj-106',
        assignee: 'Meera Krishnan',
        dueDate: '15 Dec',
        overdue: false,
        daysOverdue: 0,
        criticalPath: false,
        status: 'Completed',
      },
    ],
    approvals: [
      {
        id: 'apr-214',
        code: 'BOQ-214',
        title: 'Zone-C Piling Depth Variation Order',
        projectId: 'prj-102',
        requestedBy: 'Priya Nair',
        amountLakhs: 68.5,
        daysPending: 7,
        slaDays: 3,
        status: 'Pending',
      },
      {
        id: 'apr-219',
        code: 'PO-884',
        title: 'Spot Procurement: 140 MT TMT Fe-550D Steel',
        projectId: 'prj-101',
        requestedBy: 'Rajesh Deshmukh',
        amountLakhs: 92.0,
        daysPending: 3,
        slaDays: 2,
        status: 'Pending',
      },
      {
        id: 'apr-221',
        code: 'EQP-109',
        title: 'Auxiliary 12T Crane Wet-Lease Extension (14 Days)',
        projectId: 'prj-103',
        requestedBy: 'Vikram Kulkarni',
        amountLakhs: 18.5,
        daysPending: 2,
        slaDays: 3,
        status: 'Pending',
      },
      {
        id: 'apr-225',
        code: 'RA-019',
        title: 'Subcontractor Running Account Bill #19 Release',
        projectId: 'prj-104',
        requestedBy: 'Ananya Iyer',
        amountLakhs: 44.0,
        daysPending: 1,
        slaDays: 5,
        status: 'Pending',
      },
      {
        id: 'apr-210',
        code: 'BOQ-209',
        title: 'Cold-Room Vapour Barrier Upgrade',
        projectId: 'prj-105',
        requestedBy: 'Suresh Patil',
        amountLakhs: 21.0,
        daysPending: 0,
        slaDays: 3,
        status: 'Approved',
      },
    ],
    issues: [
      {
        id: 'iss-301',
        code: 'MAT-041',
        category: 'Material Delay',
        severity: 'Critical',
        title: 'TMT Fe-550D Steel Dispatch Delayed by 6 Days',
        projectId: 'prj-101',
        reason:
          'Primary Raigarh supplier missed rail rake slot; site steel buffer falls below 36 hours for Podium Slab L4 reinforcement.',
        downstreamImpact:
          'Halts 640 m³ M40 concrete pour scheduled on 14 Dec and triggers ₹48.0 L idle shuttering & crew charges.',
        exposureLakhs: 48.0,
        scheduleImpactDays: 6,
        owner: 'Rajesh Deshmukh',
        linkedApprovalId: 'apr-219',
        resolved: false,
      },
      {
        id: 'iss-302',
        code: 'APR-214',
        category: 'Overdue Approval',
        severity: 'High',
        title: 'BOQ Variation #BOQ-214 Overdue by 4 Days (₹68.5 L)',
        projectId: 'prj-102',
        reason:
          'Hard-strata piling depth revision exceeded 72-hour commercial sign-off SLA; piling rig #2 remains on standby.',
        downstreamImpact:
          'Accrues ₹4.2 L/day rig detention charges and delays warehouse apron handover by 5 working days.',
        exposureLakhs: 68.5,
        scheduleImpactDays: 5,
        owner: 'Priya Nair',
        linkedApprovalId: 'apr-214',
        resolved: false,
      },
      {
        id: 'iss-303',
        code: 'RES-118',
        category: 'Resource Conflict',
        severity: 'Medium',
        title: 'Tower Crane TC-04 & Night-Pour Crew Double-Allocated',
        projectId: 'prj-103',
        reason:
          'Pier Cap P-14 erection window (10–12 Dec) overlaps with Kharadi Tech Park steel hoisting; single certified crane crew available.',
        downstreamImpact:
          'Compresses precast girder launch sequence and pushes viaduct span-14 closure by 4 working days.',
        exposureLakhs: 18.5,
        scheduleImpactDays: 4,
        owner: 'Vikram Kulkarni',
        linkedApprovalId: 'apr-221',
        resolved: false,
      },
    ],
    activities: [
      {
        id: 'act-1',
        activity: 'Flagged 140 MT Fe-550D steel dispatch shortfall; raised spot PO #PO-884 (₹92.0 L)',
        projectId: 'prj-101',
        responsible: 'Rajesh Deshmukh',
        timestamp: '14 mins ago',
        status: 'Delayed',
      },
      {
        id: 'act-2',
        activity: 'Escalated BOQ Variation #BOQ-214 (₹68.5 L) to Commercial Director for piling release',
        projectId: 'prj-102',
        responsible: 'Priya Nair',
        timestamp: '42 mins ago',
        status: 'In Review',
      },
      {
        id: 'act-3',
        activity: 'Logged Tower Crane TC-04 crew overlap against Kharadi Phase II hoisting schedule',
        projectId: 'prj-103',
        responsible: 'Vikram Kulkarni',
        timestamp: '1 hr ago',
        status: 'In Review',
      },
      {
        id: 'act-4',
        activity: 'Completed Bay-6 concourse structural steel bolt torque audit (100% pass)',
        projectId: 'prj-104',
        responsible: 'Ananya Iyer',
        timestamp: '2 hrs ago',
        status: 'Completed',
      },
      {
        id: 'act-5',
        activity: 'Cleared M40 batching mix cube test (7-day strength 36.4 MPa) for Dock Wing B',
        projectId: 'prj-105',
        responsible: 'Suresh Patil',
        timestamp: '3 hrs ago',
        status: 'Completed',
      },
      {
        id: 'act-6',
        activity: 'Scheduled night hydro-testing window for Thane Creek utility trench stretch 4',
        projectId: 'prj-106',
        responsible: 'Meera Krishnan',
        timestamp: '4 hrs ago',
        status: 'Scheduled',
      },
    ],
  },
  {
    id: 'apex-infra-west',
    name: 'ApexBuild Infra — Western Corridor',
    region: 'Gujarat & Maharashtra',
    projects: [
      {
        id: 'iw-201',
        code: 'WC-SRT-01',
        name: 'Surat Diamond Bourse Access Viaduct',
        location: 'Surat, GJ',
        sector: 'Elevated Corridor',
        status: 'Attention',
        progressPct: 64,
        budgetCr: 58.0,
        spentCr: 43.2,
        siteLead: 'Karan Mehta',
        nextMilestone: 'Span-22 Post-Tensioning Stress Test',
        targetDate: '17 Dec 2026',
      },
      {
        id: 'iw-202',
        code: 'WC-VAD-03',
        name: 'Vadodara Freight Bypass Pkg-2',
        location: 'Vadodara, GJ',
        sector: 'Expressway',
        status: 'On Track',
        progressPct: 77,
        budgetCr: 49.0,
        spentCr: 34.1,
        siteLead: 'Neha Shah',
        nextMilestone: 'Bituminous Macadam Laying Km 18–24',
        targetDate: '21 Dec 2026',
      },
      {
        id: 'iw-203',
        code: 'WC-VAP-05',
        name: 'Vapi Precast Casting Yard Expansion',
        location: 'Vapi, GJ',
        sector: 'Precast Facility',
        status: 'At Risk',
        progressPct: 48,
        budgetCr: 24.0,
        spentCr: 19.6,
        siteLead: 'Rohan Desai',
        nextMilestone: 'Gantry Crane Rail Commissioning',
        targetDate: '13 Dec 2026',
      },
      {
        id: 'iw-204',
        code: 'WC-NAS-06',
        name: 'Nashik Logistics Ring Interchange',
        location: 'Nashik, MH',
        sector: 'Highway Infra',
        status: 'On Track',
        progressPct: 83,
        budgetCr: 33.0,
        spentCr: 25.4,
        siteLead: 'Deepak Shinde',
        nextMilestone: 'Crash Barrier Slip-Form Completion',
        targetDate: '26 Dec 2026',
      },
    ],
    tasks: [
      {
        id: 'iwt-1',
        title: 'Expedite HT strand coil customs clearance at Hazira port',
        projectId: 'iw-201',
        assignee: 'Karan Mehta',
        dueDate: '05 Dec',
        overdue: true,
        daysOverdue: 3,
        criticalPath: true,
        status: 'Open',
      },
      {
        id: 'iwt-2',
        title: 'Resolve gantry rail alignment tolerance on Bed-4',
        projectId: 'iw-203',
        assignee: 'Rohan Desai',
        dueDate: '06 Dec',
        overdue: true,
        daysOverdue: 2,
        criticalPath: true,
        status: 'Open',
      },
      {
        id: 'iwt-3',
        title: 'Submit aggregate quarry royalty clearance annexure',
        projectId: 'iw-202',
        assignee: 'Neha Shah',
        dueDate: '07 Dec',
        overdue: true,
        daysOverdue: 1,
        criticalPath: false,
        status: 'Open',
      },
    ],
    approvals: [
      {
        id: 'iwa-1',
        code: 'BOQ-308',
        title: 'Gantry Rail Grouting & Anchoring Variation',
        projectId: 'iw-203',
        requestedBy: 'Rohan Desai',
        amountLakhs: 54.0,
        daysPending: 5,
        slaDays: 2,
        status: 'Pending',
      },
      {
        id: 'iwa-2',
        code: 'PO-912',
        title: 'Bitumen VG-40 Bulk Supply Lot-6',
        projectId: 'iw-202',
        requestedBy: 'Neha Shah',
        amountLakhs: 76.0,
        daysPending: 2,
        slaDays: 3,
        status: 'Pending',
      },
    ],
    issues: [
      {
        id: 'iwi-1',
        code: 'MAT-108',
        category: 'Material Delay',
        severity: 'Critical',
        title: 'Prestressing HT Strand Coils Held at Hazira Port (5 Days)',
        projectId: 'iw-201',
        reason:
          'BIS batch documentation mismatch delayed container release for 32 MT of 15.2mm low-relaxation HT strands.',
        downstreamImpact:
          'Delays Span-22 post-tensioning by 5 days and blocks launching girder movement to Pier 23.',
        exposureLakhs: 52.0,
        scheduleImpactDays: 5,
        owner: 'Karan Mehta',
        resolved: false,
      },
      {
        id: 'iwi-2',
        code: 'APR-308',
        category: 'Overdue Approval',
        severity: 'High',
        title: 'Gantry Rail Grouting Variation #BOQ-308 Overdue (₹54.0 L)',
        projectId: 'iw-203',
        reason:
          'High-strength epoxy grout cost revision pending procurement sign-off for 5 days past SLA.',
        downstreamImpact:
          'Freezes precast box-segment casting output for both Surat and Vadodara viaduct spans.',
        exposureLakhs: 54.0,
        scheduleImpactDays: 6,
        owner: 'Rohan Desai',
        linkedApprovalId: 'iwa-1',
        resolved: false,
      },
      {
        id: 'iwi-3',
        code: 'RES-204',
        category: 'Resource Conflict',
        severity: 'Medium',
        title: 'Mobile Batching Unit MBU-2 Claimed by Two Expressways',
        projectId: 'iw-202',
        reason:
          'Vadodara Km-20 culvert pour overlaps with Vapi casting yard commissioning trial.',
        downstreamImpact:
          'Reduces daily concrete placement capacity by 35% for 3 shifts.',
        exposureLakhs: 14.5,
        scheduleImpactDays: 3,
        owner: 'Neha Shah',
        resolved: false,
      },
    ],
    activities: [
      {
        id: 'iwa-act-1',
        activity: 'Uploaded revised BIS test certificate to Hazira port customs desk',
        projectId: 'iw-201',
        responsible: 'Karan Mehta',
        timestamp: '22 mins ago',
        status: 'Delayed',
      },
      {
        id: 'iwa-act-2',
        activity: 'Awaiting commercial release for epoxy grout variation #BOQ-308 (₹54.0 L)',
        projectId: 'iw-203',
        responsible: 'Rohan Desai',
        timestamp: '1 hr ago',
        status: 'In Review',
      },
      {
        id: 'iwa-act-3',
        activity: 'Completed 1.8 km dense bituminous macadam density check (98.7%)',
        projectId: 'iw-202',
        responsible: 'Neha Shah',
        timestamp: '2 hrs ago',
        status: 'Completed',
      },
      {
        id: 'iwa-act-4',
        activity: 'Slip-form paver mobilised for Nashik interchange ramp B2',
        projectId: 'iw-204',
        responsible: 'Deepak Shinde',
        timestamp: '3 hrs ago',
        status: 'Scheduled',
      },
    ],
  },
  {
    id: 'apex-res-south',
    name: 'ApexBuild Residential — South',
    region: 'Bengaluru & Hyderabad',
    projects: [
      {
        id: 'rs-301',
        code: 'RS-BLR-01',
        name: 'Sarjapur Green Terraces — Towers A–C',
        location: 'Bengaluru, KA',
        sector: 'Residential Township',
        status: 'On Track',
        progressPct: 74,
        budgetCr: 38.0,
        spentCr: 26.8,
        siteLead: 'Lakshmi Menon',
        nextMilestone: 'Tower B 18th Floor Mivan Shuttering',
        targetDate: '19 Dec 2026',
      },
      {
        id: 'rs-302',
        code: 'RS-HYD-02',
        name: 'Kokapet Lakeview Sky Residences',
        location: 'Hyderabad, TS',
        sector: 'Luxury High-Rise',
        status: 'Attention',
        progressPct: 59,
        budgetCr: 44.0,
        spentCr: 31.6,
        siteLead: 'Siddharth Rao',
        nextMilestone: 'Facade Curtain-Wall Mockup Approval',
        targetDate: '16 Dec 2026',
      },
      {
        id: 'rs-303',
        code: 'RS-BLR-04',
        name: 'Devanahalli Villa Enclave Phase I',
        location: 'Bengaluru, KA',
        sector: 'Plotted Villas',
        status: 'On Track',
        progressPct: 86,
        budgetCr: 26.0,
        spentCr: 20.1,
        siteLead: 'Kavitha Subramanian',
        nextMilestone: 'Clubhouse STP Commissioning',
        targetDate: '24 Dec 2026',
      },
    ],
    tasks: [
      {
        id: 'rst-1',
        title: 'Approve double-glazed facade mullion sample from Chennai plant',
        projectId: 'rs-302',
        assignee: 'Siddharth Rao',
        dueDate: '06 Dec',
        overdue: true,
        daysOverdue: 2,
        criticalPath: true,
        status: 'Open',
      },
      {
        id: 'rst-2',
        title: 'Inspect Mivan tie-rod batch delivery for Tower C',
        projectId: 'rs-301',
        assignee: 'Lakshmi Menon',
        dueDate: '07 Dec',
        overdue: true,
        daysOverdue: 1,
        criticalPath: false,
        status: 'Open',
      },
    ],
    approvals: [
      {
        id: 'rsa-1',
        code: 'BOQ-412',
        title: 'Low-E Double Glazing Upgrade (₹41.5 L)',
        projectId: 'rs-302',
        requestedBy: 'Siddharth Rao',
        amountLakhs: 41.5,
        daysPending: 4,
        slaDays: 2,
        status: 'Pending',
      },
    ],
    issues: [
      {
        id: 'rsi-1',
        code: 'MAT-219',
        category: 'Material Delay',
        severity: 'High',
        title: 'DGU Facade Glass Panels Delayed 4 Days at Chennai Plant',
        projectId: 'rs-302',
        reason: 'Tempering furnace maintenance pushed dispatch of 420 facade glass units.',
        downstreamImpact:
          'Delays Tower 1 external envelope closure and interior gypsum plaster start by 4 days.',
        exposureLakhs: 29.0,
        scheduleImpactDays: 4,
        owner: 'Siddharth Rao',
        resolved: false,
      },
      {
        id: 'rsi-2',
        code: 'APR-412',
        category: 'Overdue Approval',
        severity: 'Medium',
        title: 'Low-E Glazing Variation #BOQ-412 Overdue by 2 Days (₹41.5 L)',
        projectId: 'rs-302',
        reason: 'Architect thermal spec addendum waiting on developer finance clearance.',
        downstreamImpact:
          'Holds factory cutting list release for levels 12–22.',
        exposureLakhs: 41.5,
        scheduleImpactDays: 3,
        owner: 'Siddharth Rao',
        linkedApprovalId: 'rsa-1',
        resolved: false,
      },
      {
        id: 'rsi-3',
        code: 'RES-309',
        category: 'Resource Conflict',
        severity: 'Medium',
        title: 'Passenger Hoist Technician Team Shared Across Two Sites',
        projectId: 'rs-301',
        reason: 'Devanahalli final inspection overlaps with Sarjapur Tower B hoist jump.',
        downstreamImpact:
          'Shifts Tower B vertical material hoisting jump by 2 days.',
        exposureLakhs: 8.5,
        scheduleImpactDays: 2,
        owner: 'Lakshmi Menon',
        resolved: false,
      },
    ],
    activities: [
      {
        id: 'rsa-act-1',
        activity: 'Received updated tempering dispatch schedule for 420 DGU glass units',
        projectId: 'rs-302',
        responsible: 'Siddharth Rao',
        timestamp: '18 mins ago',
        status: 'Delayed',
      },
      {
        id: 'rsa-act-2',
        activity: 'Completed 17th-floor Mivan deshuttering ahead of cycle time',
        projectId: 'rs-301',
        responsible: 'Lakshmi Menon',
        timestamp: '1 hr ago',
        status: 'Completed',
      },
      {
        id: 'rsa-act-3',
        activity: 'Verified STP aeration blower pressure tests for Villa Enclave',
        projectId: 'rs-303',
        responsible: 'Kavitha Subramanian',
        timestamp: '3 hrs ago',
        status: 'Completed',
      },
    ],
  },
];

// ---------- Pure Derived Selectors (Single Source of Truth) ----------

export function formatRupeesCr(cr: number): string {
  return `₹${cr.toFixed(1)} Cr`;
}

export function formatRupeesLakhs(lakhs: number): string {
  if (lakhs >= 100) {
    return `₹${(lakhs / 100).toFixed(2)} Cr`;
  }
  return `₹${lakhs.toFixed(1)} L`;
}

export function deriveKpis(org: OrganisationData) {
  const activeProjects = org.projects.length;
  const overdueTasks = org.tasks.filter((t) => t.status === 'Open' && t.overdue);
  const criticalOverdueCount = overdueTasks.filter((t) => t.criticalPath).length;
  const pendingApprovals = org.approvals.filter((a) => a.status === 'Pending');
  const pendingApprovalLakhs = pendingApprovals.reduce((sum, a) => sum + a.amountLakhs, 0);

  const totalBudgetCr = org.projects.reduce((sum, p) => sum + p.budgetCr, 0);
  const totalSpentCr = org.projects.reduce((sum, p) => sum + p.spentCr, 0);
  const budgetUtilisedPct = totalBudgetCr > 0 ? (totalSpentCr / totalBudgetCr) * 100 : 0;

  return {
    activeProjects,
    overdueTasksCount: overdueTasks.length,
    criticalOverdueCount,
    pendingApprovalsCount: pendingApprovals.length,
    pendingApprovalLakhs,
    totalBudgetCr,
    totalSpentCr,
    budgetUtilisedPct,
  };
}

/**
 * Deterministic operational health formula out of 100:
 * Base 100
 * - (At Risk projects * 10)
 * - (Attention projects * 4)
 * - (Overdue open tasks * 2)
 * - (Pending approvals breaching SLA * 4)
 */
export function deriveOperationalHealth(org: OrganisationData): HealthBreakdown {
  const onTrackCount = org.projects.filter((p) => p.status === 'On Track').length;
  const attentionCount = org.projects.filter((p) => p.status === 'Attention').length;
  const atRiskCount = org.projects.filter((p) => p.status === 'At Risk').length;

  const overdueTaskCount = org.tasks.filter((t) => t.status === 'Open' && t.overdue).length;
  const overdueApprovalCount = org.approvals.filter(
    (a) => a.status === 'Pending' && a.daysPending > a.slaDays
  ).length;

  const atRiskPenalty = atRiskCount * 10;
  const attentionPenalty = attentionCount * 4;
  const overduePenalty = overdueTaskCount * 2;
  const approvalPenalty = overdueApprovalCount * 4;

  const rawScore = 100 - atRiskPenalty - attentionPenalty - overduePenalty - approvalPenalty;
  const score = Math.max(25, Math.min(100, Math.round(rawScore)));

  return {
    score,
    onTrackCount,
    attentionCount,
    atRiskCount,
    atRiskPenalty,
    attentionPenalty,
    overduePenalty,
    approvalPenalty,
    overdueTaskCount,
    overdueApprovalCount,
  };
}

/**
 * Rule-based operational intelligence evaluator (NO AI predictions).
 * Evaluates actual active dependency rules across material supply, commercial approvals, and shared equipment.
 */
export function deriveIntelligenceInsight(org: OrganisationData): IntelligenceInsight {
  const activeIssues = org.issues.filter((i) => !i.resolved);
  const materialIssue = activeIssues.find((i) => i.category === 'Material Delay');
  const approvalIssue = activeIssues.find((i) => i.category === 'Overdue Approval');
  const resourceIssue = activeIssues.find((i) => i.category === 'Resource Conflict');

  const getProjectName = (projectId: string) =>
    org.projects.find((p) => p.id === projectId)?.name ?? 'Site Project';

  if (materialIssue && resourceIssue) {
    const pMat = getProjectName(materialIssue.projectId);
    const pRes = getProjectName(resourceIssue.projectId);
    const extraApprovalExposure = approvalIssue ? approvalIssue.exposureLakhs : 0;
    const totalExposure =
      materialIssue.exposureLakhs + resourceIssue.exposureLakhs + extraApprovalExposure;
    const slipDays = materialIssue.scheduleImpactDays + Math.ceil(resourceIssue.scheduleImpactDays * 0.75);

    const affectedProjectIds = Array.from(
      new Set(
        [materialIssue.projectId, resourceIssue.projectId, approvalIssue?.projectId].filter(
          Boolean
        ) as string[]
      )
    );
    const affectedIssueIds = [materialIssue.id, resourceIssue.id, ...(approvalIssue ? [approvalIssue.id] : [])];

    return {
      ruleCode: 'RULE OP-14 · Supply × Shared Resource Dependency',
      headline: `Compounding ${slipDays}-day critical-path slip across ${pMat} and ${pRes}`,
      issueSummary: `${materialIssue.title} coincides with ${resourceIssue.title.toLowerCase()}${
        approvalIssue ? ` while ${approvalIssue.code} remains past SLA` : ''
      }.`,
      reason: `Dependency rule OP-14 detected that delayed reinforcement delivery on ${pMat} pushes hoisting into the same 10–12 Dec crane window allocated to ${pRes}, exhausting certified crew float.`,
      consequences: `Without spot steel release or crane wet-lease approval within 24 hours, downstream slab and pier milestones slip by ${slipDays} working days with ${formatRupeesLakhs(
        totalExposure
      )} in combined idle-crew, rig-detention, and variation exposure.`,
      totalExposureLakhs: totalExposure,
      slipDays,
      affectedProjectIds,
      affectedIssueIds,
      severity: 'High',
    };
  }

  if (activeIssues.length > 0) {
    const primary = activeIssues[0];
    const projName = getProjectName(primary.projectId);
    return {
      ruleCode: `RULE OP-08 · Active ${primary.category} Trigger`,
      headline: `${primary.category} threatens ${projName} milestone by ${primary.scheduleImpactDays} days`,
      issueSummary: primary.title,
      reason: primary.reason,
      consequences: `${primary.downstreamImpact} Current quantified financial exposure stands at ${formatRupeesLakhs(
        primary.exposureLakhs
      )}.`,
      totalExposureLakhs: primary.exposureLakhs,
      slipDays: primary.scheduleImpactDays,
      affectedProjectIds: [primary.projectId],
      affectedIssueIds: [primary.id],
      severity: 'Moderate',
    };
  }

  return {
    ruleCode: 'RULE OP-01 · Dependency Thresholds Nominal',
    headline: `All tracked critical-path dependencies are clear across ${org.name}`,
    issueSummary: 'No unresolved material delays, SLA-breached approvals, or equipment double-allocations detected.',
    reason: 'All active site schedules, procurement buffers, and commercial sign-offs are operating within configured rule tolerances.',
    consequences: 'Upcoming concrete pours, erection windows, and handover milestones carry zero rule-flagged slippage.',
    totalExposureLakhs: 0,
    slipDays: 0,
    affectedProjectIds: org.projects.slice(0, 2).map((p) => p.id),
    affectedIssueIds: [],
    severity: 'Nominal',
  };
}
