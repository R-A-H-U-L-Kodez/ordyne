import React from 'react';

export type StatMetaTone = 'muted' | 'teal' | 'danger' | 'amber';

export interface SummaryStatItem {
  id: string;
  label: string;
  value: React.ReactNode;
  dotColorClass?: string;
  meta?: React.ReactNode;
  metaTone?: StatMetaTone;
  active?: boolean;
  activeRingTone?: 'teal' | 'danger';
  onClick?: () => void;
}

export interface SummaryStatStripProps {
  items: SummaryStatItem[];
  variant?: 'strip' | 'cards';
  className?: string;
}

const META_TONE_CLASSES: Record<StatMetaTone, string> = {
  muted: 'text-[#647178]',
  teal: 'font-medium text-[#0F766E]',
  danger: 'font-medium text-[#C83E2B]',
  amber: 'font-medium text-[#B45309]',
};

export const SummaryStatStrip: React.FC<SummaryStatStripProps> = ({
  items,
  variant = 'strip',
  className = '',
}) => {
  if (variant === 'cards') {
    return (
      <div
        className={`grid grid-cols-2 gap-3.5 lg:grid-cols-4 ${className}`}
      >
        {items.map((item) => {
          const ringClass = item.active
            ? item.activeRingTone === 'danger'
              ? 'ring-1 ring-[#C83E2B]/45'
              : 'ring-1 ring-[#0F766E]/45'
            : 'hover:bg-white/75';
          const Wrapper = item.onClick ? 'button' : 'div';
          return (
            <Wrapper
              key={item.id}
              {...(item.onClick
                ? { type: 'button' as const, onClick: item.onClick }
                : {})}
              className={`glass-panel rounded-[18px] px-4 py-3.5 text-left transition-all ${
                item.onClick ? 'cursor-pointer' : ''
              } ${ringClass}`}
            >
              <span className="flex items-center gap-1.5 text-[12px] text-[#52525B]">
                {item.dotColorClass && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${item.dotColorClass}`}
                  />
                )}
                <span>{item.label}</span>
              </span>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-display text-[24px] font-medium tracking-[-0.025em] text-[#18181B] tabular-nums">
                  {item.value}
                </span>
                {item.meta !== undefined && (
                  <span
                    className={`text-[11px] tabular-nums whitespace-nowrap ${
                      META_TONE_CLASSES[item.metaTone ?? 'muted']
                    }`}
                  >
                    {item.meta}
                  </span>
                )}
              </div>
            </Wrapper>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`glass-panel rounded-[18px] p-1.5 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#18181B]/8 ${className}`}
    >
      {items.map((item) => {
        const Wrapper = item.onClick ? 'button' : 'div';
        return (
          <Wrapper
            key={item.id}
            {...(item.onClick
              ? { type: 'button' as const, onClick: item.onClick }
              : {})}
            className={`flex items-center justify-between px-4 py-2.5 text-left rounded-[13px] transition-colors ${
              item.onClick ? 'cursor-pointer' : ''
            } ${item.active ? 'bg-white/80' : 'hover:bg-white/45'}`}
          >
            <div className="min-w-0">
              <span className="flex items-center gap-1.5 text-[11.5px] text-[#52525B]">
                {item.dotColorClass && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${item.dotColorClass}`}
                  />
                )}
                <span>{item.label}</span>
              </span>
              <span className="font-display mt-0.5 block text-[21px] font-medium tracking-[-0.02em] text-[#18181B] tabular-nums">
                {item.value}
              </span>
            </div>
            {item.meta !== undefined && (
              <span
                className={`text-[11px] tabular-nums whitespace-nowrap ${
                  META_TONE_CLASSES[item.metaTone ?? 'muted']
                }`}
              >
                {item.meta}
              </span>
            )}
          </Wrapper>
        );
      })}
    </div>
  );
};
