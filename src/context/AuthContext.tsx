import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onIdTokenChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { College, UserProfile } from '@shared/index';
import { auth, db, handleFirestoreError, OperationType } from '../services/firebase';
import { logoutUser } from '../services/authService';
import { ensureUserProfile, OnboardingProfileInput } from '../services/firestoreService';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  college: College | null;
  authReady: boolean;
  profileLoading: boolean;
  setPendingOnboarding: (input: OnboardingProfileInput | null) => void;
  refreshVerifiedState: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  profile: null,
  college: null,
  authReady: false,
  profileLoading: false,
  setPendingOnboarding: () => {},
  refreshVerifiedState: async () => false,
  logout: async () => {},
});

const PENDING_ONBOARDING_KEY = 'svce_pending_onboarding';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [college, setCollege] = useState<College | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const pendingRef = useRef<OnboardingProfileInput | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(PENDING_ONBOARDING_KEY);
      if (saved) pendingRef.current = JSON.parse(saved);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const setPendingOnboarding = useCallback((input: OnboardingProfileInput | null) => {
    pendingRef.current = input;
    try {
      if (input) {
        sessionStorage.setItem(PENDING_ONBOARDING_KEY, JSON.stringify(input));
      } else {
        sessionStorage.removeItem(PENDING_ONBOARDING_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const syncProfileForUser = useCallback(
    async (user: User) => {
      if (!user.emailVerified) {
        setProfile(null);
        setProfileLoading(false);
        return;
      }
      setProfileLoading(true);
      try {
        const createdOrExisting = await ensureUserProfile(user, pendingRef.current || undefined);
        if (createdOrExisting) {
          setPendingOnboarding(null);
        }
      } finally {
        setProfileLoading(false);
      }
    },
    [setPendingOnboarding],
  );

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubCollege: (() => void) | null = null;

    const unsubAuth = onIdTokenChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubCollege) {
        unsubCollege();
        unsubCollege = null;
      }

      if (!user) {
        setProfile(null);
        setCollege(null);
        setAuthReady(true);
        setProfileLoading(false);
        return;
      }

      setAuthReady(true);
      if (!user.emailVerified) {
        setProfile(null);
        setCollege(null);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      try {
        await syncProfileForUser(user);
      } catch (err) {
        console.error('Profile sync error:', err);
      }

      const userPath = `users/${user.uid}`;
      unsubProfile = onSnapshot(
        doc(db, 'users', user.uid),
        (snap) => {
          const data = snap.exists() ? (snap.data() as UserProfile) : null;
          setProfile(data);
          setProfileLoading(false);

          if (unsubCollege) {
            unsubCollege();
            unsubCollege = null;
          }
          if (data?.collegeId) {
            const collegePath = `colleges/${data.collegeId}`;
            unsubCollege = onSnapshot(
              doc(db, 'colleges', data.collegeId),
              (cSnap) => {
                setCollege(cSnap.exists() ? (cSnap.data() as College) : null);
              },
              (err) => {
                // Non-fatal if college document has not been initialized yet by super-admin
                console.warn(`College lookup notice (${collegePath}):`, err.message);
                setCollege(null);
              },
            );
          }
        },
        (err) => {
          setProfileLoading(false);
          handleFirestoreError(err, OperationType.GET, userPath);
        },
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubCollege) unsubCollege();
    };
  }, [syncProfileForUser]);

  const refreshVerifiedState = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return false;
    await current.reload();
    await current.getIdToken(true);
    setFirebaseUser(auth.currentUser);
    if (auth.currentUser?.emailVerified) {
      await syncProfileForUser(auth.currentUser);
      return true;
    }
    return false;
  }, [syncProfileForUser]);

  const logout = useCallback(async () => {
    setPendingOnboarding(null);
    await logoutUser();
  }, [setPendingOnboarding]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        college,
        authReady,
        profileLoading,
        setPendingOnboarding,
        refreshVerifiedState,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
