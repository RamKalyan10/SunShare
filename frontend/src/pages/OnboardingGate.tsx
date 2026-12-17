import { useState, type FormEvent, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { MemberType } from '../types/api';
import { Button, Card, ErrorBanner, inputClass, labelClass } from '../components/ui';

export function OnboardingGate({ children }: { children: ReactNode }) {
  const { user, loading, updateInitialPassword, completeOnboardingProfile, logout } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState(user?.name || '');
  const [personalEmail, setPersonalEmail] = useState(user?.personalEmail || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [memberType, setMemberType] = useState<MemberType>(user?.memberType || 'CONSUMER');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-secondary)]">
        Loading SunShare session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.mustChangePassword) {
    const handlePasswordSubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (newPassword.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        await updateInitialPassword(newPassword);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not update password');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-4">
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-lg font-bold">Update Temporary Password</h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Your account requires a password update before accessing {user.communityName || 'SunShare'}.
            </p>
          </div>
          {error && <ErrorBanner message={error} />}
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="new-pw" className={labelClass}>
                New Password (min 8 characters)
              </label>
              <input
                id="new-pw"
                type="password"
                required
                minLength={8}
                className={inputClass}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="confirm-pw" className={labelClass}>
                Confirm Password
              </label>
              <input
                id="confirm-pw"
                type="password"
                required
                minLength={8}
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <Button type="button" variant="ghost" onClick={logout}>
                Sign out
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Password'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  if (!user.profileCompleted) {
    const handleProfileSubmit = async (e: FormEvent) => {
      e.preventDefault();
      setSubmitting(true);
      setError(null);
      try {
        await completeOnboardingProfile({
          name: name.trim(),
          personalEmail: personalEmail.trim(),
          phone: phone.trim(),
          memberType: user.role === 'MEMBER' ? memberType : undefined,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to complete profile');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-4">
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-lg font-bold">Complete Your Profile</h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Confirm your contact details for {user.communityName || 'SunShare'} notifications.
            </p>
          </div>
          {error && <ErrorBanner message={error} />}
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label htmlFor="prof-name" className={labelClass}>
                Full Name *
              </label>
              <input
                id="prof-name"
                required
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="prof-email" className={labelClass}>
                Personal Email *
              </label>
              <input
                id="prof-email"
                type="email"
                required
                className={inputClass}
                value={personalEmail}
                onChange={(e) => setPersonalEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className={labelClass}>
                Phone Number *
              </label>
              <input
                id="prof-phone"
                required
                className={inputClass}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            {user.role === 'MEMBER' && (
              <div>
                <label htmlFor="prof-type" className={labelClass}>
                  Member Type
                </label>
                <select
                  id="prof-type"
                  className={inputClass}
                  value={memberType}
                  onChange={(e) => setMemberType(e.target.value as MemberType)}
                >
                  <option value="CONSUMER">CONSUMER (Grid consumer)</option>
                  <option value="PROSUMER">PROSUMER (Solar generator + consumer)</option>
                </select>
              </div>
            )}
            <div className="flex items-center justify-between pt-2">
              <Button type="button" variant="ghost" onClick={logout}>
                Sign out
              </Button>
              <Button type="submit" variant="solar" disabled={submitting}>
                {submitting ? 'Completing...' : 'Complete Onboarding'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
