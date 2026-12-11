import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  Edit3,
  Briefcase,
  Phone,
  Plus,
  Trash2,
  Cpu,
  Wrench,
} from 'lucide-react';
import {
  ConstructionProject,
  ResourceAllocation,
  ResourceAvailabilityOverride,
  getInitials,
} from '../data/operationsData';
import {
  EnrichedResource,
  addDaysIso,
  checkAssignmentConflict,
  formatShortDate,
  parseIsoDayDiff,
} from '../data/operationsEngine';
import { OrdyneSelect } from './OrdyneSelect';

interface ResourceDetailDrawerProps {
  resource: EnrichedResource | null;
  focusedAssignmentId?: string | null;
  projects: ConstructionProject[];
  onClose: () => void;
  onUpdateAvailability: (
    resourceId: string,
    override: ResourceAvailabilityOverride
  ) => void;
  onUpdateAssignment: (
    resourceId: string,
    assignmentId: string,
    updates: Partial<ResourceAllocation>
  ) => void;
  onRemoveAssignment: (resourceId: string, assignmentId: string) => void;
  onOpenAssignModal: (resourceId: string) => void;
  onInspectRipple: (taskId: string) => void;
}

export const ResourceDetailDrawer: React.FC<ResourceDetailDrawerProps> = ({
  resource,
  focusedAssignmentId,
  projects,
  onClose,
  onUpdateAvailability,
  onUpdateAssignment,
  onRemoveAssignment,
  onOpenAssignModal,
  onInspectRipple,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editProjectId, setEditProjectId] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editAllocationPct, setEditAllocationPct] = useState(100);
  const [editScope, setEditScope] = useState('');

  useEffect(() => {
    if (!resource) {
      setEditingId(null);
      return;
    }
    if (focusedAssignmentId) {
      const target = resource.enrichedAssignments.find(
        (a) => a.id === focusedAssignmentId
      );
      if (target) {
        setEditingId(target.id);
        setEditProjectId(target.projectId);
        setEditStartDate(target.startDate);
        setEditEndDate(target.endDate);
        setEditAllocationPct(target.allocationPct);
        setEditScope(target.roleOrScope);
        return;
      }
    }
    setEditingId(null);
  }, [resource?.id, focusedAssignmentId]);

  useEffect(() => {
    if (!resource) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resource, onClose]);

  const conflictCheck = useMemo(() => {
    if (!resource || !editingId) return null;
    return checkAssignmentConflict(
      resource,
      {
        projectId: editProjectId,
        startDate: editStartDate,
        endDate: editEndDate,
        allocationPct: editAllocationPct,
      },
      projects,
      editingId
    );
  }, [
    resource,
    editingId,
    editProjectId,
    editStartDate,
    editEndDate,
    editAllocationPct,
    projects,
  ]);

  if (!resource) return null;

  const isConflict = resource.hasOverlapConflict || resource.hasMaintenanceConflict;

  const beginEdit = (asn: ResourceAllocation) => {
    setEditingId(asn.id);
    setEditProjectId(asn.projectId);
    setEditStartDate(asn.startDate);
    setEditEndDate(asn.endDate);
    setEditAllocationPct(asn.allocationPct);
    setEditScope(asn.roleOrScope);
  };

  const handleShiftSuggested = () => {
    if (!conflictCheck?.suggestedStartDate) return;
    const duration = Math.max(1, parseIsoDayDiff(editEndDate, editStartDate));
    setEditStartDate(conflictCheck.suggestedStartDate);
    setEditEndDate(addDaysIso(conflictCheck.suggestedStartDate, duration));
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    if (conflictCheck?.hasConflict) return;

    onUpdateAssignment(resource.id, editingId, {
      projectId: editProjectId,
      startDate: editStartDate,
      endDate: editEndDate,
      allocationPct: editAllocationPct,
      roleOrScope: editScope.trim() || 'Active site allocation',
    });
    setEditingId(null);
  };

  const availabilityOptions: {
    value: ResourceAvailabilityOverride;
    label: string;
  }[] =
    resource.kind === 'Equipment'
      ? [
          { value: 'Auto', label: 'Schedule-driven' },
          { value: 'Available', label: 'Mark Available' },
          { value: 'Maintenance', label: 'In Maintenance' },
        ]
      : [
          { value: 'Auto', label: 'Schedule-driven' },
          { value: 'Available', label: 'Mark Available' },
          { value: 'On Leave', label: 'On Leave / Standby' },
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/18 backdrop-blur-[4px] p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Resource details for ${resource.name}`}
    >
      <aside className="glass-panel flex h-full w-full max-w-[560px] flex-col rounded-[22px] p-5 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/75 pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-medium ${
                isConflict
                  ? 'bg-[#FFF1EE] text-[#C83E2B]'
                  : resource.kind === 'People'
                  ? 'bg-[#E6F4F2] text-[#0F766E]'
                  : resource.kind === 'Equipment'
                  ? 'bg-[#EFF3F5] text-[#334155]'
                  : 'bg-[#F1EFFA] text-[#4C4D7A]'
              }`}
            >
              {resource.kind === 'People' ? (
                getInitials(resource.name)
              ) : resource.kind === 'Equipment' ? (
                <Wrench className="h-4 w-4" />
              ) : (
                <Briefcase className="h-4 w-4" />
              )}
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#52525B]">
                <span className="font-mono-num font-medium text-[#0F766E]">
                  {resource.code}
                </span>
                <span aria-hidden="true">·</span>
                <span>{resource.kind === 'Contractors' ? 'Service Partner' : resource.kind}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-medium ${
                    isConflict
                      ? 'text-[#C83E2B]'
                      : resource.availabilityStatus === 'Available'
                      ? 'text-[#0F766E]'
                      : resource.availabilityStatus === 'Maintenance' ||
                        resource.availabilityStatus === 'On Leave'
                      ? 'text-[#B45309]'
                      : 'text-[#27272A]'
                  }`}
                >
                  {isConflict ? 'Conflict Detected' : resource.availabilityStatus}
                </span>
              </div>

              <h2 className="mt-0.5 text-[18px] font-medium tracking-[-0.015em] text-[#171B1E] leading-snug">
                {resource.name}
              </h2>
              <p className="text-[12px] text-[#52525B]">
                {resource.kind === 'People'
                  ? `${resource.role ?? 'Operations Specialist'} · ${resource.crewSize ?? 1} personnel team`
                  : resource.kind === 'Equipment'
                  ? `${resource.equipmentCategory ?? 'Equipment'} · ${resource.unitCount ?? 1} fleet units · Condition: ${resource.condition ?? 'Good'}`
                  : `${resource.trade ?? 'Service Partner'} · ${resource.workforceSize ?? 0} specialists · Contract: ${resource.contractStatus ?? 'Active'}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close resource drawer"
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="mt-4 flex-1 overflow-y-auto pr-0.5 space-y-3.5">
          {/* Conflict Alert Banner (if overlapping or maintenance clash exists) */}
          {isConflict && (
            <div className="rounded-[16px] border border-[#F3CBC1] bg-[#FFF5F2]/92 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#C83E2B]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Allocation Conflict Detected</span>
              </div>
              <p className="text-[12px] text-[#5F261D] leading-relaxed">
                {resource.conflictSummary} Adjust dates, reassign a conflicting bar below, or remove one allocation to resolve.
              </p>
            </div>
          )}

          {/* Profile, Utilisation & Availability Control */}
          <section className="glass-inner rounded-[16px] p-4 space-y-3">
            <div className="grid grid-cols-3 gap-3 text-[12px]">
              <div>
                <span className="block text-[11px] text-[#647178]">Active Load</span>
                <span
                  className={`font-display mt-0.5 block text-[18px] font-medium tabular-nums ${
                    resource.activeUtilisationPct > 100
                      ? 'text-[#C83E2B]'
                      : resource.activeUtilisationPct >= 70
                      ? 'text-[#0F766E]'
                      : 'text-[#171B1E]'
                  }`}
                >
                  {resource.activeUtilisationPct}%
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-[#647178]">Peak Scheduled</span>
                <span className="font-display mt-0.5 block text-[18px] font-medium text-[#171B1E] tabular-nums">
                  {resource.peakUtilisationPct}%
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-[#647178]">Assignments</span>
                <span className="font-display mt-0.5 block text-[18px] font-medium text-[#171B1E] tabular-nums">
                  {resource.enrichedAssignments.length}
                </span>
              </div>
            </div>

            <div className="border-t border-white/80 pt-3 flex flex-wrap items-center justify-between gap-2.5 text-[12px]">
              <label
                htmlFor="resource-availability-override"
                className="text-[11.5px] font-medium text-[#52525B]"
              >
                Availability state
              </label>
              <OrdyneSelect
                id="resource-availability-override"
                size="xs"
                align="right"
                menuMinWidth={175}
                value={resource.availabilityOverride ?? 'Auto'}
                onChange={(val) =>
                  onUpdateAvailability(
                    resource.id,
                    val as ResourceAvailabilityOverride
                  )
                }
                options={availabilityOptions}
              />
            </div>

            {resource.contact && (
              <div className="flex items-center gap-1.5 border-t border-white/80 pt-2.5 text-[11.5px] text-[#52525B]">
                <Phone className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                <span>{resource.contact}</span>
              </div>
            )}

            {resource.kind === 'Equipment' && resource.maintenanceDate && (
              <div className="flex items-center justify-between gap-2 border-t border-white/80 pt-2.5 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                  <Calendar className="h-3.5 w-3.5 text-[#B45309] shrink-0" />
                  <span>Scheduled Maintenance</span>
                </span>
                <span className="font-medium text-[#27272A] tabular-nums">
                  {formatShortDate(resource.maintenanceDate)} –{' '}
                  {formatShortDate(resource.maintenanceEndDate ?? resource.maintenanceDate)}
                </span>
              </div>
            )}
          </section>

          {/* Project Assignments & Inline Reassignment */}
          <section className="glass-inner rounded-[16px] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-[#171B1E]">
                Scheduled Project Assignments
              </h3>
              <button
                type="button"
                onClick={() => onOpenAssignModal(resource.id)}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-3 text-[11.5px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3 w-3" />
                <span>Add Assignment</span>
              </button>
            </div>

            {resource.enrichedAssignments.length === 0 ? (
              <p className="rounded-[12px] border border-white/90 bg-white/70 px-3.5 py-4 text-center text-[12px] text-[#647178]">
                No active or upcoming project allocations. Click Add Assignment to deploy this resource.
              </p>
            ) : (
              <div className="space-y-2.5">
                {resource.enrichedAssignments.map((asn) => {
                  const isEditing = editingId === asn.id;
                  return (
                    <div
                      key={asn.id}
                      className={`rounded-[13px] border p-3.5 transition-colors ${
                        asn.isConflict
                          ? 'border-[#F0C6BC] bg-[#FFF8F6]'
                          : 'border-white/95 bg-white/85'
                      }`}
                    >
                      {isEditing ? (
                        <form onSubmit={handleSaveEdit} className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[12px] font-medium text-[#171B1E]">
                              Edit & Reassign Allocation
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="text-[11.5px] text-[#647178] hover:text-[#171B1E] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-[#52525B]">
                              Assigned project
                            </label>
                            <OrdyneSelect
                              ariaLabel="Assigned project"
                              size="sm"
                              fullWidth
                              value={editProjectId}
                              onChange={(val) => setEditProjectId(val)}
                              options={projects.map((p) => ({
                                value: p.id,
                                label: `${p.id} · ${p.name}`,
                              }))}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1">
                              <label className="block text-[11px] font-medium text-[#52525B]">
                                Start date
                              </label>
                              <input
                                type="date"
                                value={editStartDate}
                                onChange={(e) => setEditStartDate(e.target.value)}
                                className="h-8.5 w-full rounded-[9px] border border-[#DCE5E3] bg-white px-2 text-[11.5px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:outline-none"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[11px] font-medium text-[#52525B]">
                                End date
                              </label>
                              <input
                                type="date"
                                value={editEndDate}
                                onChange={(e) => setEditEndDate(e.target.value)}
                                className="h-8.5 w-full rounded-[9px] border border-[#DCE5E3] bg-white px-2 text-[11.5px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:outline-none"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[11px] font-medium text-[#52525B]">
                                Allocation %
                              </label>
                              <input
                                type="number"
                                min={10}
                                max={100}
                                step={5}
                                value={editAllocationPct}
                                onChange={(e) =>
                                  setEditAllocationPct(
                                    Math.min(100, Math.max(10, Number(e.target.value) || 50))
                                  )
                                }
                                className="h-8.5 w-full rounded-[9px] border border-[#DCE5E3] bg-white px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-[#52525B]">
                              Scope / workfront
                            </label>
                            <input
                              type="text"
                              value={editScope}
                              onChange={(e) => setEditScope(e.target.value)}
                              className="h-8.5 w-full rounded-[9px] border border-[#DCE5E3] bg-white px-2.5 text-[12px] text-[#171B1E] focus:border-[#0F766E] focus:outline-none"
                            />
                          </div>

                          {conflictCheck?.hasConflict && (
                            <div className="rounded-[10px] border border-[#F3CBC1] bg-[#FFF5F2] p-2.5 space-y-2 text-[11.5px] text-[#B83B28]">
                              <div className="flex items-start gap-1.5">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>{conflictCheck.message}</span>
                              </div>
                              {conflictCheck.suggestedStartDate && (
                                <button
                                  type="button"
                                  onClick={handleShiftSuggested}
                                  className="inline-flex h-7 items-center rounded-full border border-[#F0C6BC] bg-white px-2.5 text-[11px] font-medium text-[#B83B28] hover:bg-[#FFF5F2] cursor-pointer"
                                >
                                  Shift start to {formatShortDate(conflictCheck.suggestedStartDate)}
                                </button>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="glass-pill h-8 rounded-full px-3 text-[11.5px] font-medium text-[#3F3F46] hover:bg-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={Boolean(conflictCheck?.hasConflict)}
                              className="inline-flex h-8 items-center gap-1 rounded-full bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-45 disabled:cursor-not-allowed px-3.5 text-[11.5px] font-medium text-white cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Save Changes</span>
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#171B1E]">
                                <Building2 className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                                <span className="truncate">{asn.projectName}</span>
                              </div>
                              <p className="mt-0.5 text-[11.5px] text-[#52525B]">
                                {asn.roleOrScope}
                              </p>
                            </div>
                            <span className="font-mono-num text-[12px] font-medium text-[#0F766E] tabular-nums shrink-0">
                              {asn.allocationPct}%
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#647178]">
                            <span className="tabular-nums">
                              {formatShortDate(asn.startDate)} – {formatShortDate(asn.endDate)}
                            </span>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => beginEdit(asn)}
                                className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:text-[#0B5B55] cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>Reassign / Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveAssignment(resource.id, asn.id)}
                                className="inline-flex items-center gap-1 font-medium text-[#C83E2B] hover:text-[#A43121] cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>

                          {asn.isConflict && asn.conflictReason && (
                            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#C83E2B]">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span>{asn.conflictReason}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Operational Impact if Unavailable (Q4 + Ripple Integration) */}
          <section className="rounded-[16px] border border-[#CBE0DC] bg-white/88 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#171B1E]">
                <Cpu className="h-4 w-4 text-[#0F766E]" />
                <span>Operational Work Affected</span>
              </div>
              {resource.affectedTasks.length > 0 && (
                <button
                  type="button"
                  onClick={() => onInspectRipple(resource.affectedTasks[0].id)}
                  className="inline-flex h-7 items-center gap-1 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-3 text-[11px] font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Cpu className="h-3 w-3" />
                  <span>Inspect Ripple</span>
                </button>
              )}
            </div>

            {resource.affectedTasks.length === 0 ? (
              <p className="text-[12px] text-[#647178]">
                No critical path tasks directly linked right now. Reallocation carries low schedule disruption.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-[11.5px] text-[#52525B]">
                  If <span className="font-medium text-[#171B1E]">{resource.name}</span> becomes unavailable,{' '}
                  <span className="font-medium text-[#171B1E] tabular-nums">
                    {resource.affectedTasks.length} active task(s)
                  </span>
                  {resource.downstreamRippleCount > 0
                    ? ` and ${resource.downstreamRippleCount} downstream dependent task(s) may slip.`
                    : ' will require immediate reassignment.'}
                </p>

                <div className="divide-y divide-[#EEF3F2] rounded-[11px] border border-[#E5EEEC] bg-[#FAFCFC]">
                  {resource.affectedTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onInspectRipple(task.id)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[12px] hover:bg-white transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#171B1E]">{task.title}</p>
                        <span className="text-[11px] text-[#647178]">
                          <span className="font-mono-num">{task.code}</span> · {task.projectName}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 text-[11px] font-medium ${
                          task.statusLabel === 'Blocked'
                            ? 'text-[#C83E2B]'
                            : 'text-[#0F766E]'
                        }`}
                      >
                        {task.statusLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="mt-3 flex items-center justify-between border-t border-white/75 pt-3">
          <span className="text-[11.5px] text-[#52525B]">
            Updates sync to Timeline, Overview & Ripple
          </span>
          <button
            type="button"
            onClick={onClose}
            className="glass-pill h-8.5 rounded-full px-4 text-[12px] font-medium text-[#171B1E] hover:bg-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};
