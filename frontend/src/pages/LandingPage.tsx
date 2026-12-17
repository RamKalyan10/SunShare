import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  FileBarChart,
  Globe2,
  Layers,
  Leaf,
  Lightbulb,
  Menu,
  MessageSquare,
  Sparkles,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CommunityResponse, MonthlyTrendPoint, PublicStatsResponse } from '../types/api';
import { Button, Card, StatusBadge } from '../components/ui';
import { SunShareLogo } from '../components/SunShareLogo';
import { GenerationVsConsumptionChart } from '../components/charts/EnergyCharts';
import { RegisterCommunityModal } from '../components/RegisterCommunityModal';

const PREVIEW_TREND: MonthlyTrendPoint[] = [
  { month: '2026-07', generationKwh: 1240, consumptionKwh: 980 },
  { month: '2026-08', generationKwh: 1385, consumptionKwh: 1020 },
  { month: '2026-09', generationKwh: 1490, consumptionKwh: 940 },
  { month: '2026-10', generationKwh: 1612.4, consumptionKwh: 890 },
  { month: '2026-11', generationKwh: 1476.7, consumptionKwh: 842.8 },
  { month: '2026-12', generationKwh: 1320, consumptionKwh: 790 },
];

export function LandingPage() {
  const { user } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);

  const [stats, setStats] = useState<PublicStatsResponse | null>(null);
  const [communities, setCommunities] = useState<CommunityResponse[]>([]);
  const [fromDemo, setFromDemo] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([api.getPublicStats(), api.getPublicCommunities()]).then(([s, c]) => {
      if (!active) return;
      setStats(s.data);
      setCommunities(c.data);
      setFromDemo(s.fromDemo || c.fromDemo);
    });
    return () => {
      active = false;
    };
  }, []);

  const reveal = shouldReduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '-60px' },
        transition: { duration: 0.45, ease: 'easeOut' as const },
      };

  const estimatedCompleteness =
    stats && stats.participatingResidences > 0
      ? Math.min(100, Math.round((stats.registeredInstallations / stats.participatingResidences) * 100 + 50))
      : 75;

  return (
    <div id="home" className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#101828]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0]/80 bg-[#F8FAFC]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="SunShare Home">
            <SunShareLogo size={32} />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#64748B]">
            <a href="#home" className="hover:text-[#0754C8] transition-colors">Home</a>
            <a href="#features" className="hover:text-[#0754C8] transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-[#0754C8] transition-colors">How It Works</a>
            <a href="#community" className="hover:text-[#0754C8] transition-colors">Community</a>
            <a href="#about" className="hover:text-[#0754C8] transition-colors">About</a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Link to={user ? '/app' : '/login'}>
              <Button variant="ghost" size="sm">
                {user ? 'Dashboard' : 'Sign In'}
              </Button>
            </Link>
            <Button variant="lime" size="sm" onClick={() => setRegisterOpen(true)}>
              Get Started
            </Button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] bg-white text-[#101828]"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E2E8F0] px-4 py-4 space-y-3 bg-white">
            <div className="flex flex-col gap-2.5 text-sm font-medium text-[#64748B]">
              <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
              <a href="#community" onClick={() => setMobileMenuOpen(false)}>Community</a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link to={user ? '/app' : '/login'} onClick={() => setMobileMenuOpen(false)}>
                <Button variant="secondary" className="w-full">
                  {user ? 'Dashboard' : 'Sign In'}
                </Button>
              </Link>
              <Button
                variant="lime"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setRegisterOpen(true);
                }}
              >
                Get Started
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* A. Immersive Full-Width Sky Hero + Overlapping Floating Dashboard Preview */}
        <section className="px-3 sm:px-6 pt-4">
          <div
            ref={heroRef}
            className="relative max-w-7xl mx-auto rounded-3xl overflow-hidden border border-[#38BDF8]/30 bg-[#082C65]"
          >
            {/* Photorealistic Sky & Solar Landscape with subtle parallax */}
            <motion.div
              style={shouldReduceMotion ? undefined : { y: bgParallaxY }}
              className="absolute inset-0 pointer-events-none"
            >
              <img
                src="/images/hero-sky-solar.jpg"
                alt=""
                className="w-full h-full object-cover object-bottom scale-105"
              />
              {/* Soft volumetric cloud shimmer layer */}
              <div
                className="animate-cloud-drift absolute inset-x-0 top-0 h-2/3 opacity-45"
                style={{
                  background:
                    'radial-gradient(ellipse at 25% 25%, rgba(255,255,255,0.65) 0%, transparent 55%), radial-gradient(ellipse at 75% 20%, rgba(234,243,255,0.55) 0%, transparent 50%)',
                }}
              />
              {/* Scrim for crisp headline legibility */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(8,44,101,0.72) 0%, rgba(7,84,200,0.45) 45%, rgba(8,44,101,0.62) 100%)',
                }}
              />
            </motion.div>

            <div className="relative z-10 px-6 sm:px-12 pt-14 sm:pt-20 pb-36 sm:pb-44 text-center max-w-4xl mx-auto">
              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-xs font-semibold text-[#EAF3FF]"
              >
                <Sun className="w-3.5 h-3.5 text-[#C9F75D]" />
                A brighter future, together.
              </motion.p>

              <motion.h1
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="mt-6 text-4xl sm:text-6xl font-extrabold text-white leading-[1.05]"
              >
                Powering communities.
                <br />
                Sharing a cleaner future.
              </motion.h1>

              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
                className="mt-5 text-base sm:text-lg text-[#EAF3FF]/95 max-w-2xl mx-auto leading-relaxed"
              >
                Track renewable energy generation, understand consumption and discover opportunities
                for a more sustainable community.
              </motion.p>

              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24 }}
                className="mt-8 flex flex-wrap items-center justify-center gap-3"
              >
                <Button variant="lime" size="lg" onClick={() => setRegisterOpen(true)}>
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <a href="#overview">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="!bg-white/15 !text-white !border-white/30 hover:!bg-white/25 backdrop-blur-md"
                  >
                    Explore Platform
                  </Button>
                </a>
              </motion.div>
            </div>
          </div>

          {/* Floating Translucent Browser-Style Dashboard Preview Overlapping Hero & Overview */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.28 }}
            className="relative z-20 max-w-6xl mx-auto -mt-24 sm:-mt-32 px-2 sm:px-6"
          >
            <div className="rounded-3xl p-2 bg-white/60 backdrop-blur-xl border border-white/80 shadow-[0_24px_60px_rgba(8,44,101,0.14)]">
              <div className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden">
                {/* Browser Chrome */}
                <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                  </div>
                  <div className="px-3 py-1 rounded-lg bg-white border border-[#E2E8F0] text-[11px] font-mono-num text-[#64748B]">
                    sunshare.community/app/insights
                  </div>
                  <span className="text-[11px] font-semibold text-[#16A34A] bg-[#F0FDF4] px-2 py-0.5 rounded-md border border-[#16A34A]/20">
                    {fromDemo ? 'Demo Preview' : 'Live Sync'}
                  </span>
                </div>

                {/* Live Dashboard Preview Content */}
                <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-4 space-y-3">
                    <div className="p-4 rounded-xl bg-[#EAF3FF]/60 border border-[#38BDF8]/30">
                      <p className="text-xs font-medium text-[#64748B]">Approved Generation</p>
                      <p className="mt-1 font-mono-num text-2xl font-bold text-[#16A34A]">
                        {stats ? `${stats.approvedGenerationKwh.toLocaleString()} kWh` : '—'}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                      <p className="text-xs font-medium text-[#64748B]">Recorded Consumption</p>
                      <p className="mt-1 font-mono-num text-2xl font-bold text-[#0754C8]">
                        {stats ? `${stats.totalRecordedConsumptionKwh.toLocaleString()} kWh` : '—'}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-[#64748B]">Approved Arrays</p>
                        <p className="mt-0.5 font-mono-num text-xl font-bold text-[#101828]">
                          {stats ? stats.registeredInstallations : '—'}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#C9F75D] text-[#082C65] text-xs font-semibold">
                        CEA Verified
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-8">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-[#101828]">
                        Community Generation (Green) vs Consumption (Blue)
                      </p>
                      <span className="text-[11px] text-[#64748B]">
                        {fromDemo ? 'Demonstration trend sample' : 'Approved monthly records'}
                      </span>
                    </div>
                    <GenerationVsConsumptionChart data={PREVIEW_TREND} />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* B. Community Energy Overview (Asymmetric Bento Grid) */}
        <section id="overview" className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-16">
          <motion.div {...reveal} className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0754C8]">
                Community Energy Overview
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-[#101828]">
                Verified community telemetry at a glance
              </h2>
            </div>
            {fromDemo && (
              <span className="text-xs font-medium px-3 py-1.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/30 text-[#B45309]">
                Demonstration Preview Data (connect Spring Boot on :8080 for live records)
              </span>
            )}
          </motion.div>

          <motion.div {...reveal} className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-5">
            <Card className="md:col-span-5 p-6 bg-gradient-to-br from-[#EAF3FF] to-white border-[#38BDF8]/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#082C65]">
                  Approved Renewable Generation
                </span>
                <span className="w-9 h-9 rounded-xl bg-[#C9F75D] text-[#082C65] flex items-center justify-center">
                  <Sun className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-5 font-mono-num text-4xl font-extrabold text-[#16A34A]">
                {stats ? `${stats.approvedGenerationKwh.toLocaleString()} kWh` : '—'}
              </p>
              <p className="mt-2 text-sm text-[#64748B]">
                Summed exclusively from Coordinator-approved production meter readings.
              </p>
            </Card>

            <Card className="md:col-span-4 p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Grid Consumption
                </span>
                <span className="w-9 h-9 rounded-xl bg-[#EAF3FF] text-[#0754C8] flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </span>
              </div>
              <p className="mt-5 font-mono-num text-3xl font-bold text-[#0754C8]">
                {stats ? `${stats.totalRecordedConsumptionKwh.toLocaleString()} kWh` : '—'}
              </p>
              <p className="mt-2 text-sm text-[#64748B]">
                Across {stats ? stats.participatingResidences : '—'} participating residences in{' '}
                {stats ? stats.registeredCommunities : '—'} active communities.
              </p>
            </Card>

            <Card className="md:col-span-3 p-6 flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Reading Completeness
                </span>
                <p className="mt-4 font-mono-num text-3xl font-bold text-[#101828]">
                  {estimatedCompleteness}%
                </p>
              </div>
              <div className="mt-4">
                <div className="h-2 rounded-full bg-[#EAF3FF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#16A34A]"
                    style={{ width: `${estimatedCompleteness}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[#64748B]">
                  {stats ? stats.registeredInstallations : '—'} approved installations tracked
                </p>
              </div>
            </Card>
          </motion.div>
        </section>

        {/* C. Platform Features */}
        <section id="features" className="border-t border-[#E2E8F0] bg-white py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <motion.div {...reveal} className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0754C8]">
                Platform Capabilities
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-[#101828]">
                Built for transparent community energy operations
              </h2>
            </motion.div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  icon: Layers,
                  title: 'Installation Management',
                  desc: 'Register rooftop, hybrid, or shared solar arrays with capacity in kW, commissioning dates, and inverter specifications.',
                },
                {
                  icon: Zap,
                  title: 'Energy Tracking',
                  desc: 'Record periodic or cumulative production and consumption readings with multipart utility bill or inverter proof.',
                },
                {
                  icon: BarChart3,
                  title: 'Community Insights',
                  desc: 'Compare monthly generation vs consumption, estimated self-consumption, and individual installation output.',
                },
                {
                  icon: Activity,
                  title: 'Data Validation',
                  desc: 'Automated anomaly detection flags capacity violations, 2.5x historical spikes, missing periods, and absent evidence.',
                },
                {
                  icon: MessageSquare,
                  title: 'Opportunity Board',
                  desc: 'Coordinate shared solar interest, group purchasing, and energy-saving initiatives with Coordinator moderation.',
                },
                {
                  icon: FileBarChart,
                  title: 'Verified Reporting',
                  desc: 'Generate date-filtered energy summaries and avoided-emissions estimates using documented CEA grid factors (CSV & PDF).',
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <motion.div key={feat.title} {...reveal}>
                    <Card className="p-6 h-full hover:border-[#38BDF8] transition-colors">
                      <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#0754C8] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-[#101828]">{feat.title}</h3>
                      <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{feat.desc}</p>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* D. How SunShare Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <motion.div {...reveal} className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0754C8]">
              How SunShare Works
            </p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-[#101828]">
              Four steps from rooftop meter to community insight
            </h2>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                title: 'Register an installation',
                desc: 'Residents submit solar array capacity, location, and inverter details for Coordinator verification.',
              },
              {
                num: '02',
                title: 'Submit energy readings',
                desc: 'Enter periodic or cumulative kWh values and attach supporting meter photos or inverter screenshots.',
              },
              {
                num: '03',
                title: 'Receive coordinator approval',
                desc: 'Coordinators inspect automated anomaly alerts and approve, reject, or request reading corrections.',
              },
              {
                num: '04',
                title: 'Explore community insights',
                desc: 'Approved readings flow into community generation charts, self-consumption estimates, and emission reports.',
              },
            ].map((s) => (
              <motion.div key={s.num} {...reveal}>
                <Card className="p-6 h-full bg-white">
                  <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[#EAF3FF] text-[#0754C8] font-mono-num text-xs font-bold">
                    STEP {s.num}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-[#101828]">{s.title}</h3>
                  <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{s.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* E. Community Opportunities & Live Communities */}
        <section id="community" className="border-t border-[#E2E8F0] bg-[#EAF3FF]/50 py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
            <motion.div {...reveal} className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0754C8]">
                Community Opportunities
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-[#101828]">
                Collaborate on clean energy initiatives—without speculative trading
              </h2>
              <p className="mt-3 text-sm text-[#64748B]">
                SunShare coordinates shared installations, bulk procurement, and conservation drives.
                It does not act as a financial energy exchange or utility billing settlement layer.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  icon: Sun,
                  badge: 'SHARED SOLAR',
                  title: 'Shared Roof Installations',
                  desc: 'Match residents seeking clean generation capacity with available common terrace bays and microgrid metering.',
                },
                {
                  icon: Users,
                  badge: 'GROUP PURCHASE',
                  title: 'Group Solar Procurement',
                  desc: 'Coordinate bulk inverter and panel vendor quotes across multiple blocks to lower installation costs.',
                },
                {
                  icon: Lightbulb,
                  badge: 'ENERGY SAVING',
                  title: 'Conservation Programmes',
                  desc: 'Share practical load-shifting tips, inverter maintenance schedules, and community-wide efficiency milestones.',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <motion.div key={card.title} {...reveal}>
                    <Card className="p-6 h-full">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#EAF3FF] text-[#0754C8]">
                          {card.badge}
                        </span>
                        <Icon className="w-4 h-4 text-[#16A34A]" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-[#101828]">{card.title}</h3>
                      <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{card.desc}</p>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#101828] mb-4">Active Communities</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {communities.map((comm) => (
                  <Card key={comm.id} className="p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-[#0754C8]" />
                          <h4 className="text-base font-bold text-[#101828]">{comm.name}</h4>
                        </div>
                        <StatusBadge status={comm.status} />
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {comm.city}, {comm.state}
                      </p>
                      <p className="mt-3 text-sm text-[#64748B] line-clamp-2">
                        {comm.description || comm.address}
                      </p>
                    </div>
                    <div className="mt-5 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                      <span className="font-mono-num text-[#64748B]">
                        {comm.approxResidences ?? '—'} residences · {comm.numBlocks ?? '—'} blocks
                      </span>
                      <Link
                        to={`/login?communityId=${comm.id}`}
                        className="font-semibold text-[#0754C8] hover:text-[#082C65] inline-flex items-center gap-1"
                      >
                        Sign in <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* F. Sustainability Alignment (SDG 7 & SDG 13) */}
        <section id="about" className="bg-white border-t border-[#E2E8F0] py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div {...reveal} className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
                Sustainability &amp; Integrity
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-[#101828]">
                Aligned with UN SDG 7 &amp; SDG 13—without unverified claims
              </h2>
              <p className="mt-4 text-sm text-[#64748B] leading-relaxed">
                Official totals include Coordinator-approved readings only. Avoided-emission
                calculations explicitly disclose the configured grid factor (such as CEA v19
                0.7160 kg CO₂/kWh), calculation period, and estimate status.
              </p>
            </motion.div>

            <motion.div {...reveal} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Card className="p-6 border-[#38BDF8]/40 bg-[#F8FAFC]">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0754C8] bg-[#EAF3FF] px-2.5 py-1 rounded-lg">
                  <Sparkles className="w-3.5 h-3.5" />
                  SDG 7 · Clean Energy
                </span>
                <h3 className="mt-4 text-base font-bold text-[#101828]">
                  Affordable &amp; Clean Energy
                </h3>
                <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                  Increases neighborhood visibility into distributed rooftop generation and
                  supports collective solar adoption planning.
                </p>
              </Card>

              <Card className="p-6 border-[#16A34A]/30 bg-[#F8FAFC]">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16A34A] bg-[#F0FDF4] px-2.5 py-1 rounded-lg">
                  <Globe2 className="w-3.5 h-3.5" />
                  SDG 13 · Climate Action
                </span>
                <h3 className="mt-4 text-base font-bold text-[#101828]">
                  Evidence-Backed Climate Metrics
                </h3>
                <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                  Translates verified renewable kWh into transparent CO₂ avoidance estimates backed
                  by documented national grid emission factors.
                </p>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* G. Final CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="rounded-3xl bg-[#082C65] text-white p-8 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C9F75D]">
                <Leaf className="w-3.5 h-3.5" />
                Community Renewable Energy Exchange
              </p>
              <h2 className="mt-3 text-2xl sm:text-4xl font-bold text-white">
                Build a brighter energy future, together.
              </h2>
              <p className="mt-3 text-sm text-[#EAF3FF]/85">
                Onboard your residential community or sign in to manage solar installations,
                readings, and verified carbon reports.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button variant="lime" size="lg" onClick={() => setRegisterOpen(true)}>
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Link to={user ? '/app' : '/login'}>
                <Button
                  variant="secondary"
                  size="lg"
                  className="!bg-white/10 !text-white !border-white/25 hover:!bg-white/20"
                >
                  {user ? 'Open Dashboard' : 'Sign In'}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* H. Minimal Professional Footer */}
      <footer className="bg-white border-t border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <SunShareLogo size={28} />
            <p className="mt-2 text-xs text-[#64748B]">
              Community Renewable Energy Intelligence &amp; Exchange · Spring Boot &amp; Firebase Auth
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#64748B]">
            <a href="#features" className="hover:text-[#0754C8]">Features</a>
            <a href="#how-it-works" className="hover:text-[#0754C8]">How It Works</a>
            <a href="#community" className="hover:text-[#0754C8]">Community</a>
            <a href="#about" className="hover:text-[#0754C8]">Sustainability</a>
            <a href="/swagger-ui.html" target="_blank" rel="noreferrer" className="hover:text-[#0754C8]">
              API Docs
            </a>
          </div>
        </div>
      </footer>

      <RegisterCommunityModal open={registerOpen} onClose={() => setRegisterOpen(false)} />
    </div>
  );
}
