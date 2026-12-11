import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Edge,
  MarkerType,
  Node,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowLeft,
  Maximize2,
  PanelRightOpen,
  RotateCcw,
  Search,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  OrganisationName,
} from '../data/operationsData';
import {
  RIPPLE_RECORD_TYPES,
  RippleAnalysisResult,
  RippleDisruptionEvent,
  RippleRecordType,
  evaluateRippleDisruption,
  findDisruptionForFocus,
  getRippleDisruptionEvents,
} from '../data/rippleEngine';
import { FlowRippleNodePayload, RippleNodeCard } from './RippleNodeCard';
import { RippleDetailDrawer } from './RippleDetailDrawer';
import { RippleEdge, RippleEdgeCustomData } from './RippleEdge';
import { OrdyneSelect } from './OrdyneSelect';

export interface RippleFocusViewProps {
  projects: ConstructionProject[];
  approvals?: OperationalApproval[];
  resources?: EnterpriseResource[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  focusedTaskId: string | null;
  focusedApprovalId?: string | null;
  initialDisruptionId?: string | null;
  returnLabel?: string;
  showReturnButton?: boolean;
  onSelectTask?: (taskId: string) => void;
  onBackToTasks: () => void;
  onExploreScenario: (disruptionId: string) => void;
  onNavigateWorkspace?: (section: 'tasks' | 'approvals' | 'resources') => void;
}

type ImpactDepthMode = 'all' | 'direct';
type RippleStatusFilter =
  | 'All'
  | 'Confirmed Blockers'
  | 'Potential Risks'
  | 'Float Absorbed'
  | 'Completed';

const NODE_TYPES = {
  rippleCard: RippleNodeCard,
};

const EDGE_TYPES = {
  rippleEdge: RippleEdge,
};

const COL_X_GAP = 484;
const ROW_Y_GAP = 204;

interface GraphCanvasProps {
  analysis: RippleAnalysisResult;
  selectedNodeId: string | null;
  searchQuery: string;
  depthMode: ImpactDepthMode;
  recordTypeFilter: 'All' | RippleRecordType;
  statusFilter: RippleStatusFilter;
  resetCounter: number;
  onSelectNode: (nodeId: string, openDrawer?: boolean) => void;
  onOpenInspector: () => void;
}

const RippleFlowCanvas: React.FC<GraphCanvasProps> = ({
  analysis,
  selectedNodeId,
  searchQuery,
  depthMode,
  recordTypeFilter,
  statusFilter,
  resetCounter,
  onSelectNode,
  onOpenInspector,
}) => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Compute deterministic, collision-free left-to-right node coordinates
  // respecting explicit open lanes and non-overlapping staggered orthogonal edges.
  const { rfNodes, rfEdges, matchCount } = useMemo(() => {
    const nodeById = new Map(analysis.nodes.map((n) => [n.id, n]));
    const incomingCount = new Map<string, number>();
    const outgoingCount = new Map<string, number>();
    for (const e of analysis.edges) {
      incomingCount.set(e.target, (incomingCount.get(e.target) ?? 0) + 1);
      outgoingCount.set(e.source, (outgoingCount.get(e.source) ?? 0) + 1);
    }

    const matchingSet = new Set<string>();
    const visibleSet = new Set<string>();

    for (const record of analysis.nodes) {
      let matchesDepth = true;
      if (depthMode === 'direct') {
        matchesDepth = record.isSource || record.depth === 1;
      }

      let matchesType = true;
      if (recordTypeFilter !== 'All') {
        matchesType = record.recordType === recordTypeFilter;
      }

      let matchesStatus = true;
      if (statusFilter === 'Confirmed Blockers') {
        matchesStatus =
          record.impactSeverity === 'confirmed-blocker' || record.isSource;
      } else if (statusFilter === 'Potential Risks') {
        matchesStatus = record.impactSeverity === 'potential-risk';
      } else if (statusFilter === 'Float Absorbed') {
        matchesStatus = record.impactSeverity === 'absorbed';
      } else if (statusFilter === 'Completed') {
        matchesStatus = record.impactSeverity === 'completed';
      }

      let matchesSearch = true;
      if (normalizedQuery) {
        const hay = `${record.title} ${record.subtitle} ${record.code} ${record.recordType} ${record.owner} ${record.status}`.toLowerCase();
        matchesSearch = hay.includes(normalizedQuery);
        if (matchesSearch) matchingSet.add(record.id);
      }

      if (matchesDepth && matchesType && matchesStatus && matchesSearch) {
        visibleSet.add(record.id);
      }
    }

    const hasNarrowingFilter =
      depthMode === 'direct' ||
      recordTypeFilter !== 'All' ||
      statusFilter !== 'All' ||
      normalizedQuery !== '';

    const nodes: Node<FlowRippleNodePayload>[] = analysis.nodes.map((record) => ({
      id: record.id,
      type: 'rippleCard',
      position: {
        x: 40 + record.column * COL_X_GAP,
        y: 44 + record.lane * ROW_Y_GAP,
      },
      draggable: false,
      selectable: true,
      zIndex: 10,
      data: {
        record,
        isSelected: selectedNodeId === record.id,
        isDimmed: hasNarrowingFilter && !visibleSet.has(record.id),
        isSearchMatch: normalizedQuery !== '' && matchingSet.has(record.id),
      },
    }));

    const edges: Edge<RippleEdgeCustomData>[] = analysis.edges.map((edge) => {
      const srcNode = nodeById.get(edge.source);
      const tgtNode = nodeById.get(edge.target);
      const colSpan =
        srcNode && tgtNode ? Math.max(1, tgtNode.column - srcNode.column) : 1;
      const laneDiff = srcNode && tgtNode ? tgtNode.lane - srcNode.lane : 0;
      const inDeg = incomingCount.get(edge.target) ?? 1;
      const outDeg = outgoingCount.get(edge.source) ?? 1;

      const bothVisible =
        !hasNarrowingFilter ||
        (visibleSet.has(edge.source) && visibleSet.has(edge.target));

      let stroke = '#8A989E';
      let strokeWidth = 1.65;
      let strokeDasharray: string | undefined;

      if (edge.dependencyType === 'completed') {
        stroke = '#65A49B';
        strokeWidth = 1.5;
      } else if (edge.dependencyType === 'blocking') {
        if (edge.isCriticalPath && edge.isActivePropagation) {
          stroke = '#C83E2B';
          strokeWidth = 2.2;
        } else if (edge.isActivePropagation) {
          stroke = '#C83E2B';
          strokeWidth = 1.85;
        } else {
          stroke = '#7D8E95';
          strokeWidth = 1.6;
        }
      } else {
        strokeDasharray = '6 4';
        if (edge.isActivePropagation && edge.propagatedDelayDays > 0) {
          stroke = '#B45309';
          strokeWidth = 1.9;
        } else if (edge.isActivePropagation && edge.propagatedDelayDays === 0) {
          stroke = '#0F766E';
          strokeWidth = 1.65;
        } else {
          stroke = '#8B9AA1';
          strokeWidth = 1.55;
        }
      }

      const labelColor =
        edge.dependencyType === 'blocking' && edge.isActivePropagation
          ? '#B43827'
          : edge.dependencyType === 'conditional' && edge.propagatedDelayDays > 0
          ? '#9A4809'
          : '#526066';

      // Stagger vertical bend X when multiple edges converge into the same target
      // so lines never run on top of each other, and anchor labels on open legs.
      let bendShiftX = 0;
      let labelAnchor: 'source' | 'target' | 'center' = 'center';

      if (colSpan === 1 && laneDiff !== 0) {
        if (inDeg > 1) {
          labelAnchor = 'source';
          bendShiftX = laneDiff > 0 ? 22 : -18;
        } else if (outDeg > 1) {
          labelAnchor = 'target';
          bendShiftX = laneDiff > 0 ? -18 : 18;
        }
      }

      const isHoveredChain =
        hoveredEdgeId === edge.id ||
        (hoveredNodeId !== null &&
          (edge.source === hoveredNodeId || edge.target === hoveredNodeId));
      const hasHoverFocus = hoveredEdgeId !== null || hoveredNodeId !== null;
      const isDimmedByHover = !hasNarrowingFilter && hasHoverFocus && !isHoveredChain;
      const edgeDimmed = !bothVisible || isDimmedByHover;

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'rippleEdge',
        zIndex: isHoveredChain ? 4 : edge.isCriticalPath ? 3 : 1,
        animated: false,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 14,
          height: 14,
          color: stroke,
        },
        style: {
          stroke,
          strokeWidth,
          strokeDasharray,
          opacity: edgeDimmed ? 0.22 : 1,
          transition: 'opacity 160ms ease, stroke 160ms ease, stroke-width 160ms ease',
        },
        data: {
          label: edge.label,
          labelColor,
          colSpan,
          laneDiff,
          inDeg,
          outDeg,
          bendShiftX,
          labelAnchor,
          isHighlighted: isHoveredChain,
          isDimmed: edgeDimmed,
        },
      };
    });

    return {
      rfNodes: nodes,
      rfEdges: edges,
      matchCount: normalizedQuery ? matchingSet.size : visibleSet.size,
    };
  }, [
    analysis,
    selectedNodeId,
    depthMode,
    recordTypeFilter,
    statusFilter,
    normalizedQuery,
    hoveredEdgeId,
    hoveredNodeId,
  ]);

  // Smoothly fit graph whenever disruption or resetCounter changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fitView({ padding: 0.18, duration: 280 });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [analysis.disruption.id, resetCounter, fitView]);

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      onSelectNode(node.id, true);
    },
    [onSelectNode]
  );

  return (
    <div className="relative h-[530px] sm:h-[575px] w-full overflow-hidden rounded-[18px] border border-[#DFE8E7] bg-[#F6F9F9]">
      <ReactFlow
        className="light"
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodeClick={handleNodeClick}
        onNodeMouseEnter={(_e, node) => setHoveredNodeId(node.id)}
        onNodeMouseLeave={() => setHoveredNodeId(null)}
        onEdgeMouseEnter={(_e, edge) => setHoveredEdgeId(edge.id)}
        onEdgeMouseLeave={() => setHoveredEdgeId(null)}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        minZoom={0.45}
        maxZoom={1.6}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        proOptions={{ hideAttribution: true }}
        style={{ backgroundColor: '#F6F9F9', colorScheme: 'light' }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.15}
          color="#C6D4D3"
          bgColor="#F6F9F9"
        />
      </ReactFlow>

      {/* Top-Left Restrained Edge & State Legend */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[12px] border border-white/90 bg-white/88 px-3.5 py-2 text-[11px] text-[#52525B] backdrop-blur-md shadow-[0_4px_14px_-6px_rgba(20,40,48,0.08)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-4 rounded-full bg-[#C83E2B]" />
          <span>Blocking</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-[2px] border-dashed border-[#B45309]" />
          <span>Conditional</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-4 rounded-full bg-[#65A49B]" />
          <span>Completed</span>
        </span>
        {normalizedQuery && (
          <span className="font-medium text-[#0F766E] tabular-nums">
            · {matchCount} matching {matchCount === 1 ? 'node' : 'nodes'}
          </span>
        )}
      </div>

      {/* Bottom-Left Stage Guide */}
      <div className="pointer-events-none hidden md:flex absolute bottom-3.5 left-3.5 z-10 items-center gap-3 rounded-[11px] border border-white/85 bg-white/84 px-3 py-1.5 text-[11px] text-[#647178] backdrop-blur-md">
        <span>Click any node to inspect record &amp; dates</span>
        <span aria-hidden="true">·</span>
        <span>Drag to pan · Scroll to zoom</span>
      </div>

      {/* Bottom-Right Canvas Controls (Zoom, Fit, Inspector) */}
      <div className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-1.5">
        <div className="flex items-center rounded-[11px] border border-white/90 bg-white/92 p-1 shadow-[0_4px_14px_-6px_rgba(20,40,48,0.12)] backdrop-blur-md">
          <button
            type="button"
            onClick={() => zoomIn({ duration: 200 })}
            title="Zoom in"
            aria-label="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#3F4B52] hover:bg-[#EDF4F3] hover:text-[#0F766E] transition-colors cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomOut({ duration: 200 })}
            title="Zoom out"
            aria-label="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#3F4B52] hover:bg-[#EDF4F3] hover:text-[#0F766E] transition-colors cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitView({ padding: 0.18, duration: 260 })}
            title="Fit graph to screen"
            aria-label="Fit graph to screen"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#3F4B52] hover:bg-[#EDF4F3] hover:text-[#0F766E] transition-colors cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenInspector}
          className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border border-white/90 bg-white/92 hover:bg-white px-3 text-[12px] font-medium text-[#171B1E] shadow-[0_4px_14px_-6px_rgba(20,40,48,0.12)] backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
        >
          <PanelRightOpen className="h-3.5 w-3.5 text-[#0F766E]" />
          <span>Impact Details</span>
        </button>
      </div>
    </div>
  );
};

export const RippleFocusView: React.FC<RippleFocusViewProps> = ({
  projects,
  approvals = [],
  resources = [],
  selectedOrganisation,
  focusedTaskId,
  focusedApprovalId,
  initialDisruptionId,
  returnLabel,
  showReturnButton = false,
  onBackToTasks,
  onExploreScenario,
  onNavigateWorkspace,
}) => {
  const disruptionEvents = useMemo(
    () =>
      getRippleDisruptionEvents(
        projects,
        approvals,
        resources,
        selectedOrganisation
      ),
    [projects, approvals, resources, selectedOrganisation]
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string>('All');
  const [selectedDisruptionId, setSelectedDisruptionId] = useState<string>(
    () =>
      initialDisruptionId ??
      findDisruptionForFocus(
        disruptionEvents,
        focusedTaskId,
        focusedApprovalId
      )?.id ??
      disruptionEvents[0]?.id ??
      ''
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Header toolbar controls
  const [searchQuery, setSearchQuery] = useState('');
  const [depthMode, setDepthMode] = useState<ImpactDepthMode>('all');
  const [recordTypeFilter, setRecordTypeFilter] = useState<
    'All' | RippleRecordType
  >('All');
  const [statusFilter, setStatusFilter] = useState<RippleStatusFilter>('All');
  const [resetCounter, setResetCounter] = useState(0);

  // Sync active disruption when returning from Simulator with a carried disruption ID
  useEffect(() => {
    if (!initialDisruptionId) return;
    if (disruptionEvents.some((e) => e.id === initialDisruptionId)) {
      setSelectedDisruptionId(initialDisruptionId);
      setSelectedProjectId('All');
    }
  }, [initialDisruptionId, disruptionEvents]);

  // Sync active disruption when navigating into Ripple from Tasks, Approvals, or Resources
  useEffect(() => {
    if (!focusedTaskId && !focusedApprovalId) return;
    const match = findDisruptionForFocus(
      disruptionEvents,
      focusedTaskId,
      focusedApprovalId
    );
    if (match) {
      setSelectedDisruptionId(match.id);
      setSelectedProjectId('All');
    }
  }, [focusedTaskId, focusedApprovalId, disruptionEvents]);

  // Filter disruptions by selected project (when user picks a specific project)
  const visibleDisruptions = useMemo(
    () =>
      selectedProjectId === 'All'
        ? disruptionEvents
        : disruptionEvents.filter((e) => e.projectId === selectedProjectId),
    [disruptionEvents, selectedProjectId]
  );

  const activeDisruption: RippleDisruptionEvent | null = useMemo(() => {
    const exact = visibleDisruptions.find((d) => d.id === selectedDisruptionId);
    if (exact) return exact;
    return visibleDisruptions[0] ?? disruptionEvents[0] ?? null;
  }, [visibleDisruptions, disruptionEvents, selectedDisruptionId]);

  const analysis = useMemo(() => {
    if (!activeDisruption) return null;
    return evaluateRippleDisruption(
      activeDisruption,
      projects,
      approvals,
      resources
    );
  }, [activeDisruption, projects, approvals, resources]);

  // Default selected node to the disruption source when switching disruption
  useEffect(() => {
    if (analysis) {
      setSelectedNodeId(analysis.disruption.sourceNodeId);
    }
  }, [analysis?.disruption.id]);

  const selectedNode = useMemo(
    () =>
      analysis?.nodes.find((n) => n.id === selectedNodeId) ??
      analysis?.nodes.find((n) => n.isSource) ??
      null,
    [analysis, selectedNodeId]
  );

  const projectOptions = useMemo(() => {
    const ids = new Set(disruptionEvents.map((e) => e.projectId));
    return projects.filter((p) => ids.has(p.id));
  }, [disruptionEvents, projects]);

  const handleResetGraph = () => {
    setSelectedProjectId('All');
    setSearchQuery('');
    setDepthMode('all');
    setRecordTypeFilter('All');
    setStatusFilter('All');
    if (analysis) {
      setSelectedNodeId(analysis.disruption.sourceNodeId);
    }
    setResetCounter((c) => c + 1);
  };

  const handleSelectNode = (nodeId: string, openDrawer = false) => {
    setSelectedNodeId(nodeId);
    if (openDrawer) setDrawerOpen(true);
  };

  if (!analysis) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
        <p className="text-[15px] font-medium text-[#171B1E]">
          No dependency chains available for the selected organisation.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* 1. Page Header */}
      <div className="mt-1 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-medium tracking-[-0.025em] text-[#171B1E] leading-[1.12]">
            Ripple
          </h1>
          <p className="mt-1 text-[13.5px] text-[#52525B]">
            Understand how operational disruptions affect connected activities and project outcomes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showReturnButton && returnLabel && (
            <button
              type="button"
              onClick={onBackToTasks}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium text-[#171B1E] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{returnLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetGraph}
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium text-[#3F4B52] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Graph</span>
          </button>

          <button
            type="button"
            onClick={() => onExploreScenario(analysis.disruption.id)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8663A]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Explore Scenario</span>
          </button>
        </div>
      </div>

      {/* 2. Disruption Event Selector (Linked to Live Operational Records) */}
      <section
        aria-label="Operational disruption selector"
        className="glass-panel rounded-[20px] p-3.5 sm:p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="font-medium text-[#171B1E]">
              Source Disruption Event
            </span>
            <span className="text-[#94A3B8]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#52525B]">
              Select an active operational event to trace its downstream impact
            </span>
          </div>
          <span className="text-[11.5px] text-[#647178] tabular-nums">
            {visibleDisruptions.length} tracked events
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {visibleDisruptions.map((event) => {
            const isActive = event.id === analysis.disruption.id;
            return (
              <button
                key={event.id}
                type="button"
                onClick={() => {
                  setSelectedDisruptionId(event.id);
                  setDrawerOpen(false);
                }}
                className={`rounded-[13px] border px-3 py-2.5 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-[#0F766E] bg-white shadow-[0_6px_18px_-8px_rgba(15,118,110,0.22)] ring-1 ring-[#0F766E]/20'
                    : 'border-white/85 bg-white/70 hover:bg-white hover:border-[#C5D5D3]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="font-mono-num text-[#647178]">
                    {event.projectId}
                  </span>
                  <span
                    className={`font-medium tabular-nums ${
                      event.liveDelayDays > 0
                        ? event.severity === 'critical'
                          ? 'text-[#C83E2B]'
                          : 'text-[#B45309]'
                        : 'text-[#0F766E]'
                    }`}
                  >
                    {event.liveDelayDays > 0 ? `+${event.liveDelayDays}d` : 'Cleared'}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] font-medium text-[#171B1E] leading-snug line-clamp-2">
                  {event.title}
                </p>
                <p className="mt-0.5 text-[11px] text-[#647178] truncate">
                  {event.categoryLabel} · {event.projectName.split('—')[0].trim()}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Main Interactive Dependency Investigation Workspace (Dominates Viewport) */}
      <section
        aria-label="Ripple dependency graph workspace"
        className="glass-panel rounded-[22px] p-4 sm:p-5 space-y-3.5"
      >
        {/* Filter & Investigation Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Project Selector */}
          <OrdyneSelect
            ariaLabel="Filter disruptions by project"
            variant="glass"
            className="max-w-[225px]"
            menuMinWidth={245}
            value={selectedProjectId}
            onChange={(val) => setSelectedProjectId(val)}
            options={[
              { value: 'All', label: 'All Projects' },
              ...projectOptions.map((p) => ({
                value: p.id,
                label: `${p.id} · ${p.name}`,
              })),
            ]}
          />

          {/* Search Dependencies */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#647178]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search nodes, codes, inspections, or owners..."
              aria-label="Search dependencies"
              className="h-9 w-full rounded-[11px] border border-white/90 bg-white/90 pl-8.5 pr-3 text-[12px] text-[#171B1E] placeholder:text-[#71717A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Impact Depth Toggle */}
          <div
            role="group"
            aria-label="Impact depth selector"
            className="inline-flex items-center rounded-[11px] border border-white/90 bg-white/75 p-0.5"
          >
            <button
              type="button"
              onClick={() => setDepthMode('all')}
              className={`h-8 rounded-[9px] px-3 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                depthMode === 'all'
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'text-[#52525B] hover:text-[#171B1E]'
              }`}
            >
              All Downstream
            </button>
            <button
              type="button"
              onClick={() => setDepthMode('direct')}
              className={`h-8 rounded-[9px] px-3 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                depthMode === 'direct'
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'text-[#52525B] hover:text-[#171B1E]'
              }`}
            >
              Direct Only
            </button>
          </div>

          {/* Record Type Filter */}
          <OrdyneSelect
            ariaLabel="Filter graph by record type"
            variant="glass"
            menuMinWidth={190}
            value={recordTypeFilter}
            onChange={(val) =>
              setRecordTypeFilter(val as 'All' | RippleRecordType)
            }
            options={[
              { value: 'All', label: 'All Record Types' },
              ...RIPPLE_RECORD_TYPES.map((rt) => ({ value: rt, label: rt })),
            ]}
          />

          {/* Status Filter */}
          <OrdyneSelect
            ariaLabel="Filter graph by impact status"
            variant="glass"
            align="right"
            menuMinWidth={195}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as RippleStatusFilter)}
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Confirmed Blockers', label: 'Confirmed Blockers' },
              { value: 'Potential Risks', label: 'Potential Risks' },
              { value: 'Float Absorbed', label: 'Float Absorbed' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />
        </div>

        {/* Compact Derived Impact Analysis Strip (Strictly calculated from dependency rules) */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[14px] border border-white/90 bg-white/84 px-4 py-2.5 text-[12px]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[#647178]">Directly affected:</span>
              <span className="font-display text-[15px] font-medium text-[#171B1E] tabular-nums">
                {analysis.metrics.directlyAffectedTasks}
              </span>
              <span className="text-[11px] text-[#71717A]">tasks</span>
            </div>

            <div className="hidden sm:block h-4 w-px bg-[#E3EAE9]" />

            <div className="flex items-baseline gap-1.5">
              <span className="text-[#647178]">Indirectly affected:</span>
              <span className="font-display text-[15px] font-medium text-[#171B1E] tabular-nums">
                {analysis.metrics.indirectlyAffectedActivities}
              </span>
              <span className="text-[11px] text-[#71717A]">activities</span>
            </div>

            <div className="hidden sm:block h-4 w-px bg-[#E3EAE9]" />

            <div className="flex items-baseline gap-1.5">
              <span className="text-[#647178]">Milestone movement:</span>
              <span
                className={`font-display text-[15px] font-medium tabular-nums ${
                  analysis.metrics.milestoneMovementDays > 0
                    ? 'text-[#C83E2B]'
                    : 'text-[#0F766E]'
                }`}
              >
                {analysis.metrics.milestoneMovementDays > 0
                  ? `+${analysis.metrics.milestoneMovementDays}d`
                  : '0d'}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#647178] tabular-nums">
                <Calendar className="h-3 w-3 text-[#0F766E]" />
                {analysis.metrics.affectedMilestonePlannedDate} →{' '}
                {analysis.metrics.affectedMilestoneForecastDate}
              </span>
            </div>

            <div className="hidden sm:block h-4 w-px bg-[#E3EAE9]" />

            <div className="flex items-baseline gap-1.5">
              <span className="text-[#647178]">Schedule impact:</span>
              <span
                className={`font-display text-[15px] font-medium tabular-nums ${
                  analysis.metrics.maxScheduleImpactDays > 0
                    ? 'text-[#B45309]'
                    : 'text-[#0F766E]'
                }`}
              >
                {analysis.metrics.maxScheduleImpactDays > 0
                  ? `${analysis.metrics.maxScheduleImpactDays} days`
                  : '0 days'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11.5px] tabular-nums">
            <span className="inline-flex items-center gap-1 font-medium text-[#C83E2B]">
              <AlertTriangle className="h-3 w-3" />
              {analysis.metrics.confirmedBlockersCount} confirmed
            </span>
            <span className="text-[#B45309] font-medium">
              {analysis.metrics.potentialRisksCount} at risk
            </span>
            {analysis.metrics.floatAbsorbedCount > 0 && (
              <span className="text-[#0F766E] font-medium">
                {analysis.metrics.floatAbsorbedCount} float-absorbed
              </span>
            )}
          </div>
        </div>

        {/* Interactive Node-Based Dependency Flow Graph */}
        <ReactFlowProvider>
          <RippleFlowCanvas
            analysis={analysis}
            selectedNodeId={selectedNodeId}
            searchQuery={searchQuery}
            depthMode={depthMode}
            recordTypeFilter={recordTypeFilter}
            statusFilter={statusFilter}
            resetCounter={resetCounter}
            onSelectNode={handleSelectNode}
            onOpenInspector={() => setDrawerOpen(true)}
          />
        </ReactFlowProvider>
      </section>

      {/* Right-Side Frosted-Glass Impact & Record Detail Drawer */}
      <RippleDetailDrawer
        open={drawerOpen}
        analysis={analysis}
        selectedNode={selectedNode}
        onClose={() => setDrawerOpen(false)}
        onSelectNode={(id) => setSelectedNodeId(id)}
        onExploreScenario={() => {
          setDrawerOpen(false);
          onExploreScenario(analysis.disruption.id);
        }}
        onNavigateWorkspace={
          onNavigateWorkspace
            ? (section) => {
                setDrawerOpen(false);
                onNavigateWorkspace(section);
              }
            : undefined
        }
      />
    </div>
  );
};
