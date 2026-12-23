import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  OperationalRulesConfig,
  OrganisationName,
  formatCrores,
  formatInrAmount,
} from '../data/operations';
import {
  TODAY_ISO,
  computeResourceSummary,
  formatShortDate,
  getAllEnrichedResources,
  getAllEnrichedTasks,
} from './metrics-engine';
import {
  computeOverviewIndicators,
  evaluateProjectByRules,
} from './operational-health';
import {
  RippleDisruptionEvent,
  evaluateRippleDisruption,
  getRippleDisruptionEvents,
} from './dependency-engine';
import {
  ALTERNATE_SUPPLIER_CATALOG,
  SimulatorScenario,
  buildDefaultScenarioInputs,
  evaluateSimulatorScenario,
} from './scenario-engine';

export interface IntelligenceProjectSummaryBlock {
  kind: 'project-summary';
  projectId: string;
  name: string;
  sector: string;
  location: string;
  manager: string;
  status: string;
  progressPct: number;
  healthScore: number;
  budgetSpentCr: number;
  budgetAllocatedCr: number;
  nextMilestone: string;
  nextMilestoneDue: string;
}

export interface IntelligenceRiskSummaryBlock {
  kind: 'risk-summary';
  headline: string;
  healthScore: number;
  criticalCount: number;
  attentionCount: number;
  overdueTasksCount: number;
  pendingApprovalsCount: number;
  resourceConflictsCount: number;
  topRisks: {
    label: string;
    projectName: string;
    severity: 'High' | 'Medium' | 'Low';
    detail: string;
  }[];
}

export interface IntelligenceTaskRefBlock {
  kind: 'task-reference';
  taskId: string;
  code: string;
  title: string;
  projectId: string;
  projectName: string;
  assignee: string;
  dueDate: string;
  status: string;
  priority: 'High' | 'Medium' | 'Low';
  overdueDays: number;
  blockerReason?: string;
}

export interface IntelligenceApprovalRefBlock {
  kind: 'approval-reference';
  approvalId: string;
  code: string;
  title: string;
  category: string;
  projectId: string;
  projectName: string;
  status: string;
  amountLabel?: string;
  dueDate: string;
  waitingActivity: string;
}

export interface IntelligenceResourceConflictBlock {
  kind: 'resource-conflict';
  resourceId: string;
  code: string;
  name: string;
  resourceKind: string;
  utilisationPct: number;
  summary: string;
  projectsInvolved: string[];
}

export interface IntelligenceScheduleImpactBlock {
  kind: 'schedule-impact';
  milestoneName: string;
  projectName: string;
  baselineDate: string;
  forecastDate: string;
  proposedDate?: string;
  delayDays: number;
  recoveredDays?: number;
  additionalCostLabel?: string;
  affectedNodesCount: number;
}

export interface IntelligenceNavigationAction {
  type: 'ripple' | 'foresight' | 'operations' | 'tasks' | 'approvals' | 'resources';
  label: string;
  sublabel?: string;
  disruptionId?: string;
  taskId?: string;
  approvalId?: string;
  projectId?: string;
  resourceId?: string;
}

export type IntelligenceResponseBlock =
  | IntelligenceProjectSummaryBlock
  | IntelligenceRiskSummaryBlock
  | IntelligenceTaskRefBlock
  | IntelligenceApprovalRefBlock
  | IntelligenceResourceConflictBlock
  | IntelligenceScheduleImpactBlock;

export interface IntelligenceConversationContext {
  lastProjectId?: string;
  lastDisruptionId?: string;
  lastIntent?: string;
}

export interface IntelligenceMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  contextProjectId?: string;
  contextProjectName?: string;
  attachments?: string[];
  blocks?: IntelligenceResponseBlock[];
  actions?: IntelligenceNavigationAction[];
  followUps?: string[];
  feedback?: 'up' | 'down' | null;
}

export interface IntelligenceConversation {
  id: string;
  title: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  context: IntelligenceConversationContext;
  messages: IntelligenceMessage[];
}

export interface IntelligenceEngineSnapshot {
  projects: ConstructionProject[];
  approvals: OperationalApproval[];
  resources: EnterpriseResource[];
  savedScenarios: SimulatorScenario[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  operationalRules: OperationalRulesConfig;
}

export const INTELLIGENCE_STORAGE_KEY = 'ordyne_intelligence_conversations_v3';

export const THINKING_STEPS = [
  'Understanding your question',
  'Retrieving operational records',
  'Checking dependencies',
  'Preparing your response',
] as const;

export const WELCOME_SUGGESTED_PROMPTS: {
  category: 'Understand' | 'Investigate' | 'Discover' | 'Simulate';
  prompt: string;
}[] = [
  {
    category: 'Understand',
    prompt: 'Give me an overview of operations.',
  },
  {
    category: 'Investigate',
    prompt: 'Why is Production Line A falling behind?',
  },
  {
    category: 'Discover',
    prompt: 'What needs my attention today?',
  },
  {
    category: 'Simulate',
    prompt: 'What happens if we change suppliers?',
  },
];

export const generateConversationTitle = (firstPrompt: string): string => {
  const clean = firstPrompt.trim().replace(/[?!.]+$/, '');
  const lower = clean.toLowerCase();

  if (lower.includes('overview of operations') || lower.includes('portfolio overview')) {
    return 'Operations Executive Overview';
  }
  if (lower.includes('tower a') || lower.includes('production line a') || lower.includes('apx-201')) {
    return 'Production Line A Delay Review';
  }
  if (lower.includes('attention today') || lower.includes('priorit')) {
    return 'Daily Priority Attention Brief';
  }
  if (lower.includes('change supplier') || lower.includes('backup supplier') || lower.includes('alternate supplier')) {
    return 'Supplier Switch Impact Analysis';
  }
  if (lower.includes('resource') || lower.includes('conflict') || lower.includes('double-book')) {
    return 'Resource Conflict Assessment';
  }
  if (lower.includes('approval') || lower.includes('sign-off') || lower.includes('purchase')) {
    return 'Pending Approvals Summary';
  }
  if (lower.includes('budget') || lower.includes('cost') || lower.includes('spend')) {
    return 'Portfolio Budget & Spend Review';
  }
  if (lower.includes('overtime') || lower.includes('shift') || lower.includes('extra staff')) {
    return 'Recovery Schedule Options';
  }

  const words = clean.split(/\s+/).slice(0, 6).join(' ');
  return words.length > 42 ? `${words.slice(0, 42).trim()}…` : words || 'Operational Briefing';
};

const formatNowTimestamp = (): string => {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const findProjectFromQuery = (
  query: string,
  projects: ConstructionProject[],
  contextProjectId?: string
): ConstructionProject | undefined => {
  const lower = query.toLowerCase();

  // Direct ID match (e.g., APX-201, VNG-305)
  const byId = projects.find((p) => lower.includes(p.id.toLowerCase()));
  if (byId) return byId;

  // Legacy / executive alias support (Tower A -> APX-201 Production Line A, Tower B -> APX-204)
  if (lower.includes('tower a') || lower.includes('line a')) {
    return projects.find((p) => p.id === 'APX-201') ?? projects[0];
  }
  if (lower.includes('tower b') || lower.includes('distribution center') || lower.includes('sorting')) {
    return projects.find((p) => p.id === 'APX-204') ?? projects[1];
  }
  if (lower.includes('packaging') || lower.includes('plant b')) {
    return projects.find((p) => p.id === 'APX-207');
  }
  if (lower.includes('warehouse') || lower.includes('zone 3')) {
    return projects.find((p) => p.id === 'APX-211');
  }
  if (lower.includes('backup power') || lower.includes('power hub')) {
    return projects.find((p) => p.id === 'APX-218');
  }
  if (lower.includes('fulfillment network') || lower.includes('fleet')) {
    return projects.find((p) => p.id === 'VNG-305');
  }

  // Name token match
  for (const p of projects) {
    const tokens = p.name
      .toLowerCase()
      .split(/[\s—-]+/)
      .filter((t) => t.length >= 4 && !['hub', 'line', 'phase', 'upgrade', 'rollout', 'launch', 'center', 'regional'].includes(t));
    if (tokens.some((tok) => lower.includes(tok))) {
      return p;
    }
  }

  if (contextProjectId) {
    return projects.find((p) => p.id === contextProjectId);
  }

  return undefined;
};

const toProjectSummaryBlock = (
  project: ConstructionProject,
  rules: OperationalRulesConfig
): IntelligenceProjectSummaryBlock => {
  const evalRes = evaluateProjectByRules(project, rules);
  return {
    kind: 'project-summary',
    projectId: project.id,
    name: project.name,
    sector: project.sector,
    location: project.location,
    manager: project.manager,
    status: project.status,
    progressPct: project.progressPct,
    healthScore: evalRes.healthScore,
    budgetSpentCr: project.budgetSpentCr,
    budgetAllocatedCr: project.budgetAllocatedCr,
    nextMilestone: project.nextMilestone,
    nextMilestoneDue: project.nextMilestoneDue,
  };
};

export const generateIntelligenceResponse = (
  userPrompt: string,
  snapshot: IntelligenceEngineSnapshot,
  context: IntelligenceConversationContext,
  explicitProjectId?: string,
  attachments?: string[]
): {
  content: string;
  blocks: IntelligenceResponseBlock[];
  actions: IntelligenceNavigationAction[];
  followUps: string[];
  nextContext: IntelligenceConversationContext;
} => {
  const {
    projects,
    approvals,
    resources,
    savedScenarios,
    selectedOrganisation,
    operationalRules,
  } = snapshot;

  const scopedProjects =
    selectedOrganisation === 'All Organisations'
      ? projects
      : projects.filter((p) => p.organisation === selectedOrganisation);

  const activeProjects = scopedProjects.filter((p) => p.status !== 'Completed');
  const indicators = computeOverviewIndicators(
    projects,
    selectedOrganisation,
    approvals,
    resources,
    operationalRules
  );
  const disruptions = getRippleDisruptionEvents(
    projects,
    approvals,
    resources,
    selectedOrganisation
  );
  const allDisruptions = getRippleDisruptionEvents(
    projects,
    approvals,
    resources,
    'All Organisations'
  );
  const enrichedTasks = getAllEnrichedTasks(scopedProjects, undefined, operationalRules);
  const enrichedResources = getAllEnrichedResources(resources, projects, selectedOrganisation);
  const resourceSummary = computeResourceSummary(enrichedResources);

  const scopedProjectIds = new Set(scopedProjects.map((p) => p.id));
  const scopedApprovals = approvals.filter((a) => scopedProjectIds.has(a.projectId));
  const pendingApprovals = scopedApprovals.filter(
    (a) => a.status === 'Pending' || a.status === 'Changes Requested'
  );

  const lower = userPrompt.toLowerCase();
  const explicitProject = explicitProjectId
    ? projects.find((p) => p.id === explicitProjectId)
    : undefined;
  const matchedProject =
    explicitProject ?? findProjectFromQuery(userPrompt, projects, context.lastProjectId);

  const attachmentNote =
    attachments && attachments.length > 0
      ? `\n\n*Referenced attachment${attachments.length > 1 ? 's' : ''}: ${attachments.join(', ')}.*\n\n`
      : '';

  // ---------------------------------------------------------------------------
  // INTENT 1: SUPPLIER SWITCH / FORESIGHT SIMULATION / RECOVERY COMPARISON
  // ---------------------------------------------------------------------------
  const isSimulationIntent =
    lower.includes('supplier') ||
    lower.includes('simulate') ||
    lower.includes('foresight') ||
    lower.includes('what happens if') ||
    lower.includes('what if') ||
    lower.includes('overtime') ||
    lower.includes('extra staff') ||
    lower.includes('recover') ||
    lower.includes('mitigat') ||
    lower.includes('resequence') ||
    lower.includes('compare option');

  if (isSimulationIntent) {
    const targetProject =
      matchedProject ??
      projects.find((p) => p.id === 'APX-201') ??
      activeProjects[0];

    const targetDisruption =
      allDisruptions.find((d) => d.projectId === targetProject?.id) ??
      disruptions[0] ??
      allDisruptions[0];

    if (targetProject && targetDisruption) {
      const defaults = buildDefaultScenarioInputs(targetProject, targetDisruption, resources);
      const supplierOptions = ALTERNATE_SUPPLIER_CATALOG.filter((s) =>
        s.projectIds.includes(targetProject.id)
      );
      const primarySupplier = supplierOptions[0] ?? ALTERNATE_SUPPLIER_CATALOG[0];

      const existingForProject = savedScenarios.filter(
        (s) => s.projectId === targetProject.id
      );

      const scenariosToCompare: SimulatorScenario[] =
        existingForProject.length >= 2
          ? existingForProject.slice(0, 4)
          : [
              {
                id: `GEN-SUP-${targetProject.id}`,
                name: `Backup supplier (${primarySupplier.name.split('—')[0].trim()})`,
                ...defaults,
                interventionType: 'alternate-supplier',
                status: 'Draft',
                updatedAt: 'Now',
              },
              {
                id: `GEN-OT-${targetProject.id}`,
                name: 'Extended shifts (3h × 4 days)',
                ...defaults,
                interventionType: 'overtime',
                status: 'Draft',
                updatedAt: 'Now',
              },
              {
                id: `GEN-WF-${targetProject.id}`,
                name: 'Additional staff (+8 specialists)',
                ...defaults,
                interventionType: 'additional-workforce',
                status: 'Draft',
                updatedAt: 'Now',
              },
            ];

      const evaluations = scenariosToCompare
        .map((s) => evaluateSimulatorScenario(s, projects, approvals, resources))
        .filter((e): e is NonNullable<typeof e> => e !== null);

      const bestSupplierEval =
        evaluations.find((e) => e.scenario.interventionType === 'alternate-supplier') ??
        evaluations[0];

      const combinedEval =
        evaluations.find((e) => Boolean(e.scenario.combinedOvertimeBoost)) ?? bestSupplierEval;

      const tableRows = evaluations
        .map(
          (ev) =>
            `| ${ev.scenario.name} | **${
              ev.proposed.timeRecoveredVsForecastDays > 0
                ? `${ev.proposed.timeRecoveredVsForecastDays}d recovered`
                : '0d'
            }** | ${
              ev.proposed.additionalCostInr > 0
                ? formatInrAmount(ev.proposed.additionalCostInr)
                : formatInrAmount(0)
            } | ${formatShortDate(ev.proposed.completionDate)} | ${
              ev.proposed.resourceUtilisationPct
            }% |`
        )
        .join('\n');

      const rec = combinedEval ?? bestSupplierEval;

      const content =
        `### Recovery Scenario Comparison — ${targetProject.name}${attachmentNote}\n` +
        `Running **Foresight** against **${targetDisruption.title}** (\`${targetProject.id}\`) evaluates how switching to a ready-stock backup supplier compares with staffing and shift interventions — without altering your baseline schedule.\n\n` +
        `Without intervention, **${rec.baseline.milestoneName}** slips from **${formatShortDate(
          rec.baseline.completionDate
        )}** to **${formatShortDate(rec.currentForecast.completionDate)}** (+${
          rec.currentForecast.scheduleDelayDays
        } days).\n\n` +
        `| Intervention Option | Time Recovered | Additional Spend | Projected Target | Team Load |\n` +
        `| --- | ---: | ---: | --- | ---: |\n` +
        `${tableRows}\n\n` +
        `### Recommended Path\n` +
        `- **Fastest recovery:** **${rec.scenario.name}** recovers **${rec.proposed.timeRecoveredVsForecastDays} working days**, bringing **${rec.baseline.milestoneName}** back to **${formatShortDate(
          rec.proposed.completionDate
        )}** for an incremental spend of **${formatInrAmount(rec.proposed.additionalCostInr)}**.\n` +
        `- **Operational rationale:** ${rec.impact.rationale}\n` +
        `- **Key trade-off:** ${
          rec.impact.risksAndTradeoffs[0]?.detail ??
          'Requires standard procurement sign-off before releasing the revised purchase order.'
        }`;

      const blocks: IntelligenceResponseBlock[] = [
        {
          kind: 'schedule-impact',
          milestoneName: rec.baseline.milestoneName,
          projectName: targetProject.name,
          baselineDate: formatShortDate(rec.baseline.completionDate),
          forecastDate: formatShortDate(rec.currentForecast.completionDate),
          proposedDate: formatShortDate(rec.proposed.completionDate),
          delayDays: rec.currentForecast.scheduleDelayDays,
          recoveredDays: rec.proposed.timeRecoveredVsForecastDays,
          additionalCostLabel: formatInrAmount(rec.proposed.additionalCostInr),
          affectedNodesCount: rec.impact.affectedTaskCount,
        },
      ];

      const linkedApproval = approvals.find(
        (a) => a.projectId === targetProject.id && a.status === 'Pending'
      );
      if (linkedApproval) {
        blocks.push({
          kind: 'approval-reference',
          approvalId: linkedApproval.id,
          code: linkedApproval.code,
          title: linkedApproval.title,
          category: linkedApproval.category,
          projectId: linkedApproval.projectId,
          projectName: targetProject.name,
          status: linkedApproval.status,
          amountLabel: linkedApproval.amountInr
            ? formatInrAmount(linkedApproval.amountInr)
            : undefined,
          dueDate: formatShortDate(linkedApproval.dueDate),
          waitingActivity: linkedApproval.waitingActivity,
        });
      }

      return {
        content,
        blocks,
        actions: [
          {
            type: 'foresight',
            label: 'Open in Foresight',
            sublabel: `Test live trade-offs for ${targetProject.id}`,
            disruptionId: targetDisruption.id,
          },
          {
            type: 'ripple',
            label: 'Inspect dependency chain in Ripple',
            sublabel: `${targetDisruption.title}`,
            disruptionId: targetDisruption.id,
          },
        ],
        followUps: [
          `What approvals are blocking ${targetProject.name}?`,
          'Which shared resources have conflicts this week?',
          'Give me an overview of operations.',
        ],
        nextContext: {
          lastProjectId: targetProject.id,
          lastDisruptionId: targetDisruption.id,
          lastIntent: 'simulation',
        },
      };
    }
  }

  // ---------------------------------------------------------------------------
  // INTENT 2: DAILY PRIORITY ATTENTION ("What needs my attention today?")
  // ---------------------------------------------------------------------------
  const isAttentionIntent =
    lower.includes('attention') ||
    lower.includes('today') ||
    lower.includes('urgent') ||
    lower.includes('priority') ||
    lower.includes('priorities') ||
    lower.includes('critical') ||
    lower.includes('what should i') ||
    lower.includes('focus on');

  const getOverdueDays = (daysDelta: number) =>
    daysDelta < 0 ? Math.abs(daysDelta) : 0;

  if (isAttentionIntent) {
    const overdueTasks = enrichedTasks
      .filter((t) => t.isOverdue || t.group === 'Blocked')
      .sort((a, b) => getOverdueDays(b.daysDelta) - getOverdueDays(a.daysDelta));
    const conflictResources = enrichedResources.filter(
      (r) => r.hasOverlapConflict || r.hasMaintenanceConflict
    );
    const urgentApprovals = [...pendingApprovals].sort((a, b) =>
      a.dueDate.localeCompare(b.dueDate)
    );

    const totalPendingSpend = urgentApprovals.reduce(
      (sum, a) => sum + (a.amountInr ?? 0),
      0
    );

    const topDisruption = disruptions[0];

    const content =
      `### Priority Attention Brief — ${formatShortDate(TODAY_ISO)}${attachmentNote}\n` +
      `Across **${selectedOrganisation}**, Ordyne has identified **${
        indicators.criticalProjects
      } initiatives at critical risk**, **${overdueTasks.length} overdue or blocked tasks**, **${
        urgentApprovals.length
      } pending approvals** (${formatInrAmount(totalPendingSpend)} queued), and **${
        conflictResources.length
      } active resource conflicts** requiring action today.\n\n` +
      `### Immediate Decisions Required\n` +
      (urgentApprovals[0]
        ? `1. **Clear \`${urgentApprovals[0].code}\` (${urgentApprovals[0].title})** — [Pending] ${
            urgentApprovals[0].amountInr
              ? `**${formatInrAmount(urgentApprovals[0].amountInr)}** · `
              : ''
          }Due **${formatShortDate(urgentApprovals[0].dueDate)}**. ${
            urgentApprovals[0].waitingActivity
          }\n`
        : '') +
      (overdueTasks[0]
        ? `2. **Unblock \`${overdueTasks[0].code}\` (${overdueTasks[0].title})** — [Blocked] Assigned to **${overdueTasks[0].assignee}** on **${overdueTasks[0].projectName}**${
            getOverdueDays(overdueTasks[0].daysDelta) > 0
              ? ` (**${getOverdueDays(overdueTasks[0].daysDelta)}d overdue**)`
              : ''
          }.\n`
        : '') +
      (conflictResources[0]
        ? `3. **Resolve ${conflictResources[0].name} scheduling conflict** — [At Risk] Peak allocation at **${Math.max(
            conflictResources[0].activeUtilisationPct,
            conflictResources[0].peakUtilisationPct
          )}%** (${conflictResources[0].conflictSummary ?? 'Overlapping bookings across active hubs'}).\n`
        : '') +
      `\nResolving these three items first prevents compounding downstream milestone slips across your Manufacturing and Supply Chain hubs.`;

    const blocks: IntelligenceResponseBlock[] = [
      {
        kind: 'risk-summary',
        headline: `${selectedOrganisation} — Live Operational Risk Posture`,
        healthScore: indicators.healthScore,
        criticalCount: indicators.criticalProjects,
        attentionCount: indicators.attentionProjects,
        overdueTasksCount: indicators.overdueTasksCount,
        pendingApprovalsCount: urgentApprovals.length,
        resourceConflictsCount: conflictResources.length,
        topRisks: disruptions.slice(0, 3).map((d) => ({
          label: d.title,
          projectName: d.projectName,
          severity: d.liveDelayDays >= 3 ? 'High' : 'Medium',
          detail: `+${d.liveDelayDays}d projected delay · ${d.categoryLabel}`,
        })),
      },
    ];

    if (urgentApprovals[0]) {
      const a = urgentApprovals[0];
      const proj = projects.find((p) => p.id === a.projectId);
      blocks.push({
        kind: 'approval-reference',
        approvalId: a.id,
        code: a.code,
        title: a.title,
        category: a.category,
        projectId: a.projectId,
        projectName: proj?.name ?? a.projectId,
        status: a.status,
        amountLabel: a.amountInr ? formatInrAmount(a.amountInr) : undefined,
        dueDate: formatShortDate(a.dueDate),
        waitingActivity: a.waitingActivity,
      });
    }

    if (overdueTasks[0]) {
      const t = overdueTasks[0];
      blocks.push({
        kind: 'task-reference',
        taskId: t.id,
        code: t.code,
        title: t.title,
        projectId: t.projectId,
        projectName: t.projectName,
        assignee: t.assignee,
        dueDate: formatShortDate(t.dueDate),
        status: t.group,
        priority: t.priority,
        overdueDays: getOverdueDays(t.daysDelta),
        blockerReason: t.blockerReason,
      });
    }

    if (conflictResources[0]) {
      const r = conflictResources[0];
      blocks.push({
        kind: 'resource-conflict',
        resourceId: r.id,
        code: r.code,
        name: r.name,
        resourceKind: r.kind === 'Contractors' ? 'Service Partner' : r.kind,
        utilisationPct: Math.max(r.activeUtilisationPct, r.peakUtilisationPct),
        summary: r.conflictSummary ?? 'Overlapping hub allocation detected',
        projectsInvolved: Array.from(
          new Set(
            r.assignments.map(
              (a) => projects.find((p) => p.id === a.projectId)?.name ?? a.projectId
            )
          )
        ),
      });
    }

    return {
      content,
      blocks,
      actions: [
        ...(topDisruption
          ? [
              {
                type: 'ripple' as const,
                label: 'Trace top disruption in Ripple',
                sublabel: topDisruption.title,
                disruptionId: topDisruption.id,
              },
              {
                type: 'foresight' as const,
                label: 'Model recovery in Foresight',
                sublabel: `Test backup options for ${topDisruption.projectId}`,
                disruptionId: topDisruption.id,
              },
            ]
          : []),
        {
          type: 'approvals',
          label: 'Review Pending Approvals',
          sublabel: `${urgentApprovals.length} items waiting`,
        },
      ],
      followUps: [
        'Why is Production Line A falling behind?',
        'What happens if we change suppliers?',
        'Show all resource scheduling conflicts.',
      ],
      nextContext: {
        lastProjectId: topDisruption?.projectId ?? context.lastProjectId,
        lastDisruptionId: topDisruption?.id ?? context.lastDisruptionId,
        lastIntent: 'attention',
      },
    };
  }

  // ---------------------------------------------------------------------------
  // INTENT 3: OPERATIONS OVERVIEW ("Give me an overview of operations")
  // ---------------------------------------------------------------------------
  const isOverviewIntent =
    lower.includes('overview') ||
    lower.includes('summary') ||
    lower.includes('how are operations') ||
    lower.includes('how is the portfolio') ||
    lower.includes('status of all') ||
    lower.includes('executive brief');

  if (isOverviewIntent && !explicitProjectId) {
    const sectorMap = new Map<
      string,
      { count: number; allocatedCr: number; spentCr: number; atRisk: number }
    >();

    for (const p of activeProjects) {
      const existing = sectorMap.get(p.sector) ?? {
        count: 0,
        allocatedCr: 0,
        spentCr: 0,
        atRisk: 0,
      };
      existing.count += 1;
      existing.allocatedCr += p.budgetAllocatedCr;
      existing.spentCr += p.budgetSpentCr;
      if (p.status === 'At Risk') existing.atRisk += 1;
      sectorMap.set(p.sector, existing);
    }

    const totalAllocatedCr = activeProjects.reduce((s, p) => s + p.budgetAllocatedCr, 0);
    const totalSpentCr = activeProjects.reduce((s, p) => s + p.budgetSpentCr, 0);
    const spentPct = totalAllocatedCr > 0 ? Math.round((totalSpentCr / totalAllocatedCr) * 100) : 0;

    const sectorTable = Array.from(sectorMap.entries())
      .map(
        ([sector, stats]) =>
          `| ${sector} | ${stats.count} | ${formatCrores(stats.spentCr)} / ${formatCrores(
            stats.allocatedCr
          )} | ${stats.atRisk > 0 ? `[At Risk] ${stats.atRisk} flagged` : '[On Track] Nominal'} |`
      )
      .join('\n');

    const flaggedProjects = activeProjects
      .filter((p) => p.status === 'At Risk' || p.status === 'Attention')
      .slice(0, 2);

    const content =
      `### Executive Operations Overview — ${selectedOrganisation}${attachmentNote}\n` +
      `Your portfolio currently tracks **${indicators.activeProjectsCount} active initiatives** across **${sectorMap.size} operating sectors**, with a composite Operational Health Score of **${indicators.healthScore}/100** and **${indicators.onTimeCompletionPct.toFixed(
        1
      )}%** on-time execution.\n\n` +
      `- **Portfolio health:** **${indicators.normalProjects}** operating normally, **${indicators.attentionProjects}** needing attention, and **${indicators.criticalProjects}** at critical risk.\n` +
      `- **Capital utilization:** **${formatCrores(totalSpentCr)}** spent out of **${formatCrores(
        totalAllocatedCr
      )}** allocated (**${spentPct}%** deployed).\n` +
      `- **Execution pressure:** **${indicators.overdueTasksCount}** overdue tasks, **${pendingApprovals.length}** pending operational approvals, and **${resourceSummary.avgUtilisationPct}%** average resource utilisation.\n\n` +
      `### Sector Breakdown\n\n` +
      `| Operating Sector | Active Initiatives | Budget Deployed | Status |\n` +
      `| --- | ---: | ---: | --- |\n` +
      `${sectorTable}\n\n` +
      `The primary schedule exposure sits in **${
        flaggedProjects[0]?.name ?? 'Production Line A'
      }** (\`${flaggedProjects[0]?.id ?? 'APX-201'}\`), where upstream supply and approval holds are propagating toward upcoming launch milestones.`;

    const blocks: IntelligenceResponseBlock[] = [
      {
        kind: 'risk-summary',
        headline: `Portfolio Health Snapshot · ${selectedOrganisation}`,
        healthScore: indicators.healthScore,
        criticalCount: indicators.criticalProjects,
        attentionCount: indicators.attentionProjects,
        overdueTasksCount: indicators.overdueTasksCount,
        pendingApprovalsCount: pendingApprovals.length,
        resourceConflictsCount: resourceSummary.conflictCount,
        topRisks: disruptions.slice(0, 3).map((d) => ({
          label: d.title,
          projectName: d.projectName,
          severity: d.liveDelayDays >= 3 ? 'High' : 'Medium',
          detail: `+${d.liveDelayDays}d projected impact`,
        })),
      },
      ...flaggedProjects.map((p) => toProjectSummaryBlock(p, operationalRules)),
    ];

    return {
      content,
      blocks,
      actions: [
        {
          type: 'operations',
          label: 'Open Operations Portfolio',
          sublabel: `${indicators.activeProjectsCount} active initiatives`,
        },
        ...(disruptions[0]
          ? [
              {
                type: 'ripple' as const,
                label: 'Inspect Ripple Impact',
                sublabel: disruptions[0].title,
                disruptionId: disruptions[0].id,
              },
            ]
          : []),
      ],
      followUps: [
        'Why is Production Line A falling behind?',
        'What needs my attention today?',
        'What happens if we change suppliers?',
      ],
      nextContext: {
        lastProjectId: flaggedProjects[0]?.id,
        lastDisruptionId: disruptions[0]?.id,
        lastIntent: 'overview',
      },
    };
  }

  // ---------------------------------------------------------------------------
  // INTENT 4: RESOURCE CONFLICTS & UTILISATION
  // ---------------------------------------------------------------------------
  const isResourceIntent =
    lower.includes('resource') ||
    lower.includes('conflict') ||
    lower.includes('double-book') ||
    lower.includes('double book') ||
    lower.includes('equipment') ||
    lower.includes('team') ||
    lower.includes('staff') ||
    lower.includes('utilisation') ||
    lower.includes('utilization') ||
    lower.includes('maintenance');

  if (isResourceIntent && !lower.includes('falling behind') && !lower.includes('why is')) {
    const conflicts = enrichedResources.filter(
      (r) => r.hasOverlapConflict || r.hasMaintenanceConflict
    );
    const topLoad = [...enrichedResources]
      .sort((a, b) => b.activeUtilisationPct - a.activeUtilisationPct)
      .slice(0, 5);

    const rows = topLoad
      .map(
        (r) =>
          `| ${r.name} | ${r.kind === 'Contractors' ? 'Service Partner' : r.kind} | **${Math.max(
            r.activeUtilisationPct,
            r.peakUtilisationPct
          )}%** | ${
            r.hasOverlapConflict || r.hasMaintenanceConflict
              ? `[At Risk] ${r.conflictSummary ?? 'Conflict'}`
              : '[On Track] Balanced'
          } |`
      )
      .join('\n');

    const resourceDisruption =
      allDisruptions.find((d) => d.sourceRecordType === 'Resource') ?? disruptions[0];

    const content =
      `### Resource Capacity & Scheduling Conflicts${attachmentNote}\n` +
      `Average utilisation across **${selectedOrganisation}** stands at **${resourceSummary.avgUtilisationPct}%** across **${enrichedResources.length} tracked people, equipment units, and service partners**. There ${
        conflicts.length === 1 ? 'is currently **1 active scheduling conflict**' : `are currently **${conflicts.length} active scheduling conflicts**`
      }.\n\n` +
      `| Resource | Category | Peak Load | Allocation Status |\n` +
      `| --- | --- | ---: | --- |\n` +
      `${rows}\n\n` +
      (conflicts[0]
        ? `**Primary bottleneck:** **${conflicts[0].name}** (\`${conflicts[0].code}\`) — ${
            conflicts[0].conflictSummary ?? 'overlapping multi-hub demand'
          }. Reassigning a standby unit or shifting dates in **Foresight** clears the downstream dependency hold.`
        : 'All tracked resources are currently operating within nominal allocation bands.');

    const blocks: IntelligenceResponseBlock[] = conflicts.slice(0, 2).map((r) => ({
      kind: 'resource-conflict',
      resourceId: r.id,
      code: r.code,
      name: r.name,
      resourceKind: r.kind === 'Contractors' ? 'Service Partner' : r.kind,
      utilisationPct: Math.max(r.activeUtilisationPct, r.peakUtilisationPct),
      summary: r.conflictSummary ?? 'Overlapping hub booking',
      projectsInvolved: Array.from(
        new Set(
          r.assignments.map(
            (a) => projects.find((p) => p.id === a.projectId)?.name ?? a.projectId
          )
        )
      ),
    }));

    return {
      content,
      blocks,
      actions: [
        {
          type: 'resources',
          label: 'Open Resource Schedule',
          sublabel: `${conflicts.length} conflict${conflicts.length === 1 ? '' : 's'} detected`,
          resourceId: conflicts[0]?.id,
        },
        ...(resourceDisruption
          ? [
              {
                type: 'ripple' as const,
                label: 'Trace Resource Impact in Ripple',
                sublabel: resourceDisruption.title,
                disruptionId: resourceDisruption.id,
              },
            ]
          : []),
      ],
      followUps: [
        'What happens if we change suppliers?',
        'What needs my attention today?',
        'Show all pending approvals.',
      ],
      nextContext: {
        lastProjectId: resourceDisruption?.projectId ?? context.lastProjectId,
        lastDisruptionId: resourceDisruption?.id ?? context.lastDisruptionId,
        lastIntent: 'resources',
      },
    };
  }

  // ---------------------------------------------------------------------------
  // INTENT 5: APPROVALS & PROCUREMENT QUEUE
  // ---------------------------------------------------------------------------
  const isApprovalsIntent =
    lower.includes('approval') ||
    lower.includes('sign-off') ||
    lower.includes('signoff') ||
    lower.includes('purchase order') ||
    lower.includes('pending');

  if (isApprovalsIntent && !lower.includes('falling behind')) {
    const targetApprovals = matchedProject
      ? approvals.filter((a) => a.projectId === matchedProject.id)
      : pendingApprovals;
    const list = targetApprovals.length > 0 ? targetApprovals : pendingApprovals;
    const totalAmt = list.reduce((s, a) => s + (a.amountInr ?? 0), 0);

    const rows = list
      .slice(0, 6)
      .map((a) => {
        const pName = projects.find((p) => p.id === a.projectId)?.name ?? a.projectId;
        return `| \`${a.code}\` | ${a.title} | ${pName} | ${
          a.amountInr ? formatInrAmount(a.amountInr) : '—'
        } | [${a.status}] |`;
      })
      .join('\n');

    const content =
      `### Operational Approvals Queue${
        matchedProject ? ` — ${matchedProject.name}` : ''
      }${attachmentNote}\n` +
      `There are **${list.length} active approval requests** representing **${formatInrAmount(
        totalAmt
      )}** in queued spend. Several items are directly gating downstream task execution.\n\n` +
      `| Code | Request | Initiative | Amount | Status |\n` +
      `| --- | --- | --- | ---: | --- |\n` +
      `${rows}`;

    const blocks: IntelligenceResponseBlock[] = list.slice(0, 2).map((a) => ({
      kind: 'approval-reference',
      approvalId: a.id,
      code: a.code,
      title: a.title,
      category: a.category,
      projectId: a.projectId,
      projectName: projects.find((p) => p.id === a.projectId)?.name ?? a.projectId,
      status: a.status,
      amountLabel: a.amountInr ? formatInrAmount(a.amountInr) : undefined,
      dueDate: formatShortDate(a.dueDate),
      waitingActivity: a.waitingActivity,
    }));

    const approvalDisruption = allDisruptions.find(
      (d) => d.sourceRecordType === 'Purchase Approval'
    );

    return {
      content,
      blocks,
      actions: [
        {
          type: 'approvals',
          label: 'Open Approvals Queue',
          sublabel: `${list.length} requests`,
        },
        ...(approvalDisruption
          ? [
              {
                type: 'ripple' as const,
                label: 'Inspect Approval Impact in Ripple',
                sublabel: approvalDisruption.title,
                disruptionId: approvalDisruption.id,
              },
            ]
          : []),
      ],
      followUps: [
        'What happens if we change suppliers?',
        'Why is Production Line A falling behind?',
        'Give me an overview of operations.',
      ],
      nextContext: {
        lastProjectId: matchedProject?.id ?? list[0]?.projectId,
        lastDisruptionId: approvalDisruption?.id,
        lastIntent: 'approvals',
      },
    };
  }

  // ---------------------------------------------------------------------------
  // INTENT 6: PROJECT INVESTIGATION ("Why is Production Line A / Tower A falling behind?")
  // ---------------------------------------------------------------------------
  const isInvestigationIntent =
    Boolean(matchedProject) ||
    lower.includes('why is') ||
    lower.includes('falling behind') ||
    lower.includes('delay') ||
    lower.includes('blocked') ||
    lower.includes('root cause') ||
    lower.includes('behind schedule');

  if (isInvestigationIntent) {
    const project =
      matchedProject ??
      projects.find((p) => p.id === 'APX-201') ??
      activeProjects[0];

    if (project) {
      const evalRes = evaluateProjectByRules(project, operationalRules);
      const projTasks = getAllEnrichedTasks([project], undefined, operationalRules);
      const blockedOrOverdue = projTasks.filter((t) => t.group === 'Blocked' || t.isOverdue);
      const projApprovals = approvals.filter(
        (a) => a.projectId === project.id && (a.status === 'Pending' || a.status === 'Changes Requested')
      );
      const projDisruption: RippleDisruptionEvent | undefined =
        allDisruptions.find((d) => d.projectId === project.id) ?? disruptions[0];

      const rippleAnalysis = projDisruption
        ? evaluateRippleDisruption(projDisruption, projects, approvals, resources)
        : null;

      const projResources = enrichedResources.filter(
        (r) =>
          (r.hasOverlapConflict || r.hasMaintenanceConflict) &&
          r.assignments.some((a) => a.projectId === project.id)
      );

      const aliasPrefix = lower.includes('tower a')
        ? `*(Mapped to active portfolio initiative **${project.name}**, \`${project.id}\`.)*\n\n`
        : '';

      const content =
        `### Root-Cause Investigation — ${project.name} (\`${project.id}\`)${attachmentNote}\n` +
        `${aliasPrefix}**${project.name}** (${project.sector} · ${project.location}) is currently [${project.status}] at **${project.progressPct}%** completion with a Health Score of **${evalRes.healthScore}/100**.\n\n` +
        `### Why Schedule Pressure Is Building\n` +
        (projDisruption
          ? `- **Primary trigger:** **${projDisruption.title}** — ${projDisruption.summary}\n`
          : '') +
        (blockedOrOverdue.length > 0
          ? `- **Blocked & overdue execution:** **${blockedOrOverdue.length}** critical task${
              blockedOrOverdue.length > 1 ? 's' : ''
            } stalled, led by **${blockedOrOverdue[0].title}** (\`${blockedOrOverdue[0].code}\`)${
              blockedOrOverdue[0].blockerReason
                ? ` — *${blockedOrOverdue[0].blockerReason}*`
                : ''
            }.\n`
          : '- **Task execution:** All tracked workstreams are progressing with no hard task blockers.\n') +
        (projApprovals.length > 0
          ? `- **Approval gate:** **${projApprovals[0].title}** (\`${projApprovals[0].code}\`) is [Pending]${
              projApprovals[0].amountInr
                ? ` for **${formatInrAmount(projApprovals[0].amountInr)}**`
                : ''
            }, due **${formatShortDate(projApprovals[0].dueDate)}**.\n`
          : '') +
        (rippleAnalysis
          ? `- **Downstream Ripple exposure:** **${rippleAnalysis.metrics.confirmedBlockersCount} confirmed blocker${
              rippleAnalysis.metrics.confirmedBlockersCount === 1 ? '' : 's'
            }** pushing **${rippleAnalysis.metrics.affectedMilestoneName}** by **+${
              rippleAnalysis.metrics.milestoneMovementDays
            } working days**.\n`
          : '') +
        `\nSwitching to a ready-stock backup supplier or pairing extended shifts in **Foresight** can recover the projected schedule slip without touching the baseline plan.`;

      const blocks: IntelligenceResponseBlock[] = [
        toProjectSummaryBlock(project, operationalRules),
      ];

      if (rippleAnalysis && projDisruption) {
        const msNode = rippleAnalysis.nodes.find((n) => n.recordType === 'Milestone');
        blocks.push({
          kind: 'schedule-impact',
          milestoneName: rippleAnalysis.metrics.affectedMilestoneName,
          projectName: project.name,
          baselineDate: formatShortDate(msNode?.plannedDate ?? '2026-12-22'),
          forecastDate: formatShortDate(msNode?.forecastDate ?? '2026-12-26'),
          delayDays: rippleAnalysis.metrics.milestoneMovementDays,
          affectedNodesCount:
            rippleAnalysis.metrics.directlyAffectedAll +
            rippleAnalysis.metrics.indirectlyAffectedActivities,
        });
      }

      if (blockedOrOverdue[0]) {
        const t = blockedOrOverdue[0];
        blocks.push({
          kind: 'task-reference',
          taskId: t.id,
          code: t.code,
          title: t.title,
          projectId: t.projectId,
          projectName: project.name,
          assignee: t.assignee,
          dueDate: formatShortDate(t.dueDate),
          status: t.group,
          priority: t.priority,
          overdueDays: getOverdueDays(t.daysDelta),
          blockerReason: t.blockerReason,
        });
      }

      if (projApprovals[0]) {
        const a = projApprovals[0];
        blocks.push({
          kind: 'approval-reference',
          approvalId: a.id,
          code: a.code,
          title: a.title,
          category: a.category,
          projectId: a.projectId,
          projectName: project.name,
          status: a.status,
          amountLabel: a.amountInr ? formatInrAmount(a.amountInr) : undefined,
          dueDate: formatShortDate(a.dueDate),
          waitingActivity: a.waitingActivity,
        });
      }

      if (projResources[0]) {
        const r = projResources[0];
        blocks.push({
          kind: 'resource-conflict',
          resourceId: r.id,
          code: r.code,
          name: r.name,
          resourceKind: r.kind === 'Contractors' ? 'Service Partner' : r.kind,
          utilisationPct: Math.max(r.activeUtilisationPct, r.peakUtilisationPct),
          summary: r.conflictSummary ?? 'Overlapping hub booking',
          projectsInvolved: Array.from(
            new Set(
              r.assignments.map(
                (a) => projects.find((p) => p.id === a.projectId)?.name ?? a.projectId
              )
            )
          ),
        });
      }

      return {
        content,
        blocks,
        actions: [
          ...(projDisruption
            ? [
                {
                  type: 'ripple' as const,
                  label: 'Inspect in Ripple',
                  sublabel: `View ${project.id} dependency chain`,
                  disruptionId: projDisruption.id,
                  taskId: blockedOrOverdue[0]?.id,
                },
                {
                  type: 'foresight' as const,
                  label: 'Simulate recovery in Foresight',
                  sublabel: 'Compare backup supplier & shift options',
                  disruptionId: projDisruption.id,
                },
              ]
            : []),
        ],
        followUps: [
          'What happens if we change suppliers?',
          `What approvals are pending for ${project.name}?`,
          'What needs my attention today?',
        ],
        nextContext: {
          lastProjectId: project.id,
          lastDisruptionId: projDisruption?.id,
          lastIntent: 'investigate',
        },
      };
    }
  }

  // ---------------------------------------------------------------------------
  // INTENT 7: BUDGET / SPEND ANALYSIS OR INTELLIGENT GENERAL PORTFOLIO QUERY
  // ---------------------------------------------------------------------------
  const topBudgetProjects = [...activeProjects]
    .sort((a, b) => b.budgetSpentCr / b.budgetAllocatedCr - a.budgetSpentCr / a.budgetAllocatedCr)
    .slice(0, 4);

  const budgetRows = topBudgetProjects
    .map((p) => {
      const pct = Math.round((p.budgetSpentCr / Math.max(1, p.budgetAllocatedCr)) * 100);
      return `| \`${p.id}\` | ${p.name} | ${p.sector} | ${formatCrores(p.budgetSpentCr)} / ${formatCrores(
        p.budgetAllocatedCr
      )} (**${pct}%**) | [${p.status}] |`;
    })
    .join('\n');

  const topDisruption = disruptions[0];

  const fallbackContent =
    `### Operational Intelligence Assessment — ${selectedOrganisation}${attachmentNote}\n` +
    `Based on live records across **${indicators.activeProjectsCount} active initiatives** (Health Score **${indicators.healthScore}/100**, **${indicators.onTimeCompletionPct.toFixed(
      1
    )}%** on-time execution), here is the current operational picture relevant to your question:\n\n` +
    `| Code | Initiative | Sector | Budget Utilised | Status |\n` +
    `| --- | --- | --- | ---: | --- |\n` +
    `${budgetRows}\n\n` +
    `- **Active bottlenecks:** **${indicators.overdueTasksCount}** overdue tasks, **${pendingApprovals.length}** approvals awaiting sign-off, and **${resourceSummary.conflictCount}** resource scheduling conflicts.\n` +
    (topDisruption
      ? `- **Highest schedule exposure:** **${topDisruption.title}** on **${topDisruption.projectName}** (+${topDisruption.liveDelayDays}d projected impact).`
      : '- **Schedule posture:** All tracked milestones remain aligned to baseline.');

  return {
    content: fallbackContent,
    blocks: [
      {
        kind: 'risk-summary',
        headline: `${selectedOrganisation} — Operational Snapshot`,
        healthScore: indicators.healthScore,
        criticalCount: indicators.criticalProjects,
        attentionCount: indicators.attentionProjects,
        overdueTasksCount: indicators.overdueTasksCount,
        pendingApprovalsCount: pendingApprovals.length,
        resourceConflictsCount: resourceSummary.conflictCount,
        topRisks: disruptions.slice(0, 3).map((d) => ({
          label: d.title,
          projectName: d.projectName,
          severity: d.liveDelayDays >= 3 ? 'High' : 'Medium',
          detail: `+${d.liveDelayDays}d projected impact`,
        })),
      },
    ],
    actions: [
      ...(topDisruption
        ? [
            {
              type: 'ripple' as const,
              label: 'Inspect top risk in Ripple',
              sublabel: topDisruption.title,
              disruptionId: topDisruption.id,
            },
            {
              type: 'foresight' as const,
              label: 'Explore recovery in Foresight',
              sublabel: 'Model supplier and staffing options',
              disruptionId: topDisruption.id,
            },
          ]
        : []),
    ],
    followUps: [
      'Give me an overview of operations.',
      'Why is Production Line A falling behind?',
      'What needs my attention today?',
      'What happens if we change suppliers?',
    ],
    nextContext: {
      lastProjectId: topBudgetProjects[0]?.id ?? context.lastProjectId,
      lastDisruptionId: topDisruption?.id ?? context.lastDisruptionId,
      lastIntent: 'general',
    },
  };
};

export const buildInitialSeededConversations = (
  snapshot: IntelligenceEngineSnapshot
): IntelligenceConversation[] => {
  const overviewRes = generateIntelligenceResponse(
    'Give me an overview of operations.',
    snapshot,
    {}
  );
  const lineARes = generateIntelligenceResponse(
    'Why is Production Line A falling behind?',
    snapshot,
    {}
  );

  return [
    {
      id: 'conv-seed-overview',
      title: 'Operations Executive Overview',
      pinned: true,
      createdAt: 'Today, 09:10',
      updatedAt: 'Today, 09:10',
      context: overviewRes.nextContext,
      messages: [
        {
          id: 'msg-seed-1',
          role: 'user',
          content: 'Give me an overview of operations.',
          createdAt: '09:10',
        },
        {
          id: 'msg-seed-2',
          role: 'assistant',
          content: overviewRes.content,
          createdAt: '09:10',
          blocks: overviewRes.blocks,
          actions: overviewRes.actions,
          followUps: overviewRes.followUps,
          feedback: null,
        },
      ],
    },
    {
      id: 'conv-seed-linea',
      title: 'Production Line A Delay Review',
      pinned: false,
      createdAt: 'Yesterday',
      updatedAt: 'Yesterday',
      context: lineARes.nextContext,
      messages: [
        {
          id: 'msg-seed-3',
          role: 'user',
          content: 'Why is Production Line A falling behind?',
          createdAt: 'Yesterday',
        },
        {
          id: 'msg-seed-4',
          role: 'assistant',
          content: lineARes.content,
          createdAt: 'Yesterday',
          blocks: lineARes.blocks,
          actions: lineARes.actions,
          followUps: lineARes.followUps,
          feedback: null,
        },
      ],
    },
  ];
};

export const loadPersistedConversations = (
  snapshot: IntelligenceEngineSnapshot
): IntelligenceConversation[] => {
  try {
    const raw = window.localStorage.getItem(INTELLIGENCE_STORAGE_KEY);
    if (!raw) {
      const seeded = buildInitialSeededConversations(snapshot);
      window.localStorage.setItem(INTELLIGENCE_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as IntelligenceConversation[];
    }
  } catch {
    // Fallback cleanly if localStorage is restricted
  }
  return buildInitialSeededConversations(snapshot);
};

export const persistConversations = (conversations: IntelligenceConversation[]): void => {
  try {
    window.localStorage.setItem(INTELLIGENCE_STORAGE_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota errors gracefully
  }
};

export const createUserMessage = (
  content: string,
  options?: {
    contextProjectId?: string;
    contextProjectName?: string;
    attachments?: string[];
  }
): IntelligenceMessage => ({
  id: `msg-u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  role: 'user',
  content,
  createdAt: formatNowTimestamp(),
  contextProjectId: options?.contextProjectId,
  contextProjectName: options?.contextProjectName,
  attachments: options?.attachments,
});

export const createAssistantMessage = (
  result: ReturnType<typeof generateIntelligenceResponse>
): IntelligenceMessage => ({
  id: `msg-a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  role: 'assistant',
  content: result.content,
  createdAt: formatNowTimestamp(),
  blocks: result.blocks,
  actions: result.actions,
  followUps: result.followUps,
  feedback: null,
});
