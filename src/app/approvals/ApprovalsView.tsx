import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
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
  getActiveDisplayCurrency,
  getInitials,
} from '../../data/operations';
import {
  EnrichedApproval,
  TODAY_ISO,
  computeApprovalSummary,
  formatShortDate,
  getAllEnrichedApprovals,
  isApprovalPendingState,
} from '../../engine/metrics-engine';
import { ApprovalDetailPane } from '../../components/operations/ApprovalDetailPane';
import { CreateApprovalInput, CreateApprovalModal } from '../../components/operations/CreateApprovalModal';
import {
  OrdyneButton,
  OrdyneSelect,
  PageHeader,
  SearchInput,
  SegmentedControl,
  SummaryStatStrip,
} from '../../components/ui';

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
      <PageHeader
        title="Approvals"
        description="Review decisions, resolve bottlenecks and keep operations moving."
        actions={
          <OrdyneButton
            variant="primary"
            onClick={() => setCreateOpen(true)}
            icon={<Plus className="h-3.5 w-3.5 stroke-[2.3]" />}
          >
            Create Request
          </OrdyneButton>
        }
      />

      <SummaryStatStrip
        items={[
          {
            id: 'pending',
            label: 'Pending Approval',
            value: summary.pendingApproval,
            meta:
              summary.changesRequestedCount > 0
                ? `${summary.changesRequestedCount} revision`
                : 'Action queue',
            metaTone: 'teal',
            active: quickFilter === 'pending',
            onClick: () =>
              setQuickFilter((prev) => (prev === 'pending' ? 'all' : 'pending')),
          },
          {
            id: 'overdue',
            label: 'Overdue Reviews',
            value: summary.overdueReviews,
            meta: summary.overdueReviews > 0 ? 'Past due' : 'On schedule',
            metaTone: summary.overdueReviews > 0 ? 'danger' : 'teal',
            active: quickFilter === 'overdue',
            onClick: () =>
              setQuickFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue')),
          },
          {
            id: 'approved',
            label: 'Approved This Month',
            value: summary.approvedThisMonth,
            meta: 'Dec 2026',
            active: quickFilter === 'approved',
            onClick: () =>
              setQuickFilter((prev) => (prev === 'approved' ? 'all' : 'approved')),
          },
          {
            id: 'pending-value',
            label: 'Pending Value',
            value: formatInrAmount(summary.pendingValueInr),
            meta: `${getActiveDisplayCurrency()} open`,
            onClick: () => setQuickFilter('pending'),
          },
        ]}
      />

      {/* 3. Main Split-View Workspace: 40% Approval Inbox (Left) + 60% Details & Impact (Right) */}
      <div className="glass-panel rounded-[22px] overflow-hidden grid grid-cols-1 lg:grid-cols-[40%_60%] lg:h-[calc(100vh-236px)] lg:min-h-[600px] items-stretch">
        <aside
          aria-label="Approval inbox"
          className="flex min-h-0 flex-col bg-white/55 lg:border-r lg:border-[#18181B]/8"
        >
          <div className="shrink-0 border-b border-white/80 bg-white/65 px-3.5 py-3 space-y-2.5">
            <SegmentedControl
              ariaLabel="Approval inbox queues"
              variant="surface"
              fullWidth
              value={quickFilter}
              onChange={setQuickFilter}
              options={quickTabs.map((tab) => ({
                value: tab.key,
                label: tab.label,
                count: tab.count,
              }))}
            />

            <div className="flex items-center gap-2">
              <SearchInput
                size="sm"
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search requests, ID, project..."
                ariaLabel="Search approval inbox"
                className="flex-1 min-w-0"
              />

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
