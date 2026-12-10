import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Search,
  Check,
  ShieldCheck,
  Database,
  Play,
  Building2,
  ListTodo,
  FileCheck2,
  Users,
  Waves,
  FlaskConical,
  ArrowUpRight,
} from 'lucide-react';
import {
  ApprovalRequest,
  CompliancePolicy,
  DataConnector,
  LiveRun,
} from '../data/dashboardData';
import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  formatInrAmount,
} from '../data/operationsData';
import { RippleDisruptionEvent } from '../data/rippleEngine';
import { SimulatorScenario } from '../data/simulatorEngine';
import { OrdyneSelect } from './OrdyneSelect';

export type ActiveModalType =
  | null
  | 'new-agent'
  | 'connect-data'
  | 'review-approval'
  | 'search'
  | 'run-detail';

export type GlobalSearchTarget =
  | { kind: 'project'; id: string; organisation: ConstructionProject['organisation'] }
  | { kind: 'task'; id: string; projectId: string }
  | { kind: 'approval'; id: string }
  | { kind: 'resource'; id: string }
  | { kind: 'disruption'; id: string }
  | { kind: 'scenario'; id: string; disruptionId: string };

interface ActionModalsProps {
  modal: ActiveModalType;
  onClose: () => void;
  runs: LiveRun[];
  selectedRun: LiveRun | null;
  onSelectRun: (run: LiveRun) => void;
  onDeployAgent: (name: string, model: string) => void;
  connectors: DataConnector[];
  onToggleConnector: (id: string) => void;
  approvals: ApprovalRequest[];
  onResolveApproval: (id: string, decision: 'Approved' | 'Rejected') => void;
  policies: CompliancePolicy[];
  // Live Ordyne workspace data for real cross-workspace global search
  projects?: ConstructionProject[];
  operationalApprovals?: OperationalApproval[];
  resources?: EnterpriseResource[];
  disruptions?: RippleDisruptionEvent[];
  savedScenarios?: SimulatorScenario[];
  onJumpToSearchResult?: (target: GlobalSearchTarget) => void;
}

type SearchCategoryFilter =
  | 'all'
  | 'project'
  | 'task'
  | 'approval'
  | 'resource'
  | 'disruption'
  | 'scenario';

interface UnifiedSearchItem {
  key: string;
  category: Exclude<SearchCategoryFilter, 'all'>;
  title: string;
  subtitle: string;
  meta: string;
  metaTone?: 'default' | 'teal' | 'amber' | 'coral';
  searchable: string;
  target: GlobalSearchTarget;
}

const CATEGORY_TABS: { id: SearchCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'project', label: 'Projects' },
  { id: 'task', label: 'Tasks' },
  { id: 'approval', label: 'Approvals' },
  { id: 'resource', label: 'Resources' },
  { id: 'disruption', label: 'Ripple' },
  { id: 'scenario', label: 'Simulator' },
];

const CATEGORY_ICON: Record<
  Exclude<SearchCategoryFilter, 'all'>,
  React.ReactNode
> = {
  project: <Building2 className="h-3.5 w-3.5 text-[#0F766E]" />,
  task: <ListTodo className="h-3.5 w-3.5 text-[#0F766E]" />,
  approval: <FileCheck2 className="h-3.5 w-3.5 text-[#B45309]" />,
  resource: <Users className="h-3.5 w-3.5 text-[#0F766E]" />,
  disruption: <Waves className="h-3.5 w-3.5 text-[#C83E2B]" />,
  scenario: <FlaskConical className="h-3.5 w-3.5 text-[#0F766E]" />,
};

export const ActionModals: React.FC<ActionModalsProps> = ({
  modal,
  onClose,
  selectedRun,
  onDeployAgent,
  connectors,
  onToggleConnector,
  approvals,
  onResolveApproval,
  projects = [],
  operationalApprovals = [],
  resources = [],
  disruptions = [],
  savedScenarios = [],
  onJumpToSearchResult,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategoryFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [agentName, setAgentName] = useState('');
  const [modelName, setModelName] = useState('standard-rule-engine');

  const allSearchItems = useMemo<UnifiedSearchItem[]>(() => {
    const list: UnifiedSearchItem[] = [];

    for (const p of projects) {
      list.push({
        key: `proj-${p.id}`,
        category: 'project',
        title: `${p.id} · ${p.name}`,
        subtitle: `${p.organisation} · ${p.manager} · ${p.location}`,
        meta: p.status,
        metaTone:
          p.status === 'At Risk'
            ? 'coral'
            : p.status === 'Attention'
            ? 'amber'
            : 'teal',
        searchable:
          `${p.id} ${p.name} ${p.organisation} ${p.manager} ${p.location} ${p.sector} ${p.status}`.toLowerCase(),
        target: { kind: 'project', id: p.id, organisation: p.organisation },
      });

      for (const t of p.tasks) {
        list.push({
          key: `task-${t.id}`,
          category: 'task',
          title: `${t.code} · ${t.title}`,
          subtitle: `${p.name} · ${t.assignee}`,
          meta: t.blockerReason ? 'Blocked' : t.group,
          metaTone: t.blockerReason
            ? 'coral'
            : t.group === 'Done'
            ? 'default'
            : 'teal',
          searchable:
            `${t.code} ${t.title} ${t.assignee} ${p.id} ${p.name} ${t.blockerReason ?? ''} ${t.group}`.toLowerCase(),
          target: { kind: 'task', id: t.id, projectId: p.id },
        });
      }
    }

    for (const a of operationalApprovals) {
      list.push({
        key: `apr-${a.id}`,
        category: 'approval',
        title: `${a.code} · ${a.title}`,
        subtitle: `${a.projectId} · ${a.category} · ${a.requestedBy}`,
        meta: a.amountInr
          ? `${formatInrAmount(a.amountInr)} · ${a.status}`
          : a.status,
        metaTone:
          a.status === 'Pending'
            ? 'amber'
            : a.status === 'Rejected'
            ? 'coral'
            : 'teal',
        searchable:
          `${a.code} ${a.title} ${a.projectId} ${a.category} ${a.requestedBy} ${a.status}`.toLowerCase(),
        target: { kind: 'approval', id: a.id },
      });
    }

    for (const r of resources) {
      const descriptor = r.role ?? r.equipmentCategory ?? r.trade ?? r.kind;
      list.push({
        key: `res-${r.id}`,
        category: 'resource',
        title: r.name,
        subtitle: `${r.kind} · ${descriptor} · ${r.organisation}`,
        meta: r.code,
        metaTone: 'default',
        searchable:
          `${r.id} ${r.code} ${r.name} ${r.kind} ${descriptor} ${r.organisation} ${r.equipmentCategory ?? ''} ${r.trade ?? ''}`.toLowerCase(),
        target: { kind: 'resource', id: r.id },
      });
    }

    for (const d of disruptions) {
      list.push({
        key: `disp-${d.id}`,
        category: 'disruption',
        title: d.title,
        subtitle: `${d.projectId} · ${d.projectName}`,
        meta: `+${d.liveDelayDays}d impact`,
        metaTone: 'coral',
        searchable:
          `${d.id} ${d.title} ${d.projectId} ${d.projectName} ${d.categoryLabel} ${d.sourceRecordType} ${d.summary}`.toLowerCase(),
        target: { kind: 'disruption', id: d.id },
      });
    }

    for (const s of savedScenarios) {
      list.push({
        key: `scn-${s.id}`,
        category: 'scenario',
        title: s.name,
        subtitle: `${s.projectId} · ${s.interventionType.replace('-', ' ')}`,
        meta: s.status,
        metaTone: s.status === 'Submitted for Approval' ? 'teal' : 'default',
        searchable:
          `${s.id} ${s.name} ${s.projectId} ${s.interventionType} ${s.status}`.toLowerCase(),
        target: { kind: 'scenario', id: s.id, disruptionId: s.disruptionId },
      });
    }

    return list;
  }, [projects, operationalApprovals, resources, disruptions, savedScenarios]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = allSearchItems.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return item.searchable.includes(q);
    });
    if (!q && category === 'all') {
      // Balanced executive quick-pick mix when query is empty
      const picked: UnifiedSearchItem[] = [];
      for (const cat of [
        'disruption',
        'project',
        'approval',
        'task',
        'resource',
        'scenario',
      ] as const) {
        picked.push(
          ...matches.filter((m) => m.category === cat).slice(0, 2)
        );
      }
      return picked;
    }
    return matches.slice(0, 24);
  }, [allSearchItems, category, query]);

  useEffect(() => {
    if (modal === 'search') {
      setQuery('');
      setCategory('all');
      setActiveIndex(0);
    }
  }, [modal]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, category]);

  useEffect(() => {
    if (!modal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (modal === 'search' && filteredResults.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveIndex((prev) => (prev + 1) % filteredResults.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveIndex(
            (prev) => (prev - 1 + filteredResults.length) % filteredResults.length
          );
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = filteredResults[activeIndex];
          if (chosen && onJumpToSearchResult) {
            onJumpToSearchResult(chosen.target);
            onClose();
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, onClose, filteredResults, activeIndex, onJumpToSearchResult]);

  if (!modal) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/25 p-4 backdrop-blur-[4px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[580px] overflow-hidden rounded-[22px] border border-white/90 bg-[#F6FAFA]/96 backdrop-blur-2xl shadow-[0_24px_60px_-15px_rgba(15,35,45,0.28)]"
      >
        {/* Real Cross-Workspace Global Search */}
        {modal === 'search' && (
          <div className="flex flex-col">
            <div className="flex items-center gap-2.5 border-b border-[#171B1E]/[0.08] bg-white/85 px-5 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-[#0F766E]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, tasks, approvals, resources, disruptions..."
                className="w-full bg-transparent text-[13.5px] text-[#171B1E] placeholder:text-[#78848C] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-[11px] font-medium text-[#647178] hover:text-[#171B1E] cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#171B1E]/[0.08] bg-white text-[#52525B] hover:text-[#171B1E] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Category Filter Strip */}
            <div className="flex items-center gap-1 overflow-x-auto border-b border-[#171B1E]/[0.07] bg-white/65 px-4 py-2">
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F766E] text-white'
                        : 'text-[#52525B] hover:bg-white hover:text-[#171B1E]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Results List */}
            <div className="max-h-[340px] overflow-y-auto p-2.5">
              {filteredResults.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-[13px] font-medium text-[#171B1E]">
                    No matching records found
                  </p>
                  <p className="mt-1 text-[12px] text-[#647178]">
                    Try searching by project code, assignee, equipment name, or approval ID.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredResults.map((item, idx) => {
                    const isFocused = idx === activeIndex;
                    const toneClass =
                      item.metaTone === 'coral'
                        ? 'text-[#C83E2B]'
                        : item.metaTone === 'amber'
                        ? 'text-[#B45309]'
                        : item.metaTone === 'teal'
                        ? 'text-[#0F766E]'
                        : 'text-[#647178]';

                    return (
                      <button
                        key={item.key}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          if (onJumpToSearchResult) {
                            onJumpToSearchResult(item.target);
                          }
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-white shadow-[0_2px_10px_-3px_rgba(24,50,60,0.08)]'
                            : 'hover:bg-white/75'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] border border-[#171B1E]/[0.07] bg-[#F8FAFA]">
                            {CATEGORY_ICON[item.category]}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-medium text-[#171B1E]">
                              {item.title}
                            </div>
                            <div className="truncate text-[11px] text-[#647178]">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`text-[11.5px] font-medium tabular-nums ${toneClass}`}
                          >
                            {item.meta}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#8A959C]" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Keyboard Hint */}
            <div className="flex items-center justify-between border-t border-[#171B1E]/[0.07] bg-white/75 px-4 py-2 text-[11px] text-[#647178]">
              <span>Use ↑↓ to navigate · Enter to open workspace</span>
              <span className="font-mono text-[10.5px]">Esc to close</span>
            </div>
          </div>
        )}

        {/* Resources / Connectors Modal */}
        {modal === 'connect-data' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
                  <Database className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[16px] font-medium text-[#18181B]">
                    Resources &amp; Integrations
                  </h3>
                  <p className="text-[12px] text-[#647178]">
                    Connected telemetry feeds and project resource pools
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#EAF1F0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {connectors.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-[12px] border border-[#E4ECEA] bg-white px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-[13px] font-medium text-[#18181B]">{c.name}</p>
                    <p className="text-[11.5px] text-[#71717A]">
                      {c.category} · {c.lastSync}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleConnector(c.id)}
                    className={`rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                      c.connected
                        ? 'bg-[#0F766E]/10 text-[#0F766E] hover:bg-[#0F766E]/20'
                        : 'bg-[#F4F6F5] text-[#52525B] hover:bg-[#E7ECEB]'
                    }`}
                  >
                    {c.connected ? 'Connected' : 'Connect'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Approval Review Modal */}
        {modal === 'review-approval' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8663A]/10 text-[#E8663A]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[16px] font-medium text-[#18181B]">
                    Operational Approval Queue
                  </h3>
                  <p className="text-[12px] text-[#647178]">
                    Pending sign-offs requiring leadership review
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#EAF1F0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {approvals.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[12px] border border-[#E4ECEA] bg-white p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-medium text-[#18181B]">
                        {item.agentName}
                      </p>
                      <p className="text-[12px] text-[#52525B]">{item.action}</p>
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        item.status === 'Approved'
                          ? 'text-[#0F766E]'
                          : item.status === 'Rejected'
                          ? 'text-[#C83E2B]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[#71717A]">
                      Risk: {item.risk} · {item.requestedAt}
                    </span>
                    {item.status === 'Pending' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onResolveApproval(item.id, 'Rejected')}
                          className="rounded-full border border-[#E4E4E7] px-3 py-1 text-[11.5px] font-medium text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => onResolveApproval(item.id, 'Approved')}
                          className="inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-3 py-1 text-[11.5px] font-medium text-white hover:bg-[#0B5E57] cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Run Detail Modal */}
        {modal === 'run-detail' && selectedRun && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-medium text-[#18181B]">
                  {selectedRun.name}
                </h3>
                <p className="font-mono-num text-[11.5px] text-[#647178]">
                  Trace {selectedRun.traceId} · {selectedRun.time}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#EAF1F0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 rounded-[12px] bg-white p-3.5 border border-[#E4ECEA]">
              <div>
                <p className="text-[11px] text-[#71717A]">Latency</p>
                <p className="font-mono-num text-[13.5px] font-medium text-[#18181B]">
                  {selectedRun.latency}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">Status</p>
                <p className="text-[13.5px] font-medium text-[#0F766E]">
                  {selectedRun.status}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">Records</p>
                <p className="font-mono-num text-[13.5px] font-medium text-[#18181B]">
                  {selectedRun.tokens}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* New Simulation / Rule Modal */}
        {modal === 'new-agent' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!agentName.trim()) return;
              onDeployAgent(agentName.trim(), modelName);
              setAgentName('');
              onClose();
            }}
            className="p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E]">
                  <Play className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[16px] font-medium text-[#18181B]">
                    Run Operational Simulation
                  </h3>
                  <p className="text-[12px] text-[#647178]">
                    Create a quick verification rule for active projects
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#52525B] hover:bg-[#EAF1F0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                  Rule Name
                </label>
                <input
                  type="text"
                  required
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  placeholder="e.g. Tower A Utility Delay Watch"
                  className="w-full rounded-[10px] border border-[#DCE6E4] bg-white px-3 py-2 text-[13px] text-[#18181B] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1">
                  Evaluation Engine
                </label>
                <OrdyneSelect
                  ariaLabel="Evaluation engine"
                  fullWidth
                  value={modelName}
                  onChange={setModelName}
                  options={[
                    { value: 'standard-rule-engine', label: 'Standard Rule Engine' },
                    { value: 'fast-schedule-verifier', label: 'Fast Schedule Verifier' },
                  ]}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#E4E4E7] px-4 py-1.5 text-[12px] font-medium text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 py-1.5 text-[12px] font-medium text-white cursor-pointer"
              >
                Create Rule
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
