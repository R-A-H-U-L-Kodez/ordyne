import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Plus,
  Search,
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
} from '../data/operationsData';
import { ProjectDetailWorkspace } from './ProjectDetailWorkspace';
import { NewProjectModal } from './NewProjectModal';
import { OrdyneSelect } from './OrdyneSelect';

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
      {/* 1. Header: Operations, description, Organisation selector & New Project */}
      <div className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#171B1E] leading-[1.12]">
            Operations
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#52525B]">
            Manage and monitor operational initiatives across every business unit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          <button
            type="button"
            onClick={() => setNewProjectOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8663A]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.3]" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* 2. Summary: Total projects, On track, Attention, Completed */}
      <div className="glass-panel rounded-[18px] p-1.5 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#18181B]/8">
        <button
          type="button"
          onClick={() => setStatusFilter('All')}
          className={`flex items-center justify-between px-4 py-2.5 text-left rounded-[13px] transition-colors cursor-pointer ${
            statusFilter === 'All' ? 'bg-white/75' : 'hover:bg-white/45'
          }`}
        >
          <div>
            <span className="block text-[11.5px] text-[#52525B]">Total Projects</span>
            <span className="mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {summary.total}
            </span>
          </div>
          <span className="text-[11px] text-[#71717A]">Portfolio</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === 'On Track' ? 'All' : 'On Track'))
          }
          className={`flex items-center justify-between px-4 py-2.5 text-left rounded-[13px] transition-colors cursor-pointer ${
            statusFilter === 'On Track' ? 'bg-white/75' : 'hover:bg-white/45'
          }`}
        >
          <div>
            <span className="flex items-center gap-1.5 text-[11.5px] text-[#52525B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
              <span>On Track</span>
            </span>
            <span className="mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {summary.onTrack}
            </span>
          </div>
          <span className="text-[11px] font-medium text-[#0F766E] tabular-nums">
            {summary.total > 0 ? Math.round((summary.onTrack / summary.total) * 100) : 0}%
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === 'Needs Attention' ? 'All' : 'Needs Attention'
            )
          }
          className={`flex items-center justify-between px-4 py-2.5 text-left rounded-[13px] transition-colors cursor-pointer ${
            statusFilter === 'Needs Attention' ||
            statusFilter === 'Attention' ||
            statusFilter === 'At Risk'
              ? 'bg-white/75'
              : 'hover:bg-white/45'
          }`}
        >
          <div>
            <span className="flex items-center gap-1.5 text-[11.5px] text-[#52525B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
              <span>Attention</span>
            </span>
            <span className="mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {summary.attention}
            </span>
          </div>
          <span className="text-[11px] font-medium text-[#C83E2B] tabular-nums">
            {summary.atRisk} at risk
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === 'Completed' ? 'All' : 'Completed'))
          }
          className={`flex items-center justify-between px-4 py-2.5 text-left rounded-[13px] transition-colors cursor-pointer ${
            statusFilter === 'Completed' ? 'bg-white/75' : 'hover:bg-white/45'
          }`}
        >
          <div>
            <span className="flex items-center gap-1.5 text-[11.5px] text-[#52525B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#71717A]" />
              <span>Completed</span>
            </span>
            <span className="mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {summary.completed}
            </span>
          </div>
          <span className="text-[11px] text-[#71717A]">Handed over</span>
        </button>
      </div>

      {/* 3 & 4. Filters + Streamlined Portfolio Table (Project Name, Owner, Progress, Status, Deadline) */}
      <section
        aria-label="Project portfolio"
        className="glass-panel rounded-[22px] p-4 sm:p-5 flex flex-1 flex-col gap-4"
      >
        {/* Filters Bar */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[210px] max-w-[300px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="h-9 w-full rounded-[10px] border border-white/90 bg-white/85 pl-8.5 pr-3 text-[12.5px] text-[#18181B] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
            </div>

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

            <div
              role="group"
              aria-label="Portfolio view mode"
              className="inline-flex rounded-[10px] border border-white/90 bg-white/80 p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-pressed={viewMode === 'table'}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#0F766E] text-white font-medium'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                aria-pressed={viewMode === 'grouped'}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[12px] transition-colors cursor-pointer ${
                  viewMode === 'grouped'
                    ? 'bg-[#0F766E] text-white font-medium'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" />
                <span>Grouped</span>
              </button>
            </div>
          </div>
        </div>

        {/* Light Frosted-White Portfolio Surface (matching Overview Live Site Activity) */}
        <div className="flex-1 overflow-hidden rounded-[16px] bg-white/88 border border-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
          {filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <p className="text-[14px] font-medium text-[#18181B]">
                No projects match your current filters
              </p>
              <p className="mt-1 text-[12.5px] text-[#71717A]">
                Try clearing a filter or searching by a different project name or manager.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-full border border-[#E4E4E7] bg-white px-4 py-1.5 text-[12px] font-medium text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
              >
                Reset filters
              </button>
            </div>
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
