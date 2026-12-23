import React, { memo } from 'react';
import { Handle, NodeProps, Position } from '@xyflow/react';
import {
  Package,
  ShieldCheck,
  SquareCheck,
  Users,
  ClipboardCheck,
  Flag,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  RippleGraphNodeData,
  RippleRecordType,
} from '../../engine/dependency-engine';
import { formatShortDate } from '../../engine/metrics-engine';

export interface FlowRippleNodePayload extends Record<string, unknown> {
  record: RippleGraphNodeData;
  isSelected: boolean;
  isDimmed: boolean;
  isSearchMatch: boolean;
}

const RECORD_ICON: Record<
  RippleRecordType,
  React.ComponentType<{ className?: string }>
> = {
  Procurement: Package,
  'Purchase Approval': ShieldCheck,
  Task: SquareCheck,
  Resource: Users,
  Inspection: ClipboardCheck,
  Milestone: Flag,
};

const shortDayMonth = (iso: string): string => {
  const full = formatShortDate(iso);
  return full.split(' ').slice(0, 2).join(' ');
};

export const RippleNodeCard: React.FC<NodeProps> = memo(({ data }) => {
  const payload = data as unknown as FlowRippleNodePayload;
  const { record, isSelected, isDimmed, isSearchMatch } = payload;
  const Icon = RECORD_ICON[record.recordType];

  const isSource = record.isSource;
  const isConfirmed = record.impactSeverity === 'confirmed-blocker';
  const isRisk = record.impactSeverity === 'potential-risk';
  const isAbsorbed = record.impactSeverity === 'absorbed';
  const isCompleted = record.impactSeverity === 'completed';

  // Crisp white card with Ordyne Teal focus halo matching the clean flow diagram aesthetic
  const cardBorderClass = isSelected
    ? 'border-[#0F766E] ring-[3px] ring-[#0F766E]/22 shadow-[0_10px_28px_-10px_rgba(15,118,110,0.28)]'
    : isSearchMatch
    ? 'border-[#0F766E] ring-2 ring-[#0F766E]/18 shadow-[0_8px_22px_-10px_rgba(15,118,110,0.22)]'
    : isSource
    ? 'border-[#0F766E]/80 ring-2 ring-[#0F766E]/12 shadow-[0_6px_20px_-8px_rgba(15,118,110,0.18)]'
    : isConfirmed
    ? 'border-[#E6B5AB] shadow-[0_4px_14px_-6px_rgba(200,62,43,0.12)]'
    : isRisk
    ? 'border-[#E7D0A8] shadow-[0_4px_14px_-6px_rgba(180,83,9,0.1)]'
    : 'border-[#DFE7E6] shadow-[0_3px_12px_-6px_rgba(20,40,48,0.09)] hover:border-[#B6CBC8]';

  const iconTileClass = isSource || isSelected
    ? 'bg-[#EAF4F3] text-[#0F766E]'
    : isConfirmed
    ? 'bg-[#FDF1EE] text-[#C83E2B]'
    : isRisk
    ? 'bg-[#FEF7EB] text-[#B45309]'
    : isCompleted
    ? 'bg-[#F0F7F5] text-[#0F766E]'
    : 'bg-[#F3F6F6] text-[#4B5A60]';

  const statusTextClass = isSource
    ? 'text-[#0F766E]'
    : isConfirmed
    ? 'text-[#C83E2B]'
    : isRisk
    ? 'text-[#B45309]'
    : isAbsorbed || isCompleted
    ? 'text-[#0F766E]'
    : 'text-[#52525B]';

  const handleStyle: React.CSSProperties =
    isSelected || isSource
      ? {
          width: 9,
          height: 9,
          backgroundColor: '#0F766E',
          border: '2px solid #FFFFFF',
          boxShadow: '0 0 0 1.5px #0F766E',
        }
      : {
          width: 8,
          height: 8,
          backgroundColor: '#FFFFFF',
          border: isConfirmed
            ? '1.8px solid #C83E2B'
            : isRisk
            ? '1.8px solid #B45309'
            : '1.8px solid #8A99A0',
        };

  return (
    <div
      className={`group relative w-[262px] rounded-[14px] border bg-white px-3.5 py-3 text-left transition-all duration-150 cursor-pointer ${cardBorderClass} ${
        isDimmed ? 'opacity-30' : 'opacity-100'
      }`}
    >
      {/* Left incoming port */}
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        style={handleStyle}
      />

      {/* Top identity block: Icon tile + Record Name + Record Type / Code */}
      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] transition-colors ${iconTileClass}`}
        >
          <Icon className="h-[17px] w-[17px] stroke-[1.85]" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1.5 text-[10.5px] text-[#647178]">
            <span className="truncate">{record.recordType}</span>
            <span className="font-mono-num shrink-0 text-[#71717A]">
              {record.code}
            </span>
          </div>
          <p className="mt-0.5 font-display text-[13px] font-medium text-[#171B1E] leading-[1.28] line-clamp-2">
            {record.title}
          </p>
        </div>
      </div>

      {/* Bottom structured dates + impact state row */}
      <div className="mt-2.5 border-t border-[#EFF3F2] pt-2 space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
          <span className="inline-flex items-center gap-1 text-[#52525B]">
            <Clock className="h-3 w-3 text-[#7A8A90]" />
            <span>{shortDayMonth(record.plannedDate)}</span>
            {record.delayDays > 0 && (
              <>
                <ArrowRight className="h-2.5 w-2.5 text-[#94A3B8]" />
                <span
                  className={`font-medium ${
                    isConfirmed || isSource ? 'text-[#C83E2B]' : 'text-[#B45309]'
                  }`}
                >
                  {shortDayMonth(record.forecastDate)}
                </span>
              </>
            )}
          </span>

          <span className={`font-medium shrink-0 ${statusTextClass}`}>
            {isSource
              ? record.delayDays > 0
                ? `+${record.delayDays}d source`
                : 'Cleared'
              : record.delayDays > 0
              ? `+${record.delayDays}d ${isConfirmed ? 'blocked' : 'risk'}`
              : isAbsorbed
              ? `0d · ${record.floatDays}d float`
              : isCompleted
              ? 'Verified'
              : record.floatDays > 0
              ? `${record.floatDays}d float`
              : 'On track'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate text-[#647178]">{record.status}</span>
          <span className="inline-flex items-center gap-1 shrink-0 text-[10.5px] font-medium">
            {isConfirmed ? (
              <span className="inline-flex items-center gap-1 text-[#C83E2B]">
                <AlertTriangle className="h-3 w-3" />
                <span>Confirmed blocker</span>
              </span>
            ) : isRisk ? (
              <span className="text-[#B45309]">Potential risk</span>
            ) : isSource && record.delayDays > 0 ? (
              <span className="text-[#0F766E]">Selected trigger</span>
            ) : isAbsorbed ? (
              <span className="text-[#0F766E]">Float absorbed</span>
            ) : isCompleted ? (
              <span className="inline-flex items-center gap-1 text-[#0F766E]">
                <CheckCircle2 className="h-3 w-3" />
                <span>Completed</span>
              </span>
            ) : (
              <span className="text-[#71717A]">Nominal</span>
            )}
          </span>
        </div>
      </div>

      {/* Right outgoing port */}
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        style={handleStyle}
      />
    </div>
  );
});

RippleNodeCard.displayName = 'RippleNodeCard';
