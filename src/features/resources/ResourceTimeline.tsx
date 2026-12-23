import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Briefcase,
  CheckCircle2,
  Plus,
  Undo2,
  Wrench,
} from 'lucide-react';
import {
  ConstructionProject,
  ResourceAllocation,
  ResourceKind,
  getInitials,
} from '../../data/operationsData';
import {
  EnrichedAssignment,
  EnrichedResource,
  TODAY_ISO,
  addDaysIso,
  formatShortDate,
  parseIsoDayDiff,
} from '../../engines/operationsEngine';
import { OrdyneSelect } from '../../components/ui/OrdyneSelect';
import { ScrollableTableShell } from '../../components/ui/ScrollableTableShell';

export type TimelineGranularity = 'daily' | 'weekly' | 'monthly';

interface ResourceTimelineProps {
  resources: EnrichedResource[];
  projects: ConstructionProject[];
  selectedResourceId: string | null;
  onSelectResource: (resourceId: string, assignmentId?: string) => void;
  onUpdateAssignment?: (
    resourceId: string,
    assignmentId: string,
    updates: Partial<ResourceAllocation>
  ) => void;
  onAssignGap: (resourceId: string, startDate: string, endDate: string) => void;
}

interface TimelineDragState {
  resourceId: string;
  assignmentId: string;
  mode: 'move' | 'resize-left' | 'resize-right';
  originStart: string;
  originEnd: string;
  previewStart: string;
  previewEnd: string;
  startX: number;
  trackWidth: number;
  moved: boolean;
}

interface LastTimelineMove {
  resourceId: string;
  assignmentId: string;
  prevStart: string;
  prevEnd: string;
  label: string;
}

interface TimelineColumn {
  key: string;
  topLabel: string;
  subLabel: string;
  startIso: string;
  endIso: string;
  isWeekend?: boolean;
  isTodayBucket?: boolean;
}

interface StackedAssignment {
  assignment: EnrichedAssignment;
  lane: number;
  leftPct: number;
  widthPct: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const buildTimelineWindow = (
  granularity: TimelineGranularity
): {
  windowStart: string;
  windowEnd: string;
  totalDays: number;
  columns: TimelineColumn[];
} => {
  if (granularity === 'daily') {
    const windowStart = '2026-12-04';
    const totalDays = 14;
    const windowEnd = addDaysIso(windowStart, totalDays - 1);
    const columns: TimelineColumn[] = [];
    for (let i = 0; i < totalDays; i += 1) {
      const iso = addDaysIso(windowStart, i);
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      const wd = dt.getUTCDay();
      columns.push({
        key: iso,
        topLabel: WEEKDAYS[wd],
        subLabel: `${String(d).padStart(2, '0')} ${MONTHS[m - 1]}`,
        startIso: iso,
        endIso: iso,
        isWeekend: wd === 0 || wd === 6,
        isTodayBucket: iso === TODAY_ISO,
      });
    }
    return { windowStart, windowEnd, totalDays, columns };
  }

  if (granularity === 'weekly') {
    const windowStart = '2026-11-30';
    const weeks = 6;
    const totalDays = weeks * 7;
    const windowEnd = addDaysIso(windowStart, totalDays - 1);
    const weekLabels = ['W49', 'W50', 'W51', 'W52', 'W01', 'W02'];
    const columns: TimelineColumn[] = [];
    for (let w = 0; w < weeks; w += 1) {
      const startIso = addDaysIso(windowStart, w * 7);
      const endIso = addDaysIso(startIso, 6);
      const [, sm, sd] = startIso.split('-').map(Number);
      const [, em, ed] = endIso.split('-').map(Number);
      columns.push({
        key: startIso,
        topLabel: weekLabels[w],
        subLabel: `${String(sd).padStart(2, '0')} ${MONTHS[sm - 1]} – ${String(ed).padStart(2, '0')} ${MONTHS[em - 1]}`,
        startIso,
        endIso,
        isTodayBucket: TODAY_ISO >= startIso && TODAY_ISO <= endIso,
      });
    }
    return { windowStart, windowEnd, totalDays, columns };
  }

  // Monthly: Dec 2026 – Mar 2027
  const monthSpecs = [
    { key: '2026-12', topLabel: 'Dec 2026', subLabel: '31 days', startIso: '2026-12-01', endIso: '2026-12-31' },
    { key: '2027-01', topLabel: 'Jan 2027', subLabel: '31 days', startIso: '2027-01-01', endIso: '2027-01-31' },
    { key: '2027-02', topLabel: 'Feb 2027', subLabel: '28 days', startIso: '2027-02-01', endIso: '2027-02-28' },
    { key: '2027-03', topLabel: 'Mar 2027', subLabel: '31 days', startIso: '2027-03-01', endIso: '2027-03-31' },
  ];
  const windowStart = monthSpecs[0].startIso;
  const windowEnd = monthSpecs[monthSpecs.length - 1].endIso;
  const totalDays = parseIsoDayDiff(windowEnd, windowStart) + 1;
  const columns: TimelineColumn[] = monthSpecs.map((ms) => ({
    ...ms,
    isTodayBucket: TODAY_ISO >= ms.startIso && TODAY_ISO <= ms.endIso,
  }));
  return { windowStart, windowEnd, totalDays, columns };
};

const clipBarGeometry = (
  startIso: string,
  endIso: string,
  windowStart: string,
  windowEnd: string,
  totalDays: number
): { leftPct: number; widthPct: number } | null => {
  if (endIso < windowStart || startIso > windowEnd) return null;
  const clampedStart = startIso < windowStart ? windowStart : startIso;
  const clampedEnd = endIso > windowEnd ? windowEnd : endIso;
  const offsetDays = parseIsoDayDiff(clampedStart, windowStart);
  const spanDays = Math.max(1, parseIsoDayDiff(clampedEnd, clampedStart) + 1);
  return {
    leftPct: (offsetDays / totalDays) * 100,
    widthPct: Math.min(100 - (offsetDays / totalDays) * 100, (spanDays / totalDays) * 100),
  };
};

const stackAssignmentsIntoLanes = (
  assignments: EnrichedAssignment[],
  windowStart: string,
  windowEnd: string,
  totalDays: number
): { stacked: StackedAssignment[]; laneCount: number } => {
  const laneEndDates: string[] = [];
  const stacked: StackedAssignment[] = [];

  for (const assignment of assignments) {
    const geom = clipBarGeometry(
      assignment.startDate,
      assignment.endDate,
      windowStart,
      windowEnd,
      totalDays
    );
    if (!geom) continue;

    let assignedLane = laneEndDates.findIndex((endIso) => endIso < assignment.startDate);
    if (assignedLane === -1) {
      assignedLane = laneEndDates.length;
      laneEndDates.push(assignment.endDate);
    } else {
      laneEndDates[assignedLane] = assignment.endDate;
    }

    stacked.push({
      assignment,
      lane: assignedLane,
      leftPct: geom.leftPct,
      widthPct: geom.widthPct,
    });
  }

  return { stacked, laneCount: Math.max(1, laneEndDates.length) };
};

export const ResourceTimeline: React.FC<ResourceTimelineProps> = ({
  resources,
  projects,
  selectedResourceId,
  onSelectResource,
  onUpdateAssignment,
  onAssignGap,
}) => {
  const [granularity, setGranularity] = useState<TimelineGranularity>('weekly');
  const [kindFilter, setKindFilter] = useState<'All' | ResourceKind>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [onlyConflicts, setOnlyConflicts] = useState(false);
  const [dragState, setDragState] = useState<TimelineDragState | null>(null);
  const [lastMove, setLastMove] = useState<LastTimelineMove | null>(null);
  const dragStateRef = useRef<TimelineDragState | null>(null);
  dragStateRef.current = dragState;
  const trackRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const { windowStart, windowEnd, totalDays, columns } = useMemo(
    () => buildTimelineWindow(granularity),
    [granularity]
  );

  // Pointer-event drag/resize lifecycle on window so drags stay smooth even outside the bar
  useEffect(() => {
    if (!dragState) return;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    const handlePointerMove = (e: PointerEvent) => {
      const curr = dragStateRef.current;
      if (!curr) return;
      const dx = e.clientX - curr.startX;
      const moved = curr.moved || Math.abs(dx) >= 4;
      const rawDeltaDays = Math.round((dx / Math.max(curr.trackWidth, 120)) * totalDays);

      let previewStart = curr.originStart;
      let previewEnd = curr.originEnd;

      if (curr.mode === 'move') {
        previewStart = addDaysIso(curr.originStart, rawDeltaDays);
        previewEnd = addDaysIso(curr.originEnd, rawDeltaDays);
      } else if (curr.mode === 'resize-left') {
        const candidate = addDaysIso(curr.originStart, rawDeltaDays);
        previewStart = candidate > curr.originEnd ? curr.originEnd : candidate;
      } else {
        const candidate = addDaysIso(curr.originEnd, rawDeltaDays);
        previewEnd = candidate < curr.originStart ? curr.originStart : candidate;
      }

      if (
        moved !== curr.moved ||
        previewStart !== curr.previewStart ||
        previewEnd !== curr.previewEnd
      ) {
        setDragState({
          ...curr,
          moved,
          previewStart,
          previewEnd,
        });
      }
    };

    const handlePointerUp = () => {
      const curr = dragStateRef.current;
      setDragState(null);
      if (!curr) return;

      if (!curr.moved) {
        onSelectResource(curr.resourceId, curr.assignmentId);
        return;
      }

      if (
        curr.previewStart !== curr.originStart ||
        curr.previewEnd !== curr.originEnd
      ) {
        const res = resources.find((r) => r.id === curr.resourceId);
        const asg = res?.enrichedAssignments.find(
          (a) => a.id === curr.assignmentId
        );
        setLastMove({
          resourceId: curr.resourceId,
          assignmentId: curr.assignmentId,
          prevStart: curr.originStart,
          prevEnd: curr.originEnd,
          label: asg?.projectShortName ?? 'allocation',
        });
        onUpdateAssignment?.(curr.resourceId, curr.assignmentId, {
          startDate: curr.previewStart,
          endDate: curr.previewEnd,
        });
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [Boolean(dragState), totalDays, resources, onSelectResource, onUpdateAssignment]);

  const startBarInteraction = (
    e: React.PointerEvent,
    resourceId: string,
    assignment: EnrichedAssignment,
    mode: 'move' | 'resize-left' | 'resize-right'
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const trackEl = trackRefs.current[resourceId];
    const trackWidth = trackEl ? trackEl.getBoundingClientRect().width : 680;
    setDragState({
      resourceId,
      assignmentId: assignment.id,
      mode,
      originStart: assignment.startDate,
      originEnd: assignment.endDate,
      previewStart: assignment.startDate,
      previewEnd: assignment.endDate,
      startX: e.clientX,
      trackWidth,
      moved: false,
    });
  };

  const evaluatePreviewConflict = (
    res: EnrichedResource,
    assignment: EnrichedAssignment,
    startIso: string,
    endIso: string
  ): boolean => {
    if (res.kind === 'Equipment' && res.maintenanceDate) {
      const mEnd = res.maintenanceEndDate ?? res.maintenanceDate;
      if (startIso <= mEnd && endIso >= res.maintenanceDate) return true;
    }
    for (const other of res.enrichedAssignments) {
      if (other.id === assignment.id) continue;
      if (startIso <= other.endDate && endIso >= other.startDate) {
        if (assignment.allocationPct + other.allocationPct > 100) {
          return true;
        }
      }
    }
    return false;
  };

  const handleUndoLastMove = () => {
    if (!lastMove) return;
    onUpdateAssignment?.(lastMove.resourceId, lastMove.assignmentId, {
      startDate: lastMove.prevStart,
      endDate: lastMove.prevEnd,
    });
    setLastMove(null);
  };

  const todayOffsetPct = useMemo(() => {
    if (TODAY_ISO < windowStart || TODAY_ISO > windowEnd) return null;
    const diff = parseIsoDayDiff(TODAY_ISO, windowStart);
    return ((diff + 0.5) / totalDays) * 100;
  }, [windowStart, windowEnd, totalDays]);

  const countsByKind = useMemo(() => {
    return {
      All: resources.length,
      People: resources.filter((r) => r.kind === 'People').length,
      Equipment: resources.filter((r) => r.kind === 'Equipment').length,
      Contractors: resources.filter((r) => r.kind === 'Contractors').length,
    };
  }, [resources]);

  const visibleResources = useMemo(() => {
    return resources
      .filter((res) => {
        if (kindFilter !== 'All' && res.kind !== kindFilter) return false;
        if (
          onlyConflicts &&
          !res.hasOverlapConflict &&
          !res.hasMaintenanceConflict
        ) {
          return false;
        }
        if (
          projectFilter !== 'All' &&
          !res.enrichedAssignments.some((a) => a.projectId === projectFilter)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Put conflicts at the very top so operational bottlenecks are unmissable
        const aConflict = a.hasOverlapConflict || a.hasMaintenanceConflict ? 0 : 1;
        const bConflict = b.hasOverlapConflict || b.hasMaintenanceConflict ? 0 : 1;
        if (aConflict !== bConflict) return aConflict - bConflict;
        return b.activeUtilisationPct - a.activeUtilisationPct;
      });
  }, [resources, kindFilter, projectFilter, onlyConflicts]);

  const conflictTotal = useMemo(
    () =>
      resources.filter((r) => r.hasOverlapConflict || r.hasMaintenanceConflict)
        .length,
    [resources]
  );

  const kindTabs: { key: 'All' | ResourceKind; label: string; count: number }[] = [
    { key: 'All', label: 'All Resources', count: countsByKind.All },
    { key: 'People', label: 'People', count: countsByKind.People },
    { key: 'Equipment', label: 'Equipment', count: countsByKind.Equipment },
    { key: 'Contractors', label: 'Service Partners', count: countsByKind.Contractors },
  ];

  const granularityOptions: { key: TimelineGranularity; label: string }[] = [
    { key: 'daily', label: 'Daily' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'monthly', label: 'Monthly' },
  ];

  return (
    <section
      aria-label="Resource allocation timeline"
      className="glass-panel rounded-[22px] p-4 sm:p-5 space-y-4"
    >
      {/* Top Toolbar: Title + Scope Tabs + Granularity + Project Filter */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[#171B1E]">
              Resource Allocation Timeline
            </h2>
            <p className="text-[12px] text-[#52525B]">
              Drag any bar to reschedule, drag edges to resize duration, or click to inspect &amp; resolve overlaps.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lastMove && (
            <button
              type="button"
              onClick={handleUndoLastMove}
              title={`Undo reschedule of ${lastMove.label}`}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-[10px] border border-[#0F766E]/35 bg-[#EAF5F4] hover:bg-[#DCF0ED] px-3 text-[12px] font-medium text-[#0F766E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo move</span>
            </button>
          )}
          {/* Granularity Switcher: Daily / Weekly / Monthly */}
          <div
            role="group"
            aria-label="Timeline view granularity"
            className="inline-flex items-center rounded-[11px] border border-white/90 bg-white/65 p-1"
          >
            {granularityOptions.map((opt) => {
              const active = granularity === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setGranularity(opt.key)}
                  className={`rounded-[8px] px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#0F766E] shadow-sm'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Project Filter */}
          <OrdyneSelect
            ariaLabel="Filter timeline by project"
            size="sm"
            variant="glass"
            className="max-w-[215px]"
            menuMinWidth={240}
            value={projectFilter}
            onChange={(val) => setProjectFilter(val)}
            options={[
              { value: 'All', label: 'All Projects' },
              ...projects.map((p) => ({
                value: p.id,
                label: `${p.id} · ${p.name}`,
              })),
            ]}
          />

          {/* Conflicts Quick Toggle */}
          {conflictTotal > 0 && (
            <button
              type="button"
              onClick={() => setOnlyConflicts((prev) => !prev)}
              className={`inline-flex h-8.5 items-center gap-1.5 rounded-[10px] border px-3 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                onlyConflicts
                  ? 'border-[#C83E2B]/40 bg-[#FFF3F0] text-[#C83E2B]'
                  : 'border-white/90 bg-white/85 text-[#52525B] hover:bg-white hover:text-[#C83E2B]'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 text-[#C83E2B]" />
              <span className="tabular-nums">{conflictTotal} Conflicts</span>
            </button>
          )}
        </div>
      </div>

      {/* Resource Category Scope Tabs + Quiet Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Timeline resource categories"
          className="inline-flex flex-wrap items-center gap-1 rounded-[11px] border border-white/85 bg-white/60 p-1"
        >
          {kindTabs.map((tab) => {
            const active = kindFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setKindFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'text-[#0F766E]' : 'text-[#71717A]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Unboxed Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-[#52525B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-[3px] border border-[#0F766E]/45 bg-[#E6F4F2]" />
            <span>Assigned</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-[3px] border border-[#DC533D]/55 bg-[#FFF1EE]" />
            <span>Conflict</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-4 rounded-[3px] border border-[#0F766E]/25"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(-45deg, rgba(15,118,110,0.14) 0 3px, transparent 3px 6px)',
              }}
            />
            <span>Available gap</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-4 rounded-[3px] border border-[#D97706]/45"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(-45deg, rgba(217,119,6,0.26) 0 3px, rgba(217,119,6,0.06) 3px 6px)',
              }}
            />
            <span>Maintenance</span>
          </span>
        </div>
      </div>

      {/* Solid White Horizontal Gantt / Resource Timeline Grid with Scroll Shadow Affordances */}
      <ScrollableTableShell className="rounded-[16px] border border-white bg-white shadow-[0_8px_24px_-12px_rgba(18,36,42,0.08)]">
        <div className="min-w-[960px]">
          {/* Timeline Header Row */}
          <div className="grid grid-cols-[270px_1fr] border-b border-[#E7EFEF] bg-[#F8FBFA]">
            <div className="sticky left-0 z-20 flex items-center justify-between border-r border-[#E7EFEF] bg-[#F8FBFA] px-4 py-2.5 text-[11.5px] font-medium text-[#52525B]">
              <span>Resource & Role</span>
              <span>Load</span>
            </div>

            <div className="relative">
              <div
                className="grid h-full"
                style={{
                  gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
                }}
              >
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className={`border-r border-[#EDF2F1] last:border-r-0 px-2 py-2 text-center ${
                      col.isTodayBucket
                        ? 'bg-[#EEF8F6]'
                        : col.isWeekend
                        ? 'bg-[#F4F7F7]/70'
                        : ''
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium ${
                        col.isTodayBucket ? 'text-[#0F766E]' : 'text-[#27272A]'
                      }`}
                    >
                      {col.topLabel}
                      {col.isTodayBucket && granularity === 'daily' && (
                        <span className="ml-1 text-[10px] font-medium text-[#E8663A]">
                          · Today
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-[#647178] tabular-nums whitespace-nowrap">
                      {col.subLabel}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Resource Rows */}
          {visibleResources.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[13.5px] font-medium text-[#18181B]">
                No resources match this timeline filter
              </p>
              <p className="mt-1 text-[12px] text-[#647178]">
                Switch category tabs or reset the project/conflict filter to view all schedules.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EEF3F2]">
              {visibleResources.map((res, rowIndex) => {
                const isSelected = selectedResourceId === res.id;
                const isConflict = res.hasOverlapConflict || res.hasMaintenanceConflict;
                const { stacked, laneCount } = stackAssignmentsIntoLanes(
                  res.enrichedAssignments,
                  windowStart,
                  windowEnd,
                  totalDays
                );
                const rowHeightPx = Math.max(58, laneCount * 36 + 20);

                // Equipment maintenance geometry in current window
                const maintGeom =
                  res.kind === 'Equipment' && res.maintenanceDate
                    ? clipBarGeometry(
                        res.maintenanceDate,
                        res.maintenanceEndDate ?? res.maintenanceDate,
                        windowStart,
                        windowEnd,
                        totalDays
                      )
                    : null;

                const subMeta =
                  res.kind === 'People'
                    ? res.role ?? 'Operations Specialist'
                    : res.kind === 'Equipment'
                    ? res.equipmentCategory ?? 'Equipment'
                    : `${res.trade ?? 'Service Partner'} · ${res.workforceSize ?? 0} staff`;

                const displayLoadPct = isConflict
                  ? Math.max(res.activeUtilisationPct, res.peakUtilisationPct)
                  : res.activeUtilisationPct;

                return (
                  <div
                    key={res.id}
                    className={`grid grid-cols-[270px_1fr] transition-colors ${
                      isSelected ? 'bg-[#F2FAF8]/75' : 'hover:bg-[#FAFDFC]'
                    }`}
                  >
                    {/* Left Resource Identity & Utilisation Cell */}
                    <button
                      type="button"
                      onClick={() => onSelectResource(res.id)}
                      className={`sticky left-0 z-10 flex items-center justify-between gap-2.5 border-r border-[#E7EFEF] px-3.5 py-2.5 text-left transition-colors cursor-pointer focus:outline-none focus-visible:bg-[#EEF8F6] ${
                        isSelected ? 'bg-[#F2FAF8]' : 'bg-white hover:bg-[#F8FBFA]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-medium ${
                            isConflict
                              ? 'bg-[#FFF1EE] text-[#C83E2B]'
                              : res.kind === 'People'
                              ? 'bg-[#EAF4F2] text-[#0F766E]'
                              : res.kind === 'Equipment'
                              ? 'bg-[#F1F5F6] text-[#334155]'
                              : 'bg-[#F3F0FA] text-[#4C4D7A]'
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
                          <p className="truncate text-[12.5px] font-medium text-[#171B1E]">
                            {res.name}
                          </p>
                          <p className="truncate text-[11px] text-[#647178]">
                            {subMeta}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`block text-[12.5px] font-medium tabular-nums ${
                            displayLoadPct > 100 || isConflict
                              ? 'text-[#C83E2B]'
                              : displayLoadPct >= 70
                              ? 'text-[#0F766E]'
                              : 'text-[#647178]'
                          }`}
                        >
                          {displayLoadPct}%
                        </span>
                        <span
                          className={`block text-[10.5px] whitespace-nowrap ${
                            isConflict
                              ? 'font-medium text-[#C83E2B]'
                              : res.availabilityStatus === 'Available'
                              ? 'text-[#0F766E]'
                              : res.availabilityStatus === 'Maintenance' ||
                                res.availabilityStatus === 'On Leave'
                              ? 'text-[#B45309]'
                              : 'text-[#71717A]'
                          }`}
                        >
                          {isConflict ? 'Conflict' : res.availabilityStatus}
                        </span>
                      </div>
                    </button>

                    {/* Right Horizontal Timeline Track */}
                    <div
                      ref={(el) => {
                        trackRefs.current[res.id] = el;
                      }}
                      className="relative"
                      style={{ minHeight: `${rowHeightPx}px` }}
                    >
                      {/* Vertical Column Grid Lines */}
                      <div
                        className="pointer-events-none absolute inset-0 grid"
                        style={{
                          gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {columns.map((col) => (
                          <div
                            key={col.key}
                            className={`border-r border-[#F1F5F4] last:border-r-0 ${
                              col.isTodayBucket
                                ? 'bg-[#F3FAF8]/55'
                                : col.isWeekend
                                ? 'bg-[#F8FAFA]/65'
                                : ''
                            }`}
                          />
                        ))}
                      </div>

                      {/* Today Vertical Reference Guide */}
                      {todayOffsetPct !== null && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 bottom-0 z-10 w-[1.5px] bg-[#E8663A]/60"
                          style={{ left: `${todayOffsetPct}%` }}
                        />
                      )}

                      {/* Scheduled Maintenance Window Overlay (Equipment) */}
                      {maintGeom && (
                        <button
                          type="button"
                          onClick={() => onSelectResource(res.id)}
                          title={`Scheduled maintenance: ${formatShortDate(
                            res.maintenanceDate!
                          )} – ${formatShortDate(
                            res.maintenanceEndDate ?? res.maintenanceDate!
                          )}`}
                          className="absolute top-1.5 bottom-1.5 z-10 flex items-end justify-center rounded-[7px] border border-[#D97706]/45 dark:border-[#F59E0B]/45 bg-[#FEF3C7]/45 dark:bg-[#B45309]/22 px-1 pb-1 text-[11px] font-medium text-[#9A5B06] dark:text-[#FCD34D] cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                          style={{
                            left: `${maintGeom.leftPct}%`,
                            width: `${Math.max(maintGeom.widthPct, 3)}%`,
                            backgroundImage:
                              'repeating-linear-gradient(-45deg, rgba(217,119,6,0.2) 0 5px, transparent 5px 10px)',
                          }}
                        >
                          <span className="truncate">Service</span>
                        </button>
                      )}

                      {/* Availability Gaps (Clickable Hatched Bands — TeamWeave Style) */}
                      {res.gaps.map((gap) => {
                        const gapGeom = clipBarGeometry(
                          gap.startDate,
                          gap.endDate,
                          windowStart,
                          windowEnd,
                          totalDays
                        );
                        if (!gapGeom || gapGeom.widthPct < 4.5) return null;
                        return (
                          <button
                            key={`${res.id}-gap-${gap.startDate}`}
                            type="button"
                            onClick={() =>
                              onAssignGap(res.id, gap.startDate, gap.endDate)
                            }
                            title={`Available gap (${gap.days}d: ${formatShortDate(
                              gap.startDate
                            )} – ${formatShortDate(
                              gap.endDate
                            )}). Click to assign resource.`}
                            className="group absolute top-[10px] z-10 flex h-[28px] items-center justify-center gap-1 rounded-[7px] border border-dashed border-[#0F766E]/32 dark:border-[#45D1C2]/32 bg-[#F2FAF8]/50 dark:bg-[#0F766E]/12 px-2 text-[11px] font-medium text-[#466360] dark:text-[#8EE7DC] hover:border-[#0F766E]/65 dark:hover:border-[#45D1C2]/65 hover:text-[#0F766E] dark:hover:text-[#5EEAD4] transition-colors cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                            style={{
                              left: `${gapGeom.leftPct + 0.25}%`,
                              width: `${Math.max(gapGeom.widthPct - 0.5, 3)}%`,
                              backgroundImage:
                                'repeating-linear-gradient(-45deg, rgba(15,118,110,0.09) 0 5px, transparent 5px 10px)',
                            }}
                          >
                            <Plus className="h-3 w-3 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0" />
                            <span className="truncate tabular-nums">
                              Available · {gap.days}d
                            </span>
                          </button>
                        );
                      })}

                      {/* Empty Window Available Prompt when no assignments in this window */}
                      {stacked.length === 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onAssignGap(
                              res.id,
                              TODAY_ISO,
                              addDaysIso(TODAY_ISO, 10)
                            )
                          }
                          className="group absolute inset-x-3 top-1/2 -translate-y-1/2 z-10 flex h-[28px] items-center justify-center gap-1.5 rounded-[7px] border border-dashed border-[#DCE6E4] hover:border-[#0F766E]/45 bg-[#FAFDFC]/80 hover:bg-[#F2FAF8] text-[11px] text-[#647178] hover:text-[#0F766E] transition-colors cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Unassigned in this period · Click to assign</span>
                        </button>
                      )}

                      {/* Stacked Interactive Draggable & Resizable Assignment Bars */}
                      {stacked.map(({ assignment, lane, leftPct, widthPct }) => {
                        const topPx = 10 + lane * 34;
                        const isDraggingThis =
                          dragState?.resourceId === res.id &&
                          dragState.assignmentId === assignment.id &&
                          dragState.moved;

                        const activeStart = isDraggingThis
                          ? dragState.previewStart
                          : assignment.startDate;
                        const activeEnd = isDraggingThis
                          ? dragState.previewEnd
                          : assignment.endDate;

                        const liveGeom = isDraggingThis
                          ? clipBarGeometry(
                              activeStart,
                              activeEnd,
                              windowStart,
                              windowEnd,
                              totalDays
                            )
                          : { leftPct, widthPct };

                        const displayLeft = liveGeom ? liveGeom.leftPct : leftPct;
                        const displayWidth = liveGeom ? liveGeom.widthPct : widthPct;

                        const previewConflict = isDraggingThis
                          ? evaluatePreviewConflict(
                              res,
                              assignment,
                              activeStart,
                              activeEnd
                            )
                          : assignment.isConflict;

                        const conflictResolvedInPreview =
                          isDraggingThis && assignment.isConflict && !previewConflict;

                        const deltaShiftDays = isDraggingThis
                          ? dragState.mode === 'resize-right'
                            ? parseIsoDayDiff(activeEnd, assignment.endDate)
                            : parseIsoDayDiff(activeStart, assignment.startDate)
                          : 0;

                        return (
                          <div
                            key={assignment.id}
                            role="button"
                            tabIndex={0}
                            onPointerDown={(e) =>
                              startBarInteraction(e, res.id, assignment, 'move')
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onSelectResource(res.id, assignment.id);
                              }
                            }}
                            title={`${assignment.projectName} (${assignment.allocationPct}%) · ${formatShortDate(
                              assignment.startDate
                            )} – ${formatShortDate(assignment.endDate)} · Drag to reschedule or resize edges${
                              assignment.conflictReason
                                ? ` · ${assignment.conflictReason}`
                                : ''
                            }`}
                            className={`group/bar absolute flex h-[28px] items-center justify-between gap-1.5 rounded-[8px] border px-2.5 text-left text-[11.5px] select-none touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                              isDraggingThis
                                ? 'z-30 cursor-grabbing shadow-[0_10px_24px_-6px_rgba(12,28,36,0.28)] scale-[1.015]'
                                : 'z-20 cursor-grab transition-[background-color,border-color,box-shadow] hover:shadow-[0_4px_12px_-4px_rgba(15,118,110,0.2)]'
                            } ${
                              conflictResolvedInPreview
                                ? 'border-[#10B981] bg-[#E6FAF3] text-[#065F46] ring-2 ring-[#10B981]/35'
                                : previewConflict
                                ? 'border-[#DC533D]/70 bg-[#FFF1EE]/95 text-[#A9311F] hover:bg-[#FFE6E0]'
                                : 'border-[#0F766E]/38 bg-[#E6F4F2]/95 text-[#0B534D] hover:border-[#0F766E] hover:bg-[#D8EFEA]'
                            }`}
                            style={{
                              top: `${topPx}px`,
                              left: `${displayLeft + 0.2}%`,
                              width: `${Math.max(displayWidth - 0.4, 4)}%`,
                            }}
                          >
                            {/* Floating Live Schedule Preview Tooltip while dragging/resizing */}
                            {isDraggingThis && (
                              <div
                                className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 rounded-[7px] px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap shadow-md ${
                                  rowIndex === 0 && lane === 0
                                    ? 'top-[calc(100%+6px)]'
                                    : '-top-8'
                                } ${
                                  conflictResolvedInPreview
                                    ? 'bg-[#065F46] text-white'
                                    : previewConflict
                                    ? 'bg-[#B83220] text-white'
                                    : 'bg-[#171B1E] text-white'
                                }`}
                              >
                                <span className="tabular-nums">
                                  {formatShortDate(activeStart)} – {formatShortDate(activeEnd)}
                                </span>
                                {deltaShiftDays !== 0 && (
                                  <span className="opacity-80 tabular-nums">
                                    ({deltaShiftDays > 0 ? `+${deltaShiftDays}d` : `${deltaShiftDays}d`})
                                  </span>
                                )}
                                {conflictResolvedInPreview && (
                                  <span className="inline-flex items-center gap-0.5 text-[#6EE7B7]">
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span>Clear</span>
                                  </span>
                                )}
                                {previewConflict && (
                                  <span className="inline-flex items-center gap-0.5 text-[#FCA597]">
                                    <AlertTriangle className="h-3 w-3" />
                                    <span>Overlap</span>
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Left Edge Resize Handle */}
                            {onUpdateAssignment && (
                              <div
                                aria-label="Resize assignment start date"
                                title="Drag edge to adjust start date"
                                onPointerDown={(e) =>
                                  startBarInteraction(e, res.id, assignment, 'resize-left')
                                }
                                className="absolute left-0 top-0 bottom-0 z-10 flex w-2.5 items-center justify-center cursor-ew-resize rounded-l-[8px] opacity-0 group-hover/bar:opacity-100 hover:bg-black/10 transition-opacity"
                              >
                                <span className="h-3 w-[2px] rounded-full bg-current opacity-65" />
                              </div>
                            )}

                            <span className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                              {conflictResolvedInPreview ? (
                                <CheckCircle2 className="h-3 w-3 shrink-0 text-[#059669]" />
                              ) : previewConflict ? (
                                <AlertTriangle className="h-3 w-3 shrink-0 text-[#C83E2B]" />
                              ) : (
                                <Building2 className="h-3 w-3 shrink-0 opacity-75" />
                              )}
                              <span className="truncate font-medium">
                                {assignment.projectShortName}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono-num text-[10.5px] opacity-85 tabular-nums">
                              {assignment.allocationPct}%
                            </span>

                            {/* Right Edge Resize Handle */}
                            {onUpdateAssignment && (
                              <div
                                aria-label="Resize assignment end date"
                                title="Drag edge to adjust end date"
                                onPointerDown={(e) =>
                                  startBarInteraction(e, res.id, assignment, 'resize-right')
                                }
                                className="absolute right-0 top-0 bottom-0 z-10 flex w-2.5 items-center justify-center cursor-ew-resize rounded-r-[8px] opacity-0 group-hover/bar:opacity-100 hover:bg-black/10 transition-opacity"
                              >
                                <span className="h-3 w-[2px] rounded-full bg-current opacity-65" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollableTableShell>
    </section>
  );
};
