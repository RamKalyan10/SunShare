import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, CheckCircle2, UserPlus } from 'lucide-react';
import { api } from '../../lib/api';
import type {
  CommunityResponse,
  CommunityStatus,
  CreateManagerRequest,
  MemberResponse,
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
} from '../../components/ui';

export function PlatformAdminPage() {
  const [statusFilter, setStatusFilter] = useState<CommunityStatus | ''>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [communities, setCommunities] = useState<CommunityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mgrTarget, setMgrTarget] = useState<CommunityResponse | null>(null);
  const [mgrForm, setMgrForm] = useState<CreateManagerRequest>({
    name: '',
    username: 'manager',
    email: '',
    phone: '',
    temporaryPassword: '',
  });
  const [provisionedMgr, setProvisionedMgr] = useState<MemberResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPlatformCommunities(statusFilter || undefined, page, 20);
      setCommunities(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load communities');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (id: number) => {
    await api.approveCommunity(id);
    await load();
  };

  const handleStatus = async (id: number, status: CommunityStatus) => {
    await api.updateCommunityStatus(id, status);
    await load();
  };

  const handleCreateManager = async (e: FormEvent) => {
    e.preventDefault();
    if (!mgrTarget) return;
    setSubmitting(true);
    try {
      const created = await api.createCommunityManager(mgrTarget.id, {
        name: mgrForm.name.trim(),
        username: mgrForm.username.trim(),
        email: mgrForm.email?.trim() || undefined,
        phone: mgrForm.phone?.trim() || undefined,
        temporaryPassword: mgrForm.temporaryPassword?.trim() || undefined,
      });
      setProvisionedMgr(created);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Platform Communities Control</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Verify pending community registrations, manage lifecycle states, and provision managers.
          </p>
        </div>

        <select
          aria-label="Filter communities by status"
          className={`${inputClass} w-44 h-9 text-xs`}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as CommunityStatus | '');
            setPage(0);
          }}
        >
          <option value="">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="REJECTED">REJECTED</option>
        </select>
      </div>

      {loading ? (
        <SkeletonRows rows={4} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : communities.length === 0 ? (
        <EmptyState
          title="No communities match this filter"
          description="Public community registration applications will appear here."
        />
      ) : (
        <div className="space-y-3">
          {communities.map((comm) => (
            <Card key={comm.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-[var(--accent-solar)]" />
                  <h2 className="text-base font-semibold">{comm.name}</h2>
                  <StatusBadge status={comm.status} />
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {comm.address}, {comm.city}, {comm.state} · {comm.contactNumber}
                  {comm.contactEmail ? ` · ${comm.contactEmail}` : ''}
                </p>
                <p className="text-[11px] font-mono-num text-[var(--text-muted)]">
                  {comm.approxResidences ?? '—'} residences · {comm.numBlocks ?? '—'} blocks ·
                  Requested {new Date(comm.createdAt).toLocaleDateString()}
                </p>
                {comm.description && (
                  <p className="text-xs text-[var(--text-muted)]">{comm.description}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {comm.status === 'PENDING' && (
                  <>
                    <Button size="sm" variant="solar" onClick={() => handleApprove(comm.id)}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleStatus(comm.id, 'REJECTED')}
                    >
                      Reject
                    </Button>
                  </>
                )}
                {comm.status === 'ACTIVE' && (
                  <>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setMgrTarget(comm);
                        setProvisionedMgr(null);
                        setMgrForm({
                          name: '',
                          username: 'manager',
                          email: '',
                          phone: '',
                          temporaryPassword: '',
                        });
                      }}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Assign Manager
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleStatus(comm.id, 'INACTIVE')}
                    >
                      Deactivate
                    </Button>
                  </>
                )}
                {comm.status === 'INACTIVE' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleStatus(comm.id, 'ACTIVE')}
                  >
                    Reactivate
                  </Button>
                )}
                {comm.status === 'REJECTED' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleApprove(comm.id)}
                  >
                    Approve
                  </Button>
                )}
              </div>
            </Card>
          ))}
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={setPage}
          />
        </div>
      )}

      <Modal
        open={Boolean(mgrTarget)}
        title={`Provision Manager · ${mgrTarget?.name ?? ''}`}
        onClose={() => {
          setMgrTarget(null);
          setProvisionedMgr(null);
        }}
      >
        {provisionedMgr ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--accent-emerald-soft)] border border-[#bbf7d0] text-xs space-y-1.5">
              <p className="font-semibold text-[var(--accent-emerald)]">
                Community Manager Provisioned
              </p>
              <p>
                <strong>Login Email:</strong>{' '}
                <code className="font-mono-num">{provisionedMgr.loginEmail}</code>
              </p>
              <p>
                <strong>Temporary Password:</strong>{' '}
                <code className="font-mono-num">{provisionedMgr.temporaryPassword}</code>
              </p>
            </div>
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setMgrTarget(null);
                  setProvisionedMgr(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateManager} className="space-y-4">
            <div>
              <label htmlFor="mgr-name" className={labelClass}>
                Full Name *
              </label>
              <input
                id="mgr-name"
                required
                className={inputClass}
                value={mgrForm.name}
                onChange={(e) => setMgrForm({ ...mgrForm, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="mgr-user" className={labelClass}>
                  Username *
                </label>
                <input
                  id="mgr-user"
                  required
                  className={inputClass}
                  value={mgrForm.username}
                  onChange={(e) => setMgrForm({ ...mgrForm, username: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="mgr-pw" className={labelClass}>
                  Temporary Password (optional)
                </label>
                <input
                  id="mgr-pw"
                  className={inputClass}
                  value={mgrForm.temporaryPassword}
                  onChange={(e) => setMgrForm({ ...mgrForm, temporaryPassword: e.target.value })}
                  placeholder="Auto-generated if blank"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="mgr-email" className={labelClass}>
                  Personal Email
                </label>
                <input
                  id="mgr-email"
                  type="email"
                  className={inputClass}
                  value={mgrForm.email}
                  onChange={(e) => setMgrForm({ ...mgrForm, email: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="mgr-phone" className={labelClass}>
                  Phone
                </label>
                <input
                  id="mgr-phone"
                  className={inputClass}
                  value={mgrForm.phone}
                  onChange={(e) => setMgrForm({ ...mgrForm, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setMgrTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="solar" disabled={submitting}>
                {submitting ? 'Provisioning...' : 'Provision Manager'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
