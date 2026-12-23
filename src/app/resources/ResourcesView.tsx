import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  RotateCcw,
  AlertTriangle,
  Wrench,
  Briefcase,
  Users,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import {
  ComputedResourceAvailability,
  ConstructionProject,
  EnterpriseResource,
  OrganisationName,
  RESOURCE_KINDS,
  ResourceAllocation,
  ResourceAvailabilityOverride,
  ResourceKind,
  getInitials,
} from '../../data/operations';
import {
  computeResourceIntelligence,
  computeResourceSummary,
  formatShortDate,
  getAllEnrichedResources,
} from '../../engine/metrics-engine';
import { ResourceTimeline } from '../../components/operations/ResourceTimeline';
import { ResourceDetailDrawer } from '../../components/operations/ResourceDetailDrawer';
import { AssignResourceInput, AssignResourceModal } from '../../components/operations/AssignResourceModal';
import {
  OrdyneButton,
  OrdyneSelect,
  PageHeader,
  ScrollableTableShell,
  SearchInput,
  SegmentedControl,
  SummaryStatStrip,
} from '../../components/ui';

interface ResourcesViewProps {
  resources: EnterpriseResource[];
  projects: ConstructionProject[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  onAssignResource: (input: AssignResourceInput) => void;
  onUpdateAssignment: (
    resourceId: string,
    assignmentId: string,
    updates: Partial<ResourceAllocation>
  ) => void;
  onRemoveAssignment: (resourceId: string, assignmentId: string) => void;
  onUpdateAvailability: (
    resourceId: string,
    override: ResourceAvailabilityOverride
  ) => void;
  onInspectRipple: (taskId: string) => void;
  focusedResourceRequest?: { id: string; nonce: number } | null;
  onConsumeFocusedResource?: () => void;
}

type RegisterStatusFilter = 'All' | 'Conflict' | 'Underutilised' | 'Healthy';

const AVAILABILITY_TEXT_CLASS: Record<ComputedResourceAvailability, string> = {
  Available: 'text-[#0F766E]',
  Assigned: 'text-[#27272A]',
  Overallocated: 'text-[#C83E2B]',
  Maintenance: 'text-[#B45309]',
  'On Leave': 'text-[#71717A]',
};

const INTEL_CATEGORY_LABEL: Record<string, string> = {
  'double-booked': 'Double-Booked',
  'maintenance-conflict': 'Maintenance Conflict',
  underutilised: 'Underutilised Capacity',
  'project-shortage': 'Project Shortage',
};

export const ResourcesView: React.FC<ResourcesViewProps> = ({
  resources,
  projects,
  selectedOrganisation,
  onAssignResource,
  onUpdateAssignment,
  onRemoveAssignment,
  onUpdateAvailability,
  onInspectRipple,
  focusedResourceRequest,
  onConsumeFocusedResource,
}) => {
  const [activeRegisterTab, setActiveRegisterTab] = useState<ResourceKind>('People');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'All' | ComputedResourceAvailability
  >('All');
  const [statusFilter, setStatusFilter] = useState<RegisterStatusFilter>('All');

  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const [focusedAssignmentId, setFocusedAssignmentId] = useState<string | null>(null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignPrefill, setAssignPrefill] = useState<{
    resourceId?: string;
    startDate?: string;
    endDate?: string;
  }>({});

  const scopedProjects = useMemo(
    () =>
      selectedOrganisation === 'All Organisations'
        ? projects
        : projects.filter((p) => p.organisation === selectedOrganisation),
    [projects, selectedOrganisation]
  );

  const enrichedResources = useMemo(
    () => getAllEnrichedResources(resources, projects, selectedOrganisation),
    [resources, projects, selectedOrganisation]
  );

  useEffect(() => {
    if (!focusedResourceRequest) return;
    const match = enrichedResources.find((r) => r.id === focusedResourceRequest.id);
    if (match) {
      setActiveRegisterTab(match.kind);
      setSearchQuery('');
      setProjectFilter('All');
      setSubCategoryFilter('All');
      setAvailabilityFilter('All');
      setStatusFilter('All');
      setSelectedResourceId(match.id);
    }
    onConsumeFocusedResource?.();
  }, [focusedResourceRequest, enrichedResources]);

  const summary = useMemo(
    () => computeResourceSummary(enrichedResources),
    [enrichedResources]
  );

  const intelligenceAlerts = useMemo(
    () =>
      computeResourceIntelligence(enrichedResources, projects, selectedOrganisation),
    [enrichedResources, projects, selectedOrganisation]
  );

  const selectedResource = useMemo(
    () => enrichedResources.find((r) => r.id === selectedResourceId) ?? null,
    [enrichedResources, selectedResourceId]
  );

  const tabResources = useMemo(
    () => enrichedResources.filter((r) => r.kind === activeRegisterTab),
    [enrichedResources, activeRegisterTab]
  );

  const subCategoryOptions = useMemo(() => {
    const vals = tabResources
      .map((r) =>
        activeRegisterTab === 'People'
          ? r.role ?? ''
          : activeRegisterTab === 'Equipment'
          ? r.equipmentCategory ?? ''
          : r.trade ?? ''
      )
      .filter(Boolean);
    return Array.from(new Set(vals)).sort((a, b) => a.localeCompare(b));
  }, [tabResources, activeRegisterTab]);

  const filteredRegisterRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabResources.filter((r) => {
      if (
        projectFilter !== 'All' &&
        !r.enrichedAssignments.some((a) => a.projectId === projectFilter)
      ) {
        return false;
      }

      if (subCategoryFilter !== 'All') {
        const sub =
          activeRegisterTab === 'People'
            ? r.role
            : activeRegisterTab === 'Equipment'
            ? r.equipmentCategory
            : r.trade;
        if (sub !== subCategoryFilter) return false;
      }

      if (
        availabilityFilter !== 'All' &&
        r.availabilityStatus !== availabilityFilter
      ) {
        return false;
      }

      if (statusFilter === 'Conflict' && !r.hasOverlapConflict && !r.hasMaintenanceConflict) {
        return false;
      }
      if (statusFilter === 'Underutilised' && r.activeUtilisationPct >= 50) {
        return false;
      }
      if (
        statusFilter === 'Healthy' &&
        (r.hasOverlapConflict || r.hasMaintenanceConflict || r.activeUtilisationPct < 50)
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          r.code,
          r.name,
          r.role ?? '',
          r.equipmentCategory ?? '',
          r.trade ?? '',
          r.contact ?? '',
          r.primaryProjectName ?? '',
          r.condition ?? '',
          r.contractStatus ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    tabResources,
    projectFilter,
    subCategoryFilter,
    availabilityFilter,
    statusFilter,
    searchQuery,
    activeRegisterTab,
  ]);

  const hasRegisterFilters =
    searchQuery.trim() !== '' ||
    projectFilter !== 'All' ||
    subCategoryFilter !== 'All' ||
    availabilityFilter !== 'All' ||
    statusFilter !== 'All';

  const resetRegisterFilters = () => {
    setSearchQuery('');
    setProjectFilter('All');
    setSubCategoryFilter('All');
    setAvailabilityFilter('All');
    setStatusFilter('All');
  };

  const timelineSectionRef = useRef<HTMLDivElement | null>(null);

  const handleOpenResourceDrawer = (resourceId: string, assignmentId?: string) => {
    const found = enrichedResources.find((r) => r.id === resourceId);
    if (found) {
      setActiveRegisterTab(found.kind);
    }
    setSelectedResourceId(resourceId);
    setFocusedAssignmentId(assignmentId ?? null);
  };

  const handleJumpToConflict = (resourceId?: string) => {
    const target =
      (resourceId
        ? enrichedResources.find((r) => r.id === resourceId)
        : undefined) ??
      enrichedResources.find(
        (r) => r.hasOverlapConflict || r.hasMaintenanceConflict
      );
    setStatusFilter('Conflict');
    if (target) {
      setActiveRegisterTab(target.kind);
      setSelectedResourceId(target.id);
      setFocusedAssignmentId(null);
    }
    timelineSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const handleOpenAssignModal = (
    resourceId?: string,
    startDate?: string,
    endDate?: string
  ) => {
    setAssignPrefill({ resourceId, startDate, endDate });
    setAssignModalOpen(true);
  };

  const registerTabs: {
    key: ResourceKind;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: 'People',
      label: 'People',
      count: enrichedResources.filter((r) => r.kind === 'People').length,
      icon: Users,
    },
    {
      key: 'Equipment',
      label: 'Equipment',
      count: enrichedResources.filter((r) => r.kind === 'Equipment').length,
      icon: Wrench,
    },
    {
      key: 'Contractors',
      label: 'Service Partners',
      count: enrichedResources.filter((r) => r.kind === 'Contractors').length,
      icon: Briefcase,
    },
  ];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Resources"
        description="Manage workforce, equipment and resource allocation across projects."
        actions={
          <>
            {summary.conflictCount > 0 && (
              <OrdyneButton
                variant="danger"
                onClick={() => handleJumpToConflict()}
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
              >
                <span className="tabular-nums">
                  {summary.conflictCount}{' '}
                  {summary.conflictCount === 1 ? 'conflict' : 'conflicts'} · Jump
                </span>
              </OrdyneButton>
            )}
            <OrdyneButton
              variant="primary"
              onClick={() => handleOpenAssignModal()}
              icon={<Plus className="h-3.5 w-3.5 stroke-[2.3]" />}
            >
              Assign Resource
            </OrdyneButton>
          </>
        }
      />

      <SummaryStatStrip
        variant="cards"
        items={[
          {
            id: 'personnel',
            label: 'Total Personnel',
            value: summary.totalPersonnel,
            meta: `${summary.trackedPeopleCount} leads · ${summary.contractorWorkforce} trade`,
            onClick: () => {
              setActiveRegisterTab('People');
              setSubCategoryFilter('All');
            },
          },
          {
            id: 'equipment',
            label: 'Active Equipment',
            value: summary.activeEquipment,
            meta: `${summary.totalEquipmentEntries} fleet classes`,
            metaTone: 'teal',
            onClick: () => {
              setActiveRegisterTab('Equipment');
              setSubCategoryFilter('All');
            },
          },
          {
            id: 'utilisation',
            label: 'Resource Utilisation',
            value: `${summary.avgUtilisationPct}%`,
            meta: `${summary.underutilisedCount} spare capacity`,
            metaTone: 'teal',
            active: statusFilter === 'Underutilised',
            onClick: () =>
              setStatusFilter((prev) =>
                prev === 'Underutilised' ? 'All' : 'Underutilised'
              ),
          },
          {
            id: 'conflicts',
            label: 'Allocation Conflicts',
            value: String(summary.conflictCount).padStart(2, '0'),
            meta: summary.conflictCount > 0 ? 'Jump to resolve' : 'All clear',
            metaTone: summary.conflictCount > 0 ? 'danger' : 'teal',
            active: statusFilter === 'Conflict',
            activeRingTone: 'danger',
            onClick: () => {
              if (statusFilter === 'Conflict') {
                setStatusFilter('All');
              } else {
                handleJumpToConflict();
              }
            },
          },
        ]}
      />

      {/* 3. HERO: Resource Allocation Timeline (TeamWeave + Procore inspired) */}
      <div ref={timelineSectionRef}>
        <ResourceTimeline
          resources={enrichedResources}
          projects={scopedProjects}
          selectedResourceId={selectedResourceId}
          onSelectResource={handleOpenResourceDrawer}
          onUpdateAssignment={onUpdateAssignment}
          onAssignGap={(resId, startIso, endIso) =>
            handleOpenAssignModal(resId, startIso, endIso)
          }
        />
      </div>

      {/* 4. Compact Ordyne Resource Intelligence Section */}
      <section
        aria-label="Ordyne resource intelligence"
        className="glass-panel rounded-[22px] p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-medium text-[#171B1E]">
              Ordyne Resource Intelligence
            </h2>
          </div>
          <span className="text-[11.5px] text-[#647178] tabular-nums">
            {intelligenceAlerts.length} active operational signals
          </span>
        </div>

        {intelligenceAlerts.length === 0 ? (
          <p className="rounded-[14px] border border-white bg-white/80 px-4 py-3 text-[12.5px] text-[#52525B]">
            No double-booked resources, maintenance clashes, or acute shortages detected across the active schedule.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {intelligenceAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex flex-col justify-between gap-2.5 rounded-[15px] border border-white/95 bg-white/86 p-3.5 transition-colors hover:bg-white"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        alert.severity === 'critical'
                          ? 'text-[#C83E2B]'
                          : alert.severity === 'warning'
                          ? 'text-[#B45309]'
                          : 'text-[#0F766E]'
                      }`}
                    >
                      {alert.severity === 'critical' && (
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                      )}
                      <span>{INTEL_CATEGORY_LABEL[alert.category]}</span>
                    </span>
                    {alert.projectId && (
                      <span className="font-mono-num text-[#71717A]">
                        {alert.projectId}
                      </span>
                    )}
                  </div>

                  <p className="text-[13px] font-medium text-[#171B1E] leading-snug">
                    {alert.title}
                  </p>
                  <p className="text-[12px] text-[#52525B] leading-relaxed">
                    {alert.detail}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF3F2] pt-2 text-[11.5px]">
                  {alert.resourceId ? (
                    <button
                      type="button"
                      onClick={() => handleJumpToConflict(alert.resourceId!)}
                      className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:text-[#0B5952] cursor-pointer"
                    >
                      <span>Jump to {alert.resourceName?.split(' ')[0]}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  ) : (
                    <span className="text-[#71717A]">{alert.projectName}</span>
                  )}

                  {alert.linkedTaskId && (
                    <button
                      type="button"
                      onClick={() => onInspectRipple(alert.linkedTaskId!)}
                      className="inline-flex items-center gap-1 text-[#52525B] hover:text-[#0F766E] cursor-pointer"
                    >
                      <Cpu className="h-3 w-3 text-[#0F766E]" />
                      <span>Ripple</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Unified Resource Register (People · Equipment · Contractors) */}
      <section
        aria-label="Resource register"
        className="glass-panel rounded-[22px] p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedControl
            ariaLabel="Resource register category tabs"
            variant="surface"
            value={activeRegisterTab}
            onChange={(key) => {
              setActiveRegisterTab(key);
              setSubCategoryFilter('All');
            }}
            options={registerTabs.map(({ key, label, count, icon: Icon }) => ({
              value: key,
              label,
              count,
              icon: <Icon className="h-3.5 w-3.5" />,
            }))}
          />

          <span className="text-[12px] text-[#52525B] tabular-nums">
            Showing <span className="font-medium text-[#18181B]">{filteredRegisterRows.length}</span>{' '}
            of {tabResources.length} {activeRegisterTab.toLowerCase()}
          </span>
        </div>

        {/* Search & Multi-Facet Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={`Search ${activeRegisterTab.toLowerCase()}, ID, project, or trade...`}
            ariaLabel="Search resource register"
            className="flex-1 min-w-[220px]"
          />

          {/* Project Filter */}
          <OrdyneSelect
            ariaLabel="Filter register by project"
            variant="glass"
            className="max-w-[215px]"
            menuMinWidth={240}
            value={projectFilter}
            onChange={(val) => setProjectFilter(val)}
            options={[
              { value: 'All', label: 'All Projects' },
              ...scopedProjects.map((p) => ({
                value: p.id,
                label: `${p.id} · ${p.name}`,
              })),
            ]}
          />

          {/* Sub-Category / Role / Trade Filter */}
          <OrdyneSelect
            ariaLabel="Filter register by category"
            variant="glass"
            className="max-w-[205px]"
            menuMinWidth={210}
            value={subCategoryFilter}
            onChange={(val) => setSubCategoryFilter(val)}
            options={[
              {
                value: 'All',
                label:
                  activeRegisterTab === 'People'
                    ? 'All Roles'
                    : activeRegisterTab === 'Equipment'
                    ? 'All Equipment Types'
                    : 'All Trades',
              },
              ...subCategoryOptions.map((opt) => ({ value: opt, label: opt })),
            ]}
          />

          {/* Availability Filter */}
          <OrdyneSelect
            ariaLabel="Filter register by availability"
            variant="glass"
            menuMinWidth={175}
            value={availabilityFilter}
            onChange={(val) =>
              setAvailabilityFilter(val as 'All' | ComputedResourceAvailability)
            }
            options={[
              { value: 'All', label: 'All Availability' },
              { value: 'Available', label: 'Available' },
              { value: 'Assigned', label: 'Assigned' },
              { value: 'Overallocated', label: 'Overallocated' },
              { value: 'Maintenance', label: 'Maintenance' },
              { value: 'On Leave', label: 'On Leave' },
            ]}
          />

          {/* Operational Status Filter */}
          <OrdyneSelect
            ariaLabel="Filter register by status"
            variant="glass"
            menuMinWidth={185}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as RegisterStatusFilter)}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Conflict', label: 'Conflict' },
              { value: 'Underutilised', label: 'Underutilised (<50%)' },
              { value: 'Healthy', label: 'Optimal Load' },
            ]}
          />

          {hasRegisterFilters && (
            <button
              type="button"
              onClick={resetRegisterFilters}
              className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border border-white/90 bg-white/75 hover:bg-white px-3 text-[12px] font-medium text-[#52525B] hover:text-[#18181B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Responsive Resource Register (Stacked Mobile Cards + Scroll-Hint Desktop Table) */}
        <div className="rounded-[16px] border border-white bg-white shadow-[0_8px_24px_-12px_rgba(18,36,42,0.08)] overflow-hidden">
          {filteredRegisterRows.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <p className="text-[14px] font-medium text-[#18181B]">
                No {activeRegisterTab.toLowerCase()} match the active filters
              </p>
              <p className="mt-1 text-[12.5px] text-[#647178]">
                Clear filters or switch tabs ({RESOURCE_KINDS.join(', ')}) to inspect other resources.
              </p>
              {hasRegisterFilters && (
                <button
                  type="button"
                  onClick={resetRegisterFilters}
                  className="mt-3.5 h-8 rounded-full border border-[#DCE5E3] bg-white hover:bg-[#F5F9F8] px-3.5 text-[12px] font-medium text-[#27272A] cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Stacked Resource Cards (< md) */}
              <div className="divide-y divide-[#F0F4F3] dark:divide-white/8 md:hidden">
                {filteredRegisterRows.map((res) => {
                  const isConflict = res.hasOverlapConflict || res.hasMaintenanceConflict;
                  const displayUtil = isConflict
                    ? Math.max(res.activeUtilisationPct, res.peakUtilisationPct)
                    : res.activeUtilisationPct;
                  const barWidth = Math.min(100, displayUtil);
                  const subtitle =
                    res.kind === 'People'
                      ? res.role
                      : res.kind === 'Equipment'
                      ? res.equipmentCategory
                      : res.trade;

                  return (
                    <div
                      key={res.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleOpenResourceDrawer(res.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenResourceDrawer(res.id);
                        }
                      }}
                      className={`p-4 space-y-2.5 transition-colors cursor-pointer focus:outline-none focus-visible:bg-[#F2FAF8] ${
                        selectedResourceId === res.id
                          ? 'bg-[#F2FAF8]'
                          : 'hover:bg-[#F8FBFA]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-medium ${
                              isConflict
                                ? 'bg-[#FFF1EE] text-[#C83E2B]'
                                : 'bg-[#EDF5F4] text-[#0F766E]'
                            }`}
                          >
                            {res.kind === 'People' ? (
                              getInitials(res.name)
                            ) : res.kind === 'Equipment' ? (
                              <Wrench className="h-3.5 w-3.5" />
                            ) : (
                              <Briefcase className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-[13.5px] text-[#18181B] truncate">
                              {res.name}
                            </p>
                            <p className="text-[11.5px] text-[#647178] truncate">
                              <span className="font-mono-num">{res.code}</span>
                              {subtitle ? ` · ${subtitle}` : ''}
                            </p>
                          </div>
                        </div>

                        {isConflict ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-[#C83E2B]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>Conflict</span>
                          </span>
                        ) : (
                          <span
                            className={`shrink-0 text-[11.5px] font-medium ${AVAILABILITY_TEXT_CLASS[res.availabilityStatus]}`}
                          >
                            {res.availabilityStatus}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="truncate text-[#3F3F46]">
                          {res.primaryProjectName ? (
                            <>
                              {res.primaryProjectName}
                              {res.enrichedAssignments.length > 1
                                ? ` · +${res.enrichedAssignments.length - 1}`
                                : ''}
                            </>
                          ) : (
                            <span className="text-[#71717A]">Unassigned</span>
                          )}
                        </span>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#EDF2F1]">
                            <div
                              className={`h-full rounded-full ${
                                displayUtil > 100 || isConflict
                                  ? 'bg-[#C83E2B]'
                                  : displayUtil >= 50
                                  ? 'bg-[#0F766E]'
                                  : 'bg-[#94A3B8]'
                              }`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                          <span
                            className={`text-[12px] font-medium tabular-nums ${
                              displayUtil > 100 || isConflict
                                ? 'text-[#C83E2B]'
                                : 'text-[#27272A]'
                            }`}
                          >
                            {displayUtil}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop & Tablet Dense Table with Horizontal Scroll Shadows */}
              <ScrollableTableShell className="hidden md:block" showMobileScrollHint={false}>
                <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#EBF0EE] text-[11.5px] font-medium text-[#647178]">
                  <th className="py-3 pl-4 pr-3">Resource</th>
                  <th className="px-3 py-3">
                    {activeRegisterTab === 'People'
                      ? 'Role'
                      : activeRegisterTab === 'Equipment'
                      ? 'Category'
                      : 'Trade'}
                  </th>
                  <th className="px-3 py-3">Assigned Project</th>
                  <th className="px-3 py-3">Availability</th>
                  <th className="px-3 py-3">Utilisation</th>
                  {activeRegisterTab === 'People' && (
                    <th className="px-3 py-3">Contact</th>
                  )}
                  {activeRegisterTab === 'Equipment' && (
                    <>
                      <th className="px-3 py-3">Condition</th>
                      <th className="px-3 py-3">Maintenance Date</th>
                    </>
                  )}
                  {activeRegisterTab === 'Contractors' && (
                    <>
                      <th className="px-3 py-3 text-right">Workforce Size</th>
                      <th className="px-3 py-3">Contract Status</th>
                    </>
                  )}
                  <th className="py-3 pl-3 pr-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0F4F3] text-[12.5px]">
                {filteredRegisterRows.map((res) => {
                  const isConflict = res.hasOverlapConflict || res.hasMaintenanceConflict;
                  const displayUtil = isConflict
                    ? Math.max(res.activeUtilisationPct, res.peakUtilisationPct)
                    : res.activeUtilisationPct;
                  const barWidth = Math.min(100, displayUtil);

                  return (
                    <tr
                      key={res.id}
                      onClick={() => handleOpenResourceDrawer(res.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenResourceDrawer(res.id);
                        }
                      }}
                      tabIndex={0}
                      className={`group transition-colors cursor-pointer focus:outline-none focus-visible:bg-[#F2FAF8] ${
                        selectedResourceId === res.id
                          ? 'bg-[#F2FAF8]'
                          : 'hover:bg-[#F8FBFA]'
                      }`}
                    >
                      {/* Resource Name & Code */}
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-medium ${
                              isConflict
                                ? 'bg-[#FFF1EE] text-[#C83E2B]'
                                : 'bg-[#EDF5F4] text-[#0F766E]'
                            }`}
                          >
                            {res.kind === 'People' ? (
                              getInitials(res.name)
                            ) : res.kind === 'Equipment' ? (
                              <Wrench className="h-3.5 w-3.5" />
                            ) : (
                              <Briefcase className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors truncate">
                              {res.name}
                            </p>
                            <span className="font-mono-num text-[11px] text-[#71717A]">
                              {res.code}
                              {res.kind === 'People' && res.crewSize
                                ? ` · ${res.crewSize} staff`
                                : res.kind === 'Equipment' && res.unitCount
                                ? ` · ${res.unitCount} units`
                                : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Role / Equipment Category / Trade */}
                      <td className="px-3 py-3 text-[#3F3F46] whitespace-nowrap">
                        {res.kind === 'People'
                          ? res.role
                          : res.kind === 'Equipment'
                          ? res.equipmentCategory
                          : res.trade}
                      </td>

                      {/* Assigned Project */}
                      <td className="px-3 py-3 max-w-[230px]">
                        {res.primaryProjectName ? (
                          <div>
                            <p className="truncate font-medium text-[#27272A]">
                              {res.primaryProjectName}
                            </p>
                            <span className="text-[11px] text-[#71717A] tabular-nums">
                              {res.primaryProjectId}
                              {res.enrichedAssignments.length > 1
                                ? ` · +${res.enrichedAssignments.length - 1} scheduled`
                                : ''}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#71717A]">Unassigned</span>
                        )}
                      </td>

                      {/* Availability */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`font-medium ${AVAILABILITY_TEXT_CLASS[res.availabilityStatus]}`}
                        >
                          {res.availabilityStatus}
                        </span>
                      </td>

                      {/* Utilisation Bar + Percentage */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#EDF2F1]">
                            <div
                              className={`h-full rounded-full ${
                                displayUtil > 100 || isConflict
                                  ? 'bg-[#C83E2B]'
                                  : displayUtil >= 50
                                  ? 'bg-[#0F766E]'
                                  : 'bg-[#94A3B8]'
                              }`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                          <span
                            className={`text-[12px] font-medium tabular-nums ${
                              displayUtil > 100 || isConflict
                                ? 'text-[#C83E2B]'
                                : 'text-[#27272A]'
                            }`}
                          >
                            {displayUtil}%
                          </span>
                        </div>
                      </td>

                      {/* Category-Specific Columns */}
                      {activeRegisterTab === 'People' && (
                        <td className="px-3 py-3 text-[12px] text-[#52525B] whitespace-nowrap">
                          {res.contact ?? '—'}
                        </td>
                      )}

                      {activeRegisterTab === 'Equipment' && (
                        <>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span
                              className={`font-medium ${
                                res.condition === 'Service Due'
                                  ? 'text-[#B45309]'
                                  : 'text-[#27272A]'
                              }`}
                            >
                              {res.condition ?? 'Good'}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-[#52525B] tabular-nums whitespace-nowrap">
                            {res.maintenanceDate
                              ? formatShortDate(res.maintenanceDate)
                              : 'Not scheduled'}
                          </td>
                        </>
                      )}

                      {activeRegisterTab === 'Contractors' && (
                        <>
                          <td className="px-3 py-3 text-right font-medium text-[#18181B] tabular-nums whitespace-nowrap">
                            {res.workforceSize ?? 0} workers
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span
                              className={`font-medium ${
                                res.contractStatus === 'Renewal Due'
                                  ? 'text-[#B45309]'
                                  : res.contractStatus === 'Mobilising'
                                  ? 'text-[#52525B]'
                                  : 'text-[#0F766E]'
                              }`}
                            >
                              {res.contractStatus ?? 'Active'}
                            </span>
                          </td>
                        </>
                      )}

                      {/* Operational Status */}
                      <td className="py-3 pl-3 pr-4 whitespace-nowrap">
                        {isConflict ? (
                          <span className="inline-flex items-center gap-1 font-medium text-[#C83E2B]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>Conflict</span>
                          </span>
                        ) : res.activeUtilisationPct < 50 ? (
                          <span className="text-[#52525B]">Spare capacity</span>
                        ) : (
                          <span className="font-medium text-[#0F766E]">Optimal</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
              </ScrollableTableShell>
            </>
          )}
        </div>
      </section>

      {/* Right-Side Resource Detail & Reassignment Drawer */}
      <ResourceDetailDrawer
        resource={selectedResource}
        focusedAssignmentId={focusedAssignmentId}
        projects={scopedProjects}
        onClose={() => {
          setSelectedResourceId(null);
          setFocusedAssignmentId(null);
        }}
        onUpdateAvailability={onUpdateAvailability}
        onUpdateAssignment={onUpdateAssignment}
        onRemoveAssignment={onRemoveAssignment}
        onOpenAssignModal={(resId) => handleOpenAssignModal(resId)}
        onInspectRipple={onInspectRipple}
      />

      {/* Assign Resource Modal */}
      <AssignResourceModal
        open={assignModalOpen}
        resources={enrichedResources}
        projects={scopedProjects}
        defaultResourceId={assignPrefill.resourceId}
        defaultStartDate={assignPrefill.startDate}
        defaultEndDate={assignPrefill.endDate}
        onClose={() => setAssignModalOpen(false)}
        onAssign={onAssignResource}
      />
    </div>
  );
};
