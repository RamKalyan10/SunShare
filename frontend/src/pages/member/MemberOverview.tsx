import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BatteryCharging, Bell, CheckCircle2, Sun, Zap } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type {
  CommunityInsightResponse,
  NotificationResponse,
  PersonalInsightResponse,
  ReadingResponse,
} from '../../types/api';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  ErrorBanner,
  SkeletonRows,
  StatusBadge,
} from '../../components/ui';
import { KpiInfographicCard } from '../../components/infographics/KpiInfographicCard';
import { RoundedTrackBarChart } from '../../components/infographics/RoundedTrackBarChart';
import { SegmentedDonutChart } from '../../components/infographics/SegmentedDonutChart';
import { ConcentricUtilizationRings } from '../../components/infographics/ConcentricUtilizationRings';
import { SegmentedPerformanceBar } from '../../components/infographics/SegmentedPerformanceBar';
import { SustainabilityImpactCard } from '../../components/infographics/SustainabilityImpactCard';

export function MemberOverview() {
  const { user } = useAuth();
  const [personal, setPersonal] = useState<PersonalInsightResponse | null>(null);
  const [community, setCommunity] = useState<CommunityInsightResponse | null>(null);
  const [myReadings, setMyReadings] = useState<ReadingResponse[]>([]);
  const [alerts, setAlerts] = useState<NotificationResponse[]>([]);
  const [chartView, setChartView] = useState<'CONSUMPTION' | 'PRODUCTION'>('CONSUMPTION');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, c, r, n] = await Promise.all([
        api.getPersonalInsights(),
        api.getCommunityInsights(),
        api.getMyReadings(0, 50),
        api.getNotifications(0, 4),
      ]);
      setPersonal(p);
      setCommunity(c);
      setMyReadings(r.content);
      setAlerts(n.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <SkeletonRows rows={5} />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!personal || !community) return null;

  const isProsumer =
    user?.memberType === 'PROSUMER' ||
    personal.myInstallationsCount > 0 ||
    personal.totalApprovedGenerationKwh > 0;

  const approvedMyReadings = myReadings.filter((r) => r.status === 'APPROVED');

  const buildMonthlyFromReadings = (type: 'CONSUMPTION' | 'PRODUCTION') => {
    const map = new Map<string, number>();
    for (const r of approvedMyReadings) {
      if (r.readingType !== type) continue;
      const ym = r.periodStart.slice(0, 7);
      map.set(ym, (map.get(ym) ?? 0) + Number(r.effectiveKwh || 0));
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([ym, total]) => ({
        label: ym.slice(2),
        value: Math.round(total * 100) / 100,
      }));
  };

  const myConsumptionBars = buildMonthlyFromReadings('CONSUMPTION');
  const myProductionBars = buildMonthlyFromReadings('PRODUCTION');

  const genSeries = myProductionBars.map((b) => b.value);
  const consSeries = myConsumptionBars.map((b) => b.value);

  // Energy distribution (personal if residence has generation/consumption, otherwise community)
  const usePersonalDist =
    personal.totalApprovedGenerationKwh > 0 || personal.totalApprovedConsumptionKwh > 0;
  const distGen = usePersonalDist
    ? personal.totalApprovedGenerationKwh
    : community.totalApprovedGenerationKwh;
  const distCons = usePersonalDist
    ? personal.totalApprovedConsumptionKwh
    : community.totalApprovedConsumptionKwh;
  const distSelf = Math.min(distGen, distCons);
  const distSurplus = Math.max(0, distGen - distSelf);
  const distGrid = Math.max(0, distCons - distSelf);

  const totalSubmissions =
    personal.approvedReadingsCount +
    personal.pendingReadingsCount +
    personal.rejectedReadingsCount;
  const approvalPct =
    totalSubmissions > 0 ? Math.round((personal.approvedReadingsCount / totalSubmissions) * 100) : 0;
  const communitySelfPct =
    community.totalApprovedGenerationKwh > 0
      ? Math.min(
          100,
          Math.round(
            (community.estimatedSelfConsumptionKwh / community.totalApprovedGenerationKwh) * 100
          )
        )
      : 0;

  const prodBarData = myProductionBars;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828]">Energy Dashboard</h1>
          <p className="text-sm text-[#64748B]">
            Your approved residence metrics alongside {community.communityName} community insights.
          </p>
        </div>
        <Link to="/app/readings">
          <Button variant="lime">
            Submit Energy Reading
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      {/* Top Row: KPI Micro-Infographics */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          isProsumer ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        } gap-4`}
      >
        {isProsumer && (
          <KpiInfographicCard
            label="My Approved Generation"
            value={personal.totalApprovedGenerationKwh}
            decimals={1}
            unit="kWh"
            hint={`${personal.myInstallationsCount} installation(s)`}
            accent="green"
            series={genSeries}
            icon={<Sun className="w-4 h-4" />}
            delay={0}
          />
        )}
        <KpiInfographicCard
          label="My Approved Consumption"
          value={personal.totalApprovedConsumptionKwh}
          decimals={1}
          unit="kWh"
          hint="Verified grid imports"
          accent="blue"
          series={consSeries}
          icon={<Zap className="w-4 h-4" />}
          delay={0.05}
        />
        <KpiInfographicCard
          label="Est. Net Energy Balance"
          value={personal.estimatedNetEnergyBalanceKwh}
          decimals={1}
          unit="kWh"
          hint={`${personal.approvedReadingsCount} approved · ${personal.pendingReadingsCount} pending`}
          accent="green"
          icon={<BatteryCharging className="w-4 h-4" />}
          delay={0.1}
        />
        <KpiInfographicCard
          label="Community Completeness"
          value={community.readingCompletenessPercent}
          decimals={1}
          unit="%"
          hint={`${community.registeredInstallationsCount} approved community arrays`}
          accent="navy"
          icon={<CheckCircle2 className="w-4 h-4" />}
          delay={0.15}
        />
      </div>

      {/* Middle Row: Wide Consumption/Production Chart (7) + Energy Distribution (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-wrap gap-3">
            <div>
              <CardTitle>
                {isProsumer && chartView === 'PRODUCTION'
                  ? 'My Production Records'
                  : 'My Consumption Details'}
              </CardTitle>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isProsumer && chartView === 'PRODUCTION'
                  ? 'Approved solar output with peak period highlight'
                  : 'Your approved monthly grid consumption (kWh)'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isProsumer && (
                <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => setChartView('CONSUMPTION')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      chartView === 'CONSUMPTION'
                        ? 'bg-white text-[#101828] shadow-xs'
                        : 'text-[#64748B]'
                    }`}
                  >
                    Consumption
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartView('PRODUCTION')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      chartView === 'PRODUCTION'
                        ? 'bg-white text-[#101828] shadow-xs'
                        : 'text-[#64748B]'
                    }`}
                  >
                    Production
                  </button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardBody>
            <RoundedTrackBarChart
              data={
                isProsumer && chartView === 'PRODUCTION' ? prodBarData : myConsumptionBars
              }
            />
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>
                {usePersonalDist ? 'My Energy Distribution' : 'Community Energy Distribution'}
              </CardTitle>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isProsumer
                  ? 'Approved generation vs consumption mix'
                  : 'Approved consumption & community energy mix'}
              </p>
            </div>
          </CardHeader>
          <CardBody>
            <SegmentedDonutChart
              centerLabel="Combined"
              segments={[
                { label: 'Self-Consumed', value: distSelf, color: '#16A34A' },
                { label: 'Available Surplus', value: distSurplus, color: '#C9F75D' },
                { label: 'Grid Consumed', value: distGrid, color: '#0754C8' },
              ]}
            />
          </CardBody>
        </Card>
      </div>

      {/* Lower Row: Concentric Utilization Rings (6) + Submission Verification (6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Utilization &amp; Verification Rings</CardTitle>
          </CardHeader>
          <CardBody>
            <ConcentricUtilizationRings
              primaryPercent={community.readingCompletenessPercent}
              primaryLabel="Completeness"
              rings={[
                {
                  label: 'Community Completeness',
                  percent: community.readingCompletenessPercent,
                  valueLabel: `${community.totalResidencesCount} flats`,
                  color: '#16A34A',
                },
                {
                  label: 'My Reading Approval',
                  percent: approvalPct,
                  valueLabel: `${personal.approvedReadingsCount}/${totalSubmissions}`,
                  color: '#0754C8',
                },
                {
                  label: 'Community Self-Use',
                  percent: communitySelfPct,
                  valueLabel: `${community.estimatedSelfConsumptionKwh.toLocaleString()} kWh`,
                  color: '#082C65',
                },
              ]}
            />
          </CardBody>
        </Card>

        <Card className="lg:col-span-6 flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>Submission Verification</CardTitle>
              <p className="text-xs text-[#64748B] mt-0.5">
                Approval status across all meter readings you have submitted
              </p>
            </div>
          </CardHeader>
          <CardBody className="flex-1 flex flex-col justify-center">
            <SegmentedPerformanceBar
              title="My Submission Verification Breakdown"
              headlineValue={totalSubmissions}
              headlineUnit="total readings"
              segments={[
                { label: 'Approved', count: personal.approvedReadingsCount, color: '#16A34A' },
                { label: 'Pending', count: personal.pendingReadingsCount, color: '#0754C8' },
                { label: 'Rejected', count: personal.rejectedReadingsCount, color: '#082C65' },
              ]}
            />
          </CardBody>
        </Card>
      </div>

      {/* Bottom Row: Sustainability Summary + Recent Submissions & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Community Renewable Impact</CardTitle>
            <Link to="/app/insights" className="text-xs font-semibold text-[#0754C8] hover:underline">
              Full Insights →
            </Link>
          </CardHeader>
          <CardBody>
            <SustainabilityImpactCard
              generationKwh={community.totalApprovedGenerationKwh}
              sharedOrSelfConsumedKwh={community.estimatedSelfConsumptionKwh}
              avoidedCo2Kg={null}
              completenessPercent={community.readingCompletenessPercent}
              disclaimer="Avoided CO₂ calculations are published in the Cooperative Coordinator emission report when an active grid factor is configured."
            />
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Recent Submissions &amp; Alerts</CardTitle>
            <Bell className="w-4 h-4 text-[#64748B]" />
          </CardHeader>
          <CardBody className="space-y-3">
            {myReadings.slice(0, 3).map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#101828] truncate">
                    {r.readingType} · {r.meterIdentifier}
                  </p>
                  <p className="text-[11px] font-mono-num text-[#64748B]">
                    {r.periodStart} → {r.periodEnd}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      r.readingType === 'PRODUCTION' ? 'text-[#16A34A]' : 'text-[#0754C8]'
                    }`}
                  >
                    {r.effectiveKwh.toLocaleString()} kWh
                  </span>
                  <StatusBadge status={r.status} />
                </div>
              </div>
            ))}
            {alerts.slice(0, 2).map((n) => (
              <div
                key={n.id}
                className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs space-y-0.5"
              >
                <span className="font-mono-num text-[10px] font-semibold text-[#0754C8]">
                  {n.notificationType}
                </span>
                <p className="text-[#101828] leading-snug">{n.message}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
