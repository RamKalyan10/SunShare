import { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, Sun, Users, Zap } from 'lucide-react';
import { api } from '../../lib/api';
import type {
  CommunityInsightResponse,
  InstallationSummaryPoint,
  MonthlyTrendPoint,
} from '../../types/api';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  ErrorBanner,
  inputClass,
  SkeletonRows,
  StatTile,
} from '../../components/ui';
import {
  CommunityMixDonutChart,
  GenerationVsConsumptionChart,
  InstallationComparisonBarChart,
} from '../../components/charts/EnergyCharts';

export function CommunityInsightsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [insight, setInsight] = useState<CommunityInsightResponse | null>(null);
  const [monthly, setMonthly] = useState<MonthlyTrendPoint[]>([]);
  const [installations, setInstallations] = useState<InstallationSummaryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, m, i] = await Promise.all([
        api.getCommunityInsights(from || undefined, to || undefined),
        api.getMonthlyTrends(from || undefined, to || undefined),
        api.getInstallationInsights(),
      ]);
      setInsight(c);
      setMonthly(m);
      setInstallations(i);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load community insights');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <SkeletonRows rows={5} />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!insight) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828]">
            {insight.communityName} · Community Insights
          </h1>
          <p className="text-sm text-[#64748B]">
            Analytics computed exclusively from Coordinator-approved generation and consumption
            readings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="From date"
            className={`${inputClass} w-36 h-9 text-xs`}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <input
            type="date"
            aria-label="To date"
            className={`${inputClass} w-36 h-9 text-xs`}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          {(from || to) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFrom('');
                setTo('');
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Approved Generation"
          value={insight.totalApprovedGenerationKwh.toLocaleString()}
          unit="kWh"
          accent="green"
          hint={`${insight.registeredInstallationsCount} approved installations`}
          icon={<Sun className="w-4 h-4 text-[#16A34A]" />}
        />
        <StatTile
          label="Approved Consumption"
          value={insight.totalApprovedConsumptionKwh.toLocaleString()}
          unit="kWh"
          accent="blue"
          hint={`${insight.totalResidencesCount} participating residences`}
          icon={<Zap className="w-4 h-4 text-[#0754C8]" />}
        />
        <StatTile
          label="Est. Self-Consumption"
          value={insight.estimatedSelfConsumptionKwh.toLocaleString()}
          unit="kWh"
          accent="green"
          hint={`${insight.activeProsumersCount} prosumers · ${insight.consumersCount} members`}
          icon={<CheckCircle2 className="w-4 h-4 text-[#16A34A]" />}
        />
        <StatTile
          label="Reading Completeness"
          value={`${insight.readingCompletenessPercent.toFixed(1)}%`}
          accent="navy"
          hint={`${insight.pendingReadingApprovalsCount} pending · ${insight.openAnomaliesCount} open alerts`}
          icon={<Activity className="w-4 h-4 text-[#082C65]" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Monthly Generation (Green) vs Consumption (Blue)</CardTitle>
          </CardHeader>
          <CardBody>
            <GenerationVsConsumptionChart data={monthly} />
          </CardBody>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Community Energy Mix</CardTitle>
          </CardHeader>
          <CardBody>
            <CommunityMixDonutChart
              generationKwh={insight.totalApprovedGenerationKwh}
              consumptionKwh={insight.totalApprovedConsumptionKwh}
              selfConsumptionKwh={insight.estimatedSelfConsumptionKwh}
            />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Approved Installation Generation Comparison</CardTitle>
          <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
            <Users className="w-3.5 h-3.5" />
            {installations.length} installation(s)
          </span>
        </CardHeader>
        <CardBody>
          <InstallationComparisonBarChart data={installations} />
        </CardBody>
      </Card>
    </div>
  );
}
