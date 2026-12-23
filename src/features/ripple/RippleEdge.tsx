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
  /** target.lane - source.lane */
  laneDiff?: number;
  /** Number of incoming edges on target node */
  inDeg?: number;
  /** Number of outgoing edges on source node */
  outDeg?: number;
  /** Slight horizontal offset for vertical bend so parallel converging edges never overlap */
  bendShiftX?: number;
  /** Anchor label along source horizontal leg, target horizontal leg, or corridor center */
  labelAnchor?: 'source' | 'target' | 'center';
  /** Emphasized when user hovers the edge or a connected node */
  isHighlighted?: boolean;
  /** Dimmed when graph filters or hover focus narrow active paths */
  isDimmed?: boolean;
  /** Dark workspace canvas styling */
  isDark?: boolean;
}

/**
 * Builds a clean rounded orthogonal SVG polyline through a list of waypoints.
 */
function buildRoundedOrthogonalPath(
  points: { x: number; y: number }[],
  radius = 12
): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const len1 = Math.hypot(dx1, dy1);

    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len2 = Math.hypot(dx2, dy2);

    if (len1 < 0.5 || len2 < 0.5) {
      d += ` L ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`;
      continue;
    }

    const r = Math.min(radius, len1 * 0.45, len2 * 0.45);
    const startX = curr.x - (dx1 / len1) * r;
    const startY = curr.y - (dy1 / len1) * r;
    const endX = curr.x + (dx2 / len2) * r;
    const endY = curr.y + (dy2 / len2) * r;

    d += ` L ${startX.toFixed(2)} ${startY.toFixed(2)}`;
    d += ` Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${endX.toFixed(2)} ${endY.toFixed(2)}`;
  }

  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

/**
 * Precision collision-free orthogonal dependency edge for Ordyne Ripple:
 * - Partitions every inter-column corridor into clean split (left), label (center),
 *   and merge-trunk (right) zones so NO edge path ever crosses over a written label box
 *   or intermediate card.
 * - Routes dual fan-out/fan-in branches through the dedicated open mid-lane channel.
 * - Anchors every label strictly on an unobstructed horizontal segment of its own path.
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
    const laneDiff = custom.laneDiff ?? 0;
    const inDeg = custom.inDeg ?? 1;
    const outDeg = custom.outDeg ?? 1;
    const isDimmed = Boolean(custom.isDimmed);
    const isHighlighted = Boolean(custom.isHighlighted);
    const isDark = Boolean(custom.isDark);

    const isStraight = Math.abs(sourceY - targetY) < 4;
    const corridorWidth = Math.max(80, targetX - sourceX);

    // Reserved clean split & merge margins inside the inter-column corridor
    const splitOffset = Math.min(26, corridorWidth * 0.14);
    const upperMergeOffset = Math.min(30, corridorWidth * 0.16);
    const lowerMergeOffset = Math.min(44, corridorWidth * 0.22);
    const mergeOffset = laneDiff > 0 ? upperMergeOffset : lowerMergeOffset;

    let edgePath = '';
    let labelX = (sourceX + targetX) / 2;
    let labelY = (sourceY + targetY) / 2;

    if (isStraight) {
      // Case 1: Straight horizontal track on the same lane
      const [smoothPath] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 12,
      });
      edgePath = smoothPath;

      // Center label strictly inside the unobstructed span between any left split and right merge
      const leftBound = outDeg > 1 ? sourceX + splitOffset : sourceX;
      const rightBound = inDeg > 1 ? targetX - lowerMergeOffset : targetX;
      labelX = (leftBound + rightBound) / 2;
      labelY = sourceY;
    } else if (colSpan >= 2) {
      // Case 2: Skip-column edge — travel horizontally across open lane above skipped columns,
      // then turn down cleanly inside the final right merge zone (clear of adjacent labels).
      const bendX = targetX - upperMergeOffset;
      const [smoothPath] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 14,
        centerX: bendX,
      });
      edgePath = smoothPath;
      labelX = (sourceX + bendX) / 2;
      labelY = sourceY;
    } else if (outDeg > 1 && inDeg > 1) {
      // Case 3: Both fan-out and fan-in — route smoothly through the open mid-lane channel
      // so it never overlaps the sibling source-lane label OR the target-lane straight label.
      const x1 = sourceX + splitOffset;
      const x2 = targetX - mergeOffset;
      const midY = (sourceY + targetY) / 2;

      edgePath = buildRoundedOrthogonalPath(
        [
          { x: sourceX, y: sourceY },
          { x: x1, y: sourceY },
          { x: x1, y: midY },
          { x: x2, y: midY },
          { x: x2, y: targetY },
          { x: targetX, y: targetY },
        ],
        12
      );
      labelX = (x1 + x2) / 2;
      labelY = midY;
    } else if (outDeg > 1) {
      // Case 4: Pure fan-out — split immediately after source onto target's clear lane
      const bendX = sourceX + splitOffset;
      const [smoothPath] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 14,
        centerX: bendX,
      });
      edgePath = smoothPath;
      labelX = (bendX + targetX) / 2;
      labelY = targetY;
    } else {
      // Case 5 & 6: Fan-in or 1-to-1 stepped edge — carry label on its own clean source-lane leg,
      // then turn vertically inside the staggered right merge corridor.
      const bendX = targetX - (inDeg > 1 ? mergeOffset : 34);
      const [smoothPath] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 14,
        centerX: bendX,
      });
      edgePath = smoothPath;
      labelX = (sourceX + bendX) / 2;
      labelY = sourceY;
    }

    const baseStrokeWidth =
      typeof style?.strokeWidth === 'number' ? style.strokeWidth : 1.75;
    const effectiveStyle: React.CSSProperties = {
      ...style,
      strokeWidth: isHighlighted ? baseStrokeWidth + 0.65 : baseStrokeWidth,
    };

    return (
      <>
        {/* Subtle canvas-matched halo prevents visual tangling near converging merge trunks */}
        <path
          d={edgePath}
          fill="none"
          stroke={isDark ? '#0F161A' : '#F6F9F9'}
          strokeWidth={baseStrokeWidth + 3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            pointerEvents: 'none',
            opacity: isDimmed ? 0 : 0.92,
          }}
        />
        <BaseEdge
          id={id}
          path={edgePath}
          style={effectiveStyle}
          markerEnd={markerEnd}
        />
        {custom.label && (
          <EdgeLabelRenderer>
            <div
              style={{
                position: 'absolute',
                transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                pointerEvents: 'none',
                opacity: isDimmed ? 0.22 : 1,
                color: isDark ? '#DCE7EC' : custom.labelColor ?? '#4B5960',
                zIndex: isHighlighted ? 20 : 1,
              }}
              className={`nodrag nopan rounded-[7px] px-2 py-[2.5px] text-[10.5px] font-medium leading-tight whitespace-nowrap transition-all duration-150 ${
                isDark
                  ? isHighlighted
                    ? 'border border-[#2DD4BF]/55 bg-[#18242C] shadow-[0_3px_12px_rgba(0,0,0,0.45)]'
                    : 'border border-white/14 bg-[#141E24] shadow-[0_2px_8px_rgba(0,0,0,0.35)]'
                  : isHighlighted
                  ? 'border border-[#0F766E]/45 bg-white shadow-[0_3px_10px_rgba(15,118,110,0.14)]'
                  : 'border border-[#DCE6E5] bg-[#F6F9F9] shadow-[0_1px_4px_rgba(18,36,42,0.06)]'
              }`}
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
