import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  Info,
  Link2,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ConstructionProject,
  DateFormatOption,
  EnterpriseResource,
  IntegrationCategory,
  LandingPageOption,
  NotificationEventKey,
  ORGANISATIONS,
  OperationalApproval,
  OrdyneSettingsState,
  OrganisationName,
  SettingsSectionId,
  TeamMemberRole,
  TimeFormatOption,
  UiThemeMode,
  WorkspaceTeamMember,
  formatInrAmount,
  getInitials,
} from '../data/operationsData';
import {
  TODAY_ISO,
  computeOverviewIndicators,
  formatDisplayTime,
  formatShortDate,
} from '../data/operationsEngine';
import { OrdyneSelect } from './OrdyneSelect';

interface SettingsViewProps {
  settings: OrdyneSettingsState;
  selectedOrganisation: OrganisationName | 'All Organisations';
  onChangeOrganisation: (org: OrganisationName | 'All Organisations') => void;
  projects: ConstructionProject[];
  approvals: OperationalApproval[];
  resources: EnterpriseResource[];
  onSaveSettings: (next: OrdyneSettingsState) => void;
  onRestoreDefaults: () => void;
}

const SETTINGS_NAV: {
  id: SettingsSectionId;
  label: string;
  caption: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'organisation',
    label: 'Organisation',
    caption: 'Company profile & fiscal calendar',
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    id: 'users',
    label: 'Users & Permissions',
    caption: 'Demo roles & member access',
    icon: <Users className="h-4 w-4" />,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    caption: 'Operational alerts & digest',
    icon: <Bell className="h-4 w-4" />,
  },
  {
    id: 'rules',
    label: 'Operational Rules',
    caption: 'Ordyne Intelligence thresholds',
    icon: <SlidersHorizontal className="h-4 w-4" />,
  },
  {
    id: 'integrations',
    label: 'Integrations',
    caption: 'Demo mail, vault & tool links',
    icon: <Link2 className="h-4 w-4" />,
  },
  {
    id: 'security',
    label: 'Security',
    caption: 'Session & access demonstration',
    icon: <Lock className="h-4 w-4" />,
  },
  {
    id: 'preferences',
    label: 'Preferences',
    caption: 'Theme, date, time & landing',
    icon: <Sliders className="h-4 w-4" />,
  },
];

const TEAM_ROLES: TeamMemberRole[] = [
  'Operations Director',
  'Project Manager',
  'Operations Specialist',
  'Procurement Lead',
  'Safety & QA Officer',
  'Viewer',
];

const NOTIFICATION_EVENT_META: {
  key: NotificationEventKey;
  title: string;
  description: string;
}[] = [
  {
    key: 'overdueTasks',
    title: 'Overdue tasks',
    description: 'Alert when an active operational task passes the configured overdue grace threshold.',
  },
  {
    key: 'delayedMaterials',
    title: 'Delayed supplies',
    description: 'Notify when supplier dispatch slips or inventory holds threaten downstream activities.',
  },
  {
    key: 'pendingApprovals',
    title: 'Pending approvals',
    description: 'Remind decision-makers as commercial or QA requests approach escalation.',
  },
  {
    key: 'resourceConflicts',
    title: 'Resource conflicts',
    description: 'Flag overlapping personnel allocations (>100%) or equipment maintenance clashes.',
  },
  {
    key: 'projectHealthChanges',
    title: 'Project health changes',
    description: 'Report when a project crosses into Attention or Critical health thresholds.',
  },
];

const INTEGRATION_CATEGORIES: IntegrationCategory[] = [
  'Email',
  'Document Storage',
  'Project Tools',
];

const LANDING_PAGE_OPTIONS: { id: LandingPageOption; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'operations', label: 'Operations' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'approvals', label: 'Approvals' },
  { id: 'resources', label: 'Resources' },
  { id: 'ripple', label: 'Ripple' },
  { id: 'simulator', label: 'Foresight' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'settings', label: 'Settings' },
];

const THEME_OPTIONS: {
  id: UiThemeMode;
  label: string;
  description: string;
  swatchClass: string;
}[] = [
  {
    id: 'ordyne-silk',
    label: 'Ordyne Silk',
    description: 'Soft flowing seafoam-teal and warm pearl canvas backdrop.',
    swatchClass:
      'bg-gradient-to-br from-[#D6EBE7] via-[#EEF3F2] to-[#F3DDD2]',
  },
  {
    id: 'neutral-surface',
    label: 'Neutral #EEF3F2',
    description: 'Clean architectural matte surface for dense analytical focus.',
    swatchClass: 'bg-[#EEF3F2]',
  },
  {
    id: 'crisp-pearl',
    label: 'Crisp Pearl',
    description: 'High-contrast daylight workspace with subtle teal undertone.',
    swatchClass: 'bg-gradient-to-b from-[#F7FAFA] to-[#EDF3F2]',
  },
];

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
      checked ? 'bg-[#0F766E]' : 'bg-[#CBD5D4]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-1'
      }`}
    />
  </button>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  selectedOrganisation,
  onChangeOrganisation,
  projects,
  approvals,
  resources,
  onSaveSettings,
  onRestoreDefaults,
}) => {
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>('organisation');
  const [draft, setDraft] = useState<OrdyneSettingsState>(() =>
    structuredClone(settings)
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);

  // Users & Permissions controls
  const [userQuery, setUserQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('All Roles');
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamMemberRole>('Operations Specialist');
  const [inviteError, setInviteError] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Sync draft if parent settings reset (e.g. Restore Defaults)
  useEffect(() => {
    setDraft(structuredClone(settings));
  }, [settings]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings),
    [draft, settings]
  );

  // Live Ordyne Intelligence recalculation preview for Operational Rules
  const savedIndicators = useMemo(
    () =>
      computeOverviewIndicators(
        projects,
        selectedOrganisation,
        approvals,
        resources,
        settings.operationalRules
      ),
    [projects, selectedOrganisation, approvals, resources, settings.operationalRules]
  );

  const previewIndicators = useMemo(
    () =>
      computeOverviewIndicators(
        projects,
        selectedOrganisation,
        approvals,
        resources,
        draft.operationalRules
      ),
    [projects, selectedOrganisation, approvals, resources, draft.operationalRules]
  );

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return draft.users.filter((u) => {
      if (userRoleFilter !== 'All Roles' && u.role !== userRoleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [draft.users, userQuery, userRoleFilter]);

  const handleSave = () => {
    onSaveSettings(structuredClone(draft));
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setSavedNotice(
      `Saved at ${formatDisplayTime(hhmm, draft.preferences.timeFormat)}`
    );
  };

  const handleConfirmRestore = () => {
    onRestoreDefaults();
    setIsRestoreModalOpen(false);
    setSavedNotice('Default configuration restored');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({
          ...prev,
          organisation: {
            ...prev.organisation,
            logoDataUrl: reader.result as string,
          },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = inviteName.trim();
    const trimmedEmail = inviteEmail.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail.includes('@')) {
      setInviteError('Enter a full name and valid corporate email address.');
      return;
    }
    if (draft.users.some((u) => u.email.toLowerCase() === trimmedEmail)) {
      setInviteError('A demo user with this email already exists.');
      return;
    }

    const newMember: WorkspaceTeamMember = {
      id: `USR-${String(draft.users.length + 1).padStart(2, '0')}`,
      name: trimmedName,
      email: trimmedEmail,
      role: inviteRole,
      status: 'Invited',
      lastActive: 'Invite sent (demo)',
    };

    setDraft((prev) => ({
      ...prev,
      users: [newMember, ...prev.users],
    }));
    setInviteName('');
    setInviteEmail('');
    setInviteRole('Operations Specialist');
    setInviteError(null);
    setIsInviteOpen(false);
  };

  const renderDelta = (nextVal: number, prevVal: number, suffix = '') => {
    const diff = nextVal - prevVal;
    if (diff === 0) return null;
    return (
      <span className="ml-1.5 text-[11px] font-medium text-[#0F766E] tabular-nums">
        ({diff > 0 ? `+${diff}` : diff}
        {suffix})
      </span>
    );
  };

  return (
    <div className="flex flex-1 flex-col gap-5 pb-6">
      {/* Page Header — matches Operations, Tasks, Approvals, Resources, Ripple & Simulator */}
      <header className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#171B1E] leading-[1.12]">
            Settings
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#52525B]">
            Configure organisation defaults, team roles, operational intelligence thresholds, and workspace preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {savedNotice && !hasUnsavedChanges && (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0F766E]">
              <CheckCircle2 className="h-4 w-4" />
              {savedNotice}
            </span>
          )}
          {hasUnsavedChanges && (
            <span className="text-[12px] font-medium text-[#B45309]">
              Unsaved changes
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsRestoreModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/95 bg-white/88 px-3.5 text-[12.5px] font-medium text-[#171B1E] shadow-[0_2px_10px_-3px_rgba(24,50,60,0.06)] transition-colors hover:bg-white hover:border-[#0F766E]/35 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#5C6870]" />
            Restore Defaults
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8663A]"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
        </div>
      </header>

      {/* Two-Column Enterprise Configuration Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[248px_1fr] items-start">
        {/* Left: Compact Vertical Settings Navigation */}
        <nav
          aria-label="Settings sections"
          className="glass-panel rounded-[20px] p-2"
        >
          <ul className="space-y-1">
            {SETTINGS_NAV.map((item) => {
              const active = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`flex w-full items-start gap-2.5 rounded-[12px] px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-[#0F766E]/[0.09] text-[#0F766E]'
                        : 'text-[#3C464D] hover:bg-[#171B1E]/[0.04] hover:text-[#171B1E]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 shrink-0 ${
                        active ? 'text-[#0F766E]' : 'text-[#647078]'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`font-['Outfit'] text-[13.5px] leading-tight ${
                          active ? 'font-semibold' : 'font-medium'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#647078]">
                        {item.caption}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Right: Spacious Configuration Workspace */}
        <main className="rounded-[20px] border border-[#171B1E]/[0.08] bg-white shadow-[0_1px_4px_rgba(23,27,30,0.03)] overflow-hidden">
          {/* 1. ORGANISATION */}
          {activeSection === 'organisation' && (
            <div className="divide-y divide-[#171B1E]/[0.07]">
              <div className="px-6 py-5">
                <h2 className="font-['Outfit'] text-[17px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                  Organisation Profile
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#5C6870]">
                  Manage corporate identity, regional standards, and the active portfolio scope displayed across Ordyne.
                </p>
              </div>

              <div className="space-y-6 p-6">
                {/* Active Workspace Portfolio Scope */}
                <div className="rounded-[14px] border border-[#171B1E]/[0.08] bg-[#F8FAFA] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-[12.5px] font-semibold text-[#171B1E]">
                        Active Portfolio Scope
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-[#5C6870]">
                        Switches which organisation dataset is active across Overview, Operations, Tasks, Approvals, Resources, and Ripple.
                      </p>
                    </div>
                    <OrdyneSelect
                      ariaLabel="Active portfolio organisation"
                      value={selectedOrganisation}
                      onChange={(val) =>
                        onChangeOrganisation(
                          val as OrganisationName | 'All Organisations'
                        )
                      }
                      className="w-[240px]"
                      options={[
                        ...ORGANISATIONS.map((org) => ({
                          value: org,
                          label: org,
                        })),
                        {
                          value: 'All Organisations',
                          label: 'All Organisations (Combined)',
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Company Logo & Identity */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[16px] border border-[#171B1E]/12 bg-[#0F766E]/10 font-['Outfit'] text-[20px] font-semibold text-[#0F766E]">
                    {draft.organisation.logoDataUrl ? (
                      <img
                        src={draft.organisation.logoDataUrl}
                        alt="Organisation logo"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      draft.organisation.logoMonogram ||
                      getInitials(draft.organisation.companyName)
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[13px] font-semibold text-[#171B1E]">
                      Organisation Mark
                    </div>
                    <p className="text-[11.5px] text-[#5C6870]">
                      Displayed on internal approval briefs and exported operational reports.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#171B1E]/14 bg-white px-3 py-1.5 text-[12px] font-medium text-[#171B1E] hover:border-[#0F766E]/40 hover:text-[#0F766E]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload Logo
                      </button>
                      {draft.organisation.logoDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              organisation: {
                                ...prev.organisation,
                                logoDataUrl: null,
                              },
                            }))
                          }
                          className="rounded-[9px] px-2.5 py-1.5 text-[12px] font-medium text-[#5C6870] hover:bg-[#FEF2F0] hover:text-[#C83E2B]"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="org-company-name"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Company Name
                    </label>
                    <input
                      id="org-company-name"
                      type="text"
                      value={draft.organisation.companyName}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          organisation: {
                            ...prev.organisation,
                            companyName: e.target.value,
                            logoMonogram: getInitials(e.target.value || 'OR'),
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-[10px] border border-[#171B1E]/14 bg-white px-3 py-2 text-[13px] text-[#171B1E] outline-none focus:border-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="org-industry"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Industry Sector
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="org-industry"
                        ariaLabel="Industry sector"
                        fullWidth
                        value={draft.organisation.industry}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            organisation: {
                              ...prev.organisation,
                              industry: val,
                            },
                          }))
                        }
                        options={[
                          {
                            value: 'Multi-Sector Enterprise Operations',
                            label: 'Multi-Sector Enterprise Operations',
                          },
                          {
                            value: 'Manufacturing & Production',
                            label: 'Manufacturing & Production',
                          },
                          {
                            value: 'Supply Chain & Logistics',
                            label: 'Supply Chain & Logistics',
                          },
                          {
                            value: 'Retail & Distribution',
                            label: 'Retail & Distribution',
                          },
                          {
                            value: 'Energy & Operations',
                            label: 'Energy & Operations',
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor="org-address"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Registered Headquarters Address
                    </label>
                    <input
                      id="org-address"
                      type="text"
                      value={draft.organisation.address}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          organisation: {
                            ...prev.organisation,
                            address: e.target.value,
                          },
                        }))
                      }
                      className="mt-1.5 w-full rounded-[10px] border border-[#171B1E]/14 bg-white px-3 py-2 text-[13px] text-[#171B1E] outline-none focus:border-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="org-timezone"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Primary Timezone
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="org-timezone"
                        ariaLabel="Primary timezone"
                        fullWidth
                        value={draft.organisation.timezone}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            organisation: {
                              ...prev.organisation,
                              timezone: val,
                            },
                          }))
                        }
                        options={[
                          {
                            value: 'Asia/Kolkata (IST · UTC+05:30)',
                            label: 'Asia/Kolkata (IST · UTC+05:30)',
                          },
                          {
                            value: 'Asia/Dubai (GST · UTC+04:00)',
                            label: 'Asia/Dubai (GST · UTC+04:00)',
                          },
                          {
                            value: 'Asia/Singapore (SGT · UTC+08:00)',
                            label: 'Asia/Singapore (SGT · UTC+08:00)',
                          },
                          {
                            value: 'Europe/London (GMT · UTC+00:00)',
                            label: 'Europe/London (GMT · UTC+00:00)',
                          },
                          {
                            value: 'America/New_York (EST · UTC-05:00)',
                            label: 'America/New_York (EST · UTC-05:00)',
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="org-currency"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Base Currency
                      </label>
                      <div className="mt-1.5">
                        <OrdyneSelect
                          id="org-currency"
                          ariaLabel="Base currency"
                          fullWidth
                          value={draft.organisation.currency}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              organisation: {
                                ...prev.organisation,
                                currency:
                                  val as OrdyneSettingsState['organisation']['currency'],
                              },
                            }))
                          }
                          options={[
                            { value: 'INR', label: 'INR (₹)' },
                            { value: 'USD', label: 'USD ($)' },
                            { value: 'AED', label: 'AED (د.إ)' },
                            { value: 'GBP', label: 'GBP (£)' },
                            { value: 'EUR', label: 'EUR (€)' },
                          ]}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="org-fy"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Financial Year
                      </label>
                      <div className="mt-1.5">
                        <OrdyneSelect
                          id="org-fy"
                          ariaLabel="Financial year"
                          fullWidth
                          value={draft.organisation.financialYear}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              organisation: {
                                ...prev.organisation,
                                financialYear:
                                  val as OrdyneSettingsState['organisation']['financialYear'],
                              },
                            }))
                          }
                          options={[
                            { value: 'April – March', label: 'April – March' },
                            {
                              value: 'January – December',
                              label: 'January – December',
                            },
                            { value: 'July – June', label: 'July – June' },
                            {
                              value: 'October – September',
                              label: 'October – September',
                            },
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. USERS & PERMISSIONS */}
          {activeSection === 'users' && (
            <div className="divide-y divide-[#171B1E]/[0.07]">
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
                <div>
                  <h2 className="font-['Outfit'] text-[17px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                    Users &amp; Permissions
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-[#5C6870]">
                    Manage demonstration team accounts, operational roles, and access states.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsInviteOpen((prev) => !prev);
                    setInviteError(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#0F766E]/30 bg-[#0F766E]/[0.07] px-3.5 py-2 text-[12.5px] font-medium text-[#0F766E] transition-colors hover:bg-[#0F766E]/[0.13]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Invite User
                </button>
              </div>

              <div className="space-y-4 p-6">
                {isInviteOpen && (
                  <form
                    onSubmit={handleInviteSubmit}
                    className="rounded-[14px] border border-[#0F766E]/25 bg-[#F8FAFA] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[#171B1E]">
                        Add Demonstration Team Member
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsInviteOpen(false)}
                        className="rounded p-1 text-[#647078] hover:text-[#171B1E]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        placeholder="Full name"
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                        className="rounded-[9px] border border-[#171B1E]/14 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-[#0F766E]"
                      />
                      <input
                        type="email"
                        placeholder="name@stratosops.com"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        className="rounded-[9px] border border-[#171B1E]/14 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-[#0F766E]"
                      />
                      <OrdyneSelect
                        ariaLabel="New user role"
                        fullWidth
                        value={inviteRole}
                        onChange={(val) => setInviteRole(val as TeamMemberRole)}
                        options={TEAM_ROLES.map((role) => ({
                          value: role,
                          label: role,
                        }))}
                      />
                    </div>
                    {inviteError && (
                      <p className="text-[11.5px] font-medium text-[#C83E2B]">
                        {inviteError}
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsInviteOpen(false)}
                        className="rounded-[9px] border border-[#171B1E]/12 bg-white px-3 py-1.5 text-[12px] font-medium text-[#47525A] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-[9px] bg-[#0F766E] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#0B5E57] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Send Demo Invite
                      </button>
                    </div>
                  </form>
                )}

                {/* Search & Role Filter */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="relative min-w-[220px] flex-1 max-w-[340px]">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#647078]" />
                    <input
                      type="text"
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Search by name, email, or role..."
                      className="h-9 w-full rounded-[11px] border border-[#171B1E]/[0.13] bg-[#F8FAFA] pl-9 pr-3 text-[12.5px] text-[#171B1E] outline-none focus:border-[#0F766E] focus:bg-white"
                    />
                  </div>
                  <OrdyneSelect
                    ariaLabel="Filter users by role"
                    value={userRoleFilter}
                    onChange={setUserRoleFilter}
                    className="w-[195px]"
                    options={[
                      { value: 'All Roles', label: 'All Roles' },
                      ...TEAM_ROLES.map((role) => ({
                        value: role,
                        label: role,
                      })),
                    ]}
                  />
                </div>

                {/* Team Table */}
                <div className="overflow-x-auto rounded-[14px] border border-[#171B1E]/[0.08]">
                  <table className="w-full min-w-[640px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#171B1E]/[0.07] bg-[#F8FAFA] text-[11px] uppercase tracking-[0.04em] text-[#647078]">
                        <th className="px-4 py-2.5 font-medium">Member</th>
                        <th className="px-4 py-2.5 font-medium">Role</th>
                        <th className="px-4 py-2.5 font-medium">Access Status</th>
                        <th className="px-4 py-2.5 font-medium">Last Active</th>
                        <th className="px-4 py-2.5 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#171B1E]/[0.06] text-[12.5px]">
                      {filteredUsers.map((member) => {
                        const isDeactivated = member.status === 'Deactivated';
                        return (
                          <tr
                            key={member.id}
                            className="transition-colors hover:bg-[#F9FBFB]"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F766E]/10 font-['Outfit'] text-[11.5px] font-semibold text-[#0F766E]">
                                  {getInitials(member.name)}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-medium text-[#171B1E]">
                                    {member.name}
                                  </div>
                                  <div className="text-[11.5px] text-[#5C6870]">
                                    {member.email}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <OrdyneSelect
                                ariaLabel={`Role for ${member.name}`}
                                size="xs"
                                className="w-[185px]"
                                value={member.role}
                                onChange={(val) => {
                                  const nextRole = val as TeamMemberRole;
                                  setDraft((prev) => ({
                                    ...prev,
                                    users: prev.users.map((u) =>
                                      u.id === member.id
                                        ? { ...u, role: nextRole }
                                        : u
                                    ),
                                  }));
                                }}
                                options={TEAM_ROLES.map((role) => ({
                                  value: role,
                                  label: role,
                                }))}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-medium ${
                                  member.status === 'Active'
                                    ? 'text-[#0F766E]'
                                    : member.status === 'Invited'
                                    ? 'text-[#B45309]'
                                    : 'text-[#647078]'
                                }`}
                              >
                                {member.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[#5C6870] tabular-nums">
                              {member.lastActive}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    users: prev.users.map((u) =>
                                      u.id === member.id
                                        ? {
                                            ...u,
                                            status: isDeactivated
                                              ? 'Active'
                                              : 'Deactivated',
                                          }
                                        : u
                                    ),
                                  }))
                                }
                                className={`rounded-[8px] border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                                  isDeactivated
                                    ? 'border-[#0F766E]/25 text-[#0F766E] hover:bg-[#0F766E]/[0.06]'
                                    : 'border-[#171B1E]/12 text-[#5C6870] hover:border-[#C83E2B]/30 hover:text-[#C83E2B]'
                                }`}
                              >
                                {isDeactivated ? 'Reactivate' : 'Deactivate'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. NOTIFICATIONS */}
          {activeSection === 'notifications' && (
            <div className="divide-y divide-[#171B1E]/[0.07]">
              <div className="px-6 py-5">
                <h2 className="font-['Outfit'] text-[17px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                  Notification Preferences
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#5C6870]">
                  Choose which operational triggers generate in-app alerts, email notices, or director escalations.
                </p>
              </div>

              <div className="space-y-5 p-6">
                <div className="overflow-x-auto rounded-[14px] border border-[#171B1E]/[0.08]">
                  <table className="w-full min-w-[580px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#171B1E]/[0.07] bg-[#F8FAFA] text-[11px] uppercase tracking-[0.04em] text-[#647078]">
                        <th className="px-4 py-2.5 font-medium">
                          Operational Event
                        </th>
                        <th className="w-[88px] px-3 py-2.5 text-center font-medium">
                          Active
                        </th>
                        <th className="w-[88px] px-3 py-2.5 text-center font-medium">
                          In-App
                        </th>
                        <th className="w-[88px] px-3 py-2.5 text-center font-medium">
                          Email
                        </th>
                        <th className="w-[96px] px-3 py-2.5 text-center font-medium">
                          Escalate
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#171B1E]/[0.06] text-[12.5px]">
                      {NOTIFICATION_EVENT_META.map((ev) => {
                        const cfg = draft.notifications.events[ev.key];
                        return (
                          <tr key={ev.key}>
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-[#171B1E]">
                                {ev.title}
                              </div>
                              <p className="mt-0.5 text-[11.5px] text-[#5C6870]">
                                {ev.description}
                              </p>
                            </td>
                            <td className="px-3 py-3.5 text-center">
                              <div className="flex justify-center">
                                <ToggleSwitch
                                  checked={cfg.enabled}
                                  ariaLabel={`Toggle ${ev.title}`}
                                  onChange={(enabled) =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      notifications: {
                                        ...prev.notifications,
                                        events: {
                                          ...prev.notifications.events,
                                          [ev.key]: { ...cfg, enabled },
                                        },
                                      },
                                    }))
                                  }
                                />
                              </div>
                            </td>
                            {(['inApp', 'email', 'escalation'] as const).map(
                              (channel) => (
                                <td
                                  key={channel}
                                  className="px-3 py-3.5 text-center"
                                >
                                  <input
                                    type="checkbox"
                                    disabled={!cfg.enabled}
                                    checked={cfg[channel]}
                                    aria-label={`${ev.title} ${channel}`}
                                    onChange={(e) =>
                                      setDraft((prev) => ({
                                        ...prev,
                                        notifications: {
                                          ...prev.notifications,
                                          events: {
                                            ...prev.notifications.events,
                                            [ev.key]: {
                                              ...cfg,
                                              [channel]: e.target.checked,
                                            },
                                          },
                                        },
                                      }))
                                    }
                                    className="h-4 w-4 cursor-pointer accent-[#0F766E] disabled:opacity-35"
                                  />
                                </td>
                              )
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 rounded-[14px] border border-[#171B1E]/[0.08] bg-[#F8FAFA] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-[13px] font-semibold text-[#171B1E]">
                      Daily Operations Brief Delivery
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[#5C6870]">
                      Morning portfolio summary scheduled for{' '}
                      <strong className="font-medium text-[#171B1E]">
                        {formatDisplayTime(
                          draft.notifications.digestTime,
                          draft.preferences.timeFormat
                        )}
                      </strong>{' '}
                      local time.
                    </p>
                  </div>
                  <input
                    type="time"
                    aria-label="Daily operations brief delivery time"
                    value={draft.notifications.digestTime}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        notifications: {
                          ...prev.notifications,
                          digestTime: e.target.value,
                        },
                      }))
                    }
                    className="rounded-[9px] border border-[#171B1E]/14 bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#171B1E] tabular-nums outline-none focus:border-[#0F766E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4. OPERATIONAL RULES (Signature Ordyne Section) */}
          {activeSection === 'rules' && (
            <div className="divide-y divide-[#171B1E]/[0.07]">
              <div className="px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-['Outfit'] text-[17px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                      Operational Rules
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-[#5C6870]">
                      Tune how Ordyne Intelligence evaluates project health, schedule slippage, approval escalations, and resource conflicts.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0F766E]">
                    <Activity className="h-3.5 w-3.5" />
                    Connected to live engine
                  </span>
                </div>
              </div>

              <div className="space-y-6 p-6">
                {/* Live Intelligence Recalculation Preview Strip */}
                <div className="rounded-[16px] border border-[#0F766E]/20 bg-[#0F766E]/[0.035] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[12px] font-semibold text-[#0F766E]">
                      Live Ordyne Intelligence Preview ({selectedOrganisation})
                    </div>
                    <span className="text-[11px] text-[#47525A]">
                      Adjust thresholds below to preview portfolio impact before saving
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-[11px] border border-[#171B1E]/[0.07] bg-white px-3 py-2.5">
                      <div className="text-[10.5px] text-[#647078]">
                        Health Score
                      </div>
                      <div className="mt-0.5 font-['Outfit'] text-[18px] font-semibold text-[#171B1E] tabular-nums">
                        {previewIndicators.healthScore}%
                        {renderDelta(
                          previewIndicators.healthScore,
                          savedIndicators.healthScore,
                          '%'
                        )}
                      </div>
                    </div>
                    <div className="rounded-[11px] border border-[#171B1E]/[0.07] bg-white px-3 py-2.5">
                      <div className="text-[10.5px] text-[#647078]">
                        Overdue Tasks
                      </div>
                      <div className="mt-0.5 font-['Outfit'] text-[18px] font-semibold text-[#171B1E] tabular-nums">
                        {previewIndicators.overdueTasksCount}
                        {renderDelta(
                          previewIndicators.overdueTasksCount,
                          savedIndicators.overdueTasksCount
                        )}
                      </div>
                    </div>
                    <div className="rounded-[11px] border border-[#171B1E]/[0.07] bg-white px-3 py-2.5">
                      <div className="text-[10.5px] text-[#647078]">
                        Critical Projects
                      </div>
                      <div className="mt-0.5 font-['Outfit'] text-[18px] font-semibold text-[#C83E2B] tabular-nums">
                        {previewIndicators.criticalProjects}
                        {renderDelta(
                          previewIndicators.criticalProjects,
                          savedIndicators.criticalProjects
                        )}
                      </div>
                    </div>
                    <div className="rounded-[11px] border border-[#171B1E]/[0.07] bg-white px-3 py-2.5">
                      <div className="text-[10.5px] text-[#647078]">
                        Escalated Approvals
                      </div>
                      <div className="mt-0.5 font-['Outfit'] text-[18px] font-semibold text-[#171B1E] tabular-nums">
                        {previewIndicators.overdueApprovalsCount ?? 0}
                        {renderDelta(
                          previewIndicators.overdueApprovalsCount ?? 0,
                          savedIndicators.overdueApprovalsCount ?? 0
                        )}
                      </div>
                    </div>
                    <div className="rounded-[11px] border border-[#171B1E]/[0.07] bg-white px-3 py-2.5">
                      <div className="text-[10.5px] text-[#647078]">
                        Budget Warnings
                      </div>
                      <div className="mt-0.5 font-['Outfit'] text-[18px] font-semibold text-[#171B1E] tabular-nums">
                        {previewIndicators.budgetVarianceWarningsCount ?? 0}
                        {renderDelta(
                          previewIndicators.budgetVarianceWarningsCount ?? 0,
                          savedIndicators.budgetVarianceWarningsCount ?? 0
                        )}
                      </div>
                    </div>
                    <div className="rounded-[11px] border border-[#171B1E]/[0.07] bg-white px-3 py-2.5">
                      <div className="text-[10.5px] text-[#647078]">
                        Resource Conflicts
                      </div>
                      <div className="mt-0.5 font-['Outfit'] text-[18px] font-semibold text-[#171B1E] tabular-nums">
                        {previewIndicators.resourceConflictsCount ?? 0}
                        {renderDelta(
                          previewIndicators.resourceConflictsCount ?? 0,
                          savedIndicators.resourceConflictsCount ?? 0
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rule Controls Grid */}
                <div className="space-y-4">
                  {/* Overdue Task Threshold */}
                  <div className="rounded-[14px] border border-[#171B1E]/[0.08] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label
                          htmlFor="rule-overdue-task"
                          className="text-[13.5px] font-semibold text-[#171B1E]"
                        >
                          Overdue Task Threshold
                        </label>
                        <p className="mt-0.5 text-[12px] text-[#5C6870]">
                          Grace period past due date before an unfinished task is classified as overdue in Tasks and Overview KPIs.
                        </p>
                      </div>
                      <span className="font-['Outfit'] text-[15px] font-semibold text-[#0F766E] tabular-nums">
                        {draft.operationalRules.overdueTaskThresholdDays === 0
                          ? 'Immediate (0 days)'
                          : `+${draft.operationalRules.overdueTaskThresholdDays} ${
                              draft.operationalRules.overdueTaskThresholdDays ===
                              1
                                ? 'day'
                                : 'days'
                            }`}
                      </span>
                    </div>
                    <input
                      id="rule-overdue-task"
                      type="range"
                      min={0}
                      max={7}
                      step={1}
                      value={draft.operationalRules.overdueTaskThresholdDays}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          operationalRules: {
                            ...prev.operationalRules,
                            overdueTaskThresholdDays: Number(e.target.value),
                          },
                        }))
                      }
                      className="mt-3 w-full accent-[#0F766E]"
                    />
                  </div>

                  {/* Critical Project Delay Threshold */}
                  <div className="rounded-[14px] border border-[#171B1E]/[0.08] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label
                          htmlFor="rule-critical-delay"
                          className="text-[13.5px] font-semibold text-[#171B1E]"
                        >
                          Critical Project Delay Threshold
                        </label>
                        <p className="mt-0.5 text-[12px] text-[#5C6870]">
                          Minimum task schedule slip (combined with an active blocker) that escalates a project to Critical health status.
                        </p>
                      </div>
                      <span className="font-['Outfit'] text-[15px] font-semibold text-[#0F766E] tabular-nums">
                        {draft.operationalRules.criticalProjectDelayDays}{' '}
                        {draft.operationalRules.criticalProjectDelayDays === 1
                          ? 'day'
                          : 'days'}
                      </span>
                    </div>
                    <input
                      id="rule-critical-delay"
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={draft.operationalRules.criticalProjectDelayDays}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          operationalRules: {
                            ...prev.operationalRules,
                            criticalProjectDelayDays: Number(e.target.value),
                          },
                        }))
                      }
                      className="mt-3 w-full accent-[#0F766E]"
                    />
                  </div>

                  {/* Approval Escalation Period */}
                  <div className="rounded-[14px] border border-[#171B1E]/[0.08] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label
                          htmlFor="rule-approval-escalation"
                          className="text-[13.5px] font-semibold text-[#171B1E]"
                        >
                          Approval Escalation Period
                        </label>
                        <p className="mt-0.5 text-[12px] text-[#5C6870]">
                          Number of days a pending approval may remain open before being flagged as overdue and penalising portfolio health.
                        </p>
                      </div>
                      <span className="font-['Outfit'] text-[15px] font-semibold text-[#0F766E] tabular-nums">
                        {draft.operationalRules.approvalEscalationDays}{' '}
                        {draft.operationalRules.approvalEscalationDays === 1
                          ? 'day'
                          : 'days'}
                      </span>
                    </div>
                    <input
                      id="rule-approval-escalation"
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={draft.operationalRules.approvalEscalationDays}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          operationalRules: {
                            ...prev.operationalRules,
                            approvalEscalationDays: Number(e.target.value),
                          },
                        }))
                      }
                      className="mt-3 w-full accent-[#0F766E]"
                    />
                  </div>

                  {/* Project Health Warning & Critical Thresholds */}
                  <div className="rounded-[14px] border border-[#171B1E]/[0.08] p-4 space-y-4">
                    <div>
                      <div className="text-[13.5px] font-semibold text-[#171B1E]">
                        Project Health Warning &amp; Critical Thresholds
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#5C6870]">
                        Defines the score cut-offs separating Normal, Attention, and Critical project health bands across the portfolio.
                      </p>
                    </div>

                    {/* Visual 3-zone bar */}
                    <div>
                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#E6ECEB]">
                        <div
                          style={{
                            width: `${draft.operationalRules.healthCriticalThreshold}%`,
                          }}
                          className="bg-[#D96B59] transition-all"
                          title={`Critical (< ${draft.operationalRules.healthCriticalThreshold}%)`}
                        />
                        <div
                          style={{
                            width: `${Math.max(
                              4,
                              draft.operationalRules.healthWarningThreshold -
                                draft.operationalRules.healthCriticalThreshold
                            )}%`,
                          }}
                          className="bg-[#E5A952] transition-all"
                          title={`Attention (${draft.operationalRules.healthCriticalThreshold}%–${draft.operationalRules.healthWarningThreshold}%)`}
                        />
                        <div
                          style={{
                            width: `${Math.max(
                              4,
                              100 -
                                draft.operationalRules.healthWarningThreshold
                            )}%`,
                          }}
                          className="bg-[#0F766E] transition-all"
                          title={`Normal (≥ ${draft.operationalRules.healthWarningThreshold}%)`}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-[#5C6870] tabular-nums">
                        <span className="text-[#C83E2B]">
                          Critical &lt;{' '}
                          {draft.operationalRules.healthCriticalThreshold}%
                        </span>
                        <span className="text-[#9A5B13]">
                          Attention{' '}
                          {draft.operationalRules.healthCriticalThreshold}% –{' '}
                          {draft.operationalRules.healthWarningThreshold - 1}%
                        </span>
                        <span className="text-[#0F766E]">
                          Normal ≥{' '}
                          {draft.operationalRules.healthWarningThreshold}%
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between text-[12px]">
                          <label
                            htmlFor="rule-health-critical"
                            className="font-medium text-[#3C464D]"
                          >
                            Critical Cut-off
                          </label>
                          <span className="font-semibold text-[#C83E2B] tabular-nums">
                            {draft.operationalRules.healthCriticalThreshold}%
                          </span>
                        </div>
                        <input
                          id="rule-health-critical"
                          type="range"
                          min={35}
                          max={75}
                          step={1}
                          value={draft.operationalRules.healthCriticalThreshold}
                          onChange={(e) => {
                            const nextCrit = Number(e.target.value);
                            setDraft((prev) => ({
                              ...prev,
                              operationalRules: {
                                ...prev.operationalRules,
                                healthCriticalThreshold: nextCrit,
                                healthWarningThreshold: Math.max(
                                  prev.operationalRules.healthWarningThreshold,
                                  nextCrit + 8
                                ),
                              },
                            }));
                          }}
                          className="mt-1.5 w-full accent-[#0F766E]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[12px]">
                          <label
                            htmlFor="rule-health-warning"
                            className="font-medium text-[#3C464D]"
                          >
                            Warning (Attention) Cut-off
                          </label>
                          <span className="font-semibold text-[#0F766E] tabular-nums">
                            {draft.operationalRules.healthWarningThreshold}%
                          </span>
                        </div>
                        <input
                          id="rule-health-warning"
                          type="range"
                          min={65}
                          max={92}
                          step={1}
                          value={draft.operationalRules.healthWarningThreshold}
                          onChange={(e) => {
                            const nextWarn = Number(e.target.value);
                            setDraft((prev) => ({
                              ...prev,
                              operationalRules: {
                                ...prev.operationalRules,
                                healthWarningThreshold: nextWarn,
                                healthCriticalThreshold: Math.min(
                                  prev.operationalRules.healthCriticalThreshold,
                                  nextWarn - 8
                                ),
                              },
                            }));
                          }}
                          className="mt-1.5 w-full accent-[#0F766E]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Budget Variance Warning */}
                  <div className="rounded-[14px] border border-[#171B1E]/[0.08] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label
                          htmlFor="rule-budget-variance"
                          className="text-[13.5px] font-semibold text-[#171B1E]"
                        >
                          Budget Variance Warning
                        </label>
                        <p className="mt-0.5 text-[12px] text-[#5C6870]">
                          Flags a project for commercial attention when spend percentage exceeds earned physical progress by this margin.
                        </p>
                      </div>
                      <span className="font-['Outfit'] text-[15px] font-semibold text-[#0F766E] tabular-nums">
                        +{draft.operationalRules.budgetVarianceWarningPct}%
                      </span>
                    </div>
                    <input
                      id="rule-budget-variance"
                      type="range"
                      min={2}
                      max={25}
                      step={1}
                      value={draft.operationalRules.budgetVarianceWarningPct}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          operationalRules: {
                            ...prev.operationalRules,
                            budgetVarianceWarningPct: Number(e.target.value),
                          },
                        }))
                      }
                      className="mt-3 w-full accent-[#0F766E]"
                    />
                  </div>

                  {/* Resource Conflict Detection Toggle */}
                  <div className="flex items-start justify-between gap-4 rounded-[14px] border border-[#171B1E]/[0.08] p-4">
                    <div>
                      <div className="text-[13.5px] font-semibold text-[#171B1E]">
                        Resource Conflict Detection
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#5C6870]">
                        Automatically evaluates cross-project personnel double-bookings and equipment maintenance clashes inside Ordyne Intelligence health scoring.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={draft.operationalRules.resourceConflictDetection}
                      ariaLabel="Toggle resource conflict detection"
                      onChange={(enabled) =>
                        setDraft((prev) => ({
                          ...prev,
                          operationalRules: {
                            ...prev.operationalRules,
                            resourceConflictDetection: enabled,
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. INTEGRATIONS (Explicit Demo States) */}
          {activeSection === 'integrations' && (
            <div className="divide-y divide-[#171B1E]/[0.07]">
              <div className="px-6 py-5">
                <h2 className="font-['Outfit'] text-[17px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                  Integrations
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#5C6870]">
                  Preview how Ordyne connects with corporate mail, document vaults, and enterprise planning tools.
                </p>
              </div>

              <div className="space-y-6 p-6">
                <div className="flex items-start gap-2.5 rounded-[12px] border border-[#0F766E]/20 bg-[#0F766E]/[0.05] px-4 py-3 text-[12px] text-[#284745]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                  <p className="leading-relaxed">
                    <strong>Demonstration connection states only:</strong> These toggles simulate enterprise connector states inside this workspace. No external email, document, or ERP accounts are live-connected or transmitting external data.
                  </p>
                </div>

                {INTEGRATION_CATEGORIES.map((category) => {
                  const items = draft.integrations.filter(
                    (i) => i.category === category
                  );
                  return (
                    <div key={category} className="space-y-2.5">
                      <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#647078]">
                        {category}
                      </h3>
                      <div className="divide-y divide-[#171B1E]/[0.07] rounded-[14px] border border-[#171B1E]/[0.08]">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[13.5px] font-semibold text-[#171B1E]">
                                  {item.name}
                                </span>
                                <span
                                  className={`text-[11.5px] font-medium ${
                                    item.demoConnected
                                      ? 'text-[#0F766E]'
                                      : 'text-[#647078]'
                                  }`}
                                >
                                  ·{' '}
                                  {item.demoConnected
                                    ? 'Demo connected'
                                    : 'Demo disconnected'}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[12px] text-[#5C6870]">
                                {item.description}
                              </p>
                              <div className="mt-1 text-[11px] text-[#78848C]">
                                {item.demoConnected
                                  ? item.demoSyncNote
                                  : 'Demo state · Not linked'}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  integrations: prev.integrations.map((intg) =>
                                    intg.id === item.id
                                      ? {
                                          ...intg,
                                          demoConnected: !intg.demoConnected,
                                          demoSyncNote: !intg.demoConnected
                                            ? 'Demo state · Simulated connection active'
                                            : 'Demo state · Not linked',
                                        }
                                      : intg
                                  ),
                                }))
                              }
                              className={`shrink-0 rounded-[9px] border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                                item.demoConnected
                                  ? 'border-[#171B1E]/14 bg-white text-[#47525A] hover:border-[#C83E2B]/35 hover:text-[#C83E2B]'
                                  : 'border-[#0F766E]/35 bg-[#0F766E]/[0.07] text-[#0F766E] hover:bg-[#0F766E]/[0.14]'
                              }`}
                            >
                              {item.demoConnected
                                ? 'Disconnect Demo'
                                : 'Enable Demo Link'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. SECURITY (Explicit Demo Controls) */}
          {activeSection === 'security' && (
            <div className="divide-y divide-[#171B1E]/[0.07]">
              <div className="px-6 py-5">
                <h2 className="font-['Outfit'] text-[17px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                  Security &amp; Access Controls
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#5C6870]">
                  Configure session timeouts, password requirements, and governance audit retention.
                </p>
              </div>

              <div className="space-y-5 p-6">
                <div className="flex items-start gap-2.5 rounded-[12px] border border-[#171B1E]/[0.1] bg-[#F8FAFA] px-4 py-3 text-[12px] text-[#3C464D]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                  <p className="leading-relaxed">
                    <strong>Demonstration security controls:</strong> These settings illustrate enterprise governance policies stored locally for this workspace preview and do not represent live SSO or identity authentication enforcement.
                  </p>
                </div>

                {/* Session Timeout & Audit Retention */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="sec-timeout"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Idle Session Timeout
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="sec-timeout"
                        ariaLabel="Idle session timeout"
                        fullWidth
                        value={String(draft.security.sessionTimeoutMinutes)}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            security: {
                              ...prev.security,
                              sessionTimeoutMinutes: Number(
                                val
                              ) as OrdyneSettingsState['security']['sessionTimeoutMinutes'],
                            },
                          }))
                        }
                        options={[
                          { value: '15', label: '15 minutes' },
                          { value: '30', label: '30 minutes' },
                          { value: '60', label: '60 minutes (1 hour)' },
                          { value: '240', label: '4 hours' },
                          { value: '480', label: '8 hours (Shift duration)' },
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sec-audit"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Approval &amp; Activity Audit Retention
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="sec-audit"
                        ariaLabel="Approval and activity audit retention"
                        fullWidth
                        value={draft.security.auditRetentionPeriod}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            security: {
                              ...prev.security,
                              auditRetentionPeriod:
                                val as OrdyneSettingsState['security']['auditRetentionPeriod'],
                            },
                          }))
                        }
                        options={[
                          { value: '90 days', label: '90 days' },
                          { value: '1 year', label: '1 year' },
                          { value: '3 years', label: '3 years' },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                {/* Password Policy */}
                <div className="rounded-[14px] border border-[#171B1E]/[0.08] p-4 space-y-4">
                  <div className="text-[13px] font-semibold text-[#171B1E]">
                    Password Policy
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="sec-min-len"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Minimum Password Length
                      </label>
                      <div className="mt-1.5">
                        <OrdyneSelect
                          id="sec-min-len"
                          ariaLabel="Minimum password length"
                          fullWidth
                          value={String(draft.security.minPasswordLength)}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              security: {
                                ...prev.security,
                                minPasswordLength: Number(
                                  val
                                ) as OrdyneSettingsState['security']['minPasswordLength'],
                              },
                            }))
                          }
                          options={[
                            { value: '8', label: '8 characters' },
                            { value: '10', label: '10 characters' },
                            { value: '12', label: '12 characters' },
                            { value: '14', label: '14 characters' },
                          ]}
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="sec-rotation"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Password Rotation Cadence
                      </label>
                      <div className="mt-1.5">
                        <OrdyneSelect
                          id="sec-rotation"
                          ariaLabel="Password rotation cadence"
                          fullWidth
                          value={String(draft.security.passwordRotationDays)}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              security: {
                                ...prev.security,
                                passwordRotationDays: Number(
                                  val
                                ) as OrdyneSettingsState['security']['passwordRotationDays'],
                              },
                            }))
                          }
                          options={[
                            { value: '0', label: 'No mandatory rotation' },
                            { value: '90', label: 'Every 90 days' },
                            { value: '180', label: 'Every 180 days' },
                          ]}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-[#171B1E]/[0.07] pt-3">
                    <label className="flex cursor-pointer items-center justify-between gap-3 text-[12.5px] text-[#3C464D]">
                      <span>
                        Require uppercase, lowercase letters, and at least one number
                      </span>
                      <ToggleSwitch
                        checked={draft.security.requireMixedCaseAndNumber}
                        ariaLabel="Require mixed case and number"
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            security: {
                              ...prev.security,
                              requireMixedCaseAndNumber: val,
                            },
                          }))
                        }
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between gap-3 text-[12.5px] text-[#3C464D]">
                      <span>Require at least one special symbol character</span>
                      <ToggleSwitch
                        checked={draft.security.requireSpecialChar}
                        ariaLabel="Require special character"
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            security: {
                              ...prev.security,
                              requireSpecialChar: val,
                            },
                          }))
                        }
                      />
                    </label>
                  </div>
                </div>

                {/* Access Settings */}
                <div className="divide-y divide-[#171B1E]/[0.07] rounded-[14px] border border-[#171B1E]/[0.08]">
                  <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div>
                      <div className="text-[13px] font-semibold text-[#171B1E]">
                        Multi-Factor Verification for High-Value Approvals
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-[#5C6870]">
                        Requires secondary verification prompt before signing off purchase or budget variations above {formatInrAmount(2500000)}.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={draft.security.requireMfaForApprovals}
                      ariaLabel="Require MFA for high-value approvals"
                      onChange={(val) =>
                        setDraft((prev) => ({
                          ...prev,
                          security: {
                            ...prev.security,
                            requireMfaForApprovals: val,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div>
                      <div className="text-[13px] font-semibold text-[#171B1E]">
                        Corporate IP Range Restriction
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-[#5C6870]">
                        Limits administrative configuration changes to approved corporate VPN or site office IP ranges.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={draft.security.restrictCorporateIp}
                      ariaLabel="Restrict corporate IP range"
                      onChange={(val) =>
                        setDraft((prev) => ({
                          ...prev,
                          security: {
                            ...prev.security,
                            restrictCorporateIp: val,
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. PREFERENCES */}
          {activeSection === 'preferences' && (
            <div className="divide-y divide-[#171B1E]/[0.07]">
              <div className="px-6 py-5">
                <h2 className="font-['Outfit'] text-[17px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                  Workspace Preferences
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#5C6870]">
                  Personalise surface appearance, date and time formatting, and your default Ordyne landing screen.
                </p>
              </div>

              <div className="space-y-6 p-6">
                {/* Workspace Theme */}
                <div>
                  <div className="text-[12.5px] font-semibold text-[#171B1E]">
                    Surface Theme
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-[#5C6870]">
                    Updates the workspace canvas backdrop immediately upon saving.
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {THEME_OPTIONS.map((opt) => {
                      const active = draft.preferences.theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              preferences: {
                                ...prev.preferences,
                                theme: opt.id,
                              },
                            }))
                          }
                          className={`rounded-[14px] border p-3 text-left transition-colors ${
                            active
                              ? 'border-[#0F766E] bg-[#0F766E]/[0.04]'
                              : 'border-[#171B1E]/[0.09] bg-white hover:border-[#171B1E]/25'
                          }`}
                        >
                          <div
                            className={`h-14 w-full rounded-[10px] border border-[#171B1E]/[0.08] ${opt.swatchClass}`}
                          />
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="font-['Outfit'] text-[13px] font-semibold text-[#171B1E]">
                              {opt.label}
                            </span>
                            {active && (
                              <Check className="h-4 w-4 text-[#0F766E]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-[#5C6870]">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date & Time Formats */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pref-date-format"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Date Format
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="pref-date-format"
                        ariaLabel="Date format"
                        fullWidth
                        value={draft.preferences.dateFormat}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            preferences: {
                              ...prev.preferences,
                              dateFormat: val as DateFormatOption,
                            },
                          }))
                        }
                        options={[
                          {
                            value: 'DD MMM YYYY',
                            label: 'DD MMM YYYY (e.g. 08 Dec 2026)',
                          },
                          {
                            value: 'DD/MM/YYYY',
                            label: 'DD/MM/YYYY (e.g. 08/12/2026)',
                          },
                          {
                            value: 'MM/DD/YYYY',
                            label: 'MM/DD/YYYY (e.g. 12/08/2026)',
                          },
                          {
                            value: 'YYYY-MM-DD',
                            label: 'YYYY-MM-DD (e.g. 2026-12-08)',
                          },
                        ]}
                      />
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#5C6870] tabular-nums">
                      Preview:{' '}
                      <strong className="font-medium text-[#171B1E]">
                        {formatShortDate(TODAY_ISO, draft.preferences.dateFormat)}
                      </strong>
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="pref-time-format"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Time Format
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="pref-time-format"
                        ariaLabel="Time format"
                        fullWidth
                        value={draft.preferences.timeFormat}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            preferences: {
                              ...prev.preferences,
                              timeFormat: val as TimeFormatOption,
                            },
                          }))
                        }
                        options={[
                          { value: '12h', label: '12-hour clock (AM / PM)' },
                          { value: '24h', label: '24-hour clock (ISO)' },
                        ]}
                      />
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#5C6870] tabular-nums">
                      Preview:{' '}
                      <strong className="font-medium text-[#171B1E]">
                        {formatDisplayTime('14:30', draft.preferences.timeFormat)}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Default Landing Page */}
                <div className="max-w-[420px]">
                  <label
                    htmlFor="pref-landing"
                    className="block text-[12px] font-medium text-[#3C464D]"
                  >
                    Default Landing Page
                  </label>
                  <div className="mt-1.5">
                    <OrdyneSelect
                      id="pref-landing"
                      ariaLabel="Default landing page"
                      fullWidth
                      value={draft.preferences.defaultLandingPage}
                      onChange={(val) =>
                        setDraft((prev) => ({
                          ...prev,
                          preferences: {
                            ...prev.preferences,
                            defaultLandingPage: val as LandingPageOption,
                          },
                        }))
                      }
                      options={LANDING_PAGE_OPTIONS.map((page) => ({
                        value: page.id,
                        label: page.label,
                      }))}
                    />
                  </div>
                  <p className="mt-1 text-[11.5px] text-[#5C6870]">
                    Determines which of the nine Ordyne screens opens first when loading the workspace.
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Bottom Platform Attribution */}
      <footer className="mt-2 flex items-center justify-center border-t border-[#171B1E]/[0.08] pt-5 pb-2 text-center">
        <p className="text-[12px] font-medium tracking-[0.03em] text-[#5C6870]">
          A Reditus Labs Platform
        </p>
      </footer>

      {/* Restore Defaults Confirmation Modal */}
      {isRestoreModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171B1E]/35 p-4 backdrop-blur-[4px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-defaults-title"
        >
          <div className="w-full max-w-[440px] overflow-hidden rounded-[20px] border border-white/80 bg-white shadow-[0_24px_56px_rgba(23,27,30,0.22)]">
            <div className="flex items-start gap-3 px-6 pt-5 pb-4">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#FEF2F0] text-[#C83E2B]">
                <AlertTriangle className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3
                  id="restore-defaults-title"
                  className="font-['Outfit'] text-[16px] font-semibold text-[#171B1E]"
                >
                  Restore Default Settings?
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#5C6870]">
                  This resets Organisation details, Users &amp; Permissions, Notifications, Operational Rules, Demo Integrations, Security controls, and Preferences back to the seeded Ordyne defaults.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#171B1E]/[0.08] bg-[#F8FAFA] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setIsRestoreModalOpen(false)}
                className="rounded-[10px] border border-[#171B1E]/14 bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#171B1E] hover:bg-[#F4F7F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0F766E] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#0B5E57]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Confirm Restore
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
