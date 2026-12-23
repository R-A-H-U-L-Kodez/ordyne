import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';

export interface ScrollableTableShellProps {
  children: React.ReactNode;
  className?: string;
  scrollClassName?: string;
  showMobileScrollHint?: boolean;
}

/**
 * Reusable horizontal scroll wrapper for wide data tables and timelines.
 * Dynamically renders subtle left/right edge fade shadows whenever content overflows horizontally.
 */
export const ScrollableTableShell: React.FC<ScrollableTableShellProps> = ({
  children,
  className = '',
  scrollClassName = '',
  showMobileScrollHint = true,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft > 4 && el.scrollLeft < maxScrollLeft - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateScrollState();
      });
    };

    updateScrollState();

    const handleScroll = () => updateScrollState();
    el.addEventListener('scroll', handleScroll, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleUpdate);
      observer.observe(el);
      if (el.firstElementChild) {
        observer.observe(el.firstElementChild);
      }
    }
    window.addEventListener('resize', scheduleUpdate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', scheduleUpdate);
      observer?.disconnect();
    };
  }, [updateScrollState]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div
        ref={scrollRef}
        className={`overflow-x-auto ${scrollClassName}`}
      >
        {children}
      </div>

      {/* Left edge scroll shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-6 bg-gradient-to-r from-[#12242A]/[0.11] dark:from-black/45 to-transparent transition-opacity duration-200 ${
          canScrollLeft ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Right edge scroll shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 z-20 w-7 bg-gradient-to-l from-[#12242A]/[0.12] dark:from-black/50 to-transparent transition-opacity duration-200 ${
          canScrollRight ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Subtle right-edge swipe hint on narrow viewports when content overflows */}
      {showMobileScrollHint && canScrollRight && !canScrollLeft && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-2 z-30 flex items-center gap-0.5 rounded-full bg-white/92 dark:bg-[#162128]/92 border border-[#DCE6E4] dark:border-white/14 px-2 py-0.5 text-[10.5px] font-medium text-[#526066] dark:text-[#B4C3CB] shadow-xs sm:hidden"
        >
          <span>Swipe</span>
          <ChevronRight className="h-3 w-3" />
        </div>
      )}
    </div>
  );
};
