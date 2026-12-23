import React, { useEffect, useMemo, useState } from 'react';
import { Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  ConstructionProject,
  EnterpriseResource,
} from '../../data/operationsData';
import {
  TODAY_ISO,
  addDaysIso,
  checkAssignmentConflict,
  formatShortDate,
  parseIsoDayDiff,
} from '../../engines/operationsEngine';
import {
  FormErrorBanner,
  FormField,
  OrdyneButton,
  OrdyneInput,
  OrdyneModal,
  OrdyneSelect,
} from '../../components/ui';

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

  const selectedResource = useMemo(
    () => resources.find((r) => r.id === resourceId) ?? null,
    [resources, resourceId]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId) ?? null,
    [projects, projectId]
  );

  const conflictCheck = useMemo(() => {
    if (!selectedResource) return null;
    return checkAssignmentConflict(
      selectedResource,
      { projectId, startDate, endDate, allocationPct },
      projects
    );
  }, [selectedResource, projectId, startDate, endDate, allocationPct, projects]);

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
    <OrdyneModal
      open={open}
      onClose={onClose}
      title="Assign Resource"
      subtitle="Allocate personnel, equipment, or contractors with automatic double-booking checks."
      ariaLabel="Assign resource to project"
      closeLabel="Close assign resource modal"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormErrorBanner message={formError} />

        <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Resource" htmlFor="assign-resource-select" required>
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
            </FormField>

            <FormField label="Target project" htmlFor="assign-project-select" required>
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
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Start date" htmlFor="assign-start-date" required>
              <OrdyneInput
                id="assign-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setFormError(null);
                }}
                className="px-2.5 text-[12px] tabular-nums"
              />
            </FormField>

            <FormField label="End date" htmlFor="assign-end-date" required>
              <OrdyneInput
                id="assign-end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setFormError(null);
                }}
                className="px-2.5 text-[12px] tabular-nums"
              />
            </FormField>

            <FormField label="Allocation (%)" htmlFor="assign-allocation-pct">
              <OrdyneInput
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
                className="tabular-nums"
              />
            </FormField>
          </div>

          <FormField
            label="Linked project task (optional — for Ripple dependency tracking)"
            htmlFor="assign-linked-task"
          >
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
          </FormField>

          <FormField label="Deployment scope" htmlFor="assign-scope">
            <OrdyneInput
              id="assign-scope"
              type="text"
              value={roleOrScope}
              onChange={(e) => setRoleOrScope(e.target.value)}
              placeholder="e.g., Zone 3 automation calibration & readiness checks"
            />
          </FormField>
        </div>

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
                  <OrdyneButton
                    variant="danger"
                    size="xs"
                    onClick={handleShiftAfterConflict}
                  >
                    Shift schedule to start {formatShortDate(conflictCheck.suggestedStartDate)}
                  </OrdyneButton>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-white/75 pt-3">
          <OrdyneButton variant="secondary" onClick={onClose}>
            Cancel
          </OrdyneButton>
          <OrdyneButton
            variant="primary"
            type="submit"
            disabled={Boolean(conflictCheck?.hasConflict)}
            icon={<Plus className="h-3.5 w-3.5 stroke-[2.3]" />}
          >
            Assign Resource
          </OrdyneButton>
        </div>
      </form>
    </OrdyneModal>
  );
};
