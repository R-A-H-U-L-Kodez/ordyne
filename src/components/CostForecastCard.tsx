import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  ConstructionProject,
  OrganisationName,
} from '../data/operationsData';
import { isTaskOverdue } from '../data/operationsEngine';

interface CostForecastCardProps {
  title: string;
  demoTick: number;
  projects?: ConstructionProject[];
  selectedOrganisation?: OrganisationName | 'All Organisations';
  onOpenTasks?: () => void;
  onInspectTaskRipple?: (taskId: string) => void;
}

type ActivityStatus = 'Completed' | 'Delayed' | 'Blocked' | 'Ongoing';

interface SiteActivityRow {
  id: string;
  taskId?: string;
  activity: string;
  project: string;
  status: ActivityStatus;
}

const FALLBACK_ACTIVITIES: SiteActivityRow[] = [
  {
    id: 'act-1',
    activity: 'Quality readiness audit',
    project: 'Production Line A',
    status: 'Completed',
  },
  {
    id: 'act-2',
    activity: 'Component supplier batch',
    project: 'Production Line A',
    status: 'Delayed',
  },
  {
    id: 'act-3',
    activity: 'Conveyor system setup',
    project: 'Central Fulfillment Hub',
    status: 'Ongoing',
  },
];

const STATUS_TEXT_STYLES: Record<ActivityStatus, string> = {
  Completed: 'text-[#1F8350]',
  Delayed: 'text-[#C84A42]',
  Blocked: 'text-[#C83E2B]',
  Ongoing: 'text-[#1D736E]',
};

export const CostForecastCard: React.FC<CostForecastCardProps> = ({
  title,
  demoTick,
  projects,
  selectedOrganisation = 'All Organisations',
  onOpenTasks,
  onInspectTaskRipple,
}) => {
  const rows: SiteActivityRow[] = React.useMemo(() => {
    if (!projects || projects.length === 0) return FALLBACK_ACTIVITIES;
    const scoped =
      selectedOrganisation === 'All Organisations'
        ? projects
        : projects.filter((p) => p.organisation === selectedOrganisation);

    const list: (SiteActivityRow & { rank: number })[] = [];
    for (const p of scoped) {
      for (const t of p.tasks) {
        let status: ActivityStatus = 'Ongoing';
        let rank = 2;
        if (t.group === 'Done') {
          status = 'Completed';
          rank = 3;
        } else if (t.blockerReason) {
          status = 'Blocked';
          rank = 0;
        } else if (isTaskOverdue(t)) {
          status = 'Delayed';
          rank = 1;
        }
        list.push({
          id: t.id,
          taskId: t.id,
          activity: t.title,
          project: p.name,
          status,
          rank,
        });
      }
    }

    if (list.length === 0) return FALLBACK_ACTIVITIES;

    // Show balanced mix: top blocked/delayed + ongoing + recent completed (max 4 rows)
    const blockedOrDelayed = list.filter((r) => r.rank <= 1).slice(0, 2);
    const ongoing = list.filter((r) => r.rank === 2).slice(0, 1);
    const completed = list.filter((r) => r.rank === 3).slice(0, 1);
    const combined = [...blockedOrDelayed, ...ongoing, ...completed];
    if (combined.length < 4) {
      const seen = new Set(combined.map((c) => c.id));
      for (const item of list) {
        if (combined.length >= 4) break;
        if (!seen.has(item.id)) {
          combined.push(item);
          seen.add(item.id);
        }
      }
    }
    return combined;
  }, [projects, selectedOrganisation]);

  return (
    <section
      aria-label={title}
      className="glass-panel rounded-[22px] p-5 flex flex-col justify-between"
    >
      {/* Header Row */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#EF4444]/60 animate-ping" />
            <span className="relative inline-flex h-[6px] w-[6px] rounded-full bg-[#EF4444] live-dot-blink shadow-[0_0_6px_rgba(239,68,68,0.65)]" />
          </span>
          <h2 className="text-[13.5px] font-medium text-[#171B1E]">{title}</h2>
        </div>

        {onOpenTasks && (
          <button
            type="button"
            onClick={onOpenTasks}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F766E] hover:text-[#0B5E57] transition-colors cursor-pointer"
          >
            <span>View all</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Inner Frosted Table */}
      <div className="flex-1 overflow-x-auto rounded-[16px] bg-white/85 border border-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        <table className="w-full min-w-[340px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#EBF0F1] text-[11px] font-normal text-[#7A848B]">
              <th className="px-4 py-2.5 font-normal w-[50%]">Activity</th>
              <th className="px-3 py-2.5 font-normal w-[30%]">Project</th>
              <th className="px-4 py-2.5 font-normal text-right w-[20%]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFF3F4] text-[12px]">
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => {
                  if (
                    row.taskId &&
                    (row.status === 'Blocked' || row.status === 'Delayed') &&
                    onInspectTaskRipple
                  ) {
                    onInspectTaskRipple(row.taskId);
                  } else if (onOpenTasks) {
                    onOpenTasks();
                  }
                }}
                className="group transition-colors hover:bg-white cursor-pointer"
              >
                <td className="px-4 py-[11px] font-normal text-[#1F252B] group-hover:text-[#176E68] transition-colors">
                  <span className="block truncate max-w-[230px]" title={row.activity}>
                    {row.activity}
                  </span>
                </td>
                <td className="px-3 py-[11px] text-[#3B4248]">
                  <span className="block truncate max-w-[155px]" title={row.project}>
                    {row.project}
                  </span>
                </td>
                <td className="px-4 py-[11px] text-right">
                  <span
                    className={`text-[12px] font-medium ${STATUS_TEXT_STYLES[row.status]}`}
                  >
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
