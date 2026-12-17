import { useCallback, useEffect, useState } from 'react';
import { Download, Info, Leaf } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { CommunityInsightResponse, EmissionReportResponse } from '../../types/api';
import {
  Button,
  Card,
  ErrorBanner,
  inputClass,
  SkeletonRows,
  StatTile,
} from '../../components/ui';

export function ManagerReportsPage() {
  const { showToast } = useToast();
  const [from, setFrom] = useState('2026-01-01');
  const [to, setTo] = useState('2026-12-31');
  const [report, setReport] = useState<EmissionReportResponse | null>(null);
  const [insight, setInsight] = useState<CommunityInsightResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rep, ins] = await Promise.all([
        api.getEmissionReport(from || undefined, to || undefined),
        api.getCommunityInsights(from || undefined, to || undefined),
      ]);
      setReport(rep);
      setInsight(ins);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load emission report');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async (format: 'csv' | 'pdf') => {
    try {
      await api.downloadEmissionReport(format, from || undefined, to || undefined);
      showToast(`Downloaded ${format.toUpperCase()} energy report`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828]">Energy &amp; Emissions Reports</h1>
          <p className="text-sm text-[#64748B]">
            Approved generation and consumption totals with documented grid emission factor
            estimates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Report start date"
            className={`${inputClass} w-36 h-9 text-xs`}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <input
            type="date"
            aria-label="Report end date"
            className={`${inputClass} w-36 h-9 text-xs`}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv')}>
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => handleExport('pdf')}>
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </Button>
        </div>
      </div>

      {loading ? (
        <SkeletonRows rows={3} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : report ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile
              label="Approved Generation"
              value={report.approvedGenerationKwh.toLocaleString()}
              unit="kWh"
              accent="green"
            />
            <StatTile
              label="Approved Consumption"
              value={report.approvedConsumptionKwh.toLocaleString()}
              unit="kWh"
              accent="blue"
            />
            <StatTile
              label="Reading Completeness"
              value={`${insight ? insight.readingCompletenessPercent.toFixed(1) : '—'}%`}
              accent="navy"
              hint={insight ? `${insight.totalResidencesCount} total residences` : undefined}
            />
            {report.emissionFactorKgPerKwh != null && report.estimatedAvoidedEmissionsKgCo2 != null ? (
              <StatTile
                label="Est. Avoided Emissions"
                value={report.estimatedAvoidedEmissionsKgCo2.toLocaleString()}
                unit="kg CO₂"
                accent="green"
                hint={`Factor: ${report.emissionFactorKgPerKwh} kg/kWh`}
                icon={<Leaf className="w-4 h-4 text-[#16A34A]" />}
              />
            ) : (
              <StatTile
                label="Avoided Emissions"
                value="Unavailable"
                accent="navy"
                hint="No active documented factor configured"
              />
            )}
          </div>

          {report.emissionFactorKgPerKwh != null && (
            <Card className="p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#101828]">
                <Info className="w-4 h-4 text-[#0754C8]" />
                Documented Emissions Factor &amp; Estimate Disclaimer
              </div>
              <p className="text-sm text-[#64748B] leading-relaxed">
                {report.methodologyDisclosure}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs font-mono-num text-[#101828]">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Factor Value</span>
                  {report.emissionFactorKgPerKwh} kg CO₂ / kWh
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Source &amp; Effective Date</span>
                  {report.emissionFactorSource} ({report.emissionFactorEffectiveFrom})
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Calculation Period</span>
                  {report.fromDate || 'All time'} → {report.toDate || 'Present'}
                </div>
              </div>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
