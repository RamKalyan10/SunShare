import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AnimatedNumber } from './AnimatedNumber';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function SegmentedDonutChart({
  segments,
  centerLabel = 'Total Energy',
  unit = 'kWh',
}: {
  segments: DonutSegment[];
  centerLabel?: string;
  unit?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const nonZero = segments.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  if (total <= 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-[#64748B]">
        No approved energy distribution records yet.
      </div>
    );
  }

  const size = 188;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 68;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;
  // Account for strokeLinecap="round" adding strokeWidth/2 to each end (strokeWidth total) + visual gap
  const gapPx = nonZero.length > 1 ? strokeWidth + 10 : 0;

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#EAF3FF"
            strokeWidth={strokeWidth}
          />
          {nonZero.map((seg, idx) => {
            const rawLen = (seg.value / total) * circumference;
            const segLen = Math.max(4, rawLen - gapPx);
            const dashOffset = -(cumulativeOffset + gapPx / 2);
            cumulativeOffset += rawLen;
            const isActive = activeIdx === idx;

            return (
              <motion.circle
                key={seg.label}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isActive ? strokeWidth + 3 : strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${segLen} ${circumference}`}
                strokeDashoffset={dashOffset}
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: activeIdx === null || isActive ? 1 : 0.45 }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className="cursor-pointer transition-[stroke-width]"
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <span className="text-[11px] font-medium text-[#64748B] truncate max-w-full">
            {activeIdx !== null ? nonZero[activeIdx].label : centerLabel}
          </span>
          <span className="mt-0.5 text-lg font-extrabold text-[#101828]">
            <AnimatedNumber
              value={activeIdx !== null ? nonZero[activeIdx].value : total}
              decimals={1}
            />
          </span>
          <span className="text-[11px] font-mono-num text-[#64748B]">{unit}</span>
        </div>
      </div>

      {/* Stacked full-width legend rows prevent text truncation or number overflow in narrow grid columns */}
      <div className="w-full space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 1000) / 10 : 0;
          const nonZeroIdx = nonZero.findIndex((n) => n.label === seg.label);
          return (
            <button
              key={seg.label}
              type="button"
              onMouseEnter={() => nonZeroIdx >= 0 && setActiveIdx(nonZeroIdx)}
              onMouseLeave={() => setActiveIdx(null)}
              onFocus={() => nonZeroIdx >= 0 && setActiveIdx(nonZeroIdx)}
              onBlur={() => setActiveIdx(null)}
              className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                activeIdx !== null && activeIdx === nonZeroIdx
                  ? 'border-[#0754C8] bg-[#EAF3FF]/60'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-xs font-medium text-[#101828] truncate">{seg.label}</span>
              </span>
              <span className="font-mono-num text-xs whitespace-nowrap shrink-0 flex items-baseline gap-2">
                <span className="font-bold text-[#101828]">{pct}%</span>
                <span className="text-[#64748B]">
                  {seg.value.toLocaleString()} {unit}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
