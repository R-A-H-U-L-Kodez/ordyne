import React from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { ChecklistItem } from '../data/dashboardData';
import { NavSectionId } from './TopNav';

export interface LiveAttentionItem {
  id: string;
  label: string;
  description: string;
  targetSection: NavSectionId;
  targetDisruptionId?: string;
}

interface GettingStartedCardProps {
  title: string;
  items: ChecklistItem[];
  onToggleItem: (id: string) => void;
  liveItems?: LiveAttentionItem[];
  reviewedIds?: string[];
  onToggleReviewed?: (id: string) => void;
  onNavigateItem?: (item: LiveAttentionItem) => void;
}

export const GettingStartedCard: React.FC<GettingStartedCardProps> = ({
  title,
  items,
  onToggleItem,
  liveItems,
  reviewedIds = [],
  onToggleReviewed,
  onNavigateItem,
}) => {
  const useLive = Boolean(liveItems && liveItems.length > 0);

  const progressPct = useLive
    ? Math.round(
        (liveItems!.filter((i) => reviewedIds.includes(i.id)).length /
          Math.max(1, liveItems!.length)) *
          100
      )
    : (() => {
        const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
        const completedWeight = items.reduce(
          (sum, item) => sum + (item.completed ? item.weight : 0),
          0
        );
        return totalWeight > 0
          ? Math.round((completedWeight / totalWeight) * 100)
          : 0;
      })();

  return (
    <section
      aria-label={title}
      className="glass-panel-soft rounded-[22px] p-4.5 sm:p-5 flex flex-col justify-between"
    >
      <div>
        <h2 className="text-[16.5px] font-medium tracking-[-0.015em] text-[#171B1E] dark:text-white">
          {title}
        </h2>
        <p className="mt-1.5 text-[11.5px] leading-[1.45] text-[#57676E] dark:text-slate-400">
          Active operational blockers and site items requiring review
        </p>

        {/* Progress bar row */}
        <div className="mt-4 flex items-center gap-3">
          <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-white/60 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#248A84] transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-[11.5px] font-medium text-[#2A7C77] dark:text-teal-300 tabular-nums shrink-0">
            {progressPct}%
          </span>
        </div>
      </div>

      {/* Inner frosted checklist panel */}
      <div className="glass-inner mt-3.5 rounded-[16px] px-3.5 py-3 space-y-2.5">
        {useLive
          ? liveItems!.map((item) => {
              const reviewed = reviewedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="group flex items-center justify-between gap-2 py-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleReviewed?.(item.id)}
                    title={item.description}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] rounded-md"
                  >
                    {reviewed ? (
                      <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full border border-[#2FA083] bg-[#2FA083]/10 text-[#269378]">
                        <Check className="h-[9.5px] w-[9.5px] stroke-[2.7]" />
                      </span>
                    ) : (
                      <span className="h-[15px] w-[15px] shrink-0 rounded-full border border-[#96A5AC] group-hover:border-[#248A84] transition-colors" />
                    )}
                    <span
                      className={`truncate text-[12px] leading-snug transition-colors ${
                        reviewed
                          ? 'text-[#657379] line-through decoration-[#96A5AC]/60'
                          : 'text-[#1F252A] group-hover:text-[#176E68]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>

                  {onNavigateItem && (
                    <button
                      type="button"
                      onClick={() => onNavigateItem(item)}
                      title={`Open in ${item.targetSection}`}
                      aria-label={`Open ${item.label}`}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#7A878E] opacity-70 transition-all hover:bg-white hover:text-[#0F766E] group-hover:opacity-100 cursor-pointer"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          : items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleItem(item.id)}
                title={item.description}
                className="group flex w-full items-center gap-2.5 text-left transition-opacity cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] rounded-md py-0.5"
              >
                {item.completed ? (
                  <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full border border-[#2FA083] bg-[#2FA083]/10 text-[#269378] dark:text-emerald-400">
                    <Check className="h-[9.5px] w-[9.5px] stroke-[2.7]" />
                  </span>
                ) : (
                  <span className="h-[15px] w-[15px] shrink-0 rounded-full border border-[#96A5AC] dark:border-slate-500 group-hover:border-[#248A84] transition-colors" />
                )}
                <span
                  className={`text-[12px] leading-snug transition-colors ${
                    item.completed
                      ? 'text-[#657379] dark:text-slate-400'
                      : 'text-[#1F252A] dark:text-slate-100 group-hover:text-[#176E68] dark:group-hover:text-teal-300'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            ))}
      </div>
    </section>
  );
};
