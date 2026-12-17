import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Sun, Users } from 'lucide-react';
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

export function ManagerOverview() {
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
      setError(err instanceof Error ? err.message : 'Failed to load coordinator overview');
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
            {insight.communityName} · Coordinator Overview
          </h1>
          <p className="text-sm text-[#64748B]">
            Approved generation &amp; consumption totals, review backlog, and data-quality alerts.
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
              Clear
            </Button>
          )}
          <Link to="/app/readings">
            <Button variant="lime" size="sm">
              Review Queue ({insight.pendingReadingApprovalsCount})
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Approved Solar Generation"
          value={insight.totalApprovedGenerationKwh.toLocaleString()}
          unit="kWh"
          accent="green"
          hint={`Self-consumption est: ${insight.estimatedSelfConsumptionKwh.toLocaleString()} kWh`}
          icon={<Sun className="w-4 h-4 text-[#16A34A]" />}
        />
        <StatTile
          label="Approved Consumption"
          value={insight.totalApprovedConsumptionKwh.toLocaleString()}
          unit="kWh"
          accent="blue"
          hint={`${insight.readingCompletenessPercent.toFixed(1)}% reading completeness`}
          icon={<CheckCircle2 className="w-4 h-4 text-[#0754C8]" />}
        />
        <StatTile
          label="Residences & Prosumers"
          value={insight.totalResidencesCount}
          accent="navy"
          hint={`${insight.activeProsumersCount} prosumers · ${insight.consumersCount} members`}
          icon={<Users className="w-4 h-4 text-[#082C65]" />}
        />
        <StatTile
          label="Pending & Alert Queue"
          value={insight.pendingReadingApprovalsCount}
          unit="pending"
          accent="blue"
          hint={`${insight.openAnomaliesCount} open data-quality alert(s)`}
          icon={
            insight.openAnomaliesCount > 0 ? (
              <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
            ) : (
              <Activity className="w-4 h-4 text-[#0754C8]" />
            )
          }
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
            <CardTitle>Energy Mix</CardTitle>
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
          <CardTitle>Approved Installation Generation Breakdown</CardTitle>
        </CardHeader>
        <CardBody>
          <InstallationComparisonBarChart data={installations} />
        </CardBody>
      </Card>
    </div>
  );
}
