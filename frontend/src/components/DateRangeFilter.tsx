import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';

type PresetKey = 'LAST_30' | 'LAST_60' | 'LAST_90' | 'LAST_6M' | 'LAST_1Y' | 'CUSTOM';

function formatIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPresetRange(preset: Exclude<PresetKey, 'CUSTOM'>): { from: string; to: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case 'LAST_30': {
      const start = new Date(today);
      start.setDate(start.getDate() - 29);
      return { from: formatIsoDate(start), to: formatIsoDate(today) };
    }
    case 'LAST_60': {
      const start = new Date(today);
      start.setDate(start.getDate() - 59);
      return { from: formatIsoDate(start), to: formatIsoDate(today) };
    }
    case 'LAST_90': {
      const start = new Date(today);
      start.setDate(start.getDate() - 89);
      return { from: formatIsoDate(start), to: formatIsoDate(today) };
    }
    case 'LAST_6M': {
      const start = new Date(today);
      start.setMonth(start.getMonth() - 6);
      return { from: formatIsoDate(start), to: formatIsoDate(today) };
    }
    case 'LAST_1Y': {
      const start = new Date(today);
      start.setFullYear(start.getFullYear() - 1);
      return { from: formatIsoDate(start), to: formatIsoDate(today) };
    }
  }
}

const primaryPresets: Array<{ key: Exclude<PresetKey, 'CUSTOM' | 'LAST_6M' | 'LAST_1Y'>; label: string }> = [
  { key: 'LAST_30', label: 'Last 30 Days' },
  { key: 'LAST_60', label: 'Last 60 Days' },
  { key: 'LAST_90', label: 'Last 90 Days' },
];

export function DateRangeFilter({
  from,
  to,
  onFromChange,
  onToChange,
  onClear,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onClear: () => void;
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setCustomOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const detectActivePreset = (): PresetKey | null => {
    if (!from && !to) return null;
    const allKeys: Array<Exclude<PresetKey, 'CUSTOM'>> = [
      'LAST_30',
      'LAST_60',
      'LAST_90',
      'LAST_6M',
      'LAST_1Y',
    ];
    for (const k of allKeys) {
      const r = getPresetRange(k);
      if (r.from === from && r.to === to) return k;
    }
    return 'CUSTOM';
  };

  const activePreset = detectActivePreset();
  const isCustomActive =
    activePreset === 'CUSTOM' || activePreset === 'LAST_6M' || activePreset === 'LAST_1Y';

  const applyPreset = (key: Exclude<PresetKey, 'CUSTOM'>) => {
    if (activePreset === key) {
      onClear();
      return;
    }
    const range = getPresetRange(key);
    onFromChange(range.from);
    onToChange(range.to);
    setCustomOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-block max-w-full">
      <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-3.5 py-2 shadow-xs">
        <div className="flex items-center gap-2.5 pr-1">
          <span className="w-8 h-8 rounded-xl bg-[#EFF6FF] text-[#0B5FFF] flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </span>
          <span className="text-sm font-semibold text-[#101828] whitespace-nowrap">Time Range</span>
        </div>

        <span className="hidden sm:block h-5 w-px bg-[#E2E8F0] mx-0.5" aria-hidden="true" />

        <div className="flex flex-wrap items-center gap-1.5">
          {primaryPresets.map((p) => {
            const active = activePreset === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => applyPreset(p.key)}
                className={`h-9 px-3.5 rounded-xl text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? 'bg-[#0B5FFF] text-white shadow-xs border border-[#0B5FFF]'
                    : 'bg-[#F8FAFC] text-[#334155] border border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                }`}
              >
                {p.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setCustomOpen((v) => !v)}
            aria-expanded={customOpen}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer transition-all ${
              isCustomActive || customOpen
                ? 'bg-[#0B5FFF] text-white shadow-xs border border-[#0B5FFF]'
                : 'bg-[#F8FAFC] text-[#334155] border border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {isCustomActive && from && to
                ? `${from} → ${to}`
                : 'Custom'}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${customOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {(from || to) && (
            <button
              type="button"
              onClick={() => {
                onClear();
                setCustomOpen(false);
              }}
              title="Reset to all time"
              className="inline-flex items-center gap-1 h-9 px-2.5 rounded-xl text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {customOpen && (
        <div className="absolute right-0 mt-2 w-[310px] sm:w-[340px] rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xl z-40 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Custom Date Range
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => applyPreset('LAST_6M')}
                className={`h-6 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                  activePreset === 'LAST_6M'
                    ? 'bg-[#0B5FFF] text-white'
                    : 'bg-[#F1F5F9] text-[#475467] hover:bg-[#E2E8F0]'
                }`}
              >
                6M
              </button>
              <button
                type="button"
                onClick={() => applyPreset('LAST_1Y')}
                className={`h-6 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                  activePreset === 'LAST_1Y'
                    ? 'bg-[#0B5FFF] text-white'
                    : 'bg-[#F1F5F9] text-[#475467] hover:bg-[#E2E8F0]'
                }`}
              >
                1Y
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                className="block text-[11px] font-medium text-[#64748B] mb-1"
                htmlFor="filter-from-date"
              >
                From
              </label>
              <input
                id="filter-from-date"
                type="date"
                aria-label="From date"
                value={from}
                onChange={(e) => onFromChange(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-mono-num text-[#101828] focus:outline-none focus:border-[#0B5FFF]"
              />
            </div>

            <div>
              <label
                className="block text-[11px] font-medium text-[#64748B] mb-1"
                htmlFor="filter-to-date"
              >
                To
              </label>
              <input
                id="filter-to-date"
                type="date"
                aria-label="To date"
                value={to}
                onChange={(e) => onToChange(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-mono-num text-[#101828] focus:outline-none focus:border-[#0B5FFF]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => {
                onClear();
                setCustomOpen(false);
              }}
              className="text-xs font-medium text-[#64748B] hover:text-[#101828] cursor-pointer"
            >
              All Time
            </button>
            <button
              type="button"
              onClick={() => setCustomOpen(false)}
              className="h-8 px-3.5 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#0754C8] cursor-pointer transition-colors"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
