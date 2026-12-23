import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Plus,
  List,
  LayoutList,
  X,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
} from 'lucide-react';
import {
  ConstructionProject,
  ORGANISATIONS,
  OrganisationName,
  ProjectStatus,
  ProjectTask,
} from '../../data/operations';
import { ProjectDetailWorkspace } from '../../components/operations/ProjectDetailWorkspace';
import { NewProjectModal } from '../../components/operations/NewProjectModal';
import {
  EmptyState,
  OrdyneButton,
  OrdyneSelect,
  PageHeader,
  SearchInput,
  SegmentedControl,
  SummaryStatStrip,
} from '../../components/ui';

interface OperationsViewProps {
  projects: ConstructionProject[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  onChangeOrganisation: (org: OrganisationName | 'All Organisations') => void;
  onCreateProject: (project: {
    name: string;
    organisation: OrganisationName;
    sector: ConstructionProject['sector'];
    location: string;
    manager: string;
    budgetAllocatedCr: number;
    startDate: string;
    expectedCompletion: string;
    status: ProjectStatus;
  }) => void;
  onToggleTask: (projectId: string, taskId: string) => void;
  onAddTask: (
    projectId: string,
    title: string,
    priority: ProjectTask['priority'],
    assignee: string
  ) => void;
  onCycleRiskStatus: (projectId: string, riskId: string) => void;
  focusedProjectRequest?: { id: string; nonce: number } | null;
  onConsumeFocusedProject?: () => void;
  teamDirectory?: string[];
}

type DateFilterOption =
  | 'All Dates'
  | 'Completing 2026'
  | 'Completing 2027'
  | 'Started 2025'
  | 'Started 2024';

type PortfolioViewMode = 'table' | 'grouped';

const STATUS_DOT_STYLES: Record<ProjectStatus, string> = {
  'On Track': 'bg-[#0F766E]',
  Attention: 'bg-[#D97706]',
  'At Risk': 'bg-[#DC2626]',
  Completed: 'bg-[#71717A]',
};

const STATUS_TEXT_STYLES: Record<ProjectStatus, string> = {
  'On Track': 'text-[#0F766E]',
  Attention: 'text-[#B45309]',
  'At Risk': 'text-[#C83E2B]',
  Completed: 'text-[#52525B]',
};

export const OperationsView: React.FC<OperationsViewProps> = ({
  projects,
  selectedOrganisation,
  onChangeOrganisation,
  onCreateProject,
  onToggleTask,
  onAddTask,
  onCycleRiskStatus,
  focusedProjectRequest,
  onConsumeFocusedProject,
  teamDirectory,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus | 'Needs Attention'>('All');
  const [managerFilter, setManagerFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('All Dates');
  const [viewMode, setViewMode] = useState<PortfolioViewMode>('table');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  useEffect(() => {
    if (!focusedProjectRequest) return;
    if (projects.some((p) => p.id === focusedProjectRequest.id)) {
      setSelectedProjectId(focusedProjectRequest.id);
    }
    onConsumeFocusedProject?.();
  }, [focusedProjectRequest, projects]);

  const orgProjects = useMemo(() => {
    if (selectedOrganisation === 'All Organisations') return projects;
    return projects.filter((p) => p.organisation === selectedOrganisation);
  }, [projects, selectedOrganisation]);

  const managers = useMemo(() => {
    return Array.from(new Set(orgProjects.map((p) => p.manager))).sort();
  }, [orgProjects]);

  const summary = useMemo(() => {
    const total = orgProjects.length;
    const onTrack = orgProjects.filter((p) => p.status === 'On Track').length;
    const attention = orgProjects.filter(
      (p) => p.status === 'Attention' || p.status === 'At Risk'
    ).length;
    const atRisk = orgProjects.filter((p) => p.status === 'At Risk').length;
    const completed = orgProjects.filter((p) => p.status === 'Completed').length;
    return { total, onTrack, attention, atRisk, completed };
  }, [orgProjects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orgProjects.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.id} ${p.manager} ${p.location} ${p.sector}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter === 'Needs Attention') {
        if (p.status !== 'Attention' && p.status !== 'At Risk') return false;
      } else if (statusFilter !== 'All' && p.status !== statusFilter) {
        return false;
      }
      if (managerFilter !== 'All' && p.manager !== managerFilter) {
        return false;
      }
      if (dateFilter === 'Completing 2026' && p.completionYear !== 2026) return false;
      if (dateFilter === 'Completing 2027' && p.completionYear !== 2027) return false;
      if (dateFilter === 'Started 2025' && p.startYear !== 2025) return false;
      if (dateFilter === 'Started 2024' && p.startYear !== 2024) return false;
      return true;
    });
  }, [orgProjects, searchQuery, statusFilter, managerFilter, dateFilter]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  // Clicking a project navigates directly inside the project workspace carrying the exact same Ordyne UI
  if (selectedProject) {
    return (
      <ProjectDetailWorkspace
        project={selectedProject}
        onBack={() => setSelectedProjectId(null)}
        onToggleTask={onToggleTask}
        onAddTask={onAddTask}
        onCycleRiskStatus={onCycleRiskStatus}
      />
    );
  }

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'All' ||
    managerFilter !== 'All' ||
    dateFilter !== 'All Dates';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setManagerFilter('All');
    setDateFilter('All Dates');
  };

  const groupedOrder: ProjectStatus[] = ['At Risk', 'Attention', 'On Track', 'Completed'];

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Operations"
        description="Manage and monitor operational initiatives across every business unit."
        actions={
          <>
            <OrdyneSelect
              ariaLabel="Select organisation"
              variant="glass"
              icon={<Building2 className="h-3.5 w-3.5" />}
              menuMinWidth={230}
              value={selectedOrganisation}
              onChange={(val) => {
                onChangeOrganisation(val as OrganisationName | 'All Organisations');
                setManagerFilter('All');
              }}
              options={[
                ...ORGANISATIONS.map((org) => ({ value: org, label: org })),
                { value: 'All Organisations', label: 'All Organisations' },
              ]}
            />
            <OrdyneButton
              variant="primary"
              onClick={() => setNewProjectOpen(true)}
              icon={<Plus className="h-3.5 w-3.5 stroke-[2.3]" />}
            >
              New Project
            </OrdyneButton>
          </>
        }
      />

      <SummaryStatStrip
        items={[
          {
            id: 'total',
            label: 'Total Projects',
            value: summary.total,
            meta: 'Portfolio',
            active: statusFilter === 'All',
            onClick: () => setStatusFilter('All'),
          },
          {
            id: 'on-track',
            label: 'On Track',
            value: summary.onTrack,
            dotColorClass: 'bg-[#0F766E]',
            meta: `${summary.total > 0 ? Math.round((summary.onTrack / summary.total) * 100) : 0}%`,
            metaTone: 'teal',
            active: statusFilter === 'On Track',
            onClick: () =>
              setStatusFilter((prev) => (prev === 'On Track' ? 'All' : 'On Track')),
          },
          {
            id: 'attention',
            label: 'Attention',
            value: summary.attention,
            dotColorClass: 'bg-[#D97706]',
            meta: `${summary.atRisk} at risk`,
            metaTone: 'danger',
            active:
              statusFilter === 'Needs Attention' ||
              statusFilter === 'Attention' ||
              statusFilter === 'At Risk',
            onClick: () =>
              setStatusFilter((prev) =>
                prev === 'Needs Attention' ? 'All' : 'Needs Attention'
              ),
          },
          {
            id: 'completed',
            label: 'Completed',
            value: summary.completed,
            dotColorClass: 'bg-[#71717A]',
            meta: 'Handed over',
            active: statusFilter === 'Completed',
            onClick: () =>
              setStatusFilter((prev) => (prev === 'Completed' ? 'All' : 'Completed')),
          },
        ]}
      />

      {/* 3 & 4. Filters + Streamlined Portfolio Table */}
      <section
        aria-label="Project portfolio"
        className="glass-panel rounded-[22px] p-4 sm:p-5 flex flex-1 flex-col gap-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search projects..."
              className="flex-1 min-w-[210px] max-w-[300px]"
            />

            <OrdyneSelect
              ariaLabel="Filter by status"
              variant="glass"
              menuMinWidth={195}
              value={statusFilter}
              onChange={(val) =>
                setStatusFilter(val as 'All' | ProjectStatus | 'Needs Attention')
              }
              options={[
                { value: 'All', label: 'All Statuses' },
                { value: 'On Track', label: 'On Track' },
                { value: 'Needs Attention', label: 'Attention & At Risk' },
                { value: 'Attention', label: 'Attention' },
                { value: 'At Risk', label: 'At Risk' },
                { value: 'Completed', label: 'Completed' },
              ]}
            />

            <OrdyneSelect
              ariaLabel="Filter by project manager"
              variant="glass"
              menuMinWidth={195}
              value={managerFilter}
              onChange={(val) => setManagerFilter(val)}
              options={[
                { value: 'All', label: 'All Managers' },
                ...managers.map((m) => ({ value: m, label: m })),
              ]}
            />

            <OrdyneSelect
              ariaLabel="Filter by date"
              variant="glass"
              icon={<Calendar className="h-3.5 w-3.5" />}
              menuMinWidth={185}
              value={dateFilter}
              onChange={(val) => setDateFilter(val as DateFilterOption)}
              options={[
                { value: 'All Dates', label: 'All Dates' },
                { value: 'Completing 2026', label: 'Completing 2026' },
                { value: 'Completing 2027', label: 'Completing 2027' },
                { value: 'Started 2025', label: 'Started 2025' },
                { value: 'Started 2024', label: 'Started 2024' },
              ]}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-medium text-[#52525B] hover:bg-white/75 hover:text-[#18181B] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-[12px] text-[#52525B] tabular-nums">
              {filteredProjects.length} of {orgProjects.length} projects
            </span>

            <SegmentedControl
              ariaLabel="Portfolio view mode"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'table', label: 'List', icon: <List className="h-3.5 w-3.5" /> },
                { value: 'grouped', label: 'Grouped', icon: <LayoutList className="h-3.5 w-3.5" /> },
              ]}
            />
          </div>
        </div>

        {/* Light Frosted-White Portfolio Surface */}
        <div className="flex-1 overflow-hidden rounded-[16px] bg-white/88 border border-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
          {filteredProjects.length === 0 ? (
            <EmptyState
              title="No projects match your current filters"
              description="Try clearing a filter or searching by a different project name or manager."
              actionLabel="Reset filters"
              onAction={resetFilters}
              className="border-0 bg-transparent py-14"
            />
          ) : viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EBF0F1] text-[11.5px] font-normal text-[#7A848B]">
                    <th className="px-5 py-3 font-normal w-[38%]">Project Name</th>
                    <th className="px-4 py-3 font-normal w-[20%]">Owner</th>
                    <th className="px-4 py-3 font-normal w-[16%]">Progress</th>
                    <th className="px-4 py-3 font-normal w-[13%]">Status</th>
                    <th className="px-5 py-3 font-normal text-right w-[13%]">Deadline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3F4] text-[13px]">
                  {filteredProjects.map((project) => (
                    <tr
                      key={project.id}
                      onClick={() => setSelectedProjectId(project.id)}
                      className="group transition-colors hover:bg-white cursor-pointer"
                    >
                      {/* Project Name + ID */}
                      <td className="px-5 py-3.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                              {project.name}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#0F766E] opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-[#71717A]">
                            <span className="font-mono-num text-[#52525B]">{project.id}</span>
                            <span>·</span>
                            <span className="truncate">{project.location}</span>
                          </div>
                        </div>
                      </td>

                      {/* Owner */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4F3] text-[10.5px] font-medium text-[#0F766E]">
                            {project.managerInitials}
                          </span>
                          <span className="truncate text-[#27272A]">{project.manager}</span>
                        </div>
                      </td>

                      {/* Progress */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-[5px] w-20 overflow-hidden rounded-full bg-[#E5ECEB]">
                            <div
                              className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                              style={{ width: `${project.progressPct}%` }}
                            />
                          </div>
                          <span className="text-[12.5px] font-medium text-[#18181B] tabular-nums">
                            {project.progressPct}%
                          </span>
                        </div>
                      </td>

                      {/* Status (color highlight, no box) */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${STATUS_TEXT_STYLES[project.status]}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_STYLES[project.status]}`}
                          />
                          {project.status}
                        </span>
                      </td>

                      {/* Deadline */}
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="text-[12.5px] text-[#18181B] tabular-nums">
                          {project.expectedCompletion}
                        </div>
                        {project.delayCallout && (
                          <div
                            title={project.delayCallout}
                            className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#C83E2B]"
                          >
                            <AlertTriangle className="h-2.5 w-2.5" />
                            <span>Delayed</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="divide-y divide-[#E8EFF0]">
              {groupedOrder.map((statusKey) => {
                const groupItems = filteredProjects.filter((p) => p.status === statusKey);
                if (groupItems.length === 0) return null;
                return (
                  <div key={statusKey}>
                    <div className="flex items-center justify-between bg-white/60 px-5 py-2.5 border-b border-[#EFF3F4]">
                      <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#18181B]">
                        <span
                          className={`h-2 w-2 rounded-full ${STATUS_DOT_STYLES[statusKey]}`}
                        />
                        <span>{statusKey}</span>
                        <span className="font-normal text-[#71717A] tabular-nums">
                          {groupItems.length}
                        </span>
                      </div>
                    </div>

                    <div className="divide-y divide-[#EFF3F4]">
                      {groupItems.map((project) => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => setSelectedProjectId(project.id)}
                          className="group flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors hover:bg-white sm:flex-row sm:items-center sm:justify-between cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono-num text-[11.5px] text-[#71717A] shrink-0 w-[62px]">
                              {project.id}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-medium text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                                {project.name}
                              </p>
                              <p className="truncate text-[11.5px] text-[#71717A]">
                                {project.manager} · {project.location}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-5 shrink-0 text-[12px]">
                            <div className="flex items-center gap-2">
                              <div className="h-[4.5px] w-16 overflow-hidden rounded-full bg-[#E5ECEB]">
                                <div
                                  className="h-full rounded-full bg-[#0F766E]"
                                  style={{ width: `${project.progressPct}%` }}
                                />
                              </div>
                              <span className="w-8 font-medium text-[#18181B] tabular-nums">
                                {project.progressPct}%
                              </span>
                            </div>

                            <span className="text-[#52525B] tabular-nums w-[86px] text-right">
                              {project.expectedCompletion}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <NewProjectModal
        open={newProjectOpen}
        defaultOrganisation={
          selectedOrganisation === 'All Organisations'
            ? 'Stratos Operations'
            : selectedOrganisation
        }
        managers={teamDirectory}
        onClose={() => setNewProjectOpen(false)}
        onCreateProject={onCreateProject}
      />
    </div>
  );
};
