import { useEffect, useMemo, useRef, useState } from 'react';
import { SilkBackground } from './components/layout/SilkBackground';
import { TopNav, NavSectionId } from './components/layout/TopNav';
import {
  NotificationsCenter,
  WorkspaceAlert,
} from './components/layout/NotificationsCenter';
import { ToastItem, ToastNotification, ToastTone } from './components/ui';
import { GettingStartedCard, LiveAttentionItem } from './features/overview/GettingStartedCard';
import { CompliancePulseCard } from './features/overview/CompliancePulseCard';
import { KpiMetricCards } from './features/overview/KpiMetricCards';
import { CostForecastCard } from './features/overview/CostForecastCard';
import { LiveRunsStreamCard } from './features/overview/LiveRunsStreamCard';
import { ActionModals, ActiveModalType, GlobalSearchTarget } from './components/layout/ActionModals';
import { OperationsView } from './features/operations/OperationsView';
import { TasksView } from './features/tasks/TasksView';
import { ApprovalsView } from './features/approvals/ApprovalsView';
import { CreateApprovalInput } from './features/approvals/CreateApprovalModal';
import { ResourcesView } from './features/resources/ResourcesView';
import { AssignResourceInput } from './features/resources/AssignResourceModal';
import { RippleFocusView } from './features/ripple/RippleFocusView';
import { ForesightView } from './features/foresight/ForesightView';
import {
  IntelligencePromptRequest,
  IntelligenceView,
} from './features/intelligence/IntelligenceView';
import { OverviewAskOrdyne } from './features/overview/OverviewAskOrdyne';
import { SettingsView } from './features/settings/SettingsView';
import { IntelligenceNavigationAction } from './engines/intelligenceEngine';
import {
  INITIAL_APPROVALS,
  INITIAL_CHECKLIST,
  INITIAL_CONNECTORS,
  INITIAL_POLICIES,
  INITIAL_RUNS,
  LiveRun,
  TRANSLATIONS,
} from './data/dashboardData';
import {
  ConstructionProject,
  DEFAULT_ORDYNE_SETTINGS,
  EnterpriseResource,
  INITIAL_ENTERPRISE_RESOURCES,
  INITIAL_OPERATIONAL_APPROVALS,
  INITIAL_OPERATIONS_PROJECTS,
  OperationalApproval,
  OrdyneSettingsState,
  OrganisationName,
  ProjectStatus,
  ProjectTask,
  ResourceAllocation,
  ResourceAvailabilityOverride,
  SITE_TEAM_DIRECTORY,
  UiThemeMode,
  formatInrAmount,
  getInitials,
  loadPersistedOrdyneSettings,
  persistOrdyneSettings,
  setActiveDisplayCurrency,
} from './data/operationsData';
import {
  CURRENT_USER_NAME,
  TODAY_ISO,
  addDaysIso,
  applyApprovalDecisionToProject,
  applyApprovalDecisionToRecord,
  buildDefaultSupplierMeta,
  computeDueLabel,
  computeOverviewIndicators,
  computeResourceSummary,
  formatShortDate,
  getAllEnrichedResources,
  isTaskOverdue,
  recalculateProjectFromTasks,
  setActiveDisplayPreferences,
} from './engines/operationsEngine';
import {
  INITIAL_SAVED_SCENARIOS,
  INTERVENTION_OPTIONS,
  ScenarioEvaluationResult,
  SimulatorScenario,
  mapInterventionToApprovalCategory,
} from './engines/foresightEngine';
import { getRippleDisruptionEvents } from './engines/rippleEngine';

const DEMO_AGENT_POOL = [
  { name: 'Claims-Checker', latency: '2.1s', latencyMs: 2100, tokens: '16.2K', cost: '$0.38', model: 'ordyne-reasoner-v3' },
  { name: 'KYC-Validator', latency: '1.1s', latencyMs: 1100, tokens: '8.7K', cost: '$0.17', model: 'ordyne-verify-fast' },
  { name: 'Policy-Sentry', latency: '1.9s', latencyMs: 1900, tokens: '14.5K', cost: '$0.31', model: 'ordyne-sentinel-pro' },
  { name: 'Swift-Analyzer', latency: '1.3s', latencyMs: 1300, tokens: '11.4K', cost: '$0.24', model: 'ordyne-flash-2' },
];

const WORKSPACE_STATE_STORAGE_KEY = 'ordyne_workspace_state_v2';

const getTimeBasedGreeting = (now: Date = new Date()): string => {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
};

interface PersistedWorkspaceState {
  projects?: ConstructionProject[];
  operationalApprovals?: OperationalApproval[];
  resources?: EnterpriseResource[];
  savedScenarios?: SimulatorScenario[];
  reviewedAttentionIds?: string[];
  selectedOrganisation?: OrganisationName | 'All Organisations';
}

const loadPersistedWorkspaceState = (): PersistedWorkspaceState => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STATE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedWorkspaceState;
  } catch {
    return {};
  }
};

export default function App() {
  const initialWorkspace = useMemo(() => loadPersistedWorkspaceState(), []);
  const [ordyneSettings, setOrdyneSettings] = useState<OrdyneSettingsState>(() =>
    loadPersistedOrdyneSettings()
  );
  const [activeSection, setActiveSection] = useState<NavSectionId>(
    () => loadPersistedOrdyneSettings().preferences.defaultLandingPage
  );
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);
  const [policies, setPolicies] = useState(INITIAL_POLICIES);
  const [runs, setRuns] = useState<LiveRun[]>(INITIAL_RUNS);
  const [connectors, setConnectors] = useState(INITIAL_CONNECTORS);
  const [approvals, setApprovals] = useState(INITIAL_APPROVALS);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [selectedRun, setSelectedRun] = useState<LiveRun | null>(null);
  const [isDemoRunning] = useState(false);
  const [demoTick, setDemoTick] = useState(0);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const [projects, setProjects] = useState<ConstructionProject[]>(() =>
    Array.isArray(initialWorkspace.projects) && initialWorkspace.projects.length > 0
      ? initialWorkspace.projects
      : INITIAL_OPERATIONS_PROJECTS
  );
  const [operationalApprovals, setOperationalApprovals] = useState<OperationalApproval[]>(() =>
    Array.isArray(initialWorkspace.operationalApprovals) &&
    initialWorkspace.operationalApprovals.length > 0
      ? initialWorkspace.operationalApprovals
      : INITIAL_OPERATIONAL_APPROVALS
  );
  const [resources, setResources] = useState<EnterpriseResource[]>(() =>
    Array.isArray(initialWorkspace.resources) && initialWorkspace.resources.length > 0
      ? initialWorkspace.resources
      : INITIAL_ENTERPRISE_RESOURCES
  );
  const [selectedOrganisation, setSelectedOrganisation] = useState<
    OrganisationName | 'All Organisations'
  >(() => initialWorkspace.selectedOrganisation ?? 'Stratos Operations');
  const [focusedRippleTaskId, setFocusedRippleTaskId] = useState<string | null>(null);
  const [focusedRippleApprovalId, setFocusedRippleApprovalId] = useState<string | null>(null);
  const [rippleOrigin, setRippleOrigin] = useState<'nav' | 'tasks' | 'approvals' | 'resources'>('nav');
  const [simulatorDisruptionId, setSimulatorDisruptionId] = useState<string | null>(null);
  const [rippleDisruptionId, setRippleDisruptionId] = useState<string | null>(null);
  const [savedScenarios, setSavedScenarios] = useState<SimulatorScenario[]>(() =>
    Array.isArray(initialWorkspace.savedScenarios)
      ? initialWorkspace.savedScenarios
      : INITIAL_SAVED_SCENARIOS
  );
  const [reviewedAttentionIds, setReviewedAttentionIds] = useState<string[]>(() =>
    Array.isArray(initialWorkspace.reviewedAttentionIds)
      ? initialWorkspace.reviewedAttentionIds
      : []
  );
  const [pendingIntelligencePrompt, setPendingIntelligencePrompt] =
    useState<IntelligencePromptRequest | null>(null);
  const [focusedProjectRequest, setFocusedProjectRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [focusedTaskRequest, setFocusedTaskRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [focusedApprovalRequest, setFocusedApprovalRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [focusedResourceRequest, setFocusedResourceRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedWorkspaceState = {
        projects,
        operationalApprovals,
        resources,
        savedScenarios,
        reviewedAttentionIds,
        selectedOrganisation,
      };
      window.localStorage.setItem(
        WORKSPACE_STATE_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [
    projects,
    operationalApprovals,
    resources,
    savedScenarios,
    reviewedAttentionIds,
    selectedOrganisation,
  ]);

  const primaryUserName = useMemo(() => {
    const activeUser = ordyneSettings.users.find((u) => u.status === 'Active');
    return activeUser?.name?.trim() || CURRENT_USER_NAME;
  }, [ordyneSettings.users]);

  const primaryFirstName = useMemo(
    () => primaryUserName.split(/\s+/)[0] || 'Zeus',
    [primaryUserName]
  );

  const [timeGreeting, setTimeGreeting] = useState<string>(() =>
    getTimeBasedGreeting()
  );

  useEffect(() => {
    const syncGreeting = () => setTimeGreeting(getTimeBasedGreeting());
    syncGreeting();
    const timer = window.setInterval(syncGreeting, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const isDarkTheme = ordyneSettings.preferences.theme === 'ordyne-dark';
  const lastLightThemeRef = useRef<Exclude<UiThemeMode, 'ordyne-dark'>>(
    ordyneSettings.preferences.theme === 'ordyne-dark'
      ? 'ordyne-silk'
      : ordyneSettings.preferences.theme
  );

  useEffect(() => {
    if (ordyneSettings.preferences.theme !== 'ordyne-dark') {
      lastLightThemeRef.current = ordyneSettings.preferences.theme;
    }
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkTheme);
    root.style.colorScheme = isDarkTheme ? 'dark' : 'light';
  }, [isDarkTheme, ordyneSettings.preferences.theme]);

  const handleToggleDarkTheme = () => {
    const nextTheme: UiThemeMode = isDarkTheme
      ? lastLightThemeRef.current
      : 'ordyne-dark';
    setOrdyneSettings((prev) => {
      const updated: OrdyneSettingsState = {
        ...prev,
        preferences: {
          ...prev.preferences,
          theme: nextTheme,
        },
      };
      persistOrdyneSettings(updated);
      return updated;
    });
  };

  const syncedTeamDirectory = useMemo(() => {
    const settingsActiveNames = ordyneSettings.users
      .filter((u) => u.status === 'Active')
      .map((u) => u.name.trim())
      .filter(Boolean);
    return Array.from(new Set([...settingsActiveNames, ...SITE_TEAM_DIRECTORY]));
  }, [ordyneSettings.users]);

  const handleAskOrdyneFromOverview = (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    setPendingIntelligencePrompt({
      id: `ask-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      prompt: trimmed,
    });
    setActiveSection('intelligence');
  };

  // Sync display date, time & currency preferences globally across Ordyne
  setActiveDisplayPreferences(
    ordyneSettings.preferences.dateFormat,
    ordyneSettings.preferences.timeFormat
  );
  setActiveDisplayCurrency(ordyneSettings.organisation.currency);

  const t = TRANSLATIONS.English;

  // Derived operational indicators keeping Overview, Operations, Tasks, Approvals, Resources, Ripple & Settings synchronized
  const overviewIndicators = useMemo(
    () =>
      computeOverviewIndicators(
        projects,
        selectedOrganisation,
        operationalApprovals,
        resources,
        ordyneSettings.operationalRules
      ),
    [
      projects,
      selectedOrganisation,
      operationalApprovals,
      resources,
      ordyneSettings.operationalRules,
    ]
  );

  // Live Ripple disruptions for Global Search (all) & Overview Ordyne Intelligence (org-scoped)
  const allDisruptions = useMemo(
    () =>
      getRippleDisruptionEvents(
        projects,
        operationalApprovals,
        resources,
        'All Organisations'
      ),
    [projects, operationalApprovals, resources]
  );

  const scopedDisruptions = useMemo(
    () =>
      getRippleDisruptionEvents(
        projects,
        operationalApprovals,
        resources,
        selectedOrganisation
      ),
    [projects, operationalApprovals, resources, selectedOrganisation]
  );

  const scopedOverviewProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.status !== 'Completed' &&
          (selectedOrganisation === 'All Organisations' ||
            p.organisation === selectedOrganisation)
      ),
    [projects, selectedOrganisation]
  );

  const liveAttentionItems = useMemo<LiveAttentionItem[]>(() => {
    const items: LiveAttentionItem[] = [];
    const scopedProjectIds = new Set(scopedOverviewProjects.map((p) => p.id));

    // 1. Pending approvals awaiting sign-off
    const pendingApprovals = operationalApprovals.filter(
      (a) =>
        (a.status === 'Pending' || a.status === 'Changes Requested') &&
        (selectedOrganisation === 'All Organisations' ||
          scopedProjectIds.has(a.projectId))
    );
    if (pendingApprovals.length > 0) {
      const top = pendingApprovals[0];
      items.push({
        id: 'attn-approvals',
        label: `Review ${pendingApprovals.length} pending approval${
          pendingApprovals.length > 1 ? 's' : ''
        }`,
        description: `${top.code} · ${top.title}`,
        targetSection: 'approvals',
      });
    }

    // 2. Resource allocation conflicts
    const enrichedRes = getAllEnrichedResources(
      resources,
      projects,
      selectedOrganisation
    );
    const resSummary = computeResourceSummary(enrichedRes);
    if (resSummary.conflictCount > 0) {
      items.push({
        id: 'attn-resources',
        label: `Resolve ${resSummary.conflictCount} resource conflict${
          resSummary.conflictCount > 1 ? 's' : ''
        }`,
        description: 'Overlapping plant or crew schedules detected',
        targetSection: 'resources',
      });
    }

    // 3. Blocked or overdue site tasks
    const blockedTasks = scopedOverviewProjects.flatMap((p) =>
      p.tasks
        .filter((task) => task.group === 'Blocked')
        .map((task) => ({ task, project: p }))
    );
    if (blockedTasks.length > 0) {
      const first = blockedTasks[0];
      items.push({
        id: 'attn-blocked-tasks',
        label: `Unblock ${blockedTasks.length} delayed site task${
          blockedTasks.length > 1 ? 's' : ''
        }`,
        description: `${first.project.name} · ${first.task.title}`,
        targetSection: 'tasks',
      });
    }

    // 4. Highest-impact live disruption to simulate
    const topDisruption = scopedDisruptions[0];
    if (topDisruption) {
      items.push({
        id: `attn-disruption-${topDisruption.id}`,
        label: `Model ${topDisruption.projectName} recovery in Foresight`,
        description: `${topDisruption.title} (+${topDisruption.liveDelayDays}d impact)`,
        targetSection: 'simulator',
        targetDisruptionId: topDisruption.id,
      });
    }

    return items.slice(0, 4);
  }, [
    scopedOverviewProjects,
    operationalApprovals,
    resources,
    projects,
    selectedOrganisation,
    scopedDisruptions,
  ]);

  // Rich ephemeral toast feedback with optional Undo action & tone
  const showToast = (
    message: string,
    options?: { tone?: ToastTone; undoLabel?: string; onUndo?: () => void }
  ) => {
    setToast({
      id: Date.now() + Math.random(),
      message,
      tone: options?.tone ?? 'success',
      undoLabel: options?.undoLabel,
      onUndo: options?.onUndo,
    });
  };

  // Smoothly reset viewport scroll position when switching primary workspace sections
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeSection]);

  // Global Cmd/Ctrl + K shortcut for Ordyne Command Search
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setActiveModal((prev) => (prev === 'search' ? null : 'search'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Interactive Launch Demo live stream simulation
  useEffect(() => {
    if (!isDemoRunning) return;
    const interval = window.setInterval(() => {
      setDemoTick((prev) => {
        const next = prev + 1;
        const template = DEMO_AGENT_POOL[next % DEMO_AGENT_POOL.length];
        const newRun: LiveRun = {
          id: `demo-${Date.now()}`,
          name: template.name,
          time: 'Just now',
          latency: template.latency,
          latencyMs: template.latencyMs,
          status: next % 4 === 0 ? 'Closed' : 'Live',
          tokens: template.tokens,
          cost: template.cost,
          model: template.model,
          policyChecks: ['DAT-001 Passed', 'APR-002 Passed'],
          traceId: `tr_${Math.random().toString(16).slice(2, 10)}`,
        };
        setRuns((prevRuns) => [newRun, ...prevRuns.slice(0, 19)]);
        return next;
      });
    }, 2800);

    return () => window.clearInterval(interval);
  }, [isDemoRunning]);

  const handleSelectNavSection = (section: NavSectionId) => {
    if (section === 'ripple') {
      setRippleOrigin('nav');
    }
    setActiveSection(section);
  };

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const handleToggleReviewedAttention = (id: string) => {
    setReviewedAttentionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNavigateAttentionItem = (item: LiveAttentionItem) => {
    if (item.targetSection === 'simulator' && item.targetDisruptionId) {
      setSimulatorDisruptionId(item.targetDisruptionId);
      setRippleDisruptionId(item.targetDisruptionId);
      setActiveSection('simulator');
      return;
    }
    handleSelectNavSection(item.targetSection);
  };

  const handleJumpToSearchResult = (target: GlobalSearchTarget) => {
    const nonce = Date.now();
    if (target.kind === 'project') {
      if (
        selectedOrganisation !== 'All Organisations' &&
        selectedOrganisation !== target.organisation
      ) {
        setSelectedOrganisation(target.organisation);
      }
      setFocusedProjectRequest({ id: target.id, nonce });
      setActiveSection('operations');
      showToast(`Opened ${target.id} workspace`);
      return;
    }
    if (target.kind === 'task') {
      const parentProject = projects.find((p) => p.id === target.projectId);
      if (
        parentProject &&
        selectedOrganisation !== 'All Organisations' &&
        selectedOrganisation !== parentProject.organisation
      ) {
        setSelectedOrganisation(parentProject.organisation);
      }
      setFocusedTaskRequest({ id: target.id, nonce });
      setActiveSection('tasks');
      showToast('Opened task details');
      return;
    }
    if (target.kind === 'approval') {
      const matchApproval = operationalApprovals.find((a) => a.id === target.id);
      const parentProject = matchApproval
        ? projects.find((p) => p.id === matchApproval.projectId)
        : null;
      if (
        parentProject &&
        selectedOrganisation !== 'All Organisations' &&
        selectedOrganisation !== parentProject.organisation
      ) {
        setSelectedOrganisation(parentProject.organisation);
      }
      setFocusedApprovalRequest({ id: target.id, nonce });
      setActiveSection('approvals');
      showToast(`Opened approval ${target.id}`);
      return;
    }
    if (target.kind === 'resource') {
      const matchResource = resources.find((r) => r.id === target.id);
      if (
        matchResource &&
        selectedOrganisation !== 'All Organisations' &&
        selectedOrganisation !== matchResource.organisation
      ) {
        setSelectedOrganisation(matchResource.organisation);
      }
      setFocusedResourceRequest({ id: target.id, nonce });
      setActiveSection('resources');
      showToast('Opened resource details');
      return;
    }
    if (target.kind === 'disruption') {
      setRippleDisruptionId(target.id);
      setFocusedRippleTaskId(null);
      setFocusedRippleApprovalId(null);
      setRippleOrigin('nav');
      setActiveSection('ripple');
      return;
    }
    if (target.kind === 'scenario') {
      setSimulatorDisruptionId(target.disruptionId);
      setRippleDisruptionId(target.disruptionId);
      setActiveSection('simulator');
      showToast('Loaded scenario context in Foresight');
    }
  };

  const handleTogglePolicy = (id: string) => {
    setPolicies((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: p.status === 'Active' ? 'Draft' : 'Active' } : p
      )
    );
  };

  const handleActivateAllPolicies = () => {
    setPolicies((prev) => prev.map((p) => ({ ...p, status: 'Active' })));
    showToast('All compliance policies activated (100% coverage)');
  };

  const handleResetPolicies = () => {
    setPolicies(INITIAL_POLICIES);
    showToast('Compliance policies reset to baseline (94%)');
  };

  const handleDeployAgent = (name: string, model: string) => {
    const newRun: LiveRun = {
      id: `run-${Date.now()}`,
      name,
      time: 'Just now',
      latency: '1.4s',
      latencyMs: 1400,
      status: 'Live',
      tokens: '6.8K',
      cost: '$0.14',
      model,
      policyChecks: ['DAT-001 Passed', 'APR-002 Passed'],
      traceId: `tr_${Math.random().toString(16).slice(2, 10)}`,
    };
    setRuns((prev) => [newRun, ...prev]);
    setChecklist((prev) =>
      prev.map((item) => (item.id === 'agent' ? { ...item, completed: true } : item))
    );
    showToast(`${name} deployed to Live Runs Stream`);
  };

  const handleToggleConnector = (id: string) => {
    setConnectors((prev) => {
      const updated = prev.map((c) =>
        c.id === id
          ? { ...c, connected: !c.connected, lastSync: !c.connected ? 'Just now' : 'Disconnected' }
          : c
      );
      const connectedCount = updated.filter((c) => c.connected).length;
      if (connectedCount >= 3) {
        setChecklist((list) =>
          list.map((item) => (item.id === 'connectors' ? { ...item, completed: true } : item))
        );
      }
      return updated;
    });
  };

  const handleResolveApproval = (id: string, decision: 'Approved' | 'Rejected') => {
    setApprovals((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: decision } : item))
    );
    setChecklist((list) =>
      list.map((item) => (item.id === 'approvals' ? { ...item, completed: true } : item))
    );
    showToast(`Approval request ${decision.toLowerCase()}`);
  };

  const handleOpenRunDetail = (run: LiveRun) => {
    setSelectedRun(run);
    setActiveModal('run-detail');
  };

  const handleCreateProject = (input: {
    name: string;
    organisation: OrganisationName;
    sector: ConstructionProject['sector'];
    location: string;
    manager: string;
    budgetAllocatedCr: number;
    startDate: string;
    expectedCompletion: string;
    status: ProjectStatus;
  }) => {
    const prefix = input.organisation === 'Stratos Operations' ? 'APX' : 'VNG';
    const maxExistingNum = projects.reduce((max, proj) => {
      const m = proj.id.match(new RegExp(`^${prefix}-(\\d+)$`));
      return m ? Math.max(max, Number(m[1])) : max;
    }, prefix === 'APX' ? 239 : 309);
    const nextNum = maxExistingNum + 1;
    const id = `${prefix}-${nextNum}`;
    const initials = input.manager
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const startYearMatch = input.startDate.match(/\d{4}/);
    const endYearMatch = input.expectedCompletion.match(/\d{4}/);

    const newProject: ConstructionProject = {
      id,
      name: input.name,
      organisation: input.organisation,
      sector: input.sector,
      location: input.location,
      manager: input.manager,
      managerInitials: initials,
      progressPct: 8,
      status: input.status,
      budgetAllocatedCr: input.budgetAllocatedCr,
      budgetSpentCr: Number((input.budgetAllocatedCr * 0.08).toFixed(1)),
      startDate: input.startDate,
      startYear: startYearMatch ? Number(startYearMatch[0]) : 2026,
      expectedCompletion: input.expectedCompletion,
      completionYear: endYearMatch ? Number(endYearMatch[0]) : 2027,
      nextMilestone: 'Rollout kickoff & baseline operating plan',
      nextMilestoneDue: '14d',
      updatedAgo: 'Just now',
      teamMembers: [
        { initials, name: input.manager, tone: 'bg-[#0F766E] text-white' },
        { initials: 'LC', name: 'Lucas Carter', tone: 'bg-[#E8663A] text-white' },
        { initials: 'SA', name: 'Sofia Alvarez', tone: 'bg-[#3B6D8C] text-white' },
      ],
      milestones: [
        {
          id: `${id}-m1`,
          title: 'Rollout kickoff & baseline operating plan',
          phase: 'Phase 1 · Launch Prep',
          targetDate: input.startDate,
          status: 'Active',
          owner: input.manager,
        },
        {
          id: `${id}-m2`,
          title: 'Core systems deployment & readiness check',
          phase: 'Phase 2 · Execution',
          targetDate: input.expectedCompletion,
          status: 'Upcoming',
          owner: 'Lucas Carter',
        },
      ],
      tasks: [
        {
          id: `${id}-t1`,
          code: `${id}-01`,
          title: 'Share operating rollout plan & team kickoff schedule',
          description:
            'Send final approved rollout plan to the operations lead and confirm the team kickoff schedule.',
          group: 'In Progress',
          priority: 'High',
          assignee: input.manager,
          assigneeInitials: initials,
          startDate: TODAY_ISO,
          dueDate: '2026-12-11',
          dueLabel: computeDueLabel('2026-12-11', 'In Progress'),
          progressPct: 30,
          dependsOnIds: [],
          activityLog: [
            {
              id: `${id}-t1-log1`,
              timestamp: 'Just now',
              actor: input.manager,
              message: 'Created initial initiative kickoff task',
            },
          ],
        },
      ],
      resources: [
        {
          id: `${id}-r1`,
          name: 'Rollout & Implementation Team (16 specialists)',
          category: 'Workforce',
          allocation: '16 / 20 assigned',
          utilisationPct: 72,
          lead: input.manager,
          status: 'Active',
        },
      ],
      documents: [
        {
          id: `${id}-d1`,
          code: `BUD-${nextNum}-01`,
          title: `${input.name} — Baseline Budget & Cost Plan`,
          category: 'BOQ',
          revision: 'Rev 1',
          updatedAt: 'Just now',
          size: '1.4 MB',
          status: 'Under Review',
        },
      ],
      risks: [
        {
          id: `${id}-rk1`,
          code: `RSK-${nextNum}-01`,
          title: 'Vendor onboarding & compliance clearance timing',
          category: 'Schedule',
          severity: 'Medium',
          impact: 'Could delay core rollout start by 4 days',
          mitigation: 'Compliance packet and vendor SLA submitted ahead of schedule.',
          owner: input.manager,
          status: 'Mitigating',
        },
      ],
      activity: [
        {
          id: `${id}-ac1`,
          timestamp: 'Just now',
          actor: input.manager,
          action: 'Created operational initiative record',
          target: input.name,
          status: 'Completed',
        },
      ],
    };

    setProjects((prev) => [newProject, ...prev]);
    if (
      selectedOrganisation !== 'All Organisations' &&
      selectedOrganisation !== input.organisation
    ) {
      setSelectedOrganisation(input.organisation);
    }
    showToast(`${input.name} added to Operations`);
  };

  const handleToggleProjectTask = (projectId: string, taskId: string) => {
    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== projectId) return project;
        const updatedTasks = project.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const nextGroup: ProjectTask['group'] =
            task.group === 'Done' ? 'In Progress' : 'Done';
          const nextProgress =
            nextGroup === 'Done' ? 100 : Math.min(85, Math.max(40, task.progressPct));
          return {
            ...task,
            group: nextGroup,
            progressPct: nextProgress,
            blockerReason: nextGroup === 'Done' ? undefined : task.blockerReason,
            dueLabel: computeDueLabel(task.dueDate, nextGroup),
            overdue: isTaskOverdue({ dueDate: task.dueDate, group: nextGroup }),
            activityLog: [
              {
                id: `${task.id}-log-${Date.now()}`,
                timestamp: 'Just now',
                actor: primaryUserName,
                message:
                  nextGroup === 'Done'
                    ? 'Marked task Completed'
                    : 'Reopened task to In Progress',
              },
              ...task.activityLog,
            ],
          };
        });
        return recalculateProjectFromTasks({
          ...project,
          tasks: updatedTasks,
          updatedAgo: 'Just now',
        });
      })
    );
  };

  const handleAddProjectTask = (
    projectId: string,
    title: string,
    priority: ProjectTask['priority'],
    assignee: string
  ) => {
    const initials = getInitials(assignee);
    const defaultDue = '2026-12-13';

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== projectId) return project;
        const nextNum = 30 + project.tasks.length;
        const newTask: ProjectTask = {
          id: `${project.id}-t-${Date.now()}`,
          code: `${project.id}-${nextNum}`,
          title,
          description: `Execution work item created in ${project.name} operations workspace.`,
          group: 'To Do',
          priority,
          assignee,
          assigneeInitials: initials,
          startDate: TODAY_ISO,
          dueDate: defaultDue,
          dueLabel: computeDueLabel(defaultDue, 'To Do'),
          overdue: isTaskOverdue({ dueDate: defaultDue, group: 'To Do' }),
          progressPct: 0,
          dependsOnIds: [],
          activityLog: [
            {
              id: `${project.id}-tlog-${Date.now()}`,
              timestamp: 'Just now',
              actor: primaryUserName,
              message: `Created task and assigned to ${assignee}`,
            },
          ],
        };
        return recalculateProjectFromTasks({
          ...project,
          tasks: [newTask, ...project.tasks],
          updatedAgo: 'Just now',
          activity: [
            {
              id: `${project.id}-ac-${Date.now()}`,
              timestamp: 'Just now',
              actor: assignee,
              action: 'Added site work item',
              target: title,
              status: 'Ongoing',
            },
            ...project.activity,
          ],
        });
      })
    );
    showToast('Task added to project workspace');
  };

  const handleCreateCentralTask = (input: {
    projectId: string;
    title: string;
    description: string;
    assignee: string;
    priority: ProjectTask['priority'];
    startDate: string;
    dueDate: string;
    dependsOnIds: string[];
  }) => {
    const initials = getInitials(input.assignee);

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== input.projectId) return project;
        const nextNum = 10 + project.tasks.length + 1;
        const newTask: ProjectTask = {
          id: `${project.id}-t-${Date.now()}`,
          code: `${project.id}-${String(nextNum).padStart(2, '0')}`,
          title: input.title,
          description: input.description,
          group: 'To Do',
          priority: input.priority,
          assignee: input.assignee,
          assigneeInitials: initials,
          startDate: input.startDate,
          dueDate: input.dueDate,
          dueLabel: computeDueLabel(input.dueDate, 'To Do'),
          overdue: isTaskOverdue({ dueDate: input.dueDate, group: 'To Do' }),
          progressPct: 0,
          dependsOnIds: input.dependsOnIds,
          activityLog: [
            {
              id: `${project.id}-log-${Date.now()}`,
              timestamp: 'Just now',
              actor: primaryUserName,
              message: `Created task assigned to ${input.assignee}`,
            },
          ],
        };

        return recalculateProjectFromTasks({
          ...project,
          tasks: [newTask, ...project.tasks],
          updatedAgo: 'Just now',
          activity: [
            {
              id: `${project.id}-ac-${Date.now()}`,
              timestamp: 'Just now',
              actor: primaryUserName,
              action: 'Created operational task',
              target: input.title,
              status: 'Ongoing',
            },
            ...project.activity,
          ],
        });
      })
    );

    showToast(`Task "${input.title}" created`);
  };

  const handleUpdateCentralTask = (
    projectId: string,
    taskId: string,
    updates: Partial<ProjectTask>,
    activityNote?: string
  ) => {
    const prevProjectSnapshot = projects.find((p) => p.id === projectId);

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== projectId) return project;
        let touchedTitle = '';

        const updatedTasks = project.tasks.map((task) => {
          if (task.id !== taskId) return task;
          touchedTitle = updates.title ?? task.title;
          const nextGroup = updates.group ?? task.group;
          const nextDueDate = updates.dueDate ?? task.dueDate;
          const nextAssignee = updates.assignee ?? task.assignee;
          const nextBlockerReason =
            nextGroup === 'Blocked'
              ? updates.blockerReason ?? task.blockerReason
              : undefined;

          const nextTask: ProjectTask = {
            ...task,
            ...updates,
            group: nextGroup,
            dueDate: nextDueDate,
            assignee: nextAssignee,
            assigneeInitials: getInitials(nextAssignee),
            blockerReason: nextBlockerReason,
            dueLabel: computeDueLabel(nextDueDate, nextGroup),
            overdue: isTaskOverdue({ dueDate: nextDueDate, group: nextGroup }),
            activityLog: activityNote
              ? [
                  {
                    id: `${task.id}-log-${Date.now()}`,
                    timestamp: 'Just now',
                    actor: primaryUserName,
                    message: activityNote,
                  },
                  ...task.activityLog,
                ]
              : task.activityLog,
          };

          return nextTask;
        });

        const nextActivity = activityNote
          ? [
              {
                id: `${project.id}-ac-${Date.now()}`,
                timestamp: 'Just now',
                actor: primaryUserName,
                action: activityNote,
                target: touchedTitle,
                status:
                  updates.group === 'Blocked'
                    ? ('Delayed' as const)
                    : updates.group === 'Done'
                    ? ('Completed' as const)
                    : ('Ongoing' as const),
              },
              ...project.activity,
            ]
          : project.activity;

        return recalculateProjectFromTasks({
          ...project,
          tasks: updatedTasks,
          activity: nextActivity,
          updatedAgo: 'Just now',
        });
      })
    );

    if (activityNote) {
      showToast(activityNote, {
        tone: updates.group === 'Blocked' ? 'warning' : 'success',
        onUndo: prevProjectSnapshot
          ? () => {
              setProjects((prev) =>
                prev.map((p) => (p.id === projectId ? prevProjectSnapshot : p))
              );
              showToast('Task change reverted', { tone: 'info' });
            }
          : undefined,
      });
    }
  };

  const handleCreateOperationalApproval = (input: CreateApprovalInput) => {
    const maxApprovalNum = operationalApprovals.reduce((max, item) => {
      const m = item.code.match(/^APR-(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 400);
    const nextNumber = maxApprovalNum + 1;
    const code = `APR-${nextNumber}`;
    const targetProject = projects.find((p) => p.id === input.projectId);
    const linkedTask = targetProject?.tasks.find((task) => task.id === input.linkedTaskId);

    const newApproval: OperationalApproval = {
      id: code,
      code,
      title: input.title,
      category: input.category,
      projectId: input.projectId,
      requestedBy: input.requestedBy,
      amountInr: input.amountInr,
      submittedDate: TODAY_ISO,
      dueDate: input.dueDate,
      status: 'Pending',
      description: input.description,
      justification: input.justification,
      linkedTaskId: input.linkedTaskId,
      linkedMilestoneTitle: targetProject?.nextMilestone,
      waitingActivity:
        input.category === 'Purchase Requests'
          ? `Order release for "${input.title}" is waiting for budget approval.`
          : input.category === 'Resource Requests'
          ? `Crew / equipment booking for "${input.title}" is waiting for manager sign-off.`
          : input.category === 'Budget Variations'
          ? `Budget update for "${input.title}" is paused until cost approval clears.`
          : `Safety and quality check for "${input.title}" is waiting for sign-off.`,
      potentialDelayImpact: linkedTask
        ? `If approval is delayed past ${input.dueDate}, "${linkedTask.title}" and linked project milestones may slip.`
        : `Further delay past ${input.dueDate} could slow down scheduled work on ${targetProject?.name ?? input.projectId}.`,
      supplierOrResource: buildDefaultSupplierMeta(input.category, code),
      documents: input.attachmentNames.map((fileName, idx) => ({
        id: `${code}-doc-${idx + 1}`,
        code: `DOC-${nextNumber}-0${idx + 1}`,
        name: fileName,
        docType:
          input.category === 'Purchase Requests'
            ? 'Vendor Quote'
            : input.category === 'Budget Variations'
            ? 'Budget Change'
            : input.category === 'Resource Requests'
            ? 'Resource Plan'
            : 'Inspection Report',
        revision: 'Rev 1',
        size: '1.4 MB',
        uploadedAt: '08 Dec 2026',
        summary: `Supporting submittal attached with ${code} by ${input.requestedBy}.`,
        highlights: [
          ...(input.amountInr
            ? [{ label: 'Submitted Value', value: formatInrAmount(input.amountInr) }]
            : []),
          { label: 'Category', value: input.category },
          { label: 'Project', value: targetProject?.name ?? input.projectId },
        ],
      })),
      workflowSteps: [
        {
          id: `${code}-s1`,
          role: 'Requester',
          approver: input.requestedBy,
          status: 'Approved',
          timestamp: 'Just now',
          note: 'Request submitted with supporting package.',
        },
        {
          id: `${code}-s2`,
          role: 'Operations Director',
          approver: primaryUserName,
          status: 'Pending',
          note: 'Awaiting review decision.',
        },
      ],
      history: [
        {
          id: `${code}-h1`,
          timestamp: 'Just now',
          actor: input.requestedBy,
          action: `Submitted ${input.category.toLowerCase()} request${
            input.amountInr ? ` (${formatInrAmount(input.amountInr)})` : ''
          }`,
        },
      ],
    };

    setOperationalApprovals((prev) => [newApproval, ...prev]);

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== input.projectId) return project;
        return {
          ...project,
          activity: [
            {
              id: `${project.id}-apnew-${Date.now()}`,
              timestamp: 'Just now',
              actor: input.requestedBy,
              action: `Created approval request ${code}`,
              target: input.title,
              status: 'Ongoing',
            },
            ...project.activity,
          ],
          updatedAgo: 'Just now',
        };
      })
    );

    showToast(`${code} submitted for approval`);
  };

  const handleOperationalApprovalDecision = (
    approvalId: string,
    decision: 'Approved' | 'Rejected' | 'Changes Requested',
    comment: string
  ) => {
    const targetApproval = operationalApprovals.find((a) => a.id === approvalId);
    if (!targetApproval) return;

    const prevApprovalsSnapshot = operationalApprovals;
    const prevProjectsSnapshot = projects;

    const nextApprovals = operationalApprovals.map((record) =>
      record.id === approvalId
        ? applyApprovalDecisionToRecord(record, decision, comment, primaryUserName)
        : record
    );
    setOperationalApprovals(nextApprovals);

    setProjects((prev) =>
      prev.map((project) =>
        applyApprovalDecisionToProject(
          project,
          targetApproval,
          decision,
          comment,
          primaryUserName
        )
      )
    );

    // Keep Overview's Priority Attention purchase approval checklist synchronized
    const remainingPendingPurchases = nextApprovals.filter(
      (a) =>
        a.category === 'Purchase Requests' &&
        (a.status === 'Pending' || a.status === 'Changes Requested')
    ).length;
    setChecklist((list) =>
      list.map((item) =>
        item.id === 'approvals'
          ? { ...item, completed: remainingPendingPurchases === 0 }
          : item
      )
    );

    const undoDecision = () => {
      setOperationalApprovals(prevApprovalsSnapshot);
      setProjects(prevProjectsSnapshot);
      showToast(`Reverted decision on ${targetApproval.code}`, { tone: 'info' });
    };

    if (decision === 'Approved') {
      showToast(
        targetApproval.category === 'Purchase Requests'
          ? `${targetApproval.code} approved · Awaiting supplier confirmation`
          : `${targetApproval.code} approved · Operational intelligence updated`,
        { tone: 'success', onUndo: undoDecision }
      );
    } else if (decision === 'Rejected') {
      showToast(`${targetApproval.code} rejected · Linked tasks updated`, {
        tone: 'warning',
        onUndo: undoDecision,
      });
    } else {
      showToast(`Changes requested on ${targetApproval.code}`, {
        tone: 'info',
        onUndo: undoDecision,
      });
    }
  };

  const handleInspectRippleFromTasks = (taskId: string) => {
    setFocusedRippleTaskId(taskId);
    setFocusedRippleApprovalId(null);
    setRippleOrigin('tasks');
    setActiveSection('ripple');
  };

  const handleInspectRippleFromApprovals = (taskId: string, approvalId: string) => {
    setFocusedRippleTaskId(taskId);
    setFocusedRippleApprovalId(approvalId);
    setRippleOrigin('approvals');
    setActiveSection('ripple');
  };

  const syncResourceConflictChecklist = (nextResources: EnterpriseResource[]) => {
    const summary = computeResourceSummary(
      getAllEnrichedResources(nextResources, projects, selectedOrganisation)
    );
    setChecklist((list) =>
      list.map((item) =>
        item.id === 'resource-conflict'
          ? { ...item, completed: summary.conflictCount === 0 }
          : item
      )
    );
  };

  const handleAssignResource = (input: AssignResourceInput) => {
    const targetResource = resources.find((r) => r.id === input.resourceId);
    const targetProject = projects.find((p) => p.id === input.projectId);
    if (!targetResource || !targetProject) return;

    const newAllocation: ResourceAllocation = {
      id: `${input.resourceId}-asg-${Date.now()}`,
      projectId: input.projectId,
      startDate: input.startDate,
      endDate: input.endDate,
      allocationPct: input.allocationPct,
      roleOrScope: input.roleOrScope,
      linkedTaskId: input.linkedTaskId,
    };

    const nextResources = resources.map((res) =>
      res.id === input.resourceId
        ? {
            ...res,
            assignments: [...res.assignments, newAllocation].sort((a, b) =>
              a.startDate.localeCompare(b.startDate)
            ),
          }
        : res
    );
    setResources(nextResources);
    syncResourceConflictChecklist(nextResources);

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== input.projectId) return project;
        return {
          ...project,
          activity: [
            {
              id: `${project.id}-res-${Date.now()}`,
              timestamp: 'Just now',
              actor: primaryUserName,
              action: `Assigned ${targetResource.name} (${input.allocationPct}%)`,
              target: input.roleOrScope,
              status: 'Ongoing',
            },
            ...project.activity,
          ],
          updatedAgo: 'Just now',
        };
      })
    );

    showToast(`${targetResource.name} assigned to ${targetProject.name}`);
  };

  const handleUpdateResourceAssignment = (
    resourceId: string,
    assignmentId: string,
    updates: Partial<ResourceAllocation>
  ) => {
    const targetResource = resources.find((r) => r.id === resourceId);
    if (!targetResource) return;

    const nextResources = resources.map((res) => {
      if (res.id !== resourceId) return res;
      return {
        ...res,
        assignments: res.assignments
          .map((asg) => (asg.id === assignmentId ? { ...asg, ...updates } : asg))
          .sort((a, b) => a.startDate.localeCompare(b.startDate)),
      };
    });
    setResources(nextResources);
    syncResourceConflictChecklist(nextResources);

    const updatedProjectId =
      updates.projectId ??
      targetResource.assignments.find((a) => a.id === assignmentId)?.projectId;
    if (updatedProjectId) {
      setProjects((prev) =>
        prev.map((project) => {
          if (project.id !== updatedProjectId) return project;
          return {
            ...project,
            activity: [
              {
                id: `${project.id}-resupd-${Date.now()}`,
                timestamp: 'Just now',
                actor: primaryUserName,
                action: `Updated allocation schedule for ${targetResource.name}`,
                target: updates.roleOrScope ?? project.name,
                status: 'Ongoing',
              },
              ...project.activity,
            ],
            updatedAgo: 'Just now',
          };
        })
      );
    }

    showToast(`Updated schedule for ${targetResource.name}`);
  };

  const handleRemoveResourceAssignment = (resourceId: string, assignmentId: string) => {
    const targetResource = resources.find((r) => r.id === resourceId);
    const removedAsg = targetResource?.assignments.find((a) => a.id === assignmentId);
    if (!targetResource) return;

    const prevResourcesSnapshot = resources;
    const prevProjectsSnapshot = projects;

    const nextResources = resources.map((res) =>
      res.id === resourceId
        ? {
            ...res,
            assignments: res.assignments.filter((asg) => asg.id !== assignmentId),
          }
        : res
    );
    setResources(nextResources);
    syncResourceConflictChecklist(nextResources);

    if (removedAsg) {
      setProjects((prev) =>
        prev.map((project) => {
          if (project.id !== removedAsg.projectId) return project;
          return {
            ...project,
            activity: [
              {
                id: `${project.id}-resrm-${Date.now()}`,
                timestamp: 'Just now',
                actor: primaryUserName,
                action: `Released ${targetResource.name} from assignment`,
                target: removedAsg.roleOrScope,
                status: 'Completed',
              },
              ...project.activity,
            ],
            updatedAgo: 'Just now',
          };
        })
      );
    }

    showToast(`Removed assignment from ${targetResource.name}`, {
      tone: 'warning',
      onUndo: () => {
        setResources(prevResourcesSnapshot);
        setProjects(prevProjectsSnapshot);
        syncResourceConflictChecklist(prevResourcesSnapshot);
        showToast(`Restored schedule for ${targetResource.name}`, { tone: 'info' });
      },
    });
  };

  const handleUpdateResourceAvailability = (
    resourceId: string,
    override: ResourceAvailabilityOverride
  ) => {
    const targetResource = resources.find((r) => r.id === resourceId);
    if (!targetResource) return;

    const nextResources = resources.map((res) =>
      res.id === resourceId
        ? {
            ...res,
            availabilityOverride: override,
          }
        : res
    );
    setResources(nextResources);
    syncResourceConflictChecklist(nextResources);

    showToast(
      override === 'Auto'
        ? `${targetResource.name} set to automatic schedule status`
        : `${targetResource.name} availability set to ${override}`
    );
  };

  const handleInspectRippleFromResources = (taskId: string) => {
    setFocusedRippleTaskId(taskId);
    setFocusedRippleApprovalId(null);
    setRippleOrigin('resources');
    setActiveSection('ripple');
  };

  const handleCycleRiskStatus = (projectId: string, riskId: string) => {
    const cycle: Record<'Open' | 'Mitigating' | 'Closed', 'Open' | 'Mitigating' | 'Closed'> = {
      Open: 'Mitigating',
      Mitigating: 'Closed',
      Closed: 'Open',
    };
    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== projectId) return project;
        return {
          ...project,
          risks: project.risks.map((risk) =>
            risk.id === riskId ? { ...risk, status: cycle[risk.status] } : risk
          ),
          updatedAgo: 'Just now',
        };
      })
    );
  };

  const handleSaveSimulatorScenario = (scenario: SimulatorScenario) => {
    setSavedScenarios((prev) => {
      const exists = prev.some((s) => s.id === scenario.id);
      if (exists) {
        return prev.map((s) => (s.id === scenario.id ? scenario : s));
      }
      return [scenario, ...prev];
    });
    showToast(`Scenario "${scenario.name}" saved`);
  };

  const handleDeleteSimulatorScenario = (scenarioId: string) => {
    setSavedScenarios((prev) => prev.filter((s) => s.id !== scenarioId));
    showToast('Saved scenario deleted');
  };

  // Non-destructive governance submission: creates or updates a Pending OperationalApproval without modifying baseline projects
  const handleSubmitScenarioForApproval = (
    scenario: SimulatorScenario,
    evaluation: ScenarioEvaluationResult,
    justification: string
  ): string => {
    const category = mapInterventionToApprovalCategory(scenario.interventionType);
    const interventionLabel =
      INTERVENTION_OPTIONS.find((o) => o.id === scenario.interventionType)?.label ??
      scenario.interventionType;
    const dueIso = addDaysIso(TODAY_ISO, 2);

    const existingId = scenario.linkedApprovalId;
    const existingApproval = existingId
      ? operationalApprovals.find((a) => a.id === existingId)
      : undefined;

    const maxApprovalNum = operationalApprovals.reduce((max, item) => {
      const m = item.code.match(/^APR-(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 400);
    const code = existingApproval
      ? existingApproval.code
      : `APR-${maxApprovalNum + 1}`;

    const approvalRecord: OperationalApproval = {
      id: code,
      code,
      title: `[Foresight] ${scenario.name} — ${interventionLabel}`,
      category,
      projectId: evaluation.project.id,
      requestedBy: primaryUserName,
      amountInr:
        evaluation.proposed.additionalCostInr > 0
          ? evaluation.proposed.additionalCostInr
          : undefined,
      submittedDate: TODAY_ISO,
      dueDate: dueIso,
      status: 'Pending',
      description: `Foresight recovery intervention for "${evaluation.disruption.title}". Projected milestone completion moves from ${formatShortDate(
        evaluation.currentForecast.completionDate
      )} (current forecast) to ${formatShortDate(
        evaluation.proposed.completionDate
      )} (${evaluation.proposed.timeRecoveredVsForecastDays > 0 ? `${evaluation.proposed.timeRecoveredVsForecastDays}d projected recovery` : '0d net recovery'}).`,
      justification,
      linkedTaskId: evaluation.disruption.linkedTaskId,
      linkedMilestoneTitle: evaluation.baseline.milestoneName,
      waitingActivity: `Proposed ${interventionLabel.toLowerCase()} intervention from Foresight is pending operational sign-off before execution.`,
      potentialDelayImpact: `Without intervention, "${evaluation.baseline.milestoneName}" is forecast for ${formatShortDate(
        evaluation.currentForecast.completionDate
      )} (+${evaluation.currentForecast.scheduleDelayDays}d vs baseline).`,
      supplierOrResource: buildDefaultSupplierMeta(category, code),
      documents: [
        {
          id: `${code}-sim-brief`,
          code: `SIM-${scenario.id}`,
          name: `${scenario.name} — Foresight Impact Brief.pdf`,
          docType:
            category === 'Purchase Requests'
              ? 'Vendor Quote'
              : category === 'Budget Variations'
              ? 'Budget Change'
              : category === 'Resource Requests'
              ? 'Resource Plan'
              : 'Inspection Report',
          revision: 'Sim v1',
          size: '640 KB',
          uploadedAt: formatShortDate(TODAY_ISO),
          summary: evaluation.impact.rationale,
          highlights: [
            {
              label: 'Projected Recovery',
              value: `${evaluation.proposed.timeRecoveredVsForecastDays} working days`,
            },
            {
              label: 'Additional Expenditure',
              value:
                evaluation.proposed.additionalCostInr > 0
                  ? formatInrAmount(evaluation.proposed.additionalCostInr)
                  : formatInrAmount(0),
            },
            {
              label: 'Projected Milestone Date',
              value: formatShortDate(evaluation.proposed.completionDate),
            },
          ],
        },
      ],
      workflowSteps: [
        {
          id: `${code}-s1`,
          role: 'Scenario Planner',
          approver: primaryUserName,
          status: 'Approved',
          timestamp: 'Just now',
          note: 'Simulated and validated against Ripple dependency graph.',
        },
        {
          id: `${code}-s2`,
          role: 'Operations Director',
          approver: primaryUserName,
          status: 'Pending',
          note: 'Awaiting governance approval (baseline schedule remains unchanged).',
        },
      ],
      history: [
        {
          id: `${code}-h-${Date.now()}`,
          timestamp: 'Just now',
          actor: primaryUserName,
          action: existingApproval
            ? `Updated pending approval from Foresight (${scenario.name})`
            : `Submitted Foresight scenario "${scenario.name}" for approval`,
        },
        ...(existingApproval?.history ?? []),
      ],
    };

    setOperationalApprovals((prev) =>
      existingApproval
        ? prev.map((a) => (a.id === code ? approvalRecord : a))
        : [approvalRecord, ...prev]
    );

    showToast(
      existingApproval
        ? `${code} updated in Approvals (baseline unchanged)`
        : `${code} submitted to Approvals (baseline unchanged)`
    );
    return code;
  };

  const handleSaveOrdyneSettings = (next: OrdyneSettingsState) => {
    setOrdyneSettings(next);
    persistOrdyneSettings(next);
    setActiveDisplayPreferences(
      next.preferences.dateFormat,
      next.preferences.timeFormat
    );
    setActiveDisplayCurrency(next.organisation.currency);
    showToast('Settings saved and Ordyne Intelligence updated');
  };

  const handleRestoreDefaultSettings = () => {
    const defaults = structuredClone(DEFAULT_ORDYNE_SETTINGS);
    setOrdyneSettings(defaults);
    persistOrdyneSettings(defaults);
    setActiveDisplayPreferences(
      defaults.preferences.dateFormat,
      defaults.preferences.timeFormat
    );
    setActiveDisplayCurrency(defaults.organisation.currency);
    showToast('Default Ordyne configuration restored');
  };

  const handleNavigateFromIntelligence = (action: IntelligenceNavigationAction) => {
    if (action.type === 'ripple') {
      if (action.disruptionId) {
        setRippleDisruptionId(action.disruptionId);
      }
      setFocusedRippleTaskId(action.taskId ?? null);
      setFocusedRippleApprovalId(action.approvalId ?? null);
      setRippleOrigin('nav');
      setActiveSection('ripple');
      return;
    }

    if (action.type === 'foresight') {
      if (action.disruptionId) {
        setSimulatorDisruptionId(action.disruptionId);
        setRippleDisruptionId(action.disruptionId);
      }
      setActiveSection('simulator');
      showToast('Opened recovery scenario in Foresight');
      return;
    }

    if (action.type === 'operations') {
      if (action.projectId) {
        const targetProj = projects.find((p) => p.id === action.projectId);
        if (
          targetProj &&
          selectedOrganisation !== 'All Organisations' &&
          selectedOrganisation !== targetProj.organisation
        ) {
          setSelectedOrganisation(targetProj.organisation);
        }
        setFocusedProjectRequest({ id: action.projectId, nonce: Date.now() });
      }
      setActiveSection('operations');
      return;
    }

    if (action.type === 'tasks') {
      if (action.taskId) {
        const ownerProj = projects.find((p) =>
          p.tasks.some((t) => t.id === action.taskId)
        );
        if (
          ownerProj &&
          selectedOrganisation !== 'All Organisations' &&
          selectedOrganisation !== ownerProj.organisation
        ) {
          setSelectedOrganisation(ownerProj.organisation);
        }
        setFocusedTaskRequest({ id: action.taskId, nonce: Date.now() });
      }
      setActiveSection('tasks');
      return;
    }

    if (action.type === 'approvals') {
      if (action.approvalId) {
        const targetApr = operationalApprovals.find(
          (a) => a.id === action.approvalId
        );
        const ownerProj = targetApr
          ? projects.find((p) => p.id === targetApr.projectId)
          : undefined;
        if (
          ownerProj &&
          selectedOrganisation !== 'All Organisations' &&
          selectedOrganisation !== ownerProj.organisation
        ) {
          setSelectedOrganisation(ownerProj.organisation);
        }
        setFocusedApprovalRequest({ id: action.approvalId, nonce: Date.now() });
      }
      setActiveSection('approvals');
      return;
    }

    if (action.type === 'resources') {
      if (action.resourceId) {
        const targetRes = resources.find((r) => r.id === action.resourceId);
        if (
          targetRes &&
          selectedOrganisation !== 'All Organisations' &&
          selectedOrganisation !== targetRes.organisation
        ) {
          setSelectedOrganisation(targetRes.organisation);
        }
        setFocusedResourceRequest({ id: action.resourceId, nonce: Date.now() });
      }
      setActiveSection('resources');
    }
  };

  const handleNavigateWorkspaceAlert = (
    alert: WorkspaceAlert,
    openRipple = false
  ) => {
    if (openRipple && alert.rippleTaskId) {
      setFocusedRippleTaskId(alert.rippleTaskId);
      setFocusedRippleApprovalId(alert.approvalId ?? null);
      setRippleOrigin(
        alert.targetSection === 'approvals'
          ? 'approvals'
          : alert.targetSection === 'resources'
          ? 'resources'
          : 'tasks'
      );
      setActiveSection('ripple');
      return;
    }

    if (alert.targetSection === 'approvals') {
      if (alert.approvalId) {
        setFocusedApprovalRequest({ id: alert.approvalId, nonce: Date.now() });
      }
      setActiveSection('approvals');
      return;
    }

    if (alert.targetSection === 'resources') {
      if (alert.resourceId) {
        setFocusedResourceRequest({ id: alert.resourceId, nonce: Date.now() });
      }
      setActiveSection('resources');
      return;
    }

    if (alert.targetSection === 'tasks') {
      if (alert.taskId) {
        setFocusedTaskRequest({ id: alert.taskId, nonce: Date.now() });
      }
      setActiveSection('tasks');
      return;
    }

    if (alert.targetSection === 'operations') {
      if (alert.projectId) {
        setFocusedProjectRequest({ id: alert.projectId, nonce: Date.now() });
      }
      setActiveSection('operations');
      return;
    }

    setActiveSection('ripple');
  };

  return (
    <div
      className={`relative w-full overflow-x-clip ${
        activeSection === 'intelligence'
          ? 'h-[100dvh] overflow-hidden'
          : 'min-h-screen'
      }`}
    >
      {/* Full-bleed Flowing Seafoam-Teal, Pearl & Apricot-Coral Silk Backdrop */}
      <SilkBackground theme={ordyneSettings.preferences.theme} />

      {/* Full-Screen Dashboard Content */}
      <div
        className={`relative z-10 flex w-full flex-col ${
          activeSection === 'intelligence'
            ? 'h-full overflow-hidden gap-3 px-3 py-3 sm:px-5 sm:py-3.5 lg:px-7 lg:py-4'
            : 'min-h-screen justify-between gap-5 px-4 py-4 sm:px-7 sm:py-5 lg:px-9 lg:py-6'
        }`}
      >
        {/* Top Navigation Bar */}
        <TopNav
          activeSection={activeSection}
          onSelectSection={handleSelectNavSection}
          onOpenSearch={() => setActiveModal('search')}
          isDarkTheme={isDarkTheme}
          onToggleDarkTheme={handleToggleDarkTheme}
          userName={primaryUserName}
          userInitials={getInitials(primaryUserName)}
          companyName={ordyneSettings.organisation.companyName}
          companyLogoDataUrl={ordyneSettings.organisation.logoDataUrl}
          notificationsSlot={
            <NotificationsCenter
              projects={projects}
              approvals={operationalApprovals}
              resources={resources}
              selectedOrganisation={selectedOrganisation}
              operationalRules={ordyneSettings.operationalRules}
              notificationsSettings={ordyneSettings.notifications}
              isDarkTheme={isDarkTheme}
              onNavigateAlert={handleNavigateWorkspaceAlert}
              onAlertDismissed={(alertTitle, undo) => {
                showToast(`Dismissed alert: ${alertTitle}`, {
                  tone: 'info',
                  onUndo: () => {
                    undo();
                    showToast('Alert restored', { tone: 'info' });
                  },
                });
              }}
            />
          }
        />

        {activeSection === 'intelligence' ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <IntelligenceView
              projects={projects}
              approvals={operationalApprovals}
              resources={resources}
              savedScenarios={savedScenarios}
              selectedOrganisation={selectedOrganisation}
              operationalRules={ordyneSettings.operationalRules}
              isDarkTheme={isDarkTheme}
              initialPromptRequest={pendingIntelligencePrompt}
              onConsumeInitialPrompt={() => setPendingIntelligencePrompt(null)}
              onTriggerNavigation={handleNavigateFromIntelligence}
              onNotify={showToast}
            />
          </div>
        ) : activeSection === 'operations' ? (
            <OperationsView
              projects={projects}
              selectedOrganisation={selectedOrganisation}
              onChangeOrganisation={setSelectedOrganisation}
              onCreateProject={handleCreateProject}
              onToggleTask={handleToggleProjectTask}
              onAddTask={handleAddProjectTask}
              onCycleRiskStatus={handleCycleRiskStatus}
              focusedProjectRequest={focusedProjectRequest}
              onConsumeFocusedProject={() => setFocusedProjectRequest(null)}
              teamDirectory={syncedTeamDirectory}
            />
          ) : activeSection === 'tasks' ? (
            <TasksView
              projects={projects}
              selectedOrganisation={selectedOrganisation}
              onCreateTask={handleCreateCentralTask}
              onUpdateTask={handleUpdateCentralTask}
              onInspectRipple={handleInspectRippleFromTasks}
              focusedTaskRequest={focusedTaskRequest}
              onConsumeFocusedTask={() => setFocusedTaskRequest(null)}
              teamDirectory={syncedTeamDirectory}
              primaryUserName={primaryUserName}
            />
          ) : activeSection === 'approvals' ? (
            <ApprovalsView
              approvals={operationalApprovals}
              projects={projects}
              selectedOrganisation={selectedOrganisation}
              onCreateApproval={handleCreateOperationalApproval}
              onDecision={handleOperationalApprovalDecision}
              onInspectRipple={handleInspectRippleFromApprovals}
              focusedApprovalRequest={focusedApprovalRequest}
              onConsumeFocusedApproval={() => setFocusedApprovalRequest(null)}
              teamDirectory={syncedTeamDirectory}
              primaryUserName={primaryUserName}
            />
          ) : activeSection === 'resources' ? (
            <ResourcesView
              resources={resources}
              projects={projects}
              selectedOrganisation={selectedOrganisation}
              onAssignResource={handleAssignResource}
              onUpdateAssignment={handleUpdateResourceAssignment}
              onRemoveAssignment={handleRemoveResourceAssignment}
              onUpdateAvailability={handleUpdateResourceAvailability}
              onInspectRipple={handleInspectRippleFromResources}
              focusedResourceRequest={focusedResourceRequest}
              onConsumeFocusedResource={() => setFocusedResourceRequest(null)}
            />
          ) : activeSection === 'ripple' ? (
            <RippleFocusView
              projects={projects}
              approvals={operationalApprovals}
              resources={resources}
              selectedOrganisation={selectedOrganisation}
              focusedTaskId={focusedRippleTaskId}
              focusedApprovalId={focusedRippleApprovalId}
              initialDisruptionId={rippleDisruptionId}
              showReturnButton={rippleOrigin !== 'nav'}
              returnLabel={
                rippleOrigin === 'approvals'
                  ? 'Back to Approvals'
                  : rippleOrigin === 'resources'
                  ? 'Back to Resources'
                  : 'Back to Tasks'
              }
              onSelectTask={(taskId) => {
                setFocusedRippleTaskId(taskId);
                setFocusedRippleApprovalId(null);
              }}
              onBackToTasks={() =>
                setActiveSection(
                  rippleOrigin === 'approvals'
                    ? 'approvals'
                    : rippleOrigin === 'resources'
                    ? 'resources'
                    : 'tasks'
                )
              }
              onExploreScenario={(disruptionId) => {
                setSimulatorDisruptionId(disruptionId);
                setRippleDisruptionId(disruptionId);
                setActiveSection('simulator');
                showToast('Loaded scenario into Foresight (baseline schedule unchanged)');
              }}
              onNavigateWorkspace={(section) => {
                setActiveSection(section);
              }}
              isDarkTheme={isDarkTheme}
            />
          ) : activeSection === 'simulator' ? (
            <ForesightView
              projects={projects}
              approvals={operationalApprovals}
              resources={resources}
              selectedOrganisation={selectedOrganisation}
              carriedDisruptionId={simulatorDisruptionId}
              savedScenarios={savedScenarios}
              onSaveScenario={handleSaveSimulatorScenario}
              onDeleteScenario={handleDeleteSimulatorScenario}
              onSubmitForApproval={handleSubmitScenarioForApproval}
              onBackToRipple={(disruptionId, taskId) => {
                if (disruptionId) {
                  setRippleDisruptionId(disruptionId);
                }
                setFocusedRippleTaskId(taskId ?? null);
                setFocusedRippleApprovalId(null);
                setRippleOrigin('nav');
                setActiveSection('ripple');
              }}
              onOpenApprovals={(approvalId) => {
                if (approvalId) {
                  setFocusedApprovalRequest({
                    id: approvalId,
                    nonce: Date.now(),
                  });
                }
                setActiveSection('approvals');
              }}
            />
          ) : activeSection === 'settings' ? (
            <SettingsView
              settings={ordyneSettings}
              selectedOrganisation={selectedOrganisation}
              onChangeOrganisation={(org) => {
                setSelectedOrganisation(org);
                showToast(`Active organisation switched to ${org}`);
              }}
              projects={projects}
              approvals={operationalApprovals}
              resources={resources}
              onSaveSettings={handleSaveOrdyneSettings}
              onRestoreDefaults={handleRestoreDefaultSettings}
            />
          ) : (
            <>
              {/* Welcome Header */}
              <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h1 className="text-[28px] sm:text-[33px] font-medium tracking-[-0.028em] text-[#171B1E] dark:text-white leading-[1.12]">
                    {timeGreeting}, {primaryFirstName}
                  </h1>
                </div>
              </div>

              {/* Upper Hero Split: Priority Attention (Left) + Ask Ordyne Translucent Card (Center) + Operational Health (Right) */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[290px_1fr_296px] xl:grid-cols-[302px_1fr_308px] items-stretch">
                <GettingStartedCard
                  title={t.gettingStarted}
                  items={checklist}
                  onToggleItem={handleToggleChecklist}
                  liveItems={liveAttentionItems}
                  reviewedIds={reviewedAttentionIds}
                  onToggleReviewed={handleToggleReviewedAttention}
                  onNavigateItem={handleNavigateAttentionItem}
                />

                <div className="order-first md:col-span-2 lg:order-none lg:col-span-1 h-full">
                  <OverviewAskOrdyne
                    onSubmitPrompt={handleAskOrdyneFromOverview}
                    organisationLabel={selectedOrganisation}
                    isDarkTheme={isDarkTheme}
                  />
                </div>

                <CompliancePulseCard
                  title={t.compliancePulse}
                  coverageLabel={t.policyCoverage}
                  policies={policies}
                  onTogglePolicyStatus={handleTogglePolicy}
                  onActivateAll={handleActivateAllPolicies}
                  onResetPolicies={handleResetPolicies}
                  indicators={overviewIndicators}
                />
              </div>

              {/* Middle Row: 4 Bespoke Telemetry KPI Cards */}
              <KpiMetricCards
                demoTick={demoTick}
                indicators={overviewIndicators}
                projects={scopedOverviewProjects}
                onNavigateSection={handleSelectNavSection}
              />

              {/* Bottom Row: Live Site Activity (Left 46.5%) + Ordyne Intelligence (Right 53.5%) */}
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[46.5%_1fr] items-stretch">
                <CostForecastCard
                  title={t.costForecast}
                  demoTick={demoTick}
                  projects={projects}
                  selectedOrganisation={selectedOrganisation}
                  onOpenTasks={() => handleSelectNavSection('tasks')}
                  onSelectTask={(taskId) => {
                    setFocusedTaskRequest({ id: taskId, nonce: Date.now() });
                    setActiveSection('tasks');
                  }}
                  onInspectTaskRipple={handleInspectRippleFromTasks}
                />
                <LiveRunsStreamCard
                  title={t.liveRuns}
                  runs={runs}
                  isDemoRunning={isDemoRunning}
                  onSelectRun={handleOpenRunDetail}
                  disruptions={scopedDisruptions}
                  onInspectDisruption={(disruptionId) => {
                    setRippleDisruptionId(disruptionId);
                    setFocusedRippleTaskId(null);
                    setFocusedRippleApprovalId(null);
                    setRippleOrigin('nav');
                    setActiveSection('ripple');
                  }}
                  onSimulateDisruption={(disruptionId) => {
                    setSimulatorDisruptionId(disruptionId);
                    setRippleDisruptionId(disruptionId);
                    setActiveSection('simulator');
                    showToast('Loaded disruption into Foresight');
                  }}
                  onOpenIntelligence={() => handleSelectNavSection('intelligence')}
                />
              </div>
            </>
          )}
        </div>

      {/* Rich Action Feedback Toast with Status Icon, Dismiss & Undo */}
      <ToastNotification toast={toast} onDismiss={() => setToast(null)} />

      {/* Interactive Modals */}
      <ActionModals
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        runs={runs}
        selectedRun={selectedRun}
        onSelectRun={handleOpenRunDetail}
        onDeployAgent={handleDeployAgent}
        connectors={connectors}
        onToggleConnector={handleToggleConnector}
        approvals={approvals}
        onResolveApproval={handleResolveApproval}
        policies={policies}
        projects={projects}
        operationalApprovals={operationalApprovals}
        resources={resources}
        disruptions={allDisruptions}
        savedScenarios={savedScenarios}
        onJumpToSearchResult={handleJumpToSearchResult}
      />
    </div>
  );
}
