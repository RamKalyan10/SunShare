import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Mail, Phone, Save, Shield, User, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import type { CommunityResponse, CommunityUpdateRequest } from '../../types/api';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  inputClass,
  labelClass,
  StatusBadge,
  textareaClass,
} from '../../components/ui';

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [name, setName] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [community, setCommunity] = useState<CommunityResponse | null>(null);
  const [commForm, setCommForm] = useState<CommunityUpdateRequest>({
    name: '',
    address: '',
    city: '',
    state: '',
    contactNumber: '',
    contactEmail: '',
    description: '',
    approxResidences: undefined,
    numBlocks: undefined,
    isPublic: true,
  });
  const [commSaving, setCommSaving] = useState(false);
  const [commSavedMsg, setCommSavedMsg] = useState<string | null>(null);
  const [commError, setCommError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPersonalEmail(user.personalEmail || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'COMMUNITY_MANAGER') {
      api
        .getCommunityProfile()
        .then((profile) => {
          setCommunity(profile);
          setCommForm({
            name: profile.name,
            address: profile.address,
            city: profile.city,
            state: profile.state,
            contactNumber: profile.contactNumber,
            contactEmail: profile.contactEmail || '',
            description: profile.description || '',
            approxResidences: profile.approxResidences ?? undefined,
            numBlocks: profile.numBlocks ?? undefined,
            isPublic: profile.isPublic ?? true,
          });
        })
        .catch(() => {});
    }
  }, [user?.role]);

  if (!user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      await api.updateProfile({
        name: name.trim(),
        personalEmail: personalEmail.trim(),
        phone: phone.trim(),
      });
      await refreshProfile();
      setSavedMsg('Your profile has been updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCommunity = async (e: FormEvent) => {
    e.preventDefault();
    setCommSaving(true);
    setCommSavedMsg(null);
    setCommError(null);
    try {
      const updated = await api.updateCommunityProfile({
        ...commForm,
        contactEmail: commForm.contactEmail?.trim() || undefined,
        description: commForm.description?.trim() || undefined,
      });
      setCommunity(updated);
      await refreshProfile();
      setCommSavedMsg('Community profile and visibility updated.');
    } catch (err) {
      setCommError(err instanceof Error ? err.message : 'Failed to update community profile');
    } finally {
      setCommSaving(false);
    }
  };

  const roleLabel =
    user.role === 'PLATFORM_ADMIN'
      ? 'SunShare Platform Admin'
      : user.role === 'COMMUNITY_MANAGER'
      ? 'Community Admin / Coordinator'
      : user.memberType === 'PROSUMER'
      ? 'Prosumer Resident'
      : 'Consumer Resident';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#101828] tracking-tight">My Profile</h1>
        <p className="text-sm text-[#475467] mt-1">
          View your account details and keep your contact information up to date.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardBody className="space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#082C65] text-[#C9F75D] text-lg font-bold flex items-center justify-center shrink-0">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-[#101828] truncate">{user.name}</p>
                <p className="text-xs text-[#64748B] truncate">{roleLabel}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <StatusBadge status={user.role} />
              {user.memberType && <StatusBadge status={user.memberType} />}
              <StatusBadge status={user.accountStatus} />
            </div>

            <div className="space-y-3 pt-3 border-t border-[#E2E8F0] text-xs">
              <div className="flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[#64748B]">Login ID</p>
                  <p className="font-mono-num text-[#101828] break-all">{user.loginEmail}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#64748B]">Username</p>
                  <p className="font-mono-num text-[#101828]">{user.username}</p>
                </div>
              </div>

              {user.communityName && (
                <div className="flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[#64748B]">Community</p>
                    <p className="font-semibold text-[#101828]">{user.communityName}</p>
                    {user.blockNumber && user.flatNumber && (
                      <p className="text-[#64748B] font-mono-num">
                        Block {user.blockNumber} · Flat {user.flatNumber}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {user.personalEmail && (
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[#64748B]">Personal Email</p>
                    <p className="text-[#101828] break-all">{user.personalEmail}</p>
                  </div>
                </div>
              )}

              {user.phone && (
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[#64748B]">Phone</p>
                    <p className="font-mono-num text-[#101828]">{user.phone}</p>
                  </div>
                </div>
              )}
            </div>

            {user.role === 'MEMBER' && user.memberType === 'CONSUMER' && (
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs text-[#1E3A8A] space-y-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Zap className="w-3.5 h-3.5 text-[#0754C8]" />
                  <span>Want to become a Prosumer?</span>
                </div>
                <p className="text-[#334155]">
                  Register a solar installation. Once your Community Admin approves it, your account
                  automatically upgrades to Prosumer.
                </p>
                <Link
                  to="/app/installations"
                  className="inline-block font-semibold text-[#0754C8] hover:underline"
                >
                  Go to Installations →
                </Link>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Edit Profile Details</CardTitle>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              {savedMsg && (
                <div className="flex items-center gap-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 text-xs font-medium text-[#065F46]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{savedMsg}</span>
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-medium text-[#991B1B]">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="profile-name" className={labelClass}>
                  Full Name *
                </label>
                <input
                  id="profile-name"
                  required
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </div>

              <div>
                <label htmlFor="profile-email" className={labelClass}>
                  Personal Email *
                </label>
                <input
                  id="profile-email"
                  type="email"
                  required
                  className={inputClass}
                  value={personalEmail}
                  onChange={(e) => setPersonalEmail(e.target.value)}
                  placeholder="name@example.com"
                />
                <p className="text-[11px] text-[#64748B] mt-1">
                  Used for community announcements, billing updates, and password recovery.
                </p>
              </div>

              <div>
                <label htmlFor="profile-phone" className={labelClass}>
                  Phone Number *
                </label>
                <input
                  id="profile-phone"
                  required
                  className={inputClass}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 pt-2">
                <div>
                  <label className={labelClass}>Login Email (Read-only)</label>
                  <input
                    disabled
                    className={`${inputClass} bg-[#F8FAFC] text-[#64748B] cursor-not-allowed`}
                    value={user.loginEmail}
                  />
                </div>
                <div>
                  <label className={labelClass}>Role (Read-only)</label>
                  <input
                    disabled
                    className={`${inputClass} bg-[#F8FAFC] text-[#64748B] cursor-not-allowed`}
                    value={roleLabel}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="solar" disabled={saving}>
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>

      {user.role === 'COMMUNITY_MANAGER' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Community Profile &amp; Public Visibility</CardTitle>
              {community && <StatusBadge status={community.status} />}
            </div>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveCommunity} className="space-y-4">
              {commSavedMsg && (
                <div className="flex items-center gap-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 text-xs font-medium text-[#065F46]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{commSavedMsg}</span>
                </div>
              )}
              {commError && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs font-medium text-[#991B1B]">
                  {commError}
                </div>
              )}

              <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#101828]">
                    Public Directory Visibility
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {commForm.isPublic !== false
                      ? 'Public — your community is listed under Active Residential Communities on the home page.'
                      : 'Private — your community is hidden from the public home page directory.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={commForm.isPublic !== false}
                  onClick={() =>
                    setCommForm({
                      ...commForm,
                      isPublic: commForm.isPublic === false,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    commForm.isPublic !== false ? 'bg-[#0754C8]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                      commForm.isPublic !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-comm-name" className={labelClass}>
                    Community Name *
                  </label>
                  <input
                    id="prof-comm-name"
                    required
                    className={inputClass}
                    value={commForm.name}
                    onChange={(e) => setCommForm({ ...commForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="prof-comm-address" className={labelClass}>
                    Address *
                  </label>
                  <input
                    id="prof-comm-address"
                    required
                    className={inputClass}
                    value={commForm.address}
                    onChange={(e) => setCommForm({ ...commForm, address: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="prof-comm-city" className={labelClass}>
                    City *
                  </label>
                  <input
                    id="prof-comm-city"
                    required
                    className={inputClass}
                    value={commForm.city}
                    onChange={(e) => setCommForm({ ...commForm, city: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="prof-comm-state" className={labelClass}>
                    State *
                  </label>
                  <input
                    id="prof-comm-state"
                    required
                    className={inputClass}
                    value={commForm.state}
                    onChange={(e) => setCommForm({ ...commForm, state: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="prof-comm-phone" className={labelClass}>
                    Contact Number *
                  </label>
                  <input
                    id="prof-comm-phone"
                    required
                    className={inputClass}
                    value={commForm.contactNumber}
                    onChange={(e) => setCommForm({ ...commForm, contactNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="prof-comm-email" className={labelClass}>
                    Contact Email
                  </label>
                  <input
                    id="prof-comm-email"
                    type="email"
                    className={inputClass}
                    value={commForm.contactEmail || ''}
                    onChange={(e) => setCommForm({ ...commForm, contactEmail: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="prof-comm-res" className={labelClass}>
                    Approx. Residences
                  </label>
                  <input
                    id="prof-comm-res"
                    type="number"
                    className={inputClass}
                    value={commForm.approxResidences ?? ''}
                    onChange={(e) =>
                      setCommForm({
                        ...commForm,
                        approxResidences: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="prof-comm-blocks" className={labelClass}>
                    Blocks
                  </label>
                  <input
                    id="prof-comm-blocks"
                    type="number"
                    className={inputClass}
                    value={commForm.numBlocks ?? ''}
                    onChange={(e) =>
                      setCommForm({
                        ...commForm,
                        numBlocks: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="prof-comm-desc" className={labelClass}>
                    Description
                  </label>
                  <textarea
                    id="prof-comm-desc"
                    rows={3}
                    className={textareaClass}
                    value={commForm.description || ''}
                    onChange={(e) => setCommForm({ ...commForm, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="solar" disabled={commSaving}>
                  <Save className="w-4 h-4" />
                  {commSaving ? 'Saving...' : 'Save Community Profile'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
