import type {
  ActiveProjectBar,
  ApprovalRequest,
  ChecklistItem,
  CompliancePolicy,
  DataConnector,
  LiveRun,
  OnTimeStem,
  OperationalRulesConfig,
  OrdyneSettingsState,
  OrganisationName,
  OverdueTrendBar,
  ResourceUtilisationCol,
} from '../types';

export type {
  ActiveProjectBar,
  ApprovalRequest,
  ChecklistItem,
  CompliancePolicy,
  DataConnector,
  LiveRun,
  OnTimeStem,
  OverdueTrendBar,
  ResourceUtilisationCol,
};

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


export const INITIAL_CHECKLIST: ChecklistItem[] = [
  {
    id: 'cable-delay',
    label: 'Key component shipment delayed',
    completed: false,
    weight: 20,
    description: 'Core assembly shipment delayed by 3 days, impacting Production Line A.',
  },
  {
    id: 'approvals',
    label: 'Purchase approval pending',
    completed: false,
    weight: 20,
    description: 'Automated sorting units order awaiting procurement sign-off for Central Hub.',
  },
  {
    id: 'resource-conflict',
    label: 'Resource scheduling conflict',
    completed: false,
    weight: 20,
    description: 'Shared assembly unit and automation specialists double-booked across Zones 2 and 3.',
  },
  {
    id: 'safety-permit',
    label: 'Compliance audit clearance due',
    completed: true,
    weight: 20,
    description: 'Operating safety and compliance check verified for Cold-Chain Hub.',
  },
  {
    id: 'concrete-signoff',
    label: 'Quality readiness sign-off',
    completed: true,
    weight: 20,
    description: 'Batch testing results logged and approved for Packaging Line Expansion.',
  },
];

export const INITIAL_POLICIES: CompliancePolicy[] = [
  {
    id: 'dat-001',
    code: 'DAT-001',
    name: 'Data Privacy (DAT-001)',
    status: 'Active',
    coverageImpact: 48,
    lastAudited: 'Today, 09:14 UTC',
    owner: 'Privacy Ops',
  },
  {
    id: 'apr-002',
    code: 'APR-002',
    name: 'Approval Gates (APR-002)',
    status: 'Active',
    coverageImpact: 46,
    lastAudited: 'Today, 08:40 UTC',
    owner: 'Risk Governance',
  },
  {
    id: 'sec-003',
    code: 'SEC-003',
    name: 'Security Training (SEC-003)',
    status: 'Draft',
    coverageImpact: 6,
    lastAudited: 'Pending sign-off',
    owner: 'SecOps Team',
  },
];

export const INITIAL_RUNS: LiveRun[] = [
  {
    id: 'run-1',
    name: 'Claims-Checker',
    time: '2 min ago',
    latency: '2.5s',
    latencyMs: 2500,
    status: 'Live',
    tokens: '18.4K',
    cost: '$0.42',
    model: 'ordyne-reasoner-v3',
    policyChecks: ['DAT-001 Passed', 'APR-002 Passed'],
    traceId: 'tr_94f8a21c',
  },
  {
    id: 'run-2',
    name: 'KYC-Validator',
    time: '5 min ago',
    latency: '1.2s',
    latencyMs: 1200,
    status: 'Live',
    tokens: '9.1K',
    cost: '$0.19',
    model: 'ordyne-verify-fast',
    policyChecks: ['DAT-001 Passed', 'APR-002 Passed'],
    traceId: 'tr_82c1d07e',
  },
  {
    id: 'run-3',
    name: 'Fraud-Monitor',
    time: '2 min ago',
    latency: '3.8s',
    latencyMs: 3800,
    status: 'Closed',
    tokens: '31.7K',
    cost: '$0.78',
    model: 'ordyne-sentinel-pro',
    policyChecks: ['DAT-001 Passed', 'APR-002 Escalated'],
    traceId: 'tr_71b9e44a',
  },
  {
    id: 'run-4',
    name: 'Swift-Analyzer',
    time: '10 min ago',
    latency: '1.2s',
    latencyMs: 1200,
    status: 'Live',
    tokens: '12.6K',
    cost: '$0.26',
    model: 'ordyne-flash-2',
    policyChecks: ['DAT-001 Passed', 'APR-002 Passed'],
    traceId: 'tr_60a4f19b',
  },
];

export const INITIAL_CONNECTORS: DataConnector[] = [
  { id: 'c1', name: 'Snowflake Warehouse', category: 'Analytics DB', connected: true, lastSync: '4m ago' },
  { id: 'c2', name: 'PostgreSQL Core Ledger', category: 'Transactional', connected: true, lastSync: '1m ago' },
  { id: 'c3', name: 'Kafka Audit Stream', category: 'Event Bus', connected: false, lastSync: 'Not synced' },
  { id: 'c4', name: 'Salesforce CRM', category: 'Customer Ops', connected: false, lastSync: 'Not synced' },
  { id: 'c5', name: 'AWS S3 Compliance Vault', category: 'Object Storage', connected: false, lastSync: 'Not synced' },
];

export const INITIAL_APPROVALS: ApprovalRequest[] = [
  {
    id: 'ap-1',
    agentName: 'Fraud-Monitor',
    action: 'Auto-freeze high-velocity wire batch (#WB-409)',
    risk: 'High',
    requestedBy: 'Risk Engine',
    requestedAt: '3 min ago',
    status: 'Pending',
  },
  {
    id: 'ap-2',
    agentName: 'Claims-Checker',
    action: 'Increase daily reimbursement cap to $15,000',
    risk: 'Medium',
    requestedBy: 'Claims Ops',
    requestedAt: '14 min ago',
    status: 'Pending',
  },
  {
    id: 'ap-3',
    agentName: 'KYC-Validator',
    action: 'Enable automated passport OCR fallback',
    risk: 'Low',
    requestedBy: 'Onboarding Team',
    requestedAt: '32 min ago',
    status: 'Approved',
  },
];


export const ACTIVE_PROJECT_BARS: ActiveProjectBar[] = [
  { id: 'p1', name: 'Line A Assembly', status: 'Normal', progressPct: 88, heightPct: 88, tone: 'teal' },
  { id: 'p2', name: 'Central Fulfillment', status: 'Normal', progressPct: 82, heightPct: 82, tone: 'teal' },
  { id: 'p3', name: 'Retail POS Rollout', status: 'Normal', progressPct: 91, heightPct: 91, tone: 'teal' },
  { id: 'p4', name: 'Cold-Chain Hub', status: 'Normal', progressPct: 78, heightPct: 78, tone: 'teal' },
  { id: 'p5', name: 'West Micro-Grid', status: 'Normal', progressPct: 84, heightPct: 84, tone: 'teal' },
  { id: 'p6', name: 'ERP Rollout', status: 'Normal', progressPct: 76, heightPct: 76, tone: 'teal' },
  { id: 'p7', name: 'Fleet Telemetry', status: 'Normal', progressPct: 94, heightPct: 94, tone: 'teal' },
  { id: 'p8', name: 'Backup Power Hub', status: 'Attention', progressPct: 64, heightPct: 64, tone: 'amber' },
  { id: 'p9', name: 'Automated Sorting', status: 'Attention', progressPct: 68, heightPct: 68, tone: 'amber' },
  { id: 'p10', name: 'Packaging Line #2', status: 'Attention', progressPct: 61, heightPct: 61, tone: 'amber' },
  { id: 'p11', name: 'Component Supply', status: 'Critical', progressPct: 46, heightPct: 46, tone: 'coral' },
  { id: 'p12', name: 'Zone 3 Robotics', status: 'Critical', progressPct: 52, heightPct: 52, tone: 'coral' },
  { id: 'p13', name: 'South Hub Launch', status: 'Queued', progressPct: 24, heightPct: 36, tone: 'muted' },
  { id: 'p14', name: 'Solar Storage Expansion', status: 'Queued', progressPct: 18, heightPct: 32, tone: 'muted' },
  { id: 'p15', name: 'Store Refresh Wave 2', status: 'Queued', progressPct: 0, heightPct: 26, tone: 'muted' },
  { id: 'p16', name: 'East Cross-Dock', status: 'Queued', progressPct: 0, heightPct: 24, tone: 'muted' },
];


const OVERDUE_DAILY_SERIES: { high: number; medium: number; low: number }[] = [
  { high: 1, medium: 1, low: 1 },
  { high: 1, medium: 2, low: 1 },
  { high: 0, medium: 2, low: 1 },
  { high: 1, medium: 2, low: 2 },
  { high: 2, medium: 2, low: 2 },
  { high: 2, medium: 2, low: 1 },
  { high: 1, medium: 2, low: 1 },
  { high: 1, medium: 1, low: 1 },
  { high: 1, medium: 2, low: 1 },
  { high: 2, medium: 2, low: 1 },
  { high: 2, medium: 3, low: 1 },
  { high: 3, medium: 2, low: 2 },
  { high: 2, medium: 3, low: 1 },
  { high: 2, medium: 2, low: 1 },
  { high: 1, medium: 2, low: 1 },
  { high: 2, medium: 2, low: 1 },
  { high: 2, medium: 3, low: 1 },
  { high: 3, medium: 3, low: 1 },
  { high: 3, medium: 3, low: 2 },
  { high: 4, medium: 3, low: 2 },
  { high: 3, medium: 2, low: 2 },
  { high: 2, medium: 3, low: 1 },
  { high: 3, medium: 2, low: 2 },
  { high: 3, medium: 3, low: 2 },
];

export const OVERDUE_TREND_BARS: OverdueTrendBar[] = OVERDUE_DAILY_SERIES.map((entry, idx) => {
  const count = entry.high + entry.medium + entry.low;
  const daysAgo = OVERDUE_DAILY_SERIES.length - 1 - idx;
  return {
    dayLabel: daysAgo === 0 ? 'Today' : `${daysAgo}d ago`,
    count,
    high: entry.high,
    medium: entry.medium,
    low: entry.low,
    heightPct: Math.round((count / 10) * 100),
    tone: count >= 7 ? 'coral' : 'teal',
  };
});


const ON_TIME_RATES = [
  84.0, 79.5, 85.2, 81.0, 83.6, 76.4, 82.8, 86.1, 80.2, 84.5, 83.0,
  78.6, 85.4, 82.1, 83.8, 77.2, 84.6, 81.9, 85.0, 80.8, 83.2, 83.9,
];

export const ON_TIME_STEMS: OnTimeStem[] = ON_TIME_RATES.map((rate, idx) => ({
  day: `Day ${idx + 1}`,
  rate,
  tealHeight: Math.round(rate),
  coralHeight: Math.max(12, Math.round((100 - rate) * 1.4)),
}));


const RESOURCE_GROUP_LABELS = [
  'Production Team A', 'Production Team B', 'Assembly Specialists', 'Packaging A', 'Packaging B',
  'Warehouse Ops A', 'Warehouse Ops B', 'Fulfillment A', 'Fulfillment B', 'Cold-Chain Ops',
  'Fleet Logistics', 'Inventory Audit', 'Safety & Compliance', 'Assembly Unit 1', 'Assembly Unit 2',
  'Automation Ops', 'Grid Ops A', 'Grid Ops B', 'Quality Testing', 'Standby Staff',
  'Standby Techs', 'Backup Unit A', 'Backup Unit B', 'Reserve Team 1', 'Reserve Team 2',
];

export const RESOURCE_UTILISATION_COLS: ResourceUtilisationCol[] = RESOURCE_GROUP_LABELS.map(
  (groupLabel, c) => {
    const zone: ResourceUtilisationCol['zone'] =
      c < 13 ? 'teal' : c < 16 ? 'amber' : c < 19 ? 'coral' : 'muted';
    const loadPct =
      zone === 'teal'
        ? 72 + (c % 4) * 3
        : zone === 'amber'
        ? 84 + (c % 3) * 2
        : zone === 'coral'
        ? 92 + (c % 3) * 2
        : 0;
    return {
      colIndex: c,
      groupLabel,
      loadPct,
      zone,
    };
  }
);


export const LANGUAGES = ['English', 'Deutsch', 'Français', 'Español', '日本語'] as const;
export type LanguageOption = (typeof LANGUAGES)[number];

export const TRANSLATIONS: Record<
  LanguageOption,
  {
    dashboard: string;
    welcome: string;
    subtitle: string;
    newAgent: string;
    connectData: string;
    reviewApproval: string;
    viewWorkspace: string;
    launchDemo: string;
    stopDemo: string;
    gettingStarted: string;
    compliancePulse: string;
    policyCoverage: string;
    costForecast: string;
    liveRuns: string;
  }
> = {
  English: {
    dashboard: 'Dashboard',
    welcome: 'Welcome Back, Zeus',
    subtitle: 'Your AI control room - monitoring agents, costs, and compliance',
    newAgent: 'New Agent',
    connectData: 'Connect Data',
    reviewApproval: 'Review Approval',
    viewWorkspace: 'View Workspace',
    launchDemo: 'Launch Demo',
    stopDemo: 'Stop Demo',
    gettingStarted: 'Priority Attention',
    compliancePulse: 'Operational Health',
    policyCoverage: 'Policy Coverage',
    costForecast: 'Live Operations Activity',
    liveRuns: 'Ordyne Intelligence',
  },
  Deutsch: {
    dashboard: 'Dashboard',
    welcome: 'Willkommen zurück, Ordyne',
    subtitle: 'Dein KI-Kontrollraum – Agenten, Kosten und Compliance im Blick',
    newAgent: 'Neuer Agent',
    connectData: 'Daten verbinden',
    reviewApproval: 'Freigaben prüfen',
    viewWorkspace: 'Workspace öffnen',
    launchDemo: 'Demo starten',
    stopDemo: 'Demo stoppen',
    gettingStarted: 'Erste Schritte',
    compliancePulse: 'Compliance-Puls',
    policyCoverage: 'Richtlinienabdeckung',
    costForecast: '30-Tage-Kostenprognose',
    liveRuns: 'Live-Ausführungen',
  },
  Français: {
    dashboard: 'Tableau de bord',
    welcome: 'Bon retour, Ordyne',
    subtitle: 'Votre salle de contrôle IA - suivi des agents, coûts et conformité',
    newAgent: 'Nouvel agent',
    connectData: 'Connecter données',
    reviewApproval: 'Approbations',
    viewWorkspace: 'Voir l’espace',
    launchDemo: 'Lancer démo',
    stopDemo: 'Arrêter démo',
    gettingStarted: 'Prise en main',
    compliancePulse: 'Pouls conformité',
    policyCoverage: 'Couverture',
    costForecast: 'Prévision coûts 30j',
    liveRuns: 'Flux d’exécutions',
  },
  Español: {
    dashboard: 'Panel',
    welcome: 'Bienvenido, Ordyne',
    subtitle: 'Tu sala de control IA: monitoreo de agentes, costos y cumplimiento',
    newAgent: 'Nuevo Agente',
    connectData: 'Conectar Datos',
    reviewApproval: 'Revisar Aprobación',
    viewWorkspace: 'Ver Espacio',
    launchDemo: 'Iniciar Demo',
    stopDemo: 'Detener Demo',
    gettingStarted: 'Primeros pasos',
    compliancePulse: 'Pulso de cumplimiento',
    policyCoverage: 'Cobertura',
    costForecast: 'Pronóstico de 30 días',
    liveRuns: 'Ejecuciones en vivo',
  },
  日本語: {
    dashboard: 'ダッシュボード',
    welcome: 'おかえりなさい、Ordyne',
    subtitle: 'AIコントロールルーム - エージェント、コスト、コンプライアンスを監視',
    newAgent: '新規エージェント',
    connectData: 'データ接続',
    reviewApproval: '承認レビュー',
    viewWorkspace: 'ワークスペース',
    launchDemo: 'デモ開始',
    stopDemo: 'デモ停止',
    gettingStarted: 'はじめに',
    compliancePulse: 'コンプライアンス',
    policyCoverage: 'ポリシー適用率',
    costForecast: '30日間コスト予測',
    liveRuns: 'ライブ実行ストリーム',
  },
};


export const DEMO_AGENT_POOL = [
  { name: 'Claims-Checker', latency: '2.1s', latencyMs: 2100, tokens: '16.2K', cost: '$0.38', model: 'ordyne-reasoner-v3' },
  { name: 'KYC-Validator', latency: '1.1s', latencyMs: 1100, tokens: '8.7K', cost: '$0.17', model: 'ordyne-verify-fast' },
  { name: 'Policy-Sentry', latency: '1.9s', latencyMs: 1900, tokens: '14.5K', cost: '$0.31', model: 'ordyne-sentinel-pro' },
  { name: 'Swift-Analyzer', latency: '1.3s', latencyMs: 1300, tokens: '11.4K', cost: '$0.24', model: 'ordyne-flash-2' },
];
