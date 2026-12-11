import React, { useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { DotSwirlObject } from './DotSwirlObject';

interface OverviewAskOrdyneProps {
  onSubmitPrompt: (prompt: string) => void;
  organisationLabel?: string;
}

export const OverviewAskOrdyne: React.FC<OverviewAskOrdyneProps> = ({
  onSubmitPrompt,
  organisationLabel,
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
          color="#000000"
          interactive
          animated
          className="select-none"
        />

        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Ask Ordyne Intelligence"
          className="group relative flex w-full items-center gap-2.5 rounded-full bg-white/82 hover:bg-white/92 focus-within:bg-white backdrop-blur-xl border border-white/95 focus-within:border-[#0F766E]/35 pl-4 pr-2 py-2 shadow-[0_10px_28px_-12px_rgba(20,56,64,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] focus-within:shadow-[0_14px_34px_-12px_rgba(15,118,110,0.18),inset_0_1px_0_rgba(255,255,255,1)] transition-all duration-200"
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
            className="min-w-0 flex-1 bg-transparent text-[13.5px] leading-snug text-[#171B1E] placeholder:text-[#63727A] focus:outline-none"
          />

          <button
            type="submit"
            disabled={!hasText}
            aria-label="Ask Ordyne"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
              hasText
                ? 'bg-[#171B1E] text-white hover:bg-[#0F766E] shadow-sm cursor-pointer active:scale-95'
                : 'bg-[#171B1E]/[0.06] text-[#7D8C94] cursor-default'
            }`}
          >
            <ArrowUp className="h-4 w-4 stroke-[2.2]" />
          </button>
        </form>
      </div>
    </section>
  );
};
