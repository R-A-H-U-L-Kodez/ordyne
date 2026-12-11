import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  ConstructionProject,
  EnterpriseResource,
} from '../data/operationsData';
import {
  TODAY_ISO,
  addDaysIso,
  checkAssignmentConflict,
  formatShortDate,
  parseIsoDayDiff,
} from '../data/operationsEngine';
import { OrdyneSelect } from './OrdyneSelect';

export interface AssignResourceInput {
  resourceId: string;
  projectId: string;
  startDate: string;
  endDate: string;
  allocationPct: number;
  roleOrScope: string;
  linkedTaskId?: string;
}

interface AssignResourceModalProps {
  open: boolean;
  resources: EnterpriseResource[];
  projects: ConstructionProject[];
  defaultResourceId?: string;
  defaultStartDate?: string;
  defaultEndDate?: string;
  onClose: () => void;
  onAssign: (input: AssignResourceInput) => void;
}

export const AssignResourceModal: React.FC<AssignResourceModalProps> = ({
  open,
  resources,
  projects,
  defaultResourceId,
  defaultStartDate,
  defaultEndDate,
  onClose,
  onAssign,
}) => {
  const [resourceId, setResourceId] = useState(defaultResourceId ?? resources[0]?.id ?? '');
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const [startDate, setStartDate] = useState(defaultStartDate ?? TODAY_ISO);
  const [endDate, setEndDate] = useState(defaultEndDate ?? addDaysIso(TODAY_ISO, 10));
  const [allocationPct, setAllocationPct] = useState(80);
  const [roleOrScope, setRoleOrScope] = useState('');
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const initRes = defaultResourceId ?? resources[0]?.id ?? '';
    const initProj = projects[0]?.id ?? '';
    setResourceId(initRes);
    setProjectId(initProj);
    setStartDate(defaultStartDate ?? TODAY_ISO);
    setEndDate(defaultEndDate ?? addDaysIso(TODAY_ISO, 10));
    setAllocationPct(80);
    setRoleOrScope('');
    setLinkedTaskId('');
    setFormError(null);
  }, [open, defaultResourceId, defaultStartDate, defaultEndDate, resources, projects]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const selectedResource = useMemo(
    () => resources.find((r) => r.id === resourceId) ?? null,
    [resources, resourceId]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId) ?? null,
    [projects, projectId]
  );

  // Automatic real-time overlap & maintenance conflict detection
  const conflictCheck = useMemo(() => {
    if (!selectedResource) return null;
    return checkAssignmentConflict(
      selectedResource,
      { projectId, startDate, endDate, allocationPct },
      projects
    );
  }, [selectedResource, projectId, startDate, endDate, allocationPct, projects]);

  if (!open) return null;

  const people = resources.filter((r) => r.kind === 'People');
  const equipment = resources.filter((r) => r.kind === 'Equipment');
  const contractors = resources.filter((r) => r.kind === 'Contractors');

  const handleShiftAfterConflict = () => {
    if (!conflictCheck?.suggestedStartDate) return;
    const duration = Math.max(3, parseIsoDayDiff(endDate, startDate));
    setStartDate(conflictCheck.suggestedStartDate);
    setEndDate(addDaysIso(conflictCheck.suggestedStartDate, duration));
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resourceId || !projectId) {
      setFormError('Select both a resource and a target project.');
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      setFormError('End date must be on or after the start date.');
      return;
    }
    if (conflictCheck?.hasConflict) {
      setFormError(conflictCheck.message);
      return;
    }

    onAssign({
      resourceId,
      projectId,
      startDate,
      endDate,
      allocationPct,
      roleOrScope:
        roleOrScope.trim() ||
        `Scheduled deployment on ${selectedProject?.name ?? projectId}`,
      linkedTaskId: linkedTaskId || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/18 p-4 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Assign resource to project"
    >
      <div className="glass-panel w-full max-w-[560px] overflow-hidden rounded-[22px] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/75 pb-4">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[#171B1E]">
              Assign Resource
            </h2>
            <p className="mt-0.5 text-[12px] text-[#52525B]">
              Allocate personnel, equipment, or contractors with automatic double-booking checks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assign resource modal"
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 max-h-[75vh] overflow-y-auto pr-0.5 space-y-3.5"
        >
          {formError && (
            <div className="rounded-[12px] border border-[#F3CBC1] bg-[#FFF5F2]/95 px-3.5 py-2.5 text-[12px] text-[#B83B28]">
              {formError}
            </div>
          )}

          <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="assign-resource-select"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Resource <span className="text-[#C83E2B]">*</span>
                </label>
                <OrdyneSelect
                  id="assign-resource-select"
                  fullWidth
                  menuMinWidth={260}
                  value={resourceId}
                  onChange={(val) => {
                    setResourceId(val);
                    setFormError(null);
                  }}
                  options={[
                    ...people.map((r) => ({
                      value: r.id,
                      label: r.name,
                      description: `People · ${r.role ?? 'Operations Lead'}`,
                    })),
                    ...equipment.map((r) => ({
                      value: r.id,
                      label: r.name,
                      description: `Equipment · ${r.equipmentCategory ?? 'Equipment'}`,
                    })),
                    ...contractors.map((r) => ({
                      value: r.id,
                      label: r.name,
                      description: `Partner · ${r.trade ?? 'Service Partner'}`,
                    })),
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="assign-project-select"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Target project <span className="text-[#C83E2B]">*</span>
                </label>
                <OrdyneSelect
                  id="assign-project-select"
                  fullWidth
                  value={projectId}
                  onChange={(val) => {
                    setProjectId(val);
                    setLinkedTaskId('');
                    setFormError(null);
                  }}
                  options={projects.map((p) => ({
                    value: p.id,
                    label: `${p.id} · ${p.name}`,
                  }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="assign-start-date"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Start date <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  id="assign-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setFormError(null);
                  }}
                  className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="assign-end-date"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  End date <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  id="assign-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setFormError(null);
                  }}
                  className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="assign-allocation-pct"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Allocation (%)
                </label>
                <input
                  id="assign-allocation-pct"
                  type="number"
                  min={10}
                  max={100}
                  step={5}
                  value={allocationPct}
                  onChange={(e) =>
                    setAllocationPct(
                      Math.min(100, Math.max(10, Number(e.target.value) || 50))
                    )
                  }
                  className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12.5px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="assign-linked-task"
                className="block text-[11.5px] font-medium text-[#52525B]"
              >
                Linked project task (optional — for Ripple dependency tracking)
              </label>
              <OrdyneSelect
                id="assign-linked-task"
                fullWidth
                value={linkedTaskId}
                onChange={(val) => setLinkedTaskId(val)}
                options={[
                  { value: '', label: 'No specific task linked' },
                  ...(selectedProject?.tasks ?? []).map((t) => ({
                    value: t.id,
                    label: `${t.code} · ${t.title}`,
                  })),
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="assign-scope"
                className="block text-[11.5px] font-medium text-[#52525B]"
              >
                Deployment scope
              </label>
              <input
                id="assign-scope"
                type="text"
                value={roleOrScope}
                onChange={(e) => setRoleOrScope(e.target.value)}
                placeholder="e.g., Zone 3 automation calibration & readiness checks"
                className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Live Double-Booking & Maintenance Validation Status */}
          {conflictCheck && (
            <div
              className={`rounded-[14px] border p-3.5 text-[12px] ${
                conflictCheck.hasConflict
                  ? 'border-[#F3CBC1] bg-[#FFF5F2]/92 text-[#B83B28]'
                  : 'border-[#C7E3DF] bg-[#F2FAF8]/92 text-[#0F766E]'
              }`}
            >
              <div className="flex items-start gap-2">
                {conflictCheck.hasConflict ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C83E2B]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                )}
                <div className="space-y-2">
                  <p className="leading-relaxed">{conflictCheck.message}</p>
                  {conflictCheck.hasConflict && conflictCheck.suggestedStartDate && (
                    <button
                      type="button"
                      onClick={handleShiftAfterConflict}
                      className="inline-flex h-7 items-center rounded-full border border-[#F0C6BC] bg-white px-3 text-[11.5px] font-medium text-[#B83B28] hover:bg-[#FFF5F2] transition-colors cursor-pointer"
                    >
                      Shift schedule to start {formatShortDate(conflictCheck.suggestedStartDate)}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/75 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="glass-pill h-9 rounded-full px-4 text-[12.5px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(conflictCheck?.hasConflict)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] disabled:opacity-45 disabled:cursor-not-allowed px-4 text-[12.5px] font-medium text-white shadow-[0_6px_16px_-4px_rgba(232,102,58,0.42)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.3]" />
              <span>Assign Resource</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
