import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  RotateCcw,
  SlidersHorizontal,
  Cpu,
  AlertTriangle,
} from 'lucide-react';
import {
  APPROVAL_CATEGORIES,
  ApprovalCategory,
  ApprovalStatus,
  ConstructionProject,
  OperationalApproval,
  OrganisationName,
  formatInrAmount,
  getInitials,
} from '../data/operationsData';
import {
  EnrichedApproval,
  TODAY_ISO,
  computeApprovalSummary,
  formatShortDate,
  getAllEnrichedApprovals,
  isApprovalPendingState,
} from '../data/operationsEngine';
import { ApprovalDetailPane } from './ApprovalDetailPane';
import { CreateApprovalInput, CreateApprovalModal } from './CreateApprovalModal';
import { OrdyneSelect } from './OrdyneSelect';

interface ApprovalsViewProps {
  approvals: OperationalApproval[];
  projects: ConstructionProject[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  onCreateApproval: (input: CreateApprovalInput) => void;
  onDecision: (
    approvalId: string,
    decision: 'Approved' | 'Rejected' | 'Changes Requested',
    comment: string
  ) => void;
  onInspectRipple: (taskId: string, approvalId: string) => void;
  focusedApprovalRequest?: { id: string; nonce: number } | null;
  onConsumeFocusedApproval?: () => void;
  teamDirectory?: string[];
  primaryUserName?: string;
}

type QuickFilterKey = 'all' | 'pending' | 'overdue' | 'approved' | 'rejected';
type DateFilterKey =
  | 'All Dates'
  | 'Overdue'
  | 'Due Today'
  | 'Due This Week'
  | 'Submitted This Month';
type SortOption = 'due-asc' | 'amount-desc' | 'submitted-desc' | 'status';

const STATUS_TEXT_CLASS: Record<ApprovalStatus, string> = {
  Pending: 'text-[#B45309]',
  'Changes Requested': 'text-[#B45309]',
  Approved: 'text-[#0F766E]',
  Rejected: 'text-[#C83E2B]',
};

const STATUS_ORDER: Record<ApprovalStatus, number> = {
  Pending: 0,
  'Changes Requested': 1,
  Approved: 2,
  Rejected: 3,
};

export const ApprovalsView: React.FC<ApprovalsViewProps> = ({
  approvals,
  projects,
  selectedOrganisation,
  onCreateApproval,
  onDecision,
  onInspectRipple,
  focusedApprovalRequest,
  onConsumeFocusedApproval,
  teamDirectory,
  primaryUserName,
}) => {
  const [quickFilter, setQuickFilter] = useState<QuickFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ApprovalCategory | 'All'>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [requesterFilter, setRequesterFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<DateFilterKey>('All Dates');
  const [sortBy, setSortBy] = useState<SortOption>('due-asc');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedApprovalId, setSelectedApprovalId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const scopedProjects = useMemo(
    () =>
      selectedOrganisation === 'All Organisations'
        ? projects
        : projects.filter((p) => p.organisation === selectedOrganisation),
    [projects, selectedOrganisation]
  );

  const allEnriched = useMemo(
    () => getAllEnrichedApprovals(approvals, projects, selectedOrganisation),
    [approvals, projects, selectedOrganisation]
  );

  const summary = useMemo(() => computeApprovalSummary(allEnriched), [allEnriched]);

  const requesters = useMemo(() => {
    const unique = Array.from(new Set(allEnriched.map((a) => a.requestedBy)));
    return unique.sort((a, b) => a.localeCompare(b));
  }, [allEnriched]);

  const filteredApprovals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const currentMonthPrefix = TODAY_ISO.slice(0, 7);

    const list = allEnriched.filter((item) => {
      if (quickFilter === 'pending' && !isApprovalPendingState(item.status)) {
        return false;
      }
      if (quickFilter === 'overdue' && !item.isOverdue) {
        return false;
      }
      if (quickFilter === 'approved' && item.status !== 'Approved') {
        return false;
      }
      if (quickFilter === 'rejected' && item.status !== 'Rejected') {
        return false;
      }

      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (projectFilter !== 'All' && item.projectId !== projectFilter) {
        return false;
      }
      if (requesterFilter !== 'All' && item.requestedBy !== requesterFilter) {
        return false;
      }

      if (dateFilter === 'Overdue' && !item.isOverdue) {
        return false;
      }
      if (dateFilter === 'Due Today' && item.daysDelta !== 0) {
        return false;
      }
      if (
        dateFilter === 'Due This Week' &&
        (item.daysDelta < 0 || item.daysDelta > 7 || !isApprovalPendingState(item.status))
      ) {
        return false;
      }
      if (
        dateFilter === 'Submitted This Month' &&
        !item.submittedDate.startsWith(currentMonthPrefix)
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          item.code,
          item.title,
          item.category,
          item.projectName,
          item.projectId,
          item.requestedBy,
          item.supplierOrResource?.entityName ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'due-asc') {
        const aPending = isApprovalPendingState(a.status) ? 0 : 1;
        const bPending = isApprovalPendingState(b.status) ? 0 : 1;
        if (aPending !== bPending) return aPending - bPending;
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (sortBy === 'amount-desc') {
        return (b.amountInr ?? -1) - (a.amountInr ?? -1);
      }
      if (sortBy === 'submitted-desc') {
        return b.submittedDate.localeCompare(a.submittedDate);
      }
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    });
  }, [
    allEnriched,
    quickFilter,
    categoryFilter,
    projectFilter,
    requesterFilter,
    dateFilter,
    searchQuery,
    sortBy,
  ]);

  useEffect(() => {
    if (!focusedApprovalRequest) return;
    if (allEnriched.some((item) => item.id === focusedApprovalRequest.id)) {
      setQuickFilter('all');
      setSearchQuery('');
      setCategoryFilter('All');
      setProjectFilter('All');
      setRequesterFilter('All');
      setDateFilter('All Dates');
      setSelectedApprovalId(focusedApprovalRequest.id);
    }
    onConsumeFocusedApproval?.();
  }, [focusedApprovalRequest, allEnriched]);

  // Keep the right 60% detail pane automatically synced to a valid item in the inbox
  useEffect(() => {
    if (filteredApprovals.length === 0) {
      if (selectedApprovalId !== null) setSelectedApprovalId(null);
      return;
    }
    const stillVisible = filteredApprovals.some((item) => item.id === selectedApprovalId);
    if (!stillVisible) {
      setSelectedApprovalId(filteredApprovals[0].id);
    }
  }, [filteredApprovals, selectedApprovalId]);

  const selectedIndex = useMemo(
    () => filteredApprovals.findIndex((item) => item.id === selectedApprovalId),
    [filteredApprovals, selectedApprovalId]
  );

  const selectedApproval: EnrichedApproval | null = useMemo(() => {
    if (!selectedApprovalId) return filteredApprovals[0] ?? null;
    return filteredApprovals.find((item) => item.id === selectedApprovalId) ?? null;
  }, [filteredApprovals, selectedApprovalId]);

  const nextPendingApproval = useMemo(() => {
    const candidates = filteredApprovals.filter(
      (item) => isApprovalPendingState(item.status) && item.id !== selectedApproval?.id
    );
    if (candidates.length > 0) return candidates[0];
    return (
      allEnriched.find(
        (item) => isApprovalPendingState(item.status) && item.id !== selectedApproval?.id
      ) ?? null
    );
  }, [filteredApprovals, allEnriched, selectedApproval]);

  const handleNavigate = (direction: 'prev' | 'next') => {
    if (selectedIndex < 0) return;
    const nextIdx = direction === 'prev' ? selectedIndex - 1 : selectedIndex + 1;
    const target = filteredApprovals[nextIdx];
    if (target) setSelectedApprovalId(target.id);
  };

  const handleJumpNextPending = () => {
    if (!nextPendingApproval) return;
    const inCurrentList = filteredApprovals.some(
      (item) => item.id === nextPendingApproval.id
    );
    if (!inCurrentList) {
      setQuickFilter('pending');
      setCategoryFilter('All');
      setProjectFilter('All');
      setRequesterFilter('All');
      setDateFilter('All Dates');
      setSearchQuery('');
    }
    setSelectedApprovalId(nextPendingApproval.id);
  };

  const activeFacetCount = [
    categoryFilter !== 'All',
    projectFilter !== 'All',
    requesterFilter !== 'All',
    dateFilter !== 'All Dates',
  ].filter(Boolean).length;

  const hasActiveFilters =
    quickFilter !== 'all' || searchQuery.trim() !== '' || activeFacetCount > 0;

  const resetFilters = () => {
    setQuickFilter('all');
    setSearchQuery('');
    setCategoryFilter('All');
    setProjectFilter('All');
    setRequesterFilter('All');
    setDateFilter('All Dates');
  };

  const quickTabs: { key: QuickFilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: summary.total },
    { key: 'pending', label: 'Pending', count: summary.pendingApproval },
    { key: 'overdue', label: 'Overdue', count: summary.overdueReviews },
    {
      key: 'approved',
      label: 'Approved',
      count: allEnriched.filter((a) => a.status === 'Approved').length,
    },
    { key: 'rejected', label: 'Rejected', count: summary.rejectedCount },
  ];

  const handleCreateAndSelect = (input: CreateApprovalInput) => {
    onCreateApproval(input);
    setQuickFilter('all');
    setSearchQuery('');
    setCategoryFilter('All');
    setProjectFilter('All');
    setRequesterFilter('All');
    setDateFilter('All Dates');
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* 1. Compact Page Header */}
      <div className="mt-1 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#171B1E] leading-[1.12]">
            Approvals
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#52525B]">
            Review decisions, resolve bottlenecks and keep operations moving.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 self-start md:self-auto rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8663A]"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.3]" />
          <span>Create Request</span>
        </button>
      </div>

      {/* 2. Restrained Compact 4-Metric Summary Strip */}
      <div className="glass-panel rounded-[18px] p-1.5 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#18181B]/8">
        <button
          type="button"
          onClick={() =>
            setQuickFilter((prev) => (prev === 'pending' ? 'all' : 'pending'))
          }
          className={`flex items-center justify-between px-4 py-2 text-left rounded-[13px] transition-colors cursor-pointer ${
            quickFilter === 'pending' ? 'bg-white/80' : 'hover:bg-white/45'
          }`}
        >
          <div>
            <span className="block text-[11.5px] text-[#52525B]">Pending Approval</span>
            <span className="font-display mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {summary.pendingApproval}
            </span>
          </div>
          <span className="text-[11px] font-medium text-[#0F766E] tabular-nums whitespace-nowrap">
            {summary.changesRequestedCount > 0
              ? `${summary.changesRequestedCount} revision`
              : 'Action queue'}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setQuickFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue'))
          }
          className={`flex items-center justify-between px-4 py-2 text-left rounded-[13px] transition-colors cursor-pointer ${
            quickFilter === 'overdue' ? 'bg-white/80' : 'hover:bg-white/45'
          }`}
        >
          <div>
            <span className="block text-[11.5px] text-[#52525B]">Overdue Reviews</span>
            <span className="font-display mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {summary.overdueReviews}
            </span>
          </div>
          <span
            className={`text-[11px] font-medium tabular-nums whitespace-nowrap ${
              summary.overdueReviews > 0 ? 'text-[#C83E2B]' : 'text-[#0F766E]'
            }`}
          >
            {summary.overdueReviews > 0 ? 'Past due' : 'On schedule'}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setQuickFilter((prev) => (prev === 'approved' ? 'all' : 'approved'))
          }
          className={`flex items-center justify-between px-4 py-2 text-left rounded-[13px] transition-colors cursor-pointer ${
            quickFilter === 'approved' ? 'bg-white/80' : 'hover:bg-white/45'
          }`}
        >
          <div>
            <span className="block text-[11.5px] text-[#52525B]">Approved This Month</span>
            <span className="font-display mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {summary.approvedThisMonth}
            </span>
          </div>
          <span className="text-[11px] text-[#647178] tabular-nums whitespace-nowrap">
            Dec 2026
          </span>
        </button>

        <button
          type="button"
          onClick={() => setQuickFilter('pending')}
          className="flex items-center justify-between px-4 py-2 text-left rounded-[13px] hover:bg-white/45 transition-colors cursor-pointer"
        >
          <div>
            <span className="block text-[11.5px] text-[#52525B]">Pending Value</span>
            <span className="font-display mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
              {formatInrAmount(summary.pendingValueInr)}
            </span>
          </div>
          <span className="text-[11px] text-[#647178] whitespace-nowrap">INR open</span>
        </button>
      </div>

      {/* 3. Main Split-View Workspace: 40% Approval Inbox (Left) + 60% Details & Impact (Right) */}
      <div className="glass-panel rounded-[22px] overflow-hidden grid grid-cols-1 lg:grid-cols-[40%_60%] lg:h-[calc(100vh-236px)] lg:min-h-[600px] items-stretch">
        {/* LEFT 40%: Approval Inbox */}
        <aside
          aria-label="Approval inbox"
          className="flex min-h-0 flex-col bg-white/55 lg:border-r lg:border-[#18181B]/8"
        >
          {/* Inbox Controls Header */}
          <div className="shrink-0 border-b border-white/80 bg-white/65 px-3.5 py-3 space-y-2.5">
            {/* Queue Segmented Tabs */}
            <div
              role="tablist"
              aria-label="Approval inbox queues"
              className="flex items-center gap-0.5 overflow-x-auto rounded-[11px] border border-white/90 bg-white/65 p-1"
            >
              {quickTabs.map((tab) => {
                const active = quickFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setQuickFilter(tab.key)}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-[8px] px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#0F766E] shadow-sm'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`tabular-nums text-[10.5px] ${
                        active ? 'text-[#0F766E]' : 'text-[#71717A]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search + Filter Toggle + Sort */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#647178]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search requests, ID, project..."
                  aria-label="Search approval inbox"
                  className="h-8.5 w-full rounded-[10px] border border-white/95 bg-white/90 pl-8 pr-3 text-[12px] text-[#18181B] placeholder:text-[#71717A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                className={`inline-flex h-8.5 items-center gap-1.5 rounded-[10px] border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filtersOpen || activeFacetCount > 0
                    ? 'border-[#0F766E]/40 bg-[#F2FAF8] text-[#0F766E]'
                    : 'border-white/95 bg-white/85 text-[#3F3F46] hover:bg-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filter</span>
                {activeFacetCount > 0 && (
                  <span className="tabular-nums text-[11px]">({activeFacetCount})</span>
                )}
              </button>

              <OrdyneSelect
                ariaLabel="Sort approval requests"
                size="sm"
                variant="glass"
                align="right"
                menuMinWidth={150}
                className="shrink-0"
                value={sortBy}
                onChange={(val) => setSortBy(val as SortOption)}
                options={[
                  { value: 'due-asc', label: 'Urgency' },
                  { value: 'amount-desc', label: 'Value' },
                  { value: 'submitted-desc', label: 'Newest' },
                  { value: 'status', label: 'Status' },
                ]}
              />
            </div>

            {/* Collapsible Multi-Facet Filters */}
            {filtersOpen && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <OrdyneSelect
                  ariaLabel="Filter by category"
                  size="xs"
                  variant="glass"
                  fullWidth
                  value={categoryFilter}
                  onChange={(val) =>
                    setCategoryFilter(val as ApprovalCategory | 'All')
                  }
                  options={[
                    { value: 'All', label: 'All Categories' },
                    ...APPROVAL_CATEGORIES.map((cat) => ({
                      value: cat,
                      label: cat,
                    })),
                  ]}
                />

                <OrdyneSelect
                  ariaLabel="Filter by project"
                  size="xs"
                  variant="glass"
                  fullWidth
                  menuMinWidth={230}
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

                <OrdyneSelect
                  ariaLabel="Filter by requester"
                  size="xs"
                  variant="glass"
                  fullWidth
                  value={requesterFilter}
                  onChange={(val) => setRequesterFilter(val)}
                  options={[
                    { value: 'All', label: 'All Requesters' },
                    ...requesters.map((name) => ({ value: name, label: name })),
                  ]}
                />

                <OrdyneSelect
                  ariaLabel="Filter by date"
                  size="xs"
                  variant="glass"
                  fullWidth
                  value={dateFilter}
                  onChange={(val) => setDateFilter(val as DateFilterKey)}
                  options={[
                    { value: 'All Dates', label: 'All Dates' },
                    { value: 'Overdue', label: 'Overdue' },
                    { value: 'Due Today', label: 'Due Today' },
                    { value: 'Due This Week', label: 'Due This Week' },
                    { value: 'Submitted This Month', label: 'Submitted This Month' },
                  ]}
                />
              </div>
            )}

            {/* Quiet Count & Reset Strip */}
            <div className="flex items-center justify-between text-[11px] text-[#647178] px-0.5">
              <span className="tabular-nums">
                {filteredApprovals.length} of {allEnriched.length} requests
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:text-[#0B5D57] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset filters</span>
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Approval Inbox List */}
          <div
            role="listbox"
            aria-label="Approval requests"
            className="flex-1 overflow-y-auto p-2.5 space-y-1.5 max-h-[460px] lg:max-h-none"
          >
            {filteredApprovals.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                <p className="text-[13.5px] font-medium text-[#18181B]">
                  No requests match your filters
                </p>
                <p className="mt-1 text-[12px] text-[#647178]">
                  Reset your queue filters or create a new request.
                </p>
                <div className="mt-3.5 flex items-center gap-2">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="h-8 rounded-full border border-[#DCE5E3] bg-white hover:bg-[#F5F9F8] px-3 text-[11.5px] font-medium text-[#27272A] cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-3 text-[11.5px] font-medium text-white cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Create Request</span>
                  </button>
                </div>
              </div>
            ) : (
              filteredApprovals.map((item, idx) => {
                const isSelected = selectedApproval?.id === item.id;
                const rippleCount = Math.max(0, item.downstreamRipple.length - 1);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => setSelectedApprovalId(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowDown' && idx < filteredApprovals.length - 1) {
                        e.preventDefault();
                        setSelectedApprovalId(filteredApprovals[idx + 1].id);
                      } else if (e.key === 'ArrowUp' && idx > 0) {
                        e.preventDefault();
                        setSelectedApprovalId(filteredApprovals[idx - 1].id);
                      }
                    }}
                    className={`w-full rounded-[14px] px-3.5 py-3 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                      isSelected
                        ? 'bg-white shadow-[0_4px_14px_-4px_rgba(18,36,42,0.1)] ring-1 ring-[#0F766E]/30'
                        : 'bg-white/55 hover:bg-white/85 border border-transparent hover:border-white'
                    }`}
                  >
                    {/* Top Row: ID · Category & Right-Aligned Amount */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0 text-[#647178]">
                        <span
                          className={`font-mono-num font-medium shrink-0 ${
                            isSelected ? 'text-[#0F766E]' : 'text-[#52525B]'
                          }`}
                        >
                          {item.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.category}</span>
                      </div>

                      <span className="font-medium text-[#171B1E] tabular-nums shrink-0 whitespace-nowrap">
                        {formatInrAmount(item.amountInr)}
                      </span>
                    </div>

                    {/* Title */}
                    <p
                      className={`mt-1 text-[13px] font-medium leading-[1.35] line-clamp-2 ${
                        isSelected ? 'text-[#0F766E]' : 'text-[#171B1E]'
                      }`}
                    >
                      {item.title}
                    </p>

                    {/* Project & Requester */}
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px] text-[#52525B]">
                      <span className="truncate">{item.projectName}</span>
                      <span className="inline-flex items-center gap-1.5 shrink-0 text-[#647178]">
                        <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#EAF2F1] text-[9.5px] font-medium text-[#0F766E]">
                          {getInitials(item.requestedBy)}
                        </span>
                        <span className="hidden xl:inline">{item.requestedBy.split(' ')[0]}</span>
                      </span>
                    </div>

                    {/* Status · Due / Overdue · Ripple Downstream Signal */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-[#18181B]/6 pt-2 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-medium ${STATUS_TEXT_CLASS[item.status]}`}>
                          {item.status}
                        </span>
                        {isApprovalPendingState(item.status) && (
                          <>
                            <span className="text-[#A1A1AA]" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 tabular-nums ${
                                item.isOverdue
                                  ? 'font-medium text-[#C83E2B]'
                                  : 'text-[#647178]'
                              }`}
                            >
                              {item.isOverdue && (
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                              )}
                              <span>{item.dueLabel}</span>
                            </span>
                          </>
                        )}
                        {!isApprovalPendingState(item.status) && item.decidedDate && (
                          <>
                            <span className="text-[#A1A1AA]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#71717A] tabular-nums">
                              {formatShortDate(item.decidedDate)}
                            </span>
                          </>
                        )}
                      </div>

                      {rippleCount > 0 && isApprovalPendingState(item.status) && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#0F766E] whitespace-nowrap">
                          <Cpu className="h-3 w-3 shrink-0" />
                          <span>{rippleCount} downstream</span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT 60%: Request Details & Operational Impact */}
        <ApprovalDetailPane
          approval={selectedApproval}
          currentIndex={selectedIndex}
          totalCount={filteredApprovals.length}
          hasNextPending={Boolean(nextPendingApproval)}
          onNavigate={handleNavigate}
          onJumpNextPending={handleJumpNextPending}
          onDecision={onDecision}
          onInspectRipple={onInspectRipple}
          onCreateRequest={() => setCreateOpen(true)}
        />
      </div>

      {/* Create Approval Request Modal */}
      <CreateApprovalModal
        open={createOpen}
        projects={scopedProjects}
        defaultProjectId={projectFilter !== 'All' ? projectFilter : scopedProjects[0]?.id}
        teamDirectory={teamDirectory}
        primaryUserName={primaryUserName}
        onClose={() => setCreateOpen(false)}
        onCreateApproval={handleCreateAndSelect}
      />
    </div>
  );
};
