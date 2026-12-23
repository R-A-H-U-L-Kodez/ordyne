// Canonical Ordyne domain types and interfaces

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


export type ApprovalCategory =
  | 'Purchase Requests'
  | 'Budget Variations'
  | 'Quality & Inspections'
  | 'Resource Requests';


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


export type ResourceKind = 'People' | 'Equipment' | 'Contractors';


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


export interface ActiveProjectBar {
  id: string;
  name: string;
  status: 'Normal' | 'Attention' | 'Critical' | 'Queued';
  progressPct: number;
  heightPct: number;
  tone: 'teal' | 'amber' | 'coral' | 'muted';
}

export interface OverdueTrendBar {
  dayLabel: string;
  count: number;
  high: number;
  medium: number;
  low: number;
  heightPct: number;
  tone: 'teal' | 'coral';
}

export interface OnTimeStem {
  day: string;
  rate: number;
  tealHeight: number;
  coralHeight: number;
}

export interface ResourceUtilisationCol {
  colIndex: number;
  groupLabel: string;
  loadPct: number;
  zone: 'teal' | 'amber' | 'coral' | 'muted';
}


export interface PersistedWorkspaceState {
  projects?: ConstructionProject[];
  operationalApprovals?: OperationalApproval[];
  resources?: EnterpriseResource[];
  reviewedAttentionIds?: string[];
  selectedOrganisation?: OrganisationName | 'All Organisations';
  savedScenarios?: unknown[];
}
