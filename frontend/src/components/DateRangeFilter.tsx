import { Calendar, X } from 'lucide-react';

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
  const applyPreset = (monthsBack: number) => {
    const end = new Date();
    const start = new Date();
    start.setMonth(end.getMonth() - monthsBack);
    onFromChange(start.toISOString().slice(0, 10));
    onToChange(end.toISOString().slice(0, 10));
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2 p-1.5 rounded-xl border border-[#E2E8F0] bg-white shadow-xs">
      <div className="flex items-center gap-1.5 pl-2 pr-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
        <Calendar className="w-3.5 h-3.5 text-[#0754C8]" />
        <span>Period</span>
      </div>

      <div className="flex items-center gap-1.5">
        <label className="text-[11px] font-medium text-[#64748B]" htmlFor="filter-from-date">
          From
        </label>
        <input
          id="filter-from-date"
          type="date"
          aria-label="From date"
          value={from}
          onChange={(e) => onFromChange(e.target.value)}
          className="h-8 w-[134px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-xs font-mono-num text-[#101828] focus:outline-none focus:border-[#0754C8]"
        />
      </div>

      <span className="text-xs text-[#94A3B8]">→</span>

      <div className="flex items-center gap-1.5">
        <label className="text-[11px] font-medium text-[#64748B]" htmlFor="filter-to-date">
          To
        </label>
        <input
          id="filter-to-date"
          type="date"
          aria-label="To date"
          value={to}
          onChange={(e) => onToChange(e.target.value)}
          className="h-8 w-[134px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-xs font-mono-num text-[#101828] focus:outline-none focus:border-[#0754C8]"
        />
      </div>

      <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => applyPreset(6)}
          className="h-7 px-2 rounded-md text-[11px] font-semibold text-[#64748B] hover:bg-[#EAF3FF] hover:text-[#0754C8] cursor-pointer transition-colors"
        >
          6M
        </button>
        <button
          type="button"
          onClick={() => applyPreset(12)}
          className="h-7 px-2 rounded-md text-[11px] font-semibold text-[#64748B] hover:bg-[#EAF3FF] hover:text-[#0754C8] cursor-pointer transition-colors"
        >
          1Y
        </button>
      </div>

      {(from || to) && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-semibold text-[#DC2626] bg-[#FEF2F2] hover:bg-[#FEE2E2] cursor-pointer transition-colors"
        >
          <X className="w-3 h-3" />
          Clear
        </button>
      )}
    </div>
  );
}
