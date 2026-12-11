export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  weight: number;
  description: string;
}

export interface CompliancePolicy {
  id: string;
  code: string;
  name: string;
  status: 'Active' | 'Draft';
  coverageImpact: number;
  lastAudited: string;
  owner: string;
}

export interface LiveRun {
  id: string;
  name: string;
  time: string;
  latency: string;
  latencyMs: number;
  status: 'Live' | 'Closed';
  tokens: string;
  cost: string;
  model: string;
  policyChecks: string[];
  traceId: string;
}

export interface DataConnector {
  id: string;
  name: string;
  category: string;
  connected: boolean;
  lastSync: string;
}

export interface ApprovalRequest {
  id: string;
  agentName: string;
  action: string;
  risk: 'Low' | 'Medium' | 'High';
  requestedBy: string;
  requestedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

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

// 1. Active Projects barcode data (16 portfolio slots: 12 active = 7 normal + 3 attention + 2 critical, 4 queued)
export interface ActiveProjectBar {
  id: string;
  name: string;
  status: 'Normal' | 'Attention' | 'Critical' | 'Queued';
  progressPct: number;
  heightPct: number;
  tone: 'teal' | 'amber' | 'coral' | 'muted';
}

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

// 2. Overdue Tasks 24-day multi-series severity data (High, Medium, Low summing to daily total; ends cleanly at 8 today)
export interface OverdueTrendBar {
  dayLabel: string;
  count: number;
  high: number;
  medium: number;
  low: number;
  heightPct: number;
  tone: 'teal' | 'coral';
}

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

// 3. On-Time Completion 22-day dual-stem series (exact arithmetic mean = 82.4%)
export interface OnTimeStem {
  day: string;
  rate: number;
  tealHeight: number;
  coralHeight: number;
}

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

// 4. Resource Utilisation 25x4 = 100-dot grid (1 dot = 1% capacity; 76 active dots = 76%)
export interface ResourceUtilisationCol {
  colIndex: number;
  groupLabel: string;
  loadPct: number;
  zone: 'teal' | 'amber' | 'coral' | 'muted';
}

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
    welcome: 'Welcome Back, Atlas',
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
