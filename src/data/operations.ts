import type { ApprovalCategory, OperationalApproval } from '../types';

export const APPROVAL_CATEGORIES: ApprovalCategory[] = [
  'Purchase Requests',
  'Budget Variations',
  'Quality & Inspections',
  'Resource Requests',
];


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


export * from '../types';
export * from '../lib/formatters';
export * from '../lib/storage';
export * from './demo-organization';
export * from './projects';
export * from './tasks';
export * from './resources';
