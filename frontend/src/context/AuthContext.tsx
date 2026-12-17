import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword as firebaseUpdatePassword,
  type User as FirebaseUser,
} from 'firebase/auth';
import type { CompleteProfileRequest, Role, UserProfileResponse } from '../types/api';
import { getFirebaseAuth, isFirebaseConfigured } from '../lib/firebase';
import { api, configureApiClient } from '../lib/api';
import { demoStore } from '../lib/demoStore';

interface AuthContextValue {
  user: UserProfileResponse | null;
  loading: boolean;
  isDemoMode: boolean;
  firebaseConfigured: boolean;
  signInWithCredentials: (loginEmail: string, password: string) => Promise<UserProfileResponse>;
  enterDemoAsRole: (role: Role) => void;
  updateInitialPassword: (newPassword: string) => Promise<void>;
  completeOnboardingProfile: (req: CompleteProfileRequest) => Promise<UserProfileResponse>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_ROLE_STORAGE_KEY = 'sunshare_demo_role';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return Boolean(sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY));
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    configureApiClient(
      async () => {
        if (firebaseUser) {
          return firebaseUser.getIdToken();
        }
        return null;
      },
      () => ({
        isDemo: isDemoMode || !isFirebaseConfigured,
        currentUser: user,
      })
    );
  }, [firebaseUser, isDemoMode, user]);

  useEffect(() => {
    const savedDemoRole = sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY) as Role | null;
    if (savedDemoRole) {
      setIsDemoMode(true);
      setUser(demoStore.getDemoPresetUser(savedDemoRole));
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const token = await fbUser.getIdToken();
        configureApiClient(
          async () => token,
          () => ({ isDemo: false, currentUser: null })
        );
        const profile = await api.getMe();
        setUser(profile);
        setIsDemoMode(false);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const signInWithCredentials = useCallback(
    async (loginEmail: string, password: string): Promise<UserProfileResponse> => {
      const auth = getFirebaseAuth();
      if (!auth) {
        const matched = demoStore.getUserByEmail(loginEmail);
        if (!matched) {
          throw new Error(
            `No demo account for "${loginEmail}". Use Demo Role Quick-Sign-In or configure VITE_FIREBASE_* in .env.`
          );
        }
        sessionStorage.setItem(DEMO_ROLE_STORAGE_KEY, matched.role);
        setIsDemoMode(true);
        setUser(matched);
        return matched;
      }

      const cred = await signInWithEmailAndPassword(auth, loginEmail, password);
      setFirebaseUser(cred.user);
      const token = await cred.user.getIdToken();
      configureApiClient(
        async () => token,
        () => ({ isDemo: false, currentUser: null })
      );
      const profile = await api.getMe();
      sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      setIsDemoMode(false);
      setUser(profile);
      return profile;
    },
    []
  );

  const enterDemoAsRole = useCallback((role: Role) => {
    const demoProfile = demoStore.getDemoPresetUser(role);
    sessionStorage.setItem(DEMO_ROLE_STORAGE_KEY, role);
    setIsDemoMode(true);
    setUser(demoProfile);
  }, []);

  const updateInitialPassword = useCallback(
    async (newPassword: string) => {
      if (!isDemoMode && firebaseUser) {
        await firebaseUpdatePassword(firebaseUser, newPassword);
      }
      await api.markPasswordChanged();
      setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
    },
    [firebaseUser, isDemoMode]
  );

  const completeOnboardingProfile = useCallback(
    async (req: CompleteProfileRequest): Promise<UserProfileResponse> => {
      const updated = await api.completeProfile(req);
      setUser(updated);
      return updated;
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    const profile = await api.getMe();
    setUser(profile);
  }, []);

  const logout = useCallback(async () => {
    sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
    setIsDemoMode(false);
    setUser(null);
    const auth = getFirebaseAuth();
    if (auth && firebaseUser) {
      await firebaseSignOut(auth);
    }
    setFirebaseUser(null);
  }, [firebaseUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        firebaseConfigured: isFirebaseConfigured,
        signInWithCredentials,
        enterDemoAsRole,
        updateInitialPassword,
        completeOnboardingProfile,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
