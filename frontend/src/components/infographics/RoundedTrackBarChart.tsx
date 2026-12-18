import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface TrackBarDatum {
  label: string;
  value: number;
  sublabel?: string;
  color?: string;
}

export function RoundedTrackBarChart({
  data,
  unit = 'kWh',
  emptyMessage = 'No approved generation records available yet.',
  showPeakBadge = true,
}: {
  data: TrackBarDatum[];
  unit?: string;
  emptyMessage?: string;
  showPeakBadge?: boolean;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-[#64748B]">
        {emptyMessage}
      </div>
    );
  }

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const peakIdx = data.reduce(
    (best, d, i, arr) => (d.value > arr[best].value ? i : best),
    0
  );

  const activeIdx = hoveredIdx ?? peakIdx;

  return (
    <div className="space-y-4">
      <div
        className="grid gap-3 items-end h-56 pt-10"
        style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
      >
        {data.map((item, idx) => {
          const pct = Math.max(8, Math.round((item.value / maxVal) * 100));
          const isPeak = showPeakBadge && idx === peakIdx && item.value > 0;
          const isActive = idx === activeIdx;

          return (
            <button
              key={`${item.label}-${idx}`}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              aria-label={`${item.label}: ${item.value.toLocaleString()} ${unit}`}
              className="group relative flex flex-col items-center h-full justify-end gap-2.5 focus:outline-none cursor-pointer"
            >
              {/* Floating Tooltip Pill clamped within card edges */}
              {isActive && (
                <div
                  className={`absolute -top-9 z-10 px-2.5 py-1 rounded-lg bg-[#082C65] text-white text-[11px] font-mono-num font-semibold whitespace-nowrap shadow-md ${
                    idx === 0
                      ? 'left-0'
                      : idx === data.length - 1
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2'
                  }`}
                >
                  {item.value.toLocaleString()} {unit}
                  {isPeak ? ' · Peak' : ''}
                </div>
              )}

              {/* Rounded Background Track */}
              <div className="relative w-8 sm:w-10 flex-1 rounded-full bg-[#EAF3FF] p-1 flex items-end overflow-hidden border border-[#E2E8F0]/60">
                <motion.div
                  initial={shouldReduceMotion ? { height: `${pct}%` } : { height: '0%' }}
                  whileInView={{ height: `${pct}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: idx * 0.04, ease: 'easeInOut' }}
                  style={item.color ? { backgroundColor: item.color } : undefined}
                  className={`w-full rounded-full transition-colors ${
                    item.color
                      ? ''
                      : isPeak
                        ? 'bg-[#16A34A] ring-2 ring-[#C9F75D]/70'
                        : isActive
                          ? 'bg-[#0754C8]'
                          : 'bg-[#082C65]'
                  }`}
                />
              </div>

              <div className="text-center max-w-full">
                <span className="block font-mono-num text-[11px] font-medium text-[#64748B] truncate">
                  {item.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
