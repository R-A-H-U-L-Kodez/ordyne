import {
  ConstructionProject,
  DEFAULT_OPERATIONAL_RULES,
  EnterpriseResource,
  OperationalApproval,
  OperationalRulesConfig,
  OrganisationName,
} from '../data/operations';
import {
  OverviewOperationalIndicators,
  computeApprovalSummary,
  computeDownstreamRipple,
  computeResourceSummary,
  getAllEnrichedApprovals,
  getAllEnrichedResources,
  getAllEnrichedTasks,
  getUpstreamTasks,
  isTaskOverdue,
  parseIsoDayDiff,
} from './metrics-engine';

export { computeDownstreamRipple, getUpstreamTasks };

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
  organisation: OrganisationName | 'All Organisations' = 'Stratos Operations',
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

