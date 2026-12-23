import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  Cpu,
  FileCheck2,
  ListTodo,
  RotateCcw,
  ShieldAlert,
  Users,
  Building2,
  X,
  ArrowUpRight,
} from 'lucide-react';
import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  OrdyneSettingsState,
  OrganisationName,
  formatInrAmount,
} from '../../data/operationsData';
import {
  TODAY_ISO,
  computeDownstreamRipple,
  computeResourceIntelligence,
  formatShortDate,
  getAllEnrichedResources,
  getAllEnrichedTasks,
  parseIsoDayDiff,
} from '../../engines/operationsEngine';

export type NotificationCategory = 'sla' | 'conflict' | 'schedule';
export type NotificationSeverity = 'critical' | 'warning' | 'info';

export interface WorkspaceAlert {
  id: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  badge: string;
  title: string;
  detail: string;
  meta: string;
  timestamp: string;
  targetSection: 'approvals' | 'resources' | 'tasks' | 'operations' | 'ripple';
  approvalId?: string;
  resourceId?: string;
  taskId?: string;
  projectId?: string;
  rippleTaskId?: string;
}

interface NotificationsCenterProps {
  projects: ConstructionProject[];
  approvals: OperationalApproval[];
  resources: EnterpriseResource[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  operationalRules: OrdyneSettingsState['operationalRules'];
  notificationsSettings?: OrdyneSettingsState['notifications'];
  isDarkTheme?: boolean;
  quietSurface?: boolean;
  onNavigateAlert: (alert: WorkspaceAlert, openRipple?: boolean) => void;
  onAlertDismissed?: (alertTitle: string, undo: () => void) => void;
}

const READ_STORAGE_KEY = 'ordyne_notifications_read_v1';
const DISMISSED_STORAGE_KEY = 'ordyne_notifications_dismissed_v1';

const loadStringArray = (key: string): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

export const NotificationsCenter: React.FC<NotificationsCenterProps> = ({
  projects,
  approvals,
  resources,
  selectedOrganisation,
  operationalRules,
  notificationsSettings,
  isDarkTheme = false,
  quietSurface = false,
  onNavigateAlert,
  onAlertDismissed,
}) => {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | NotificationCategory>('all');
  const [readIds, setReadIds] = useState<string[]>(() =>
    loadStringArray(READ_STORAGE_KEY)
  );
  const [dismissedIds, setDismissedIds] = useState<string[]>(() =>
    loadStringArray(DISMISSED_STORAGE_KEY)
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(readIds));
    } catch {
      // ignore quota errors
    }
  }, [readIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        DISMISSED_STORAGE_KEY,
        JSON.stringify(dismissedIds)
      );
    } catch {
      // ignore quota errors
    }
  }, [dismissedIds]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Compute real-time SLA escalations, conflicts, and schedule slip alerts from workspace state
  const allAlerts = useMemo<WorkspaceAlert[]>(() => {
    const items: WorkspaceAlert[] = [];
    const scopedProjects =
      selectedOrganisation === 'All Organisations'
        ? projects
        : projects.filter((p) => p.organisation === selectedOrganisation);
    const scopedProjectIds = new Set(scopedProjects.map((p) => p.id));
    const projectMap = new Map(projects.map((p) => [p.id, p]));

    const events = notificationsSettings?.events;
    const isChannelActive = (
      key: keyof OrdyneSettingsState['notifications']['events']
    ) => {
      if (!events) return true;
      const cfg = events[key];
      return Boolean(cfg && cfg.enabled && cfg.inApp);
    };

    // 1. Approval SLA Escalations & Breaches
    if (isChannelActive('pendingApprovals')) {
      const pendingApprovals = approvals.filter(
        (a) =>
          scopedProjectIds.has(a.projectId) &&
          (a.status === 'Pending' || a.status === 'Changes Requested')
      );

      for (const apr of pendingApprovals) {
        const daysUntilDue = parseIsoDayDiff(apr.dueDate, TODAY_ISO);
        const daysSinceSubmit = Math.max(
          0,
          parseIsoDayDiff(TODAY_ISO, apr.submittedDate)
        );
        const slaTarget = Math.max(1, operationalRules.approvalEscalationDays);
        const isOverdue = daysUntilDue < 0;
        const isSlaBreached = isOverdue || daysSinceSubmit >= slaTarget;
        const isDueSoon = daysUntilDue >= 0 && daysUntilDue <= 2;

        if (!isSlaBreached && !isDueSoon) continue;

        const proj = projectMap.get(apr.projectId);
        const overdueDays = Math.abs(daysUntilDue);
        const valueText = apr.amountInr ? ` · ${formatInrAmount(apr.amountInr)}` : '';

        items.push({
          id: `sla-${apr.id}-${apr.status}`,
          category: 'sla',
          severity: isOverdue || daysSinceSubmit > slaTarget ? 'critical' : 'warning',
          badge: isOverdue
            ? `SLA Breached · ${overdueDays}d overdue`
            : isSlaBreached
            ? `SLA Escalation · ${daysSinceSubmit}d open`
            : daysUntilDue === 0
            ? 'SLA Due Today'
            : `SLA Due in ${daysUntilDue}d`,
          title: `${apr.code}: ${apr.title}`,
          detail:
            apr.waitingActivity ||
            `Awaiting sign-off on ${proj?.name ?? apr.projectId}.`,
          meta: `${proj?.name ?? apr.projectId}${valueText}`,
          timestamp: `Due ${formatShortDate(apr.dueDate)}`,
          targetSection: 'approvals',
          approvalId: apr.id,
          rippleTaskId: apr.linkedTaskId,
        });
      }
    }

    // 2. Live Resource Conflicts & Maintenance Clashes (honors Settings rule & notification toggle)
    if (
      operationalRules.resourceConflictDetection &&
      isChannelActive('resourceConflicts')
    ) {
      const enrichedResources = getAllEnrichedResources(
        resources,
        projects,
        selectedOrganisation
      );
      const resourceIntel = computeResourceIntelligence(
        enrichedResources,
        projects,
        selectedOrganisation
      );

      for (const sig of resourceIntel) {
        if (
          sig.category !== 'double-booked' &&
          sig.category !== 'maintenance-conflict'
        ) {
          continue;
        }
        items.push({
          id: `res-${sig.id}`,
          category: 'conflict',
          severity: 'critical',
          badge:
            sig.category === 'maintenance-conflict'
              ? 'Maintenance Clash'
              : 'Allocation Conflict',
          title: sig.title,
          detail: sig.detail,
          meta: sig.resourceName ?? sig.projectName ?? 'Resource Schedule',
          timestamp: 'Active now',
          targetSection: 'resources',
          resourceId: sig.resourceId,
          rippleTaskId: sig.linkedTaskId,
        });
      }
    }

    // 3. Blocked & Overdue Tasks with Ripple Impact (honors overdue threshold & notification toggles)
    const allowOverdueTasks = isChannelActive('overdueTasks');
    const allowDelayedMaterials = isChannelActive('delayedMaterials');
    if (allowOverdueTasks || allowDelayedMaterials) {
      const enrichedTasks = getAllEnrichedTasks(
        projects,
        selectedOrganisation,
        operationalRules
      );
      for (const task of enrichedTasks) {
        if (task.statusLabel === 'Completed') continue;
        const isBlocked = task.statusLabel === 'Blocked';
        const isOverdue = task.isOverdue;
        if (!isBlocked && !isOverdue) continue;

        const isMaterialBlocker = task.blockerReason === 'Material delay';
        if (isMaterialBlocker && !allowDelayedMaterials) continue;
        if (!isMaterialBlocker && !allowOverdueTasks) continue;

        const downstreamCount =
          task.downstreamIds.length > 0
            ? Math.max(0, computeDownstreamRipple(task.id, enrichedTasks).length - 1)
            : 0;
        const daysOverdue = Math.max(0, parseIsoDayDiff(TODAY_ISO, task.dueDate));

        items.push({
          id: `task-${task.id}-${task.statusLabel}`,
          category: 'schedule',
          severity:
            isBlocked || daysOverdue >= operationalRules.overdueTaskThresholdDays
              ? 'critical'
              : 'warning',
          badge: isBlocked
            ? downstreamCount > 0
              ? `Blocked · ${downstreamCount} downstream`
              : 'Task Blocked'
            : `Schedule Slip · ${daysOverdue}d late`,
          title: `${task.code}: ${task.title}`,
          detail: isBlocked
            ? `${task.blockerReason ?? 'Work paused'}${
                downstreamCount > 0
                  ? ` — threatening ${downstreamCount} linked activities.`
                  : '.'
              }`
            : `Assigned to ${task.assignee} on ${task.projectName}.`,
          meta: `${task.projectName} · ${task.assignee}`,
          timestamp: task.dueLabel,
          targetSection: 'tasks',
          taskId: task.id,
          rippleTaskId: downstreamCount > 0 || isBlocked ? task.id : undefined,
        });
      }
    }

    // 4. At-Risk Projects Requiring Recovery Review
    if (isChannelActive('projectHealthChanges')) {
      for (const proj of scopedProjects) {
        if (proj.status === 'At Risk') {
          items.push({
            id: `proj-risk-${proj.id}`,
            category: 'schedule',
            severity: 'warning',
            badge: 'Project At Risk',
            title: `${proj.name} tracking behind baseline`,
            detail: `Next milestone "${proj.nextMilestone}" (${proj.nextMilestoneDue}) requires recovery review.`,
            meta: `${proj.id} · ${proj.organisation}`,
            timestamp: proj.updatedAgo,
            targetSection: 'operations',
            projectId: proj.id,
          });
        }
      }
    }

    const severityRank: Record<NotificationSeverity, number> = {
      critical: 0,
      warning: 1,
      info: 2,
    };
    const categoryRank: Record<NotificationCategory, number> = {
      sla: 0,
      conflict: 1,
      schedule: 2,
    };

    return items.sort((a, b) => {
      if (severityRank[a.severity] !== severityRank[b.severity]) {
        return severityRank[a.severity] - severityRank[b.severity];
      }
      return categoryRank[a.category] - categoryRank[b.category];
    });
  }, [
    projects,
    approvals,
    resources,
    selectedOrganisation,
    operationalRules,
    notificationsSettings,
  ]);

  const activeAlerts = useMemo(
    () => allAlerts.filter((a) => !dismissedIds.includes(a.id)),
    [allAlerts, dismissedIds]
  );

  const visibleAlerts = useMemo(() => {
    if (activeTab === 'all') return activeAlerts;
    return activeAlerts.filter((a) => a.category === activeTab);
  }, [activeAlerts, activeTab]);

  const unreadCount = useMemo(
    () => activeAlerts.filter((a) => !readIds.includes(a.id)).length,
    [activeAlerts, readIds]
  );

  const slaBreachCount = useMemo(
    () =>
      activeAlerts.filter((a) => a.category === 'sla' && a.severity === 'critical')
        .length,
    [activeAlerts]
  );

  const conflictCount = useMemo(
    () => activeAlerts.filter((a) => a.category === 'conflict').length,
    [activeAlerts]
  );

  const scheduleCount = useMemo(
    () => activeAlerts.filter((a) => a.category === 'schedule').length,
    [activeAlerts]
  );

  const slaCount = useMemo(
    () => activeAlerts.filter((a) => a.category === 'sla').length,
    [activeAlerts]
  );

  const markRead = (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleMarkAllRead = () => {
    setReadIds((prev) => {
      const merged = new Set(prev);
      activeAlerts.forEach((a) => merged.add(a.id));
      return Array.from(merged);
    });
  };

  const handleDismiss = (alert: WorkspaceAlert, e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissedIds((prev) => (prev.includes(alert.id) ? prev : [...prev, alert.id]));
    onAlertDismissed?.(alert.title, () => {
      setDismissedIds((prev) => prev.filter((item) => item !== alert.id));
    });
  };

  const handleRestoreDismissed = () => {
    setDismissedIds([]);
  };

  const handleSelectAlert = (alert: WorkspaceAlert, openRipple = false) => {
    markRead(alert.id);
    setOpen(false);
    onNavigateAlert(alert, openRipple);
  };

  const getAlertIcon = (alert: WorkspaceAlert) => {
    if (alert.category === 'sla') return FileCheck2;
    if (alert.category === 'conflict') return Users;
    if (alert.targetSection === 'operations') return Building2;
    return ListTodo;
  };

  const tabs: { key: 'all' | NotificationCategory; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: activeAlerts.length },
    { key: 'sla', label: 'SLA', count: slaCount },
    { key: 'conflict', label: 'Conflicts', count: conflictCount },
    { key: 'schedule', label: 'Schedule', count: scheduleCount },
  ];

  const dismissedInCurrentScope = allAlerts.length - activeAlerts.length;

  return (
    <div ref={containerRef} className="relative">
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={
          unreadCount > 0
            ? `${unreadCount} unread operational alerts & SLA escalations`
            : 'Notifications & SLA alerts'
        }
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] ${
          isDarkTheme
            ? open
              ? 'bg-[#1E2C35] border border-white/20 text-white'
              : 'bg-[#162128]/90 border border-white/12 text-[#C8D5DB] hover:bg-[#1E2C35] hover:text-white'
            : quietSurface
            ? open
              ? 'bg-white border border-[#0F766E]/45 text-[#0F766E]'
              : 'bg-white border border-[#E4E9E7] text-[#3F3F46] hover:border-[#0F766E]/40 hover:text-[#0F766E]'
            : open
            ? 'glass-pill bg-white text-[#0F766E]'
            : 'glass-pill text-[#2B333A] hover:bg-white'
        }`}
      >
        <Bell className="h-[15px] w-[15px] sm:h-[14px] sm:w-[14px] stroke-[1.8]" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#E5483B] px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white dark:ring-[#0C141A] tabular-nums"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Frosted Glass Notifications Center Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Notifications and SLA escalation alerts"
          className={`absolute right-0 top-[calc(100%+10px)] z-50 w-[min(92vw,420px)] overflow-hidden rounded-[20px] border backdrop-blur-2xl shadow-[0_24px_60px_-14px_rgba(12,28,36,0.28)] ${
            isDarkTheme
              ? 'border-white/12 bg-[#111A21]/95 text-[#EEF3F5]'
              : 'border-white/90 bg-white/95 text-[#171B1E]'
          }`}
        >
          {/* Header */}
          <div
            className={`flex items-center justify-between gap-2 border-b px-4 py-3 ${
              isDarkTheme ? 'border-white/10' : 'border-[#E7EFEF]'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-display text-[14px] font-semibold tracking-[-0.015em]">
                Alerts &amp; SLA Center
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#E5483B]/12 px-2 py-0.5 text-[10.5px] font-semibold text-[#C83E2B] dark:bg-[#E5483B]/20 dark:text-[#FF8D7A] tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    isDarkTheme
                      ? 'text-[#5EEAD4] hover:bg-white/8'
                      : 'text-[#0F766E] hover:bg-[#EAF4F2]'
                  }`}
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                  isDarkTheme
                    ? 'text-[#8E9DA6] hover:bg-white/10 hover:text-white'
                    : 'text-[#647178] hover:bg-[#EEF4F3] hover:text-[#171B1E]'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* SLA Escalation Summary Strip */}
          {(slaBreachCount > 0 || conflictCount > 0) && (
            <div
              className={`flex items-center justify-between gap-2 border-b px-4 py-2 text-[11.5px] ${
                isDarkTheme
                  ? 'border-white/8 bg-[#C83E2B]/14 text-[#FCA597]'
                  : 'border-[#F5D3CB]/80 bg-[#FFF5F2] text-[#A9311F]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {slaBreachCount > 0 && `${slaBreachCount} SLA escalation${slaBreachCount > 1 ? 's' : ''}`}
                  {slaBreachCount > 0 && conflictCount > 0 ? ' · ' : ''}
                  {conflictCount > 0 && `${conflictCount} active conflict${conflictCount > 1 ? 's' : ''}`}
                </span>
              </div>
              <span className="text-[10.5px] opacity-80 tabular-nums">
                SLA target: {operationalRules.approvalEscalationDays}d
              </span>
            </div>
          )}

          {/* Category Filter Tabs */}
          <div
            className={`flex items-center gap-1 border-b px-3 py-2 ${
              isDarkTheme ? 'border-white/8 bg-[#0D151B]/60' : 'border-[#EDF3F2] bg-[#F8FBFA]'
            }`}
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                    active
                      ? isDarkTheme
                        ? 'bg-[#1D2B34] text-[#5EEAD4]'
                        : 'bg-white text-[#0F766E] shadow-xs border border-[#DCE6E4]'
                      : isDarkTheme
                      ? 'text-[#8E9DA6] hover:text-white'
                      : 'text-[#52525B] hover:text-[#171B1E]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10.5px] opacity-75 tabular-nums">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Alerts Feed */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-[#EEF3F2] dark:divide-white/8">
            {visibleAlerts.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-[13px] font-medium">
                  All clear in this view
                </p>
                <p
                  className={`mt-1 text-[12px] ${
                    isDarkTheme ? 'text-[#8E9DA6]' : 'text-[#647178]'
                  }`}
                >
                  No unresolved SLA escalations, conflicts, or schedule alerts right now.
                </p>
              </div>
            ) : (
              visibleAlerts.map((alert) => {
                const isUnread = !readIds.includes(alert.id);
                const Icon = getAlertIcon(alert);
                const isCritical = alert.severity === 'critical';

                return (
                  <div
                    key={alert.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectAlert(alert)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectAlert(alert);
                      }
                    }}
                    className={`group relative flex gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                      isDarkTheme
                        ? isUnread
                          ? 'bg-[#16232C]/85 hover:bg-[#1B2B36]'
                          : 'bg-transparent hover:bg-[#16222B]/65'
                        : isUnread
                        ? 'bg-[#F4FAF9]/80 hover:bg-[#ECF6F4]'
                        : 'bg-white/60 hover:bg-[#F7FAFA]'
                    }`}
                  >
                    {/* Severity Icon */}
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${
                        isCritical
                          ? isDarkTheme
                            ? 'bg-[#C83E2B]/22 text-[#FF8D7A]'
                            : 'bg-[#FFF1EE] text-[#C83E2B]'
                          : isDarkTheme
                          ? 'bg-[#D97706]/22 text-[#FBBF24]'
                          : 'bg-[#FEF6E7] text-[#B45309]'
                      }`}
                    >
                      {isCritical && alert.category === 'sla' ? (
                        <Clock className="h-4 w-4" />
                      ) : isCritical && alert.category === 'conflict' ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>

                    {/* Alert Body */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.03em] ${
                            isCritical
                              ? isDarkTheme
                                ? 'text-[#FF8D7A]'
                                : 'text-[#C83E2B]'
                              : isDarkTheme
                              ? 'text-[#FBBF24]'
                              : 'text-[#B45309]'
                          }`}
                        >
                          {isUnread && (
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          )}
                          <span>{alert.badge}</span>
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`text-[11px] tabular-nums ${
                              isDarkTheme ? 'text-[#8E9DA6]' : 'text-[#647178]'
                            }`}
                          >
                            {alert.timestamp}
                          </span>
                          <button
                            type="button"
                            title="Dismiss alert"
                            aria-label="Dismiss alert"
                            onClick={(e) => handleDismiss(alert, e)}
                            className={`flex h-7 w-7 items-center justify-center rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 transition-opacity cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                              isDarkTheme
                                ? 'text-[#93A6B0] hover:bg-white/10 hover:text-white'
                                : 'text-[#647178] hover:bg-[#E7EFEF] hover:text-[#171B1E]'
                            }`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-[12.5px] font-medium leading-snug">
                        {alert.title}
                      </p>

                      <p
                        className={`text-[11.5px] leading-relaxed line-clamp-2 ${
                          isDarkTheme ? 'text-[#A6B4BC]' : 'text-[#52525B]'
                        }`}
                      >
                        {alert.detail}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                        <span
                          className={`truncate ${
                            isDarkTheme ? 'text-[#8E9DA6]' : 'text-[#647178]'
                          }`}
                        >
                          {alert.meta}
                        </span>

                        <div className="flex items-center gap-2 shrink-0">
                          {alert.rippleTaskId && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectAlert(alert, true);
                              }}
                              className={`inline-flex items-center gap-1 font-medium cursor-pointer hover:underline ${
                                isDarkTheme ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
                              }`}
                            >
                              <Cpu className="h-3 w-3" />
                              <span>Ripple</span>
                            </button>
                          )}
                          <span
                            className={`inline-flex items-center gap-0.5 font-medium ${
                              isDarkTheme ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
                            }`}
                          >
                            <span>Inspect</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {dismissedInCurrentScope > 0 && (
            <div
              className={`flex items-center justify-between border-t px-4 py-2 text-[11px] ${
                isDarkTheme
                  ? 'border-white/10 bg-[#0D151B]/75 text-[#8E9DA6]'
                  : 'border-[#E7EFEF] bg-[#F8FBFA] text-[#647178]'
              }`}
            >
              <span>
                {dismissedInCurrentScope} dismissed alert
                {dismissedInCurrentScope > 1 ? 's' : ''} hidden
              </span>
              <button
                type="button"
                onClick={handleRestoreDismissed}
                className={`inline-flex items-center gap-1 font-medium cursor-pointer hover:underline ${
                  isDarkTheme ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
                }`}
              >
                <RotateCcw className="h-3 w-3" />
                <span>Restore</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
