import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Building2, Lock, Mail, User, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { UserRole } from '../types/careerhub.ts';

interface AuthPortalPageProps {
  role: UserRole;
  mode: 'login' | 'register';
  onNavigate: (to: string) => void;
}

export function AuthPortalPage({ role, mode, onNavigate }: AuthPortalPageProps) {
  const { signInWithGoogleAsRole, registerWithEmail, loginWithEmail, authNotice, clearAuthNotice } =
    useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isRecruiter = role === 'recruiter';
  const isRegister = mode === 'register';

  const title = isRegister
    ? isRecruiter
      ? 'Create Recruiter Account'
      : 'Create Candidate Account'
    : isRecruiter
      ? 'Recruiter Portal Sign In'
      : 'Candidate Portal Sign In';

  const subtitle = isRegister
    ? isRecruiter
      ? 'Publish job openings, manage company profiles, and review candidate resumes.'
      : 'Build your career profile, upload resumes, and track applications live.'
    : isRecruiter
      ? 'Access your hiring pipeline, job postings, and applicant workspace.'
      : 'Sign in to view saved roles, submit applications, and check status updates.';

  const redirectForAccount = (accountRole: UserRole) => {
    onNavigate(accountRole === 'recruiter' ? '/recruiter/dashboard' : '/candidate/dashboard');
  };

  const handleGoogle = async () => {
    setLocalError(null);
    clearAuthNotice();
    setSubmitting(true);
    try {
      const account = await signInWithGoogleAsRole(role);
      redirectForAccount(account.role);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthNotice();
    setSubmitting(true);
    try {
      if (isRegister) {
        const account = await registerWithEmail({
          role,
          fullName,
          email,
          password,
          jobTitle: isRecruiter ? jobTitle : undefined,
          companyName: isRecruiter ? companyName : undefined,
        });
        if (account) {
          redirectForAccount(account.role);
        }
      } else {
        const account = await loginWithEmail(email, password);
        if (account) {
          redirectForAccount(account.role);
        }
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authNotice;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-12 px-4 sm:px-6 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm"
      >
        <div className="flex items-center gap-2.5 text-xs font-semibold text-blue-700 mb-3">
          {isRecruiter ? (
            <Building2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <UserCheck className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{isRecruiter ? 'Employer & Recruiter Access' : 'Candidate Access'}</span>
        </div>

        <h1 className="font-display text-2xl font-extrabold text-navy-900 tracking-tight mb-2">
          {title}
        </h1>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">{subtitle}</p>

        {/* Quick Google Sign-In */}
        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="w-full px-4 py-2.5 text-sm font-semibold text-navy-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors flex items-center justify-center gap-2.5 shadow-2xs mb-5 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continue with Google as {isRecruiter ? 'Recruiter' : 'Candidate'}</span>
        </button>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-slate-400">or use email and password</span>
          </div>
        </div>

        {displayError && (
          <div className="mb-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
            {displayError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          )}

          {isRegister && isRecruiter && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-company" className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Name
                </label>
                <input
                  id="auth-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Veridian Systems"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label htmlFor="auth-jobtitle" className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Role
                </label>
                <input
                  id="auth-jobtitle"
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Talent Lead"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>
              {submitting
                ? 'Authenticating...'
                : isRegister
                  ? 'Create Account'
                  : 'Sign In'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 space-y-2 text-xs text-slate-600 text-center">
          <p>
            {isRegister ? 'Already have an account?' : 'New to CareerHub?'}{' '}
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  isRegister
                    ? isRecruiter
                      ? '/recruiter/login'
                      : '/candidate/login'
                    : isRecruiter
                      ? '/recruiter/register'
                      : '/candidate/register',
                )
              }
              className="font-semibold text-blue-600 hover:underline"
            >
              {isRegister ? 'Sign in here' : 'Register here'}
            </button>
          </p>
          <p>
            Looking for the{' '}
            <button
              type="button"
              onClick={() =>
                onNavigate(isRecruiter ? '/candidate/login' : '/recruiter/login')
              }
              className="font-semibold text-navy-900 hover:underline"
            >
              {isRecruiter ? 'Candidate Portal' : 'Recruiter Portal'}
            </button>
            ?
          </p>
        </div>
      </motion.div>
    </div>
  );
}
