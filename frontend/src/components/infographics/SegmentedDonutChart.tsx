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

  const size = 196;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 72;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  const gapPx = nonZero.length > 1 ? 14 : 0;

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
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
            const dashOffset = -cumulativeOffset;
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
          <span className="text-[11px] font-medium text-[#64748B]">
            {activeIdx !== null ? nonZero[activeIdx].label : centerLabel}
          </span>
          <span className="mt-0.5 text-xl font-extrabold text-[#101828]">
            <AnimatedNumber
              value={activeIdx !== null ? nonZero[activeIdx].value : total}
              decimals={1}
            />
          </span>
          <span className="text-[11px] font-mono-num text-[#64748B]">{unit}</span>
        </div>
      </div>

      <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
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
              className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                activeIdx !== null && activeIdx === nonZeroIdx
                  ? 'border-[#0754C8] bg-[#EAF3FF]/50'
                  : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-[11px] font-medium text-[#64748B] truncate">
                  {seg.label}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-1 font-mono-num">
                <span className="text-xs font-bold text-[#101828]">{pct}%</span>
                <span className="text-[11px] text-[#64748B]">
                  {seg.value.toLocaleString()} {unit}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
