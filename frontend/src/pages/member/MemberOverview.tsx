import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BatteryCharging, Bell, CheckCircle2, Info, Sun, Zap } from 'lucide-react';
import { api } from '../../lib/api';
import type {
  CommunityInsightResponse,
  MonthlyTrendPoint,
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
  StatTile,
  StatusBadge,
} from '../../components/ui';
import { GenerationVsConsumptionChart } from '../../components/charts/EnergyCharts';

export function MemberOverview() {
  const [personal, setPersonal] = useState<PersonalInsightResponse | null>(null);
  const [community, setCommunity] = useState<CommunityInsightResponse | null>(null);
  const [monthly, setMonthly] = useState<MonthlyTrendPoint[]>([]);
  const [recentReadings, setRecentReadings] = useState<ReadingResponse[]>([]);
  const [alerts, setAlerts] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, c, m, r, n] = await Promise.all([
        api.getPersonalInsights(),
        api.getCommunityInsights(),
        api.getMonthlyTrends(),
        api.getMyReadings(0, 5),
        api.getNotifications(0, 4),
      ]);
      setPersonal(p);
      setCommunity(c);
      setMonthly(m);
      setRecentReadings(r.content);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828]">Energy Dashboard</h1>
          <p className="text-sm text-[#64748B]">
            Your approved meter records alongside {community.communityName} community metrics.
          </p>
        </div>
        <Link to="/app/readings">
          <Button variant="lime">
            Submit Energy Reading
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="My Approved Generation"
          value={personal.totalApprovedGenerationKwh.toLocaleString()}
          unit="kWh"
          accent="green"
          hint={`${personal.myInstallationsCount} registered installation(s)`}
          icon={<Sun className="w-4 h-4 text-[#16A34A]" />}
        />
        <StatTile
          label="My Approved Consumption"
          value={personal.totalApprovedConsumptionKwh.toLocaleString()}
          unit="kWh"
          accent="blue"
          hint="Verified grid imports"
          icon={<Zap className="w-4 h-4 text-[#0754C8]" />}
        />
        <StatTile
          label="Est. Net Energy Balance"
          value={
            personal.estimatedNetEnergyBalanceKwh >= 0
              ? `+${personal.estimatedNetEnergyBalanceKwh.toLocaleString()}`
              : personal.estimatedNetEnergyBalanceKwh.toLocaleString()
          }
          unit="kWh"
          accent="green"
          hint={`${personal.approvedReadingsCount} approved · ${personal.pendingReadingsCount} pending`}
          icon={<BatteryCharging className="w-4 h-4 text-[#16A34A]" />}
        />
        <StatTile
          label="Community Completeness"
          value={`${community.readingCompletenessPercent.toFixed(1)}%`}
          accent="navy"
          hint={`${community.registeredInstallationsCount} approved community arrays`}
          icon={<CheckCircle2 className="w-4 h-4 text-[#082C65]" />}
        />
      </div>

      {personal.balanceDisclaimer && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-[#38BDF8]/35 bg-[#EAF3FF]/60 text-xs text-[#082C65]">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#0754C8]" />
          <span>{personal.balanceDisclaimer}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Monthly Generation (Green) vs Consumption (Blue)</CardTitle>
            <Link to="/app/insights" className="text-xs font-semibold text-[#0754C8] hover:underline">
              Full Analytics →
            </Link>
          </CardHeader>
          <CardBody>
            <GenerationVsConsumptionChart data={monthly} />
          </CardBody>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Data-Quality &amp; Activity</CardTitle>
            <Bell className="w-4 h-4 text-[#64748B]" />
          </CardHeader>
          <CardBody className="space-y-2.5">
            {alerts.length === 0 ? (
              <p className="text-xs text-[#64748B]">No recent notifications.</p>
            ) : (
              alerts.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs space-y-1"
                >
                  <span className="font-mono-num text-[10px] font-semibold text-[#0754C8]">
                    {n.notificationType}
                  </span>
                  <p className="text-[#101828] leading-snug">{n.message}</p>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Submissions</CardTitle>
          <Link to="/app/readings" className="text-xs font-semibold text-[#0754C8] hover:underline">
            View all →
          </Link>
        </CardHeader>
        <CardBody className="space-y-2.5">
          {recentReadings.length === 0 ? (
            <p className="text-xs text-[#64748B]">No readings submitted yet.</p>
          ) : (
            recentReadings.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#101828]">
                    {r.readingType} · {r.meterIdentifier}
                  </p>
                  <p className="text-xs font-mono-num text-[#64748B]">
                    {r.periodStart} → {r.periodEnd}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono-num text-sm font-bold ${
                      r.readingType === 'PRODUCTION' ? 'text-[#16A34A]' : 'text-[#0754C8]'
                    }`}
                  >
                    {r.effectiveKwh.toLocaleString()} kWh
                  </span>
                  <StatusBadge status={r.status} />
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </div>
  );
}
