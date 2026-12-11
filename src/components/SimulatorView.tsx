import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  GitCompare,
  Info,
  Layers,
  ListOrdered,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  OrganisationName,
  formatCurrencyText,
  formatInrAmount,
  getActiveCurrencySymbol,
} from '../data/operationsData';
import { formatShortDate } from '../data/operationsEngine';
import { getRippleDisruptionEvents } from '../data/rippleEngine';
import {
  INTERVENTION_OPTIONS,
  InterventionType,
  ResequencingStrategy,
  ScenarioEvaluationResult,
  SimulatorScenario,
  buildDefaultScenarioInputs,
  evaluateSimulatorScenario,
  getSuppliersForProject,
} from '../data/simulatorEngine';
import {
  ScenarioCompareMatrix,
  ScenarioGanttComparison,
} from './ScenarioGanttComparison';
import { SimulatorDecisionModal } from './SimulatorDecisionModal';
import { OrdyneSelect } from './OrdyneSelect';

interface SimulatorViewProps {
  projects: ConstructionProject[];
  approvals: OperationalApproval[];
  resources: EnterpriseResource[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  carriedDisruptionId?: string | null;
  savedScenarios: SimulatorScenario[];
  onSaveScenario: (scenario: SimulatorScenario) => void;
  onDeleteScenario: (scenarioId: string) => void;
  onSubmitForApproval: (
    scenario: SimulatorScenario,
    evaluation: ScenarioEvaluationResult,
    justification: string
  ) => string;
  onBackToRipple: (disruptionId?: string, taskId?: string) => void;
  onOpenApprovals: () => void;
}

const INTERVENTION_ICON: Record<InterventionType, React.ReactNode> = {
  'alternate-supplier': <Truck className="h-3.5 w-3.5" />,
  'additional-workforce': <Users className="h-3.5 w-3.5" />,
  'equipment-reassignment': <Wrench className="h-3.5 w-3.5" />,
  overtime: <Clock className="h-3.5 w-3.5" />,
  'task-resequencing': <ListOrdered className="h-3.5 w-3.5" />,
};

const INTERVENTION_SHORT_LABEL: Record<InterventionType, string> = {
  'alternate-supplier': 'Alternate supplier',
  'additional-workforce': 'Extra workforce',
  'equipment-reassignment': 'Equipment',
  overtime: 'Overtime',
  'task-resequencing': 'Task resequencing',
};

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  projects,
  approvals,
  resources,
  selectedOrganisation,
  carriedDisruptionId,
  savedScenarios,
  onSaveScenario,
  onDeleteScenario,
  onSubmitForApproval,
  onBackToRipple,
  onOpenApprovals,
}) => {
  const scopedProjects = useMemo(() => {
    const active = projects.filter((p) => p.status !== 'Completed');
    if (selectedOrganisation === 'All Organisations') return active;
    const matched = active.filter((p) => p.organisation === selectedOrganisation);
    return matched.length > 0 ? matched : active;
  }, [projects, selectedOrganisation]);

  const allDisruptions = useMemo(
    () =>
      getRippleDisruptionEvents(
        projects,
        approvals,
        resources,
        'All Organisations'
      ),
    [projects, approvals, resources]
  );

  const equipmentPool = useMemo(
    () => resources.filter((r) => r.kind === 'Equipment'),
    [resources]
  );

  const buildScenarioForContext = (
    projectId: string,
    disruptionId: string,
    interventionType: InterventionType = 'alternate-supplier',
    name?: string
  ): SimulatorScenario => {
    const proj =
      projects.find((p) => p.id === projectId) ??
      scopedProjects[0] ??
      projects[0];
    const disp =
      allDisruptions.find((d) => d.id === disruptionId) ??
      allDisruptions.find((d) => d.projectId === proj.id) ??
      allDisruptions[0];

    const defaults = buildDefaultScenarioInputs(proj, disp, resources);
    return {
      id: `SCN-${Date.now().toString().slice(-4)}`,
      name:
        name ??
        `${
          INTERVENTION_OPTIONS.find((o) => o.id === interventionType)?.label ??
          'Scenario'
        } — ${proj.id}`,
      interventionType,
      status: 'Draft',
      updatedAt: 'Unsaved draft',
      ...defaults,
    };
  };

  const [draftScenario, setDraftScenario] = useState<SimulatorScenario>(() => {
    if (carriedDisruptionId) {
      const existing = savedScenarios.find(
        (s) => s.disruptionId === carriedDisruptionId
      );
      if (existing) return structuredClone(existing);
      const disp = allDisruptions.find((d) => d.id === carriedDisruptionId);
      if (disp) {
        return buildScenarioForContext(disp.projectId, disp.id);
      }
    }
    if (savedScenarios[0]) return structuredClone(savedScenarios[0]);
    const firstProj = scopedProjects[0] ?? projects[0];
    const firstDisp =
      allDisruptions.find((d) => d.projectId === firstProj.id) ??
      allDisruptions[0];
    return buildScenarioForContext(firstProj.id, firstDisp.id);
  });

  const [studioMode, setStudioMode] = useState<'single' | 'compare'>('single');
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    savedScenarios.slice(0, 3).map((s) => s.id)
  );
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [isDecisionModalOpen, setIsDecisionModalOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameBuffer, setRenameBuffer] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  // Sync automatically when user opens Simulator from Ripple with a carried disruption
  useEffect(() => {
    if (!carriedDisruptionId) return;
    const disp = allDisruptions.find((d) => d.id === carriedDisruptionId);
    if (!disp) return;

    setDraftScenario((prev) => {
      if (prev.disruptionId === disp.id && prev.projectId === disp.projectId) {
        return prev;
      }
      const matchingSaved = savedScenarios.find(
        (s) => s.disruptionId === disp.id
      );
      if (matchingSaved) return structuredClone(matchingSaved);
      return buildScenarioForContext(
        disp.projectId,
        disp.id,
        'alternate-supplier',
        `Recovery plan — ${disp.projectId}`
      );
    });
    setStudioMode('single');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carriedDisruptionId]);

  const activeProject = useMemo(
    () =>
      projects.find((p) => p.id === draftScenario.projectId) ??
      scopedProjects[0] ??
      projects[0],
    [projects, scopedProjects, draftScenario.projectId]
  );

  const projectDisruptions = useMemo(() => {
    const matched = allDisruptions.filter(
      (d) => d.projectId === activeProject.id
    );
    return matched.length > 0 ? matched : allDisruptions;
  }, [allDisruptions, activeProject.id]);

  const projectSuppliers = useMemo(
    () => getSuppliersForProject(activeProject.id),
    [activeProject.id]
  );

  const projectActiveTasks = useMemo(
    () => activeProject.tasks.filter((t) => t.group !== 'Done'),
    [activeProject.tasks]
  );

  const evaluation = useMemo(
    () =>
      evaluateSimulatorScenario(draftScenario, projects, approvals, resources),
    [draftScenario, projects, approvals, resources]
  );

  const comparedEvaluations = useMemo(() => {
    const list: ScenarioEvaluationResult[] = [];
    for (const id of compareIds) {
      const scn =
        id === draftScenario.id
          ? draftScenario
          : savedScenarios.find((s) => s.id === id);
      if (!scn) continue;
      const res = evaluateSimulatorScenario(scn, projects, approvals, resources);
      if (res) list.push(res);
    }
    return list;
  }, [compareIds, draftScenario, savedScenarios, projects, approvals, resources]);

  const isSavedCurrent = savedScenarios.some((s) => s.id === draftScenario.id);
  const linkedApproval = useMemo(
    () =>
      draftScenario.linkedApprovalId
        ? approvals.find((a) => a.id === draftScenario.linkedApprovalId)
        : undefined,
    [approvals, draftScenario.linkedApprovalId]
  );

  const activeInterventionOption = useMemo(
    () =>
      INTERVENTION_OPTIONS.find(
        (opt) => opt.id === draftScenario.interventionType
      ),
    [draftScenario.interventionType]
  );

  const handleProjectChange = (nextProjectId: string) => {
    const nextProject = projects.find((p) => p.id === nextProjectId);
    if (!nextProject) return;
    const nextDisp =
      allDisruptions.find((d) => d.projectId === nextProjectId) ??
      allDisruptions[0];
    const defaults = buildDefaultScenarioInputs(nextProject, nextDisp, resources);
    setDraftScenario((prev) => ({
      ...prev,
      ...defaults,
      projectId: nextProjectId,
      disruptionId: nextDisp.id,
      combinedOvertimeBoost: undefined,
      status: 'Draft',
      linkedApprovalId: undefined,
    }));
  };

  const handleDisruptionChange = (nextDisruptionId: string) => {
    const disp = allDisruptions.find((d) => d.id === nextDisruptionId);
    if (!disp) return;
    const proj =
      projects.find((p) => p.id === disp.projectId) ?? activeProject;
    const defaults = buildDefaultScenarioInputs(proj, disp, resources);
    setDraftScenario((prev) => ({
      ...prev,
      ...defaults,
      projectId: proj.id,
      disruptionId: disp.id,
      status: 'Draft',
      linkedApprovalId: undefined,
    }));
  };

  const handleLoadSavedScenario = (scenarioId: string) => {
    const found = savedScenarios.find((s) => s.id === scenarioId);
    if (!found) return;
    setDraftScenario(structuredClone(found));
    setStudioMode('single');
    setIsSavedDrawerOpen(false);
  };

  const handleCreateNewScenario = () => {
    const fresh = buildScenarioForContext(
      activeProject.id,
      draftScenario.disruptionId,
      'alternate-supplier',
      `Scenario ${savedScenarios.length + 1} — ${activeProject.id}`
    );
    setDraftScenario(fresh);
    setStudioMode('single');
  };

  const handleSaveCurrentScenario = () => {
    const toSave: SimulatorScenario = {
      ...draftScenario,
      name: draftScenario.name.trim() || `Scenario ${draftScenario.id}`,
      status:
        draftScenario.status === 'Submitted for Approval'
          ? 'Submitted for Approval'
          : 'Saved',
      updatedAt: 'Just now',
    };
    setDraftScenario(toSave);
    onSaveScenario(toSave);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleDuplicateScenario = (source: SimulatorScenario) => {
    const copy: SimulatorScenario = {
      ...structuredClone(source),
      id: `SCN-${Date.now().toString().slice(-4)}`,
      name: `${source.name} (Copy)`,
      status: 'Saved',
      linkedApprovalId: undefined,
      updatedAt: 'Just now',
    };
    onSaveScenario(copy);
    setDraftScenario(copy);
  };

  const handleCommitRename = (scenarioId: string) => {
    const trimmed = renameBuffer.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    const target = savedScenarios.find((s) => s.id === scenarioId);
    if (target) {
      const updated = { ...target, name: trimmed, updatedAt: 'Just now' };
      onSaveScenario(updated);
      if (draftScenario.id === scenarioId) {
        setDraftScenario((prev) => ({ ...prev, name: trimmed }));
      }
    }
    setRenamingId(null);
  };

  const handleToggleCompare = (scenarioId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(scenarioId)) {
        return prev.filter((id) => id !== scenarioId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), scenarioId];
      }
      return [...prev, scenarioId];
    });
  };

  const handleResetInputs = () => {
    const disp =
      allDisruptions.find((d) => d.id === draftScenario.disruptionId) ??
      projectDisruptions[0];
    if (!disp) return;
    const defaults = buildDefaultScenarioInputs(activeProject, disp, resources);
    setDraftScenario((prev) => ({
      ...prev,
      ...defaults,
      combinedOvertimeBoost: undefined,
    }));
  };

  const handleMoveSequenceTask = (taskId: string, direction: -1 | 1) => {
    setDraftScenario((prev) => {
      const order = [...prev.taskResequencing.sequenceOrder];
      const idx = order.indexOf(taskId);
      if (idx === -1) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= order.length) return prev;
      [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
      return {
        ...prev,
        taskResequencing: {
          ...prev.taskResequencing,
          sequenceOrder: order,
        },
      };
    });
  };

  const handleToggleTaskInResequence = (taskId: string) => {
    setDraftScenario((prev) => {
      const selected = prev.taskResequencing.selectedTaskIds;
      const exists = selected.includes(taskId);
      const nextSelected = exists
        ? selected.filter((id) => id !== taskId)
        : [...selected, taskId];
      const nextOrder = exists
        ? prev.taskResequencing.sequenceOrder.filter((id) => id !== taskId)
        : [...prev.taskResequencing.sequenceOrder, taskId];
      return {
        ...prev,
        taskResequencing: {
          ...prev.taskResequencing,
          selectedTaskIds: nextSelected,
          sequenceOrder: nextOrder,
        },
      };
    });
  };

  const handleConfirmDecisionSubmit = (justification: string) => {
    if (!evaluation) return;
    const approvalCode = onSubmitForApproval(
      draftScenario,
      evaluation,
      justification
    );
    const submittedScenario: SimulatorScenario = {
      ...draftScenario,
      status: 'Submitted for Approval',
      linkedApprovalId: approvalCode,
      updatedAt: 'Just now',
    };
    setDraftScenario(submittedScenario);
    onSaveScenario(submittedScenario);
    setIsDecisionModalOpen(false);
  };

  if (!evaluation) {
    return (
      <div className="glass-panel rounded-[22px] p-10 text-center">
        <p className="font-display text-[16px] font-medium text-[#171B1E]">
          No active project disruptions available for simulation.
        </p>
      </div>
    );
  }

  const utilDelta =
    evaluation.proposed.resourceUtilisationPct -
    evaluation.currentForecast.resourceUtilisationPct;

  return (
    <div className="flex flex-1 flex-col gap-4 pb-6">
      {/* 1. Clean Ordyne Page Header (matches Tasks, Resources, Approvals) */}
      <header className="mt-1 flex flex-col gap-3.5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#171B1E] leading-[1.12]">
            Foresight
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#52525B]">
            Test operational decisions and evaluate their impact before committing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onBackToRipple(draftScenario.disruptionId)}
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-[#3C464D] transition-colors hover:bg-white hover:text-[#0F766E] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            View in Ripple
          </button>

          <button
            type="button"
            onClick={() => setIsSavedDrawerOpen(true)}
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-[#171B1E] transition-colors hover:bg-white hover:text-[#0F766E] cursor-pointer whitespace-nowrap"
          >
            <BookmarkCheck className="h-3.5 w-3.5 text-[#0F766E]" />
            Saved ({savedScenarios.length})
          </button>

          {linkedApproval && (
            <button
              type="button"
              onClick={onOpenApprovals}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-[#0F766E] transition-colors hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <span>
                {linkedApproval.code} · {linkedApproval.status}
              </span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsDecisionModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8663A]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {linkedApproval ? 'Update Approval' : 'Submit for Approval'}
          </button>
        </div>
      </header>

      {/* 2. Unified Scenario Context & View Mode Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-[18px] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <OrdyneSelect
            ariaLabel="Select project"
            prefixLabel="Project"
            variant="glass"
            value={draftScenario.projectId}
            onChange={handleProjectChange}
            className="w-[218px]"
            menuMinWidth={260}
            options={scopedProjects.map((p) => ({
              value: p.id,
              label: `${p.id} · ${p.name}`,
            }))}
          />

          <OrdyneSelect
            ariaLabel="Select saved scenario"
            prefixLabel="Scenario"
            variant="glass"
            value={isSavedCurrent ? draftScenario.id : '__draft__'}
            onChange={(val) => {
              if (val !== '__draft__') {
                handleLoadSavedScenario(val);
              }
            }}
            className="w-[235px]"
            menuMinWidth={270}
            options={[
              ...(!isSavedCurrent
                ? [{ value: '__draft__', label: `${draftScenario.name} (Draft)` }]
                : []),
              ...savedScenarios.map((scn) => ({
                value: scn.id,
                label: scn.name,
              })),
            ]}
          />

          <div className="hidden h-5 w-px bg-[#171B1E]/[0.09] sm:block" />

          <button
            type="button"
            onClick={handleCreateNewScenario}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#171B1E]/[0.09] bg-white/80 px-3 text-[12px] font-medium text-[#171B1E] transition-colors hover:bg-white hover:border-[#0F766E]/35 hover:text-[#0F766E] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>

          <button
            type="button"
            onClick={handleSaveCurrentScenario}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              justSaved
                ? 'border-[#0F766E]/35 bg-[#0F766E]/10 text-[#0F766E]'
                : 'border-[#171B1E]/[0.09] bg-white/80 text-[#171B1E] hover:bg-white hover:border-[#0F766E]/35 hover:text-[#0F766E]'
            }`}
          >
            {justSaved ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Saved
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                Save
              </>
            )}
          </button>
        </div>

        <div className="inline-flex rounded-full border border-white/90 bg-white/75 p-0.5 shadow-[0_2px_8px_-3px_rgba(24,50,60,0.06)]">
          <button
            type="button"
            onClick={() => setStudioMode('single')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              studioMode === 'single'
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-[#52525B] hover:text-[#171B1E]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Timeline
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('compare')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              studioMode === 'compare'
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-[#52525B] hover:text-[#171B1E]'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare ({comparedEvaluations.length}/3)
          </button>
        </div>
      </div>

      {/* 3. Four Compact Outcome KPI Cards (live simulated projection) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="glass-panel rounded-[18px] px-4 py-3.5">
          <span className="text-[12px] text-[#52525B]">Projected completion</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-display text-[23px] font-medium tracking-[-0.025em] text-[#171B1E] tabular-nums">
              {formatShortDate(evaluation.proposed.completionDate)}
            </span>
            <span className="text-[11px] text-[#647178] tabular-nums">
              vs {formatShortDate(evaluation.currentForecast.completionDate)}
            </span>
          </div>
        </div>

        <div className="glass-panel rounded-[18px] px-4 py-3.5">
          <span className="text-[12px] text-[#52525B]">Schedule recovery</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`font-display text-[23px] font-medium tracking-[-0.025em] tabular-nums ${
                evaluation.impact.timeRecoveredDays > 0
                  ? 'text-[#0F766E]'
                  : evaluation.impact.timeRecoveredDays < 0
                  ? 'text-[#C83E2B]'
                  : 'text-[#171B1E]'
              }`}
            >
              {evaluation.impact.timeRecoveredDays > 0
                ? `+${evaluation.impact.timeRecoveredDays}d`
                : evaluation.impact.timeRecoveredDays < 0
                ? `${evaluation.impact.timeRecoveredDays}d`
                : '0d'}
            </span>
            <span className="text-[11px] text-[#647178] tabular-nums">
              {evaluation.proposed.scheduleDelayDays <= 0
                ? 'On baseline'
                : `+${evaluation.proposed.scheduleDelayDays}d left`}
            </span>
          </div>
        </div>

        <div className="glass-panel rounded-[18px] px-4 py-3.5">
          <span className="text-[12px] text-[#52525B]">Additional cost</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-display text-[23px] font-medium tracking-[-0.025em] text-[#171B1E] tabular-nums">
              {evaluation.impact.additionalExpenditureInr > 0
                ? `+${formatInrAmount(evaluation.impact.additionalExpenditureInr)}`
                : formatInrAmount(0)}
            </span>
            <span className="text-[11px] text-[#647178] tabular-nums">
              {evaluation.impact.affectedTaskCount} activities
            </span>
          </div>
        </div>

        <div className="glass-panel rounded-[18px] px-4 py-3.5">
          <span className="text-[12px] text-[#52525B]">Resource load</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`font-display text-[23px] font-medium tracking-[-0.025em] tabular-nums ${
                evaluation.proposed.resourceUtilisationPct >= 92
                  ? 'text-[#B45309]'
                  : 'text-[#171B1E]'
              }`}
            >
              {evaluation.proposed.resourceUtilisationPct}%
            </span>
            <span className="text-[11px] text-[#647178] tabular-nums">
              {utilDelta === 0
                ? 'No shift'
                : `${utilDelta > 0 ? '+' : ''}${utilDelta}% vs forecast`}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Main Studio Workspace: Compact Controls (Left) + Timeline & Reasoning (Right) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[364px_1fr] items-start">
        {/* Left: Streamlined Scenario Controls */}
        <aside className="glass-panel rounded-[22px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#171B1E]/[0.07] bg-white/55 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#0F766E]" />
              <h2 className="font-display text-[15px] font-medium text-[#171B1E]">
                Scenario Controls
              </h2>
            </div>
            <button
              type="button"
              onClick={handleResetInputs}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#647178] transition-colors hover:text-[#0F766E] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="divide-y divide-[#171B1E]/[0.07] bg-white/75">
            {/* Disruption & Scenario Identity */}
            <div className="space-y-3.5 p-5">
              <div>
                <label
                  htmlFor="sim-disruption-select"
                  className="block text-[12px] font-medium text-[#3C464D]"
                >
                  Active disruption
                </label>
                <div className="mt-1.5">
                  <OrdyneSelect
                    id="sim-disruption-select"
                    ariaLabel="Active disruption context"
                    fullWidth
                    value={draftScenario.disruptionId}
                    onChange={handleDisruptionChange}
                    options={projectDisruptions.map((d) => ({
                      value: d.id,
                      label: `${d.title} (+${d.liveDelayDays}d)`,
                    }))}
                  />
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#52525B]">
                  Current forecast projects{' '}
                  <span className="font-medium text-[#C83E2B] tabular-nums">
                    +{evaluation.currentForecast.scheduleDelayDays}d delay
                  </span>{' '}
                  on {evaluation.baseline.milestoneName}.
                </p>
              </div>

              <div>
                <label
                  htmlFor="sim-scenario-name"
                  className="block text-[12px] font-medium text-[#3C464D]"
                >
                  Scenario name
                </label>
                <input
                  id="sim-scenario-name"
                  type="text"
                  value={draftScenario.name}
                  onChange={(e) =>
                    setDraftScenario((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  placeholder="e.g. Alternate supplier — ready stock"
                  className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-3 text-[12.5px] font-medium text-[#171B1E] outline-none transition-colors focus:border-[#0F766E]"
                />
              </div>
            </div>

            {/* Compact 5-Lever Intervention Picker */}
            <div className="p-5">
              <div className="text-[12px] font-medium text-[#3C464D]">
                Operational intervention
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {INTERVENTION_OPTIONS.map((opt, idx) => {
                  const active = draftScenario.interventionType === opt.id;
                  const isLastOdd =
                    idx === INTERVENTION_OPTIONS.length - 1 &&
                    INTERVENTION_OPTIONS.length % 2 === 1;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDraftScenario((prev) => ({
                          ...prev,
                          interventionType: opt.id,
                          combinedOvertimeBoost:
                            opt.id === 'overtime'
                              ? undefined
                              : prev.combinedOvertimeBoost,
                        }))
                      }
                      className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-[12px] font-medium transition-colors cursor-pointer ${
                        isLastOdd ? 'col-span-2' : ''
                      } ${
                        active
                          ? 'border-[#0F766E]/45 bg-[#0F766E]/[0.08] text-[#0F766E]'
                          : 'border-[#171B1E]/[0.09] bg-white text-[#3C464D] hover:border-[#171B1E]/20 hover:text-[#171B1E]'
                      }`}
                    >
                      <span
                        className={`shrink-0 ${
                          active ? 'text-[#0F766E]' : 'text-[#647178]'
                        }`}
                      >
                        {INTERVENTION_ICON[opt.id]}
                      </span>
                      <span className="truncate">
                        {INTERVENTION_SHORT_LABEL[opt.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
              {activeInterventionOption && (
                <p className="mt-2 text-[11.5px] leading-relaxed text-[#647178]">
                  {activeInterventionOption.summary}
                </p>
              )}
            </div>

            {/* Contextual Parameter Inputs — Above the Fold */}
            <div className="space-y-3.5 p-5">
              {draftScenario.interventionType === 'alternate-supplier' && (
                <>
                  <div>
                    <label
                      htmlFor="sim-supplier-select"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Alternate supplier
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="sim-supplier-select"
                        ariaLabel="Alternate supplier"
                        fullWidth
                        size="sm"
                        value={draftScenario.alternateSupplier.supplierId}
                        onChange={(val) => {
                          const selected = projectSuppliers.find(
                            (s) => s.id === val
                          );
                          setDraftScenario((prev) => ({
                            ...prev,
                            alternateSupplier: {
                              supplierId: val,
                              expectedDeliveryDate:
                                selected?.defaultDeliveryDate ??
                                prev.alternateSupplier.expectedDeliveryDate,
                              additionalCostInr:
                                selected?.defaultAdditionalCostInr ??
                                prev.alternateSupplier.additionalCostInr,
                            },
                          }));
                        }}
                        options={projectSuppliers.map((sup) => ({
                          value: sup.id,
                          label: sup.name,
                        }))}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-[#647178]">
                      {formatCurrencyText(
                        projectSuppliers.find(
                          (s) =>
                            s.id === draftScenario.alternateSupplier.supplierId
                        )?.leadNote ?? ''
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="sim-delivery-date"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Expected delivery
                      </label>
                      <input
                        id="sim-delivery-date"
                        type="date"
                        value={
                          draftScenario.alternateSupplier.expectedDeliveryDate
                        }
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setDraftScenario((prev) => ({
                            ...prev,
                            alternateSupplier: {
                              ...prev.alternateSupplier,
                              expectedDeliveryDate: e.target.value,
                            },
                          }));
                        }}
                        className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] text-[#171B1E] tabular-nums outline-none focus:border-[#0F766E]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sim-supplier-cost"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Additional cost ({getActiveCurrencySymbol()})
                      </label>
                      <input
                        id="sim-supplier-cost"
                        type="number"
                        min={0}
                        step={10000}
                        value={draftScenario.alternateSupplier.additionalCostInr}
                        onChange={(e) =>
                          setDraftScenario((prev) => ({
                            ...prev,
                            alternateSupplier: {
                              ...prev.alternateSupplier,
                              additionalCostInr: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            },
                          }))
                        }
                        className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] text-[#171B1E] tabular-nums outline-none focus:border-[#0F766E]"
                      />
                    </div>
                  </div>
                </>
              )}

              {draftScenario.interventionType === 'additional-workforce' && (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="sim-wf-count"
                        className="text-[12px] font-medium text-[#3C464D]"
                      >
                        Additional workers
                      </label>
                      <span className="font-display text-[13.5px] font-medium text-[#0F766E] tabular-nums">
                        +{draftScenario.additionalWorkforce.additionalWorkers}{' '}
                        crew
                      </span>
                    </div>
                    <input
                      id="sim-wf-count"
                      type="range"
                      min={1}
                      max={30}
                      value={
                        draftScenario.additionalWorkforce.additionalWorkers
                      }
                      onChange={(e) => {
                        const workers = Math.max(
                          1,
                          Math.min(40, Number(e.target.value) || 1)
                        );
                        setDraftScenario((prev) => ({
                          ...prev,
                          additionalWorkforce: {
                            ...prev.additionalWorkforce,
                            additionalWorkers: workers,
                            additionalCostInr:
                              workers *
                              prev.additionalWorkforce.durationDays *
                              4200,
                          },
                        }));
                      }}
                      className="mt-2 w-full accent-[#0F766E] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="sim-wf-duration"
                        className="text-[12px] font-medium text-[#3C464D]"
                      >
                        Deployment duration
                      </label>
                      <span className="font-display text-[13.5px] font-medium text-[#171B1E] tabular-nums">
                        {draftScenario.additionalWorkforce.durationDays} days
                      </span>
                    </div>
                    <input
                      id="sim-wf-duration"
                      type="range"
                      min={1}
                      max={21}
                      value={draftScenario.additionalWorkforce.durationDays}
                      onChange={(e) => {
                        const days = Math.max(
                          1,
                          Math.min(21, Number(e.target.value) || 1)
                        );
                        setDraftScenario((prev) => ({
                          ...prev,
                          additionalWorkforce: {
                            ...prev.additionalWorkforce,
                            durationDays: days,
                            additionalCostInr:
                              prev.additionalWorkforce.additionalWorkers *
                              days *
                              4200,
                          },
                        }));
                      }}
                      className="mt-2 w-full accent-[#0F766E] cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                    <div>
                      <label
                        htmlFor="sim-wf-start"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Start date
                      </label>
                      <input
                        id="sim-wf-start"
                        type="date"
                        value={draftScenario.additionalWorkforce.startDate}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setDraftScenario((prev) => ({
                            ...prev,
                            additionalWorkforce: {
                              ...prev.additionalWorkforce,
                              startDate: e.target.value,
                            },
                          }));
                        }}
                        className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="sim-wf-cost"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Labour cost ({getActiveCurrencySymbol()})
                      </label>
                      <input
                        id="sim-wf-cost"
                        type="number"
                        min={0}
                        step={5000}
                        value={
                          draftScenario.additionalWorkforce.additionalCostInr
                        }
                        onChange={(e) =>
                          setDraftScenario((prev) => ({
                            ...prev,
                            additionalWorkforce: {
                              ...prev.additionalWorkforce,
                              additionalCostInr: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            },
                          }))
                        }
                        className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                      />
                    </div>
                  </div>
                </>
              )}

              {draftScenario.interventionType === 'equipment-reassignment' && (
                <>
                  <div>
                    <label
                      htmlFor="sim-eqp-select"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Equipment unit
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="sim-eqp-select"
                        ariaLabel="Equipment unit"
                        fullWidth
                        size="sm"
                        value={draftScenario.equipmentReassignment.equipmentId}
                        onChange={(val) =>
                          setDraftScenario((prev) => ({
                            ...prev,
                            equipmentReassignment: {
                              ...prev.equipmentReassignment,
                              equipmentId: val,
                            },
                          }))
                        }
                        options={equipmentPool.map((eqp) => ({
                          value: eqp.id,
                          label: `${eqp.name} · ${
                            eqp.equipmentCategory ?? eqp.kind
                          }`,
                        }))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="sim-eqp-start"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Allocation start
                      </label>
                      <input
                        id="sim-eqp-start"
                        type="date"
                        value={draftScenario.equipmentReassignment.newStartDate}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setDraftScenario((prev) => ({
                            ...prev,
                            equipmentReassignment: {
                              ...prev.equipmentReassignment,
                              newStartDate: e.target.value,
                            },
                          }));
                        }}
                        className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="sim-eqp-end"
                        className="block text-[12px] font-medium text-[#3C464D]"
                      >
                        Allocation end
                      </label>
                      <input
                        id="sim-eqp-end"
                        type="date"
                        value={draftScenario.equipmentReassignment.newEndDate}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setDraftScenario((prev) => ({
                            ...prev,
                            equipmentReassignment: {
                              ...prev.equipmentReassignment,
                              newEndDate: e.target.value,
                            },
                          }));
                        }}
                        className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sim-eqp-cost"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Mobilisation &amp; transfer cost ({getActiveCurrencySymbol()})
                    </label>
                    <input
                      id="sim-eqp-cost"
                      type="number"
                      min={0}
                      step={5000}
                      value={
                        draftScenario.equipmentReassignment.additionalCostInr
                      }
                      onChange={(e) =>
                        setDraftScenario((prev) => ({
                          ...prev,
                          equipmentReassignment: {
                            ...prev.equipmentReassignment,
                            additionalCostInr: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        }))
                      }
                      className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                    />
                  </div>

                  {evaluation.impact.equipmentAvailabilityCheck && (
                    <div
                      className={`rounded-[11px] border px-3 py-2.5 text-[11.5px] leading-snug ${
                        evaluation.impact.equipmentAvailabilityCheck.hasConflict
                          ? 'border-[#C83E2B]/25 bg-[#FEF2F0] text-[#9E2A1B]'
                          : 'border-[#0F766E]/25 bg-[#0F766E]/[0.06] text-[#0F766E]'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {evaluation.impact.equipmentAvailabilityCheck
                          .hasConflict ? (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>
                          {evaluation.impact.equipmentAvailabilityCheck.message}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}

              {draftScenario.interventionType === 'overtime' && (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="sim-ot-hours"
                        className="text-[12px] font-medium text-[#3C464D]"
                      >
                        Extra hours per day
                      </label>
                      <span className="font-display text-[13.5px] font-medium text-[#0F766E] tabular-nums">
                        +{draftScenario.overtime.additionalHoursPerDay} hrs/day
                      </span>
                    </div>
                    <input
                      id="sim-ot-hours"
                      type="range"
                      min={1}
                      max={6}
                      value={draftScenario.overtime.additionalHoursPerDay}
                      onChange={(e) => {
                        const hrs = Math.max(
                          1,
                          Math.min(6, Number(e.target.value) || 1)
                        );
                        setDraftScenario((prev) => ({
                          ...prev,
                          overtime: {
                            ...prev.overtime,
                            additionalHoursPerDay: hrs,
                            estimatedCostInr:
                              hrs * prev.overtime.numberOfDays * 9200,
                          },
                        }));
                      }}
                      className="mt-2 w-full accent-[#0F766E] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="sim-ot-days"
                        className="text-[12px] font-medium text-[#3C464D]"
                      >
                        Overtime window
                      </label>
                      <span className="font-display text-[13.5px] font-medium text-[#171B1E] tabular-nums">
                        {draftScenario.overtime.numberOfDays} days
                      </span>
                    </div>
                    <input
                      id="sim-ot-days"
                      type="range"
                      min={1}
                      max={14}
                      value={draftScenario.overtime.numberOfDays}
                      onChange={(e) => {
                        const days = Math.max(
                          1,
                          Math.min(14, Number(e.target.value) || 1)
                        );
                        setDraftScenario((prev) => ({
                          ...prev,
                          overtime: {
                            ...prev.overtime,
                            numberOfDays: days,
                            estimatedCostInr:
                              prev.overtime.additionalHoursPerDay *
                              days *
                              9200,
                          },
                        }));
                      }}
                      className="mt-2 w-full accent-[#0F766E] cursor-pointer"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sim-ot-cost"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Estimated labour cost ({getActiveCurrencySymbol()})
                    </label>
                    <input
                      id="sim-ot-cost"
                      type="number"
                      min={0}
                      step={5000}
                      value={draftScenario.overtime.estimatedCostInr}
                      onChange={(e) =>
                        setDraftScenario((prev) => ({
                          ...prev,
                          overtime: {
                            ...prev.overtime,
                            estimatedCostInr: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        }))
                      }
                      className="mt-1.5 h-9 w-full rounded-[10px] border border-[#171B1E]/[0.12] bg-white px-2.5 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                    />
                  </div>
                </>
              )}

              {draftScenario.interventionType === 'task-resequencing' && (
                <>
                  <div>
                    <label
                      htmlFor="sim-reseq-strategy"
                      className="block text-[12px] font-medium text-[#3C464D]"
                    >
                      Resequencing strategy
                    </label>
                    <div className="mt-1.5">
                      <OrdyneSelect
                        id="sim-reseq-strategy"
                        ariaLabel="Resequencing strategy"
                        fullWidth
                        size="sm"
                        value={draftScenario.taskResequencing.strategy}
                        onChange={(val) =>
                          setDraftScenario((prev) => ({
                            ...prev,
                            taskResequencing: {
                              ...prev.taskResequencing,
                              strategy: val as ResequencingStrategy,
                            },
                          }))
                        }
                        options={[
                          {
                            value: 'overlap-parallel',
                            label: 'Overlap parallel non-blocking bays',
                          },
                          {
                            value: 'fast-track-staging',
                            label: 'Fast-track pre-staging & QA paperwork',
                          },
                          {
                            value: 'reorder-sequence',
                            label: 'Reorder execution sequence',
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] font-medium text-[#3C464D]">
                      Select &amp; order activities
                    </div>
                    <div className="mt-1.5 max-h-[180px] space-y-1.5 overflow-y-auto pr-0.5">
                      {projectActiveTasks.slice(0, 6).map((task) => {
                        const orderIdx =
                          draftScenario.taskResequencing.sequenceOrder.indexOf(
                            task.id
                          );
                        const isChecked = orderIdx !== -1;
                        return (
                          <div
                            key={task.id}
                            className="flex items-center justify-between gap-2 rounded-[9px] border border-[#171B1E]/[0.08] bg-white px-2.5 py-1.5"
                          >
                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() =>
                                  handleToggleTaskInResequence(task.id)
                                }
                                className="h-3.5 w-3.5 shrink-0 accent-[#0F766E]"
                              />
                              <span className="truncate text-[11.5px] font-medium text-[#171B1E]">
                                <span className="font-mono text-[10.5px] text-[#647178]">
                                  {task.code}
                                </span>{' '}
                                {task.title}
                              </span>
                            </label>
                            {isChecked && (
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={orderIdx === 0}
                                  onClick={() =>
                                    handleMoveSequenceTask(task.id, -1)
                                  }
                                  title="Move earlier"
                                  className="rounded p-0.5 text-[#5C6870] hover:bg-[#F1F5F4] hover:text-[#171B1E] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    orderIdx ===
                                    draftScenario.taskResequencing.sequenceOrder
                                      .length -
                                      1
                                  }
                                  onClick={() =>
                                    handleMoveSequenceTask(task.id, 1)
                                  }
                                  title="Move later"
                                  className="rounded p-0.5 text-[#5C6870] hover:bg-[#F1F5F4] hover:text-[#171B1E] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Dependency Validation */}
                  <div
                    className={`rounded-[11px] border px-3 py-2.5 text-[11.5px] leading-snug ${
                      evaluation.impact.dependencyValidation.valid
                        ? 'border-[#0F766E]/25 bg-[#0F766E]/[0.06] text-[#0F766E]'
                        : 'border-[#C83E2B]/25 bg-[#FEF2F0] text-[#9E2A1B]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {evaluation.impact.dependencyValidation.valid ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      )}
                      <div className="space-y-1">
                        {evaluation.impact.dependencyValidation.messages.map(
                          (msg, idx) => (
                            <p key={idx}>{msg}</p>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Paired Secondary Boost — available for ANY non-overtime intervention */}
              {draftScenario.interventionType !== 'overtime' && (
                <div className="border-t border-[#171B1E]/[0.07] pt-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-[12px] font-medium text-[#3C464D]">
                    <span>Pair with shift overtime boost</span>
                    <input
                      type="checkbox"
                      checked={Boolean(draftScenario.combinedOvertimeBoost)}
                      onChange={(e) =>
                        setDraftScenario((prev) => ({
                          ...prev,
                          combinedOvertimeBoost: e.target.checked
                            ? {
                                additionalHoursPerDay: 2,
                                numberOfDays: 4,
                                estimatedCostInr: 72000,
                              }
                            : undefined,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#0F766E] cursor-pointer"
                    />
                  </label>
                  {draftScenario.combinedOvertimeBoost && (
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#647178]">
                          Hrs/day
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={
                            draftScenario.combinedOvertimeBoost
                              .additionalHoursPerDay
                          }
                          onChange={(e) => {
                            const hrs = Math.max(
                              1,
                              Math.min(6, Number(e.target.value) || 1)
                            );
                            setDraftScenario((prev) => ({
                              ...prev,
                              combinedOvertimeBoost: prev.combinedOvertimeBoost
                                ? {
                                    ...prev.combinedOvertimeBoost,
                                    additionalHoursPerDay: hrs,
                                    estimatedCostInr:
                                      hrs *
                                      prev.combinedOvertimeBoost.numberOfDays *
                                      9000,
                                  }
                                : undefined,
                            }));
                          }}
                          className="mt-1 h-8 w-full rounded-[8px] border border-[#171B1E]/[0.12] bg-white px-2 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#647178]">
                          Days
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={
                            draftScenario.combinedOvertimeBoost.numberOfDays
                          }
                          onChange={(e) => {
                            const days = Math.max(
                              1,
                              Math.min(10, Number(e.target.value) || 1)
                            );
                            setDraftScenario((prev) => ({
                              ...prev,
                              combinedOvertimeBoost: prev.combinedOvertimeBoost
                                ? {
                                    ...prev.combinedOvertimeBoost,
                                    numberOfDays: days,
                                    estimatedCostInr:
                                      prev.combinedOvertimeBoost
                                        .additionalHoursPerDay *
                                      days *
                                      9000,
                                  }
                                : undefined,
                            }));
                          }}
                          className="mt-1 h-8 w-full rounded-[8px] border border-[#171B1E]/[0.12] bg-white px-2 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#647178]">
                          Est. cost ({getActiveCurrencySymbol()})
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={
                            draftScenario.combinedOvertimeBoost.estimatedCostInr
                          }
                          onChange={(e) =>
                            setDraftScenario((prev) => ({
                              ...prev,
                              combinedOvertimeBoost: prev.combinedOvertimeBoost
                                ? {
                                    ...prev.combinedOvertimeBoost,
                                    estimatedCostInr: Math.max(
                                      0,
                                      Number(e.target.value) || 0
                                    ),
                                  }
                                : undefined,
                            }))
                          }
                          className="mt-1 h-8 w-full rounded-[8px] border border-[#171B1E]/[0.12] bg-white px-2 text-[12px] tabular-nums outline-none focus:border-[#0F766E]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Clean Action Footer inside Sidebar */}
            <div className="flex items-center justify-between gap-2 bg-white/55 px-5 py-3">
              <button
                type="button"
                onClick={() => handleDuplicateScenario(draftScenario)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#52525B] transition-colors hover:text-[#0F766E] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Duplicate
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!compareIds.includes(draftScenario.id)) {
                    handleSaveCurrentScenario();
                    handleToggleCompare(draftScenario.id);
                  }
                  setStudioMode('compare');
                }}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F766E] transition-colors hover:text-[#0B5E57] cursor-pointer"
              >
                Add to compare
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Right: Hero Timeline / Matrix + Impact Analysis */}
        <section className="flex min-w-0 flex-col gap-4">
          {studioMode === 'single' ? (
            <ScenarioGanttComparison
              evaluation={evaluation}
              onInspectActivityInRipple={(rowId) => {
                const matchedTask = activeProject.tasks.find(
                  (t) => t.id === rowId || rowId.includes(t.id)
                );
                onBackToRipple(
                  draftScenario.disruptionId,
                  matchedTask?.id
                );
              }}
            />
          ) : (
            <ScenarioCompareMatrix
              evaluations={comparedEvaluations}
              activeScenarioId={draftScenario.id}
              onSelectScenario={handleLoadSavedScenario}
              onRemoveFromCompare={(id) =>
                setCompareIds((prev) => prev.filter((item) => item !== id))
              }
              onExitCompare={() => setStudioMode('single')}
            />
          )}

          {/* Impact Analysis & Trade-offs Panel */}
          <div className="glass-panel rounded-[22px] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171B1E]/[0.07] bg-white/55 px-5 py-3.5">
              <div>
                <h3 className="font-display text-[15px] font-medium tracking-[-0.015em] text-[#171B1E]">
                  Impact Analysis &amp; Trade-offs
                </h3>
                <p className="mt-0.5 text-[12px] text-[#52525B]">
                  Causal rationale from Ripple dependency propagation · No live records change until approved
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#52525B]">
                <Info className="h-3.5 w-3.5 text-[#0F766E]" />
                Hypothetical projection
              </span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[#171B1E]/[0.07] bg-white/75 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              {/* Left Column: Why this outcome occurs + Resource/Milestone adjustments */}
              <div className="space-y-4 p-5">
                <div>
                  <h4 className="text-[12.5px] font-medium text-[#171B1E]">
                    Why this scenario produces this outcome
                  </h4>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#52525B]">
                    {evaluation.impact.rationale}
                  </p>
                </div>

                <div className="border-t border-[#171B1E]/[0.07] pt-3.5">
                  <h4 className="text-[12.5px] font-medium text-[#171B1E]">
                    Resource &amp; milestone adjustments
                  </h4>
                  <ul className="mt-2 space-y-2 text-[12px] leading-relaxed text-[#52525B]">
                    {evaluation.impact.resourceChanges.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                        <span>{item}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                      <span className="tabular-nums">
                        Target milestone{' '}
                        <span className="font-medium text-[#171B1E]">
                          {evaluation.impact.affectedMilestone.name}
                        </span>{' '}
                        projected at{' '}
                        <span className="font-medium text-[#171B1E]">
                          {formatShortDate(
                            evaluation.impact.affectedMilestone.proposedDate
                          )}
                        </span>{' '}
                        (baseline{' '}
                        {formatShortDate(
                          evaluation.impact.affectedMilestone.baselineDate
                        )}
                        ).
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Right Column: Potential Risks & Trade-offs */}
              <div className="p-5">
                <h4 className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#171B1E]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#B45309]" />
                  Potential risks &amp; trade-offs
                </h4>
                <div className="mt-3 divide-y divide-[#171B1E]/[0.07]">
                  {evaluation.impact.risksAndTradeoffs.map((risk) => (
                    <div
                      key={risk.title}
                      className="py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-[#171B1E]">
                          {risk.title}
                        </span>
                        <span
                          className={`shrink-0 text-[11.5px] font-medium ${
                            risk.severity === 'High'
                              ? 'text-[#C83E2B]'
                              : risk.severity === 'Medium'
                              ? 'text-[#B45309]'
                              : 'text-[#0F766E]'
                          }`}
                        >
                          {risk.severity} risk
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#52525B]">
                        {risk.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 5. Saved Scenarios Slide-Over Drawer */}
      {isSavedDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#171B1E]/30 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-label="Saved Scenarios"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSavedDrawerOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-[440px] flex-col border-l border-white/80 bg-[#F4F8F7]/96 backdrop-blur-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#171B1E]/[0.08] bg-white/75 px-5 py-4">
              <div>
                <h2 className="font-display text-[17px] font-medium text-[#171B1E]">
                  Saved Scenarios ({savedScenarios.length})
                </h2>
                <p className="mt-0.5 text-[12px] text-[#52525B]">
                  Load, rename, duplicate, or pick up to 3 to compare
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSavedDrawerOpen(false)}
                aria-label="Close saved scenarios drawer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#171B1E]/[0.08] bg-white/80 text-[#52525B] transition-colors hover:bg-white hover:text-[#171B1E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {savedScenarios.map((scn) => {
                const isSelected = scn.id === draftScenario.id;
                const inCompare = compareIds.includes(scn.id);
                const isRenaming = renamingId === scn.id;
                const optLabel =
                  INTERVENTION_OPTIONS.find(
                    (o) => o.id === scn.interventionType
                  )?.label ?? scn.interventionType;

                return (
                  <div
                    key={scn.id}
                    className={`rounded-[16px] border p-4 transition-colors ${
                      isSelected
                        ? 'border-[#0F766E]/40 bg-white shadow-[0_4px_14px_-4px_rgba(15,118,110,0.12)]'
                        : 'border-white/90 bg-white/80 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={renameBuffer}
                              onChange={(e) => setRenameBuffer(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleCommitRename(scn.id);
                                if (e.key === 'Escape') setRenamingId(null);
                              }}
                              autoFocus
                              className="w-full rounded-[8px] border border-[#0F766E] bg-white px-2.5 py-1 text-[12.5px] font-medium text-[#171B1E] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleCommitRename(scn.id)}
                              className="rounded-md bg-[#0F766E] p-1.5 text-white cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="font-display text-[14px] font-medium text-[#171B1E]">
                            {scn.name}
                          </div>
                        )}
                        <div className="mt-0.5 text-[11.5px] text-[#647178]">
                          {scn.projectId} · {optLabel}
                          {scn.combinedOvertimeBoost ? ' + Overtime' : ''} ·{' '}
                          {scn.status}
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-center gap-1.5 text-[11.5px] font-medium text-[#52525B]">
                        <input
                          type="checkbox"
                          checked={inCompare}
                          onChange={() => handleToggleCompare(scn.id)}
                          className="h-3.5 w-3.5 accent-[#0F766E] cursor-pointer"
                        />
                        Compare
                      </label>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#171B1E]/[0.06] pt-2.5">
                      <button
                        type="button"
                        onClick={() => handleLoadSavedScenario(scn.id)}
                        className={`rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#0F766E]/12 text-[#0F766E]'
                            : 'bg-[#0F766E] text-white hover:bg-[#0B5E57]'
                        }`}
                      >
                        {isSelected ? 'Loaded in studio' : 'Load scenario'}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Rename scenario"
                          onClick={() => {
                            setRenamingId(scn.id);
                            setRenameBuffer(scn.name);
                          }}
                          className="rounded-lg p-1.5 text-[#647178] transition-colors hover:bg-[#F1F5F4] hover:text-[#171B1E] cursor-pointer"
                        >
                          {isRenaming ? (
                            <Edit3 className="h-3.5 w-3.5" />
                          ) : (
                            <Pencil className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Duplicate scenario"
                          onClick={() => handleDuplicateScenario(scn)}
                          className="rounded-lg p-1.5 text-[#647178] transition-colors hover:bg-[#F1F5F4] hover:text-[#171B1E] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete scenario"
                          onClick={() => {
                            onDeleteScenario(scn.id);
                            setCompareIds((prev) =>
                              prev.filter((id) => id !== scn.id)
                            );
                          }}
                          className="rounded-lg p-1.5 text-[#647178] transition-colors hover:bg-[#FEF2F0] hover:text-[#C83E2B] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-[#171B1E]/[0.08] bg-white/80 px-5 py-3.5">
              <span className="text-[12px] text-[#52525B] tabular-nums">
                {compareIds.length} of 3 selected
              </span>
              <button
                type="button"
                disabled={compareIds.length === 0}
                onClick={() => {
                  setStudioMode('compare');
                  setIsSavedDrawerOpen(false);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F766E] px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-[#0B5E57] disabled:opacity-40 cursor-pointer"
              >
                <GitCompare className="h-3.5 w-3.5" />
                Compare Selected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Decision Review & Approval Submission Modal */}
      <SimulatorDecisionModal
        isOpen={isDecisionModalOpen}
        evaluation={evaluation}
        onClose={() => setIsDecisionModalOpen(false)}
        onConfirmSubmit={handleConfirmDecisionSubmit}
      />
    </div>
  );
};
