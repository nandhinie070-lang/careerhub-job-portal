import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  createUserWithEmailAndPassword,
  googleProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from '../lib/firebase.ts';
import {
  bootstrapUserProfile,
  fetchCandidateProfile,
  fetchRecruiterProfile,
  fetchUserAccount,
} from '../lib/firestoreService.ts';
import type {
  CandidateProfile,
  RecruiterProfile,
  UserAccount,
  UserRole,
} from '../types/careerhub.ts';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  userAccount: UserAccount | null;
  candidateProfile: CandidateProfile | null;
  recruiterProfile: RecruiterProfile | null;
  authNotice: string | null;
  clearAuthNotice: () => void;
  signInWithGoogleAsRole: (role: UserRole) => Promise<UserAccount>;
  registerWithEmail: (params: {
    role: UserRole;
    fullName: string;
    email: string;
    password: string;
    jobTitle?: string;
    companyName?: string;
  }) => Promise<UserAccount | null>;
  loginWithEmail: (email: string, password: string) => Promise<UserAccount | null>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). Use "Continue with Google" below for instant verified access, or enable Email/Password in Firebase Console.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completing authentication.';
  }
  return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile | null>(null);
  const [recruiterProfile, setRecruiterProfile] = useState<RecruiterProfile | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const loadAccountData = useCallback(async (user: FirebaseUser | null) => {
    if (!user) {
      setUserAccount(null);
      setCandidateProfile(null);
      setRecruiterProfile(null);
      return;
    }

    try {
      const account = await fetchUserAccount(user.uid);
      setUserAccount(account);
      if (account?.role === 'candidate') {
        const cp = await fetchCandidateProfile(user.uid);
        setCandidateProfile(cp);
        setRecruiterProfile(null);
      } else if (account?.role === 'recruiter') {
        const rp = await fetchRecruiterProfile(user.uid);
        setRecruiterProfile(rp);
        setCandidateProfile(null);
      } else {
        setCandidateProfile(null);
        setRecruiterProfile(null);
      }
    } catch (err) {
      console.error('Failed to load user profile:', err);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadAccountData(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadAccountData]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadAccountData(auth.currentUser);
    }
  }, [loadAccountData]);

  const signInWithGoogleAsRole = useCallback(
    async (role: UserRole): Promise<UserAccount> => {
      setAuthNotice(null);
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const u = result.user;
        const account = await bootstrapUserProfile({
          uid: u.uid,
          email: u.email || '',
          fullName: u.displayName || u.email?.split('@')[0] || 'Member',
          role,
          avatarUrl: u.photoURL || undefined,
        });
        await loadAccountData(u);
        return account;
      } catch (error) {
        const msg = formatAuthError(error);
        setAuthNotice(msg);
        throw new Error(msg);
      }
    },
    [loadAccountData],
  );

  const registerWithEmail = useCallback(
    async (params: {
      role: UserRole;
      fullName: string;
      email: string;
      password: string;
      jobTitle?: string;
      companyName?: string;
    }): Promise<UserAccount | null> => {
      setAuthNotice(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, params.email, params.password);
        await updateProfile(cred.user, { displayName: params.fullName });
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          setAuthNotice(
            'Account created! Please check your email inbox and click the verification link before posting or applying, or sign in with Google for instant verification.',
          );
          return null;
        }
        const account = await bootstrapUserProfile({
          uid: cred.user.uid,
          email: params.email,
          fullName: params.fullName,
          role: params.role,
          jobTitle: params.jobTitle,
          companyName: params.companyName,
        });
        await loadAccountData(cred.user);
        return account;
      } catch (error) {
        const msg = formatAuthError(error);
        setAuthNotice(msg);
        throw new Error(msg);
      }
    },
    [loadAccountData],
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<UserAccount | null> => {
      setAuthNotice(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          setAuthNotice(
            'Please verify your email address from the link sent to your inbox, then refresh and sign in.',
          );
          return null;
        }
        await loadAccountData(cred.user);
        return await fetchUserAccount(cred.user.uid);
      } catch (error) {
        const msg = formatAuthError(error);
        setAuthNotice(msg);
        throw new Error(msg);
      }
    },
    [loadAccountData],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setUserAccount(null);
    setCandidateProfile(null);
    setRecruiterProfile(null);
    setAuthNotice(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        userAccount,
        candidateProfile,
        recruiterProfile,
        authNotice,
        clearAuthNotice: () => setAuthNotice(null),
        signInWithGoogleAsRole,
        registerWithEmail,
        loginWithEmail,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
