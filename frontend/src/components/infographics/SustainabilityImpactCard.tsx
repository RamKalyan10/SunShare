import { Leaf, Share2, Sun } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';

export function SustainabilityImpactCard({
  generationKwh,
  sharedOrSelfConsumedKwh,
  avoidedCo2Kg,
  emissionFactorLabel,
  completenessPercent,
  disclaimer,
}: {
  generationKwh: number;
  sharedOrSelfConsumedKwh: number;
  avoidedCo2Kg: number | null;
  emissionFactorLabel?: string;
  completenessPercent?: number;
  disclaimer?: string;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-[#16A34A]/20 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16A34A]">
            <span>Renewable Generated</span>
            <Sun className="w-4 h-4" />
          </div>
          <p className="text-xl font-extrabold text-[#101828]">
            <AnimatedNumber value={generationKwh} decimals={1} />{' '}
            <span className="text-xs font-medium text-[#64748B]">kWh</span>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#EAF3FF] border border-[#38BDF8]/30 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#0754C8]">
            <span>Community Self-Consumed</span>
            <Share2 className="w-4 h-4" />
          </div>
          <p className="text-xl font-extrabold text-[#101828]">
            <AnimatedNumber value={sharedOrSelfConsumedKwh} decimals={1} />{' '}
            <span className="text-xs font-medium text-[#64748B]">kWh</span>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#082C65] text-white space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#C9F75D]">
            <span>Est. CO₂ Avoided</span>
            <Leaf className="w-4 h-4" />
          </div>
          {avoidedCo2Kg !== null ? (
            <p className="text-xl font-extrabold">
              <AnimatedNumber value={avoidedCo2Kg} decimals={1} />{' '}
              <span className="text-xs font-medium text-[#EAF3FF]">kg CO₂</span>
            </p>
          ) : (
            <p className="text-xs text-[#EAF3FF]/80 pt-1">
              Configured factor required for calculation
            </p>
          )}
        </div>
      </div>

      {completenessPercent !== undefined && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#64748B]">Community Reporting Completeness</span>
            <span className="font-mono-num font-bold text-[#101828]">
              {completenessPercent.toFixed(1)}%
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#EAF3FF] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#16A34A] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, completenessPercent))}%` }}
            />
          </div>
        </div>
      )}

      {(emissionFactorLabel || disclaimer) && (
        <p className="text-xs text-[#64748B] leading-relaxed">
          {emissionFactorLabel && (
            <strong className="text-[#101828] mr-1.5">{emissionFactorLabel}.</strong>
          )}
          {disclaimer}
        </p>
      )}
    </div>
  );
}
