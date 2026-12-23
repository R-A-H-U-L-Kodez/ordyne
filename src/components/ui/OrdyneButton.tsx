import React from 'react';

export type OrdyneButtonVariant =
  | 'primary'
  | 'secondary'
  | 'teal'
  | 'dark'
  | 'danger'
  | 'ghost';

export type OrdyneButtonSize = 'xs' | 'sm' | 'md';

export interface OrdyneButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: OrdyneButtonVariant;
  size?: OrdyneButtonSize;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

const VARIANT_CLASSES: Record<OrdyneButtonVariant, string> = {
  primary:
    'bg-[#E8663A] hover:bg-[#D5582E] text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] focus-visible:ring-[#E8663A]',
  secondary:
    'glass-pill text-[#3F3F46] hover:bg-white hover:text-[#171B1E] focus-visible:ring-[#0F766E]',
  teal:
    'bg-[#0F766E] hover:bg-[#0D655E] text-white shadow-[0_6px_16px_-4px_rgba(15,118,110,0.4)] focus-visible:ring-[#0F766E]',
  dark:
    'bg-[#171B1E] hover:bg-[#27272A] text-white focus-visible:ring-[#171B1E]',
  danger:
    'border border-[#C83E2B]/25 bg-[#FEF2F0]/90 hover:bg-[#FEF2F0] text-[#C83E2B] focus-visible:ring-[#C83E2B]',
  ghost:
    'text-[#52525B] hover:bg-white/75 hover:text-[#18181B] focus-visible:ring-[#0F766E]',
};

const SIZE_CLASSES: Record<OrdyneButtonSize, string> = {
  xs: 'h-7 px-3 text-[11.5px] gap-1',
  sm: 'h-8 px-3 text-[12px] gap-1.5',
  md: 'h-9 px-4 text-[12.5px] gap-1.5',
};

export const OrdyneButton: React.FC<OrdyneButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  type = 'button',
  className = '',
  children,
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-full font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {icon}
      {children}
      {iconRight}
    </button>
  );
};
