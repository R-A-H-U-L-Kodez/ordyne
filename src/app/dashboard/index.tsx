import React from 'react';
import { GettingStartedCard, LiveAttentionItem } from '../../components/dashboard/GettingStartedCard';
import { CompliancePulseCard } from '../../components/dashboard/CompliancePulseCard';
import { KpiMetricCards } from '../../components/dashboard/KpiMetricCards';
import { CostForecastCard } from '../../components/dashboard/CostForecastCard';
import { LiveRunsStreamCard } from '../../components/dashboard/LiveRunsStreamCard';
import { OverviewAskOrdyne } from '../../components/dashboard/OverviewAskOrdyne';
import type { NavSectionId } from '../../components/layout/TopNav';
import type {
  ChecklistItem,
  CompliancePolicy,
  ConstructionProject,
  LiveRun,
  OrganisationName,
} from '../../types';
import type { OverviewOperationalIndicators } from '../../engine/metrics-engine';
import type { RippleDisruptionEvent } from '../../engine/dependency-engine';

export interface DashboardViewProps {
  greeting: string;
  firstName: string;
  titles: {
    gettingStarted: string;
    compliancePulse: string;
    policyCoverage: string;
    costForecast: string;
    liveRuns: string;
  };
  checklist: ChecklistItem[];
  onToggleChecklist: (id: string) => void;
  liveAttentionItems: LiveAttentionItem[];
  reviewedAttentionIds: string[];
  onToggleReviewedAttention: (id: string) => void;
  onNavigateAttentionItem: (item: LiveAttentionItem) => void;
  onAskOrdyne: (prompt: string) => void;
  selectedOrganisation: OrganisationName | 'All Organisations';
  isDarkTheme: boolean;
  policies: CompliancePolicy[];
  onTogglePolicy: (id: string) => void;
  onActivateAllPolicies: () => void;
  onResetPolicies: () => void;
  overviewIndicators: OverviewOperationalIndicators;
  demoTick: number;
  scopedProjects: ConstructionProject[];
  allProjects: ConstructionProject[];
  runs: LiveRun[];
  isDemoRunning: boolean;
  onSelectRun: (run: LiveRun) => void;
  scopedDisruptions: RippleDisruptionEvent[];
  onSelectNavSection: (section: NavSectionId) => void;
  onSelectTask: (taskId: string) => void;
  onInspectTaskRipple: (taskId: string) => void;
  onInspectDisruption: (disruptionId: string) => void;
  onSimulateDisruption: (disruptionId: string) => void;
  onOpenIntelligence: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  greeting,
  firstName,
  titles,
  checklist,
  onToggleChecklist,
  liveAttentionItems,
  reviewedAttentionIds,
  onToggleReviewedAttention,
  onNavigateAttentionItem,
  onAskOrdyne,
  selectedOrganisation,
  isDarkTheme,
  policies,
  onTogglePolicy,
  onActivateAllPolicies,
  onResetPolicies,
  overviewIndicators,
  demoTick,
  scopedProjects,
  allProjects,
  runs,
  isDemoRunning,
  onSelectRun,
  scopedDisruptions,
  onSelectNavSection,
  onSelectTask,
  onInspectTaskRipple,
  onInspectDisruption,
  onSimulateDisruption,
  onOpenIntelligence,
}) => (
  <>
    {/* Welcome Header */}
    <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[28px] sm:text-[33px] font-medium tracking-[-0.028em] text-[#171B1E] dark:text-white leading-[1.12]">
          {greeting}, {firstName}
        </h1>
      </div>
    </div>

    {/* Upper Hero Split */}
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[290px_1fr_296px] xl:grid-cols-[302px_1fr_308px] items-stretch">
      <GettingStartedCard
        title={titles.gettingStarted}
        items={checklist}
        onToggleItem={onToggleChecklist}
        liveItems={liveAttentionItems}
        reviewedIds={reviewedAttentionIds}
        onToggleReviewed={onToggleReviewedAttention}
        onNavigateItem={onNavigateAttentionItem}
      />

      <div className="order-first md:col-span-2 lg:order-none lg:col-span-1 h-full">
        <OverviewAskOrdyne
          onSubmitPrompt={onAskOrdyne}
          organisationLabel={selectedOrganisation}
          isDarkTheme={isDarkTheme}
        />
      </div>

      <CompliancePulseCard
        title={titles.compliancePulse}
        coverageLabel={titles.policyCoverage}
        policies={policies}
        onTogglePolicyStatus={onTogglePolicy}
        onActivateAll={onActivateAllPolicies}
        onResetPolicies={onResetPolicies}
        indicators={overviewIndicators}
      />
    </div>

    {/* Middle Row: 4 KPI Telemetry Cards */}
    <KpiMetricCards
      demoTick={demoTick}
      indicators={overviewIndicators}
      projects={scopedProjects}
      onNavigateSection={onSelectNavSection}
    />

    {/* Bottom Row: Live Operations Activity + Ordyne Intelligence */}
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[46.5%_1fr] items-stretch">
      <CostForecastCard
        title={titles.costForecast}
        demoTick={demoTick}
        projects={allProjects}
        selectedOrganisation={selectedOrganisation}
        onOpenTasks={() => onSelectNavSection('tasks')}
        onSelectTask={onSelectTask}
        onInspectTaskRipple={onInspectTaskRipple}
      />
      <LiveRunsStreamCard
        title={titles.liveRuns}
        runs={runs}
        isDemoRunning={isDemoRunning}
        onSelectRun={onSelectRun}
        disruptions={scopedDisruptions}
        onInspectDisruption={onInspectDisruption}
        onSimulateDisruption={onSimulateDisruption}
        onOpenIntelligence={onOpenIntelligence}
      />
    </div>
  </>
);

export default DashboardView;
