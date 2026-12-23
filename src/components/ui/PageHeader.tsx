import React from 'react';

export interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  eyebrow,
  actions,
  className = '',
}) => {
  return (
    <div
      className={`mt-1 flex flex-col gap-3.5 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && <div className="mb-1">{eyebrow}</div>}
        <h1 className="text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#171B1E] leading-[1.12]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-[13.5px] text-[#52525B]">{description}</p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {actions}
        </div>
      )}
    </div>
  );
};
