import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Info,
  Leaf,
  Phone,
  Plus,
  Search,
  Sparkles,
  Sun,
  Users,
  Zap,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type {
  CommunityInsightResponse,
  CommunityPostResponse,
  InstallationSummaryPoint,
  PostCategory,
  PostStatus,
} from '../../types/api';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  inputClass,
  labelClass,
  Modal,
  Pagination,
  SkeletonRows,
  StatusBadge,
  textareaClass,
} from '../../components/ui';

const CATEGORIES: Array<'ALL' | PostCategory> = [
  'ALL',
  'SOLAR_INTEREST',
  'GROUP_PURCHASE',
  'AWARENESS',
  'ENERGY_SAVING',
  'SUSTAINABILITY',
];

const CATEGORY_DETAIL_CONFIG: Record<
  Exclude<PostCategory, 'GROUP_PURCHASE'>,
  { label: string; placeholder: string; presets: string[] }
> = {
  SOLAR_INTEREST: {
    label: 'Target System & Mounting Type',
    placeholder: 'e.g. 5 kW · Individual Rooftop',
    presets: ['3 kW · Rooftop Solar', '5 kW · Rooftop Solar', 'Shared Block Array'],
  },
  AWARENESS: {
    label: 'Session Format & Topic',
    placeholder: 'e.g. In-Person Workshop · Inverter & Panel Care',
    presets: ['In-Person Workshop', 'Online Q&A Session', 'Community Guide'],
  },
  ENERGY_SAVING: {
    label: 'Saving Strategy & Target',
    placeholder: 'e.g. Peak Load Shifting · ~15% monthly reduction',
    presets: ['Peak Load Shifting', 'EV & Geyser Scheduling', 'Common Area LED/HVAC'],
  },
  SUSTAINABILITY: {
    label: 'Initiative Scope & Focus',
    placeholder: 'e.g. Community-wide Drive · Solar Common Lighting',
    presets: ['Community-wide Drive', 'Block-level Program', 'Green Common Areas'],
  },
};

export function CommunityBoardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isManager = user?.role === 'COMMUNITY_MANAGER';

  const [posts, setPosts] = useState<CommunityPostResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [statusFilter, setStatusFilter] = useState<PostStatus | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | PostCategory>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [insight, setInsight] = useState<CommunityInsightResponse | null>(null);
  const [installations, setInstallations] = useState<InstallationSummaryPoint[]>([]);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PostCategory>('SOLAR_INTEREST');
  const [purchaseType, setPurchaseType] = useState<'GROUP_INSTALLATION' | 'VIRTUAL_METER_INSTALLATION'>(
    'GROUP_INSTALLATION'
  );
  const [memberLedNegotiation, setMemberLedNegotiation] = useState(false);
  const [initiativeDetail, setInitiativeDetail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, insightRes, instRes] = await Promise.all([
        api.getCommunityPosts(statusFilter || undefined, page, 20),
        api.getCommunityInsights().catch(() => null),
        api.getInstallationInsights().catch(() => []),
      ]);
      setPosts(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
      setInsight(insightRes);
      setInstallations(instRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load community posts');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      const matchesCat = categoryFilter === 'ALL' || p.category === categoryFilter;
      const matchesQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        (p.initiativeDetail && p.initiativeDetail.toLowerCase().includes(q));
      return matchesCat && matchesQ;
    });
  }, [posts, categoryFilter, search]);

  const totalInstalledKw = useMemo(
    () => installations.reduce((acc, item) => acc + Number(item.capacityKw || 0), 0),
    [installations]
  );

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (category === 'GROUP_PURCHASE' && !memberLedNegotiation) {
      setFormError(
        'Please confirm that negotiations and vendor coordination will be handled directly by the participating members.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.createCommunityPost({
        title: title.trim(),
        description: description.trim(),
        category,
        purchaseType: category === 'GROUP_PURCHASE' ? purchaseType : undefined,
        memberLedNegotiation: category === 'GROUP_PURCHASE' ? memberLedNegotiation : undefined,
        initiativeDetail:
          category !== 'GROUP_PURCHASE' && initiativeDetail.trim()
            ? initiativeDetail.trim()
            : undefined,
        contactPhone: contactPhone.trim() || undefined,
      });
      setOpen(false);
      setTitle('');
      setDescription('');
      setInitiativeDetail('');
      setContactPhone('');
      setMemberLedNegotiation(false);
      showToast(
        isManager ? 'Announcement published to Opportunity Board' : 'Post submitted for Coordinator review',
        'success'
      );
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleModerate = async (id: number, status: PostStatus) => {
    await api.moderateCommunityPost(id, status);
    showToast(`Post marked ${status}`, 'info');
    await load();
  };

  const openModalForCategory = (presetCat?: PostCategory) => {
    if (presetCat) setCategory(presetCat);
    setContactPhone((prev) => prev || user?.phone || '');
    setFormError(null);
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828]">Community Opportunity Board</h1>
          <p className="text-sm text-[#64748B]">
            {isManager
              ? 'Publish community announcements and moderate member initiatives.'
              : 'Discover shared solar interest, group purchases, and energy-saving initiatives.'}
          </p>
        </div>
        <Button
          variant="lime"
          onClick={() => openModalForCategory(categoryFilter === 'ALL' ? 'SOLAR_INTEREST' : categoryFilter)}
        >
          <Plus className="w-4 h-4" />
          New Post
        </Button>
      </div>

      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EAF3FF]/70 border border-[#38BDF8]/35 text-xs text-[#082C65]">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#0754C8]" />
        <span>
          Community collaboration board for shared installations and sustainability programmes.
          SunShare does not conduct electricity trading or financial settlement.
        </span>
      </div>

      {/* Category & Search Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#0754C8] text-white border-[#0754C8]'
                  : 'bg-white text-[#64748B] border-[#E2E8F0] hover:bg-[#EAF3FF]'
              }`}
            >
              {cat.replaceAll('_', ' ')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search posts"
              placeholder="Search initiatives..."
              className={`${inputClass} pl-9 h-9 text-xs`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isManager && (
            <select
              aria-label="Filter posts by status"
              className={`${inputClass} w-36 h-9 text-xs`}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as PostStatus | '');
                setPage(0);
              }}
            >
              <option value="">All statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          )}
        </div>
      </div>

      {/* Category-Specific Data & Encouragement Panel */}
      {categoryFilter === 'SOLAR_INTEREST' && insight && (
        <div className="rounded-2xl border border-[#BFDBFE] bg-gradient-to-r from-[#EFF6FF] via-white to-[#F0FDF4] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#0754C8] text-white flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#101828]">
                  Why Join Solar in Your Community?
                </h2>
                <p className="text-xs text-[#475467]">
                  {insight.activeProsumersCount} residents are already generating clean solar power
                  across {installations.length} approved installation(s).
                </p>
              </div>
            </div>
            {!isManager && (
              <Link
                to="/app/installations"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0754C8] text-white text-xs font-semibold hover:bg-[#082C65] transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                Register Solar Installation
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Active Prosumers
              </p>
              <p className="mt-1 text-xl font-bold font-mono-num text-[#082C65]">
                {insight.activeProsumersCount}{' '}
                <span className="text-xs font-normal text-[#64748B]">
                  / {insight.activeProsumersCount + insight.consumersCount} members
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Installed Capacity
              </p>
              <p className="mt-1 text-xl font-bold font-mono-num text-[#16A34A]">
                {totalInstalledKw.toLocaleString(undefined, { maximumFractionDigits: 1 })} kW
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Community Generation
              </p>
              <p className="mt-1 text-xl font-bold font-mono-num text-[#0754C8]">
                {insight.totalApprovedGenerationKwh.toLocaleString()} kWh
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Self-Consumed Clean Power
              </p>
              <p className="mt-1 text-xl font-bold font-mono-num text-[#101828]">
                {insight.estimatedSelfConsumptionKwh.toLocaleString()} kWh
              </p>
            </div>
          </div>
        </div>
      )}

      {categoryFilter === 'GROUP_PURCHASE' && (
        <div className="rounded-2xl border border-[#CBD5E1] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#EAF3FF] text-[#0754C8] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#101828]">
                Group Installation &amp; Virtual Meter Coordination
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Compare <strong>Group Installation</strong> (shared physical/rooftop bulk purchase)
                and <strong>Virtual Meter Installation</strong> (shared net-metering allocation).
                All vendor quotes and negotiations are handled directly by the participating members.
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => openModalForCategory('GROUP_PURCHASE')}>
            Start Group Request
          </Button>
        </div>
      )}

      {categoryFilter === 'ENERGY_SAVING' && insight && (
        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/70 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#101828]">
                Community Energy Saving Benchmark
              </h2>
              <p className="text-xs text-[#475467] mt-0.5">
                Total approved community consumption is{' '}
                <strong className="font-mono-num">
                  {insight.totalApprovedConsumptionKwh.toLocaleString()} kWh
                </strong>
                . Shifting EV charging, water heaters, and laundry to midday solar hours helps lower
                grid draw.
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => openModalForCategory('ENERGY_SAVING')}>
            Share Saving Tip
          </Button>
        </div>
      )}

      {categoryFilter === 'AWARENESS' && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#0754C8] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#101828]">
                Workshops, Maintenance &amp; Solar Literacy
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Organize panel cleaning demos, inverter health checkups, or net-metering Q&amp;A
                sessions for residents exploring solar.
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => openModalForCategory('AWARENESS')}>
            Propose Session
          </Button>
        </div>
      )}

      {categoryFilter === 'SUSTAINABILITY' && insight && (
        <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#101828]">
                Community Sustainability Drives
              </h2>
              <p className="text-xs text-[#475467] mt-0.5">
                Your community has recorded{' '}
                <strong className="font-mono-num">
                  {insight.totalApprovedGenerationKwh.toLocaleString()} kWh
                </strong>{' '}
                of clean solar generation with{' '}
                <strong className="font-mono-num">
                  {insight.readingCompletenessPercent.toFixed(0)}%
                </strong>{' '}
                reporting completeness.
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => openModalForCategory('SUSTAINABILITY')}>
            Launch Drive
          </Button>
        </div>
      )}

      {loading ? (
        <SkeletonRows rows={4} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          title="No matching initiatives"
          description="Adjust your filters or publish a new community initiative."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPosts.map((post) => (
              <Card key={post.id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-num text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-[#EAF3FF] text-[#0754C8]">
                        {post.category.replaceAll('_', ' ')}
                      </span>
                      {post.purchaseType && (
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-[#F1F5F9] text-[#334155]">
                          {post.purchaseType === 'VIRTUAL_METER_INSTALLATION'
                            ? 'Virtual Meter Installation'
                            : 'Group Installation'}
                        </span>
                      )}
                      {post.memberLedNegotiation && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-[#ECFDF5] text-[#065F46]">
                          <CheckCircle2 className="w-3 h-3" />
                          Member-led Negotiation
                        </span>
                      )}
                      {post.initiativeDetail && (
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#475467]">
                          {post.initiativeDetail}
                        </span>
                      )}
                    </div>
                    <StatusBadge status={post.status} />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#101828]">{post.title}</h3>
                  <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{post.description}</p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                    <span>
                      By <strong className="text-[#101828]">{post.authorName}</strong> ·{' '}
                      {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                    {post.contactPhone && (
                      <a
                        href={`tel:${post.contactPhone}`}
                        className="inline-flex items-center gap-1 font-mono-num font-semibold text-[#0754C8] hover:underline"
                      >
                        <Phone className="w-3 h-3" />
                        {post.contactPhone}
                      </a>
                    )}
                  </div>
                  {isManager && (
                    <div className="flex items-center gap-1.5">
                      {post.status !== 'APPROVED' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleModerate(post.id, 'APPROVED')}
                        >
                          Approve
                        </Button>
                      )}
                      {post.status !== 'REJECTED' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleModerate(post.id, 'REJECTED')}
                        >
                          Reject
                        </Button>
                      )}
                      {post.status !== 'ARCHIVED' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleModerate(post.id, 'ARCHIVED')}
                        >
                          Archive
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal open={open} title="Publish Opportunity Post" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-medium text-[#991B1B]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="post-cat" className={labelClass}>Category</label>
            <select
              id="post-cat"
              className={inputClass}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as PostCategory);
                setInitiativeDetail('');
                setFormError(null);
              }}
            >
              <option value="SOLAR_INTEREST">SOLAR_INTEREST</option>
              <option value="GROUP_PURCHASE">GROUP_PURCHASE</option>
              <option value="AWARENESS">AWARENESS</option>
              <option value="ENERGY_SAVING">ENERGY_SAVING</option>
              <option value="SUSTAINABILITY">SUSTAINABILITY</option>
            </select>
          </div>

          {category === 'GROUP_PURCHASE' ? (
            <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div>
                <label htmlFor="post-purchase-type" className={labelClass}>
                  Installation / Purchase Type *
                </label>
                <select
                  id="post-purchase-type"
                  className={inputClass}
                  value={purchaseType}
                  onChange={(e) =>
                    setPurchaseType(
                      e.target.value as 'GROUP_INSTALLATION' | 'VIRTUAL_METER_INSTALLATION'
                    )
                  }
                >
                  <option value="GROUP_INSTALLATION">Group Installation (Shared/Bulk Rooftop)</option>
                  <option value="VIRTUAL_METER_INSTALLATION">
                    Virtual Meter Installation (Shared Net-Metering)
                  </option>
                </select>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={memberLedNegotiation}
                  onChange={(e) => setMemberLedNegotiation(e.target.checked)}
                  className="mt-0.5 rounded border-[#CBD5E1] text-[#0754C8] focus:ring-[#0754C8]"
                />
                <span>
                  I confirm that vendor pricing, quotes, and negotiations will be handled directly by
                  the participating members who want this group installation.
                </span>
              </label>
            </div>
          ) : (
            <div>
              <label htmlFor="post-detail" className={labelClass}>
                {CATEGORY_DETAIL_CONFIG[category].label}
              </label>
              <input
                id="post-detail"
                className={inputClass}
                value={initiativeDetail}
                onChange={(e) => setInitiativeDetail(e.target.value)}
                placeholder={CATEGORY_DETAIL_CONFIG[category].placeholder}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {CATEGORY_DETAIL_CONFIG[category].presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setInitiativeDetail(preset)}
                    className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] hover:bg-[#EAF3FF] text-[11px] font-medium text-[#475467] hover:text-[#0754C8] cursor-pointer transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="post-title" className={labelClass}>Title *</label>
            <input
              id="post-title"
              required
              className={inputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="post-desc" className={labelClass}>Description *</label>
            <textarea
              id="post-desc"
              required
              rows={4}
              className={textareaClass}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="post-phone" className={labelClass}>
              Contact Mobile Number (for direct member communication)
            </label>
            <input
              id="post-phone"
              type="tel"
              className={inputClass}
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210 (optional)"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="lime" disabled={submitting}>
              {submitting ? 'Submitting...' : isManager ? 'Publish Post' : 'Submit for Review'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
