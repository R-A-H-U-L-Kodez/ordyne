import React, { useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { DotSwirlObject } from '../../components/ui/DotSwirlObject';

interface OverviewAskOrdyneProps {
  onSubmitPrompt: (prompt: string) => void;
  organisationLabel?: string;
  isDarkTheme?: boolean;
}

export const OverviewAskOrdyne: React.FC<OverviewAskOrdyneProps> = ({
  onSubmitPrompt,
  organisationLabel,
  isDarkTheme = false,
}) => {
  const [query, setQuery] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setQuery('');
    onSubmitPrompt(trimmed);
  };

  const hasText = query.trim().length > 0;

  return (
    <section
      aria-label="Ask Ordyne Intelligence"
      className="glass-panel-soft rounded-[22px] p-5 sm:p-6 flex flex-col items-center justify-center w-full h-full lg:min-h-[250px]"
    >
      <div className="w-full max-w-[468px] flex flex-col items-center gap-3.5">
        <DotSwirlObject
          size={148}
          color={isDarkTheme ? '#E8F4F2' : '#000000'}
          interactive
          animated
          className="select-none"
        />

        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Ask Ordyne Intelligence"
          className="group relative flex w-full items-center gap-2.5 rounded-full bg-white/85 hover:bg-white/95 focus-within:bg-white dark:bg-[#141E24]/92 dark:hover:bg-[#19252D] dark:focus-within:bg-[#1D2B34] backdrop-blur-xl border border-white/95 dark:border-white/14 focus-within:border-[#0F766E]/45 dark:focus-within:border-[#45D1C2]/45 pl-4 pr-2 py-2 shadow-[0_10px_28px_-12px_rgba(20,56,64,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[0_14px_34px_-12px_rgba(0,0,0,0.45)] transition-all duration-200"
        >
          <img
            src="/assets/ordyne-mark.png"
            alt=""
            aria-hidden="true"
            className="h-[22px] w-[22px] shrink-0 object-contain select-none opacity-90 group-focus-within:opacity-100 transition-opacity"
          />

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              organisationLabel && organisationLabel !== 'All Organisations'
                ? `Ask Ordyne about ${organisationLabel}…`
                : 'Ask Ordyne anything about operations…'
            }
            aria-label="Ask Ordyne a question"
            className="min-w-0 flex-1 bg-transparent text-[13.5px] leading-snug text-[#171B1E] dark:text-[#EEF3F5] placeholder:text-[#63727A] dark:placeholder:text-[#93A6B0] focus:outline-none"
          />

          <button
            type="submit"
            disabled={!hasText}
            aria-label="Ask Ordyne"
            className={`flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#45D1C2] ${
              hasText
                ? 'bg-[#171B1E] dark:bg-[#0F766E] text-white hover:bg-[#0F766E] dark:hover:bg-[#149187] shadow-sm cursor-pointer active:scale-95'
                : 'bg-[#171B1E]/[0.07] dark:bg-white/[0.1] text-[#647178] dark:text-[#93A6B0] cursor-default'
            }`}
          >
            <ArrowUp className="h-4 w-4 stroke-[2.2]" />
          </button>
        </form>
      </div>
    </section>
  );
};
