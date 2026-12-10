import React, { useState } from 'react';
import { ActivityStatus, OrganisationData, ProjectRecord } from '../data/ordyneData';

interface LiveSiteActivityTableProps {
  org: OrganisationData;
  onSelectProject: (project: ProjectRecord) => void;
}

type ActivityFilter = 'All' | ActivityStatus;

export const LiveSiteActivityTable: React.FC<LiveSiteActivityTableProps> = ({
  org,
  onSelectProject,
}) => {
  const [filter, setFilter] = useState<ActivityFilter>('All');

  const getProject = (projectId: string) =>
    org.projects.find((p) => p.id === projectId);

  const filteredActivities = org.activities.filter((act) =>
    filter === 'All' ? true : act.status === filter
  );

  const statusColorClass = (status: ActivityStatus) => {
    switch (status) {
      case 'Completed':
        return 'text-[#0F766E]';
      case 'Delayed':
        return 'text-[#B91C1C]';
      case 'In Review':
        return 'text-[#B45309]';
      default:
        return 'text-[#52525B]';
    }
  };

  return (
    <section
      aria-label="Live Site Activity"
      className="glass-surface rounded-[20px] p-6"
    >
      {/* Table Header & Segmented Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#18181B]">
            Live Site Activity
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#52525B]">
            Latest operational logs across {org.name}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter site activity"
          className="flex items-center gap-1 rounded-lg bg-[#18181B]/5 p-1"
        >
          {(['All', 'Delayed', 'In Review', 'Completed'] as ActivityFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab
                  ? 'bg-white text-[#18181B] shadow-xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Clean Compact Enterprise Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#18181B]/10 text-[12px] font-medium text-[#52525B]">
              <th className="py-2.5 pr-4 font-medium w-[40%]">Activity</th>
              <th className="px-3 py-2.5 font-medium w-[23%]">Project</th>
              <th className="px-3 py-2.5 font-medium w-[15%]">Responsible</th>
              <th className="px-3 py-2.5 font-medium w-[12%]">Timestamp</th>
              <th className="py-2.5 pl-3 font-medium text-right w-[10%]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#18181B]/7 text-[13px]">
            {filteredActivities.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[13px] text-[#52525B]">
                  No site activity records match this status filter.
                </td>
              </tr>
            ) : (
              filteredActivities.map((item) => {
                const project = getProject(item.projectId);
                return (
                  <tr
                    key={item.id}
                    onClick={() => project && onSelectProject(project)}
                    className="group transition-colors hover:bg-white/60 cursor-pointer"
                  >
                    <td className="py-3 pr-4 text-[#18181B] group-hover:text-[#0F766E] transition-colors">
                      {item.activity}
                    </td>
                    <td className="px-3 py-3 text-[#52525B] whitespace-nowrap">
                      {project?.name ?? 'General Site'}
                    </td>
                    <td className="px-3 py-3 text-[#18181B] whitespace-nowrap">
                      {item.responsible}
                    </td>
                    <td className="px-3 py-3 text-[#52525B] tabular-nums whitespace-nowrap">
                      {item.timestamp}
                    </td>
                    <td
                      className={`py-3 pl-3 text-right font-medium whitespace-nowrap ${statusColorClass(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
