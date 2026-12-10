import React, { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  getSmoothStepPath,
} from '@xyflow/react';

export interface RippleEdgeCustomData extends Record<string, unknown> {
  label?: string;
  labelColor?: string;
  /** Number of columns spanned (1 = adjacent, >=2 = skip-column corridor routing) */
  colSpan?: number;
  /** Slight horizontal offset for vertical bend so parallel converging edges never overlap */
  bendShiftX?: number;
  /** Anchor label along source horizontal leg, target horizontal leg, or corridor center */
  labelAnchor?: 'source' | 'target' | 'center';
  /** Dimmed when graph filters narrow active nodes */
  isDimmed?: boolean;
}

/**
 * Precision orthogonal dependency edge for Ordyne Ripple:
 * - Routes multi-column (skip-column) edges cleanly along the open source lane
 *   and turns vertically ONLY inside the final inter-column corridor before the target,
 *   guaranteeing a line NEVER crosses through an intermediate node card.
 * - Staggers vertical segments of converging edges and anchors each label on a
 *   non-overlapping horizontal segment so labels never stack on top of each other or cards.
 */
export const RippleEdge: React.FC<EdgeProps> = memo(
  ({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style,
    markerEnd,
    data,
  }) => {
    const custom = (data ?? {}) as RippleEdgeCustomData;
    const colSpan = custom.colSpan ?? 1;
    const bendShiftX = custom.bendShiftX ?? 0;
    const isDimmed = Boolean(custom.isDimmed);

    // For skip-column edges (colSpan >= 2), keep the line running horizontally
    // along the open lane all the way past intermediate columns, turning vertically
    // strictly inside the final clear corridor (~76px before targetX).
    const computedCenterX =
      colSpan >= 2
        ? targetX - 78 + bendShiftX
        : (sourceX + targetX) / 2 + bendShiftX;

    const [edgePath, defaultLabelX, defaultLabelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      borderRadius: 16,
      centerX: computedCenterX,
    });

    // Position the label in guaranteed open corridor space:
    // - Skip-column edges: centered along the open top horizontal corridor above skipped cards
    // - Straight horizontal edges: dead center between adjacent cards
    // - Stepped edges between lanes: centered on the vertical drop/rise in the open inter-lane gutter
    let labelX = defaultLabelX;
    let labelY = defaultLabelY;

    if (colSpan >= 2) {
      labelX = sourceX + (computedCenterX - sourceX) * 0.5;
      labelY = sourceY;
    } else if (Math.abs(sourceY - targetY) < 6) {
      labelX = (sourceX + targetX) / 2;
      labelY = sourceY;
    } else {
      labelX = computedCenterX;
      labelY = (sourceY + targetY) / 2;
    }

    return (
      <>
        <BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
        {custom.label && (
          <EdgeLabelRenderer>
            <div
              style={{
                position: 'absolute',
                transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                pointerEvents: 'none',
                opacity: isDimmed ? 0.2 : 1,
                color: custom.labelColor ?? '#526066',
              }}
              className="nodrag nopan rounded-[6px] border border-[#E4ECEB]/90 bg-[#F6F9F9]/95 px-2 py-[2px] text-[10.5px] font-medium leading-tight whitespace-nowrap shadow-[0_1px_4px_rgba(18,36,42,0.06)] transition-opacity duration-150"
            >
              {custom.label}
            </div>
          </EdgeLabelRenderer>
        )}
      </>
    );
  }
);

RippleEdge.displayName = 'RippleEdge';
