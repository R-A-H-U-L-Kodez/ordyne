import React from 'react';
import { OrdyneButton } from '../ui/OrdyneButton';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => (
  <div
    className={`flex flex-col items-center justify-center rounded-[16px] border border-white/90 bg-white/70 px-6 py-10 text-center ${className}`}
  >
    {icon && (
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#0F766E]/10 text-[#0F766E]">
        {icon}
      </div>
    )}
    <p className="text-[13.5px] font-medium text-[#171B1E]">{title}</p>
    {description && (
      <p className="mt-1 max-w-[360px] text-[12px] text-[#647178]">
        {description}
      </p>
    )}
    {actionLabel && onAction && (
      <OrdyneButton
        variant="secondary"
        size="sm"
        onClick={onAction}
        className="mt-3.5"
      >
        {actionLabel}
      </OrdyneButton>
    )}
  </div>
);
