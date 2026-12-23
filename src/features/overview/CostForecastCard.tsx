import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  ConstructionProject,
  OrganisationName,
} from '../../data/operationsData';
import { isTaskOverdue } from '../../engines/operationsEngine';

interface CostForecastCardProps {
  title: string;
  demoTick: number;
  projects?: ConstructionProject[];
  selectedOrganisation?: OrganisationName | 'All Organisations';
  onOpenTasks?: () => void;
  onSelectTask?: (taskId: string) => void;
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
  onSelectTask,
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
          <h2 className="text-[14px] font-medium tracking-[-0.01em] text-[#171B1E] dark:text-[#EEF3F5]">
            {title}
          </h2>
          <span className="text-[11px] font-medium text-[#647178] dark:text-[#93A6B0] tabular-nums">
            · {rows.length} items
          </span>
        </div>

        {onOpenTasks && (
          <button
            type="button"
            onClick={onOpenTasks}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-medium text-[#0F766E] dark:text-[#45D1C2] hover:text-[#0B5E57] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            <span>View all</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Clean Single-Elevation Hairline Table */}
      <div className="flex-1 overflow-x-auto border-t border-[#171B1E]/[0.07] dark:border-white/[0.09]">
        <table className="w-full min-w-[340px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#171B1E]/[0.07] dark:border-white/[0.08] text-[11.5px] font-medium text-[#647178] dark:text-[#93A6B0]">
              <th className="px-2 py-2.5 font-medium w-[50%]">Activity</th>
              <th className="px-2.5 py-2.5 font-medium w-[30%]">Project</th>
              <th className="px-2 py-2.5 font-medium text-right w-[20%]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#171B1E]/[0.06] dark:divide-white/[0.07] text-[12.5px]">
            {rows.map((row) => {
              const handleRowActivate = () => {
                if (
                  row.taskId &&
                  (row.status === 'Blocked' || row.status === 'Delayed') &&
                  onInspectTaskRipple
                ) {
                  onInspectTaskRipple(row.taskId);
                } else if (row.taskId && onSelectTask) {
                  onSelectTask(row.taskId);
                } else if (onOpenTasks) {
                  onOpenTasks();
                }
              };

              return (
                <tr
                  key={row.id}
                  tabIndex={0}
                  onClick={handleRowActivate}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleRowActivate();
                    }
                  }}
                  className="group transition-colors hover:bg-white/55 dark:hover:bg-white/[0.05] cursor-pointer focus:outline-none focus-visible:bg-white/75 dark:focus-visible:bg-white/[0.08]"
                >
                  <td className="px-2 py-[11px] font-normal text-[#1F252B] dark:text-[#EEF3F5] group-hover:text-[#176E68] dark:group-hover:text-[#45D1C2] transition-colors">
                    <span className="block truncate max-w-[230px]" title={row.activity}>
                      {row.activity}
                    </span>
                  </td>
                  <td className="px-2.5 py-[11px] text-[#47525A] dark:text-[#B4C3CB]">
                    <span className="block truncate max-w-[155px]" title={row.project}>
                      {row.project}
                    </span>
                  </td>
                  <td className="px-2 py-[11px] text-right">
                    <span
                      className={`text-[12px] font-medium ${STATUS_TEXT_STYLES[row.status]}`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
