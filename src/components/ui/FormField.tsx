import React from 'react';

export interface FormFieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required = false,
  hint,
  className = '',
  children,
}) => (
  <div className={`space-y-1.5 ${className}`}>
    <div className="flex items-center justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="block text-[11.5px] font-medium text-[#52525B]"
      >
        {label}
        {required && <span className="text-[#C83E2B]"> *</span>}
      </label>
      {hint && <span className="text-[11px] text-[#71717A]">{hint}</span>}
    </div>
    {children}
  </div>
);

export type OrdyneInputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const OrdyneInput: React.FC<OrdyneInputProps> = ({
  className = '',
  ...props
}) => (
  <input
    className={`h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed ${className}`}
    {...props}
  />
);

export type OrdyneTextareaProps =
  React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const OrdyneTextarea: React.FC<OrdyneTextareaProps> = ({
  className = '',
  ...props
}) => (
  <textarea
    className={`w-full rounded-[10px] border border-white/95 bg-white/85 px-3 py-2 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none resize-none ${className}`}
    {...props}
  />
);

export const FormErrorBanner: React.FC<{
  message: string | null | undefined;
}> = ({ message }) => {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-[12px] border border-[#F3CBC1] bg-[#FFF5F2]/92 px-3.5 py-2.5 text-[12px] text-[#B83B28]"
    >
      {message}
    </div>
  );
};
