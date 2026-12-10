import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  ListTodo,
  FileCheck2,
  Users,
  Waves,
  FlaskConical,
  Settings,
  Search,
} from 'lucide-react';

export type NavSectionId =
  | 'overview'
  | 'operations'
  | 'tasks'
  | 'approvals'
  | 'resources'
  | 'ripple'
  | 'simulator'
  | 'settings';

interface TopNavProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'operations', label: 'Operations', icon: Building2 },
  { id: 'tasks', label: 'Tasks', icon: ListTodo },
  { id: 'approvals', label: 'Approvals', icon: FileCheck2 },
  { id: 'resources', label: 'Resources', icon: Users },
  { id: 'ripple', label: 'Ripple', icon: Waves },
  { id: 'simulator', label: 'Simulator', icon: FlaskConical },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  onSelectSection,
  onOpenSearch,
}) => {
  const [hoveredSection, setHoveredSection] = useState<NavSectionId | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const leaveTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const handleItemEnter = (id: NavSectionId) => {
    clearTimers();
    if (hoveredSection === id) return;
    // Brief hover-intent delay prevents rapid jitter while sweeping across circles
    hoverTimerRef.current = window.setTimeout(() => {
      setHoveredSection(id);
      hoverTimerRef.current = null;
    }, 120);
  };

  const handleNavLeave = () => {
    clearTimers();
    // Grace delay so crossing the gap between items doesn't snap back abruptly
    leaveTimerRef.current = window.setTimeout(() => {
      setHoveredSection(null);
      leaveTimerRef.current = null;
    }, 260);
  };

  // Whichever circle is hovered morphs smoothly into a pill while the other 7 collapse into circles;
  // when not hovering the nav dock, the active item remains expanded as a pill.
  const expandedSection = hoveredSection ?? activeSection;

  return (
    <header className="relative z-30 flex flex-wrap items-center justify-between gap-4">
      {/* Zone 1: Ordyne Brand Mark (transparent background, pure black) */}
      <button
        type="button"
        aria-label="Ordyne Home"
        onClick={() => onSelectSection('overview')}
        className="flex items-center rounded-full py-1 pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <img
          src="/assets/ordyne-logo.png"
          alt="Ordyne"
          draggable={false}
          className="h-7 sm:h-[30px] w-auto object-contain select-none"
        />
      </button>

      {/* Zone 2: 8 Smooth Morphing Nav Items (Overview, Operations, Tasks, Approvals, Resources, Ripple, Simulator, Settings) */}
      <nav
        aria-label="Primary navigation"
        onMouseLeave={handleNavLeave}
        className="flex items-center justify-center gap-1.5 py-1 max-w-full"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isExpanded = expandedSection === id;
          const isActive = activeSection === id;

          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              onMouseEnter={() => handleItemEnter(id)}
              onFocus={() => {
                clearTimers();
                setHoveredSection(id);
              }}
              onBlur={handleNavLeave}
              onClick={() => {
                clearTimers();
                setHoveredSection(id);
                onSelectSection(id);
              }}
              className={`flex h-8 items-center justify-center rounded-full text-[12.5px] font-medium transition-[padding,background-color,border-color,color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] ${
                isExpanded
                  ? 'px-3.5 bg-white/95 text-[#171B1E] shadow-[0_3px_12px_rgba(20,40,50,0.08)] border border-white/90'
                  : isActive
                  ? 'px-[8px] bg-white/75 text-[#171B1E] border border-white/80'
                  : 'px-[8px] bg-white/48 text-[#333C43] border border-white/60 hover:bg-white/68'
              }`}
            >
              <Icon className="h-[14px] w-[14px] shrink-0 stroke-[1.8]" />
              <span
                className={`inline-grid transition-[grid-template-columns,opacity,margin] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isExpanded
                    ? 'grid-cols-[1fr] opacity-100 ml-2'
                    : 'grid-cols-[0fr] opacity-0 ml-0'
                }`}
              >
                <span className="overflow-hidden whitespace-nowrap">{label}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Right Utility Controls (theme toggle and language picker removed) */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          title="Search projects, tasks, approvals, resources (⌘K)"
          aria-label="Search workspace"
          className="flex h-8 w-8 items-center justify-center rounded-full glass-pill text-[#2B333A] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84]"
        >
          <Search className="h-[14px] w-[14px] stroke-[1.8]" />
        </button>

        {/* User Avatar Initials */}
        <button
          type="button"
          onClick={() => onSelectSection('settings')}
          title="Rahul Balaskandan"
          aria-label="User profile"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F766E] text-[11.5px] font-semibold tracking-[0.02em] text-white ring-2 ring-white/85 dark:ring-white/20 shadow-sm shrink-0 cursor-pointer hover:bg-[#0D655E] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] select-none"
        >
          RB
        </button>
      </div>
    </header>
  );
};
