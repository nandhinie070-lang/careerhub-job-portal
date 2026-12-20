/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { useAppRouter } from './lib/router.ts';
import {
  fetchCandidateApplications,
  fetchCandidateSavedJobs,
  listPublicCompanies,
  listPublicJobs,
  toggleSavedJob,
} from './lib/firestoreService.ts';
import { DEMO_COMPANIES, DEMO_JOBS } from './data/demoCatalog.ts';
import type { Company, Job } from './types/careerhub.ts';

import { HomePage } from './pages/HomePage.tsx';
import { BrowseJobsPage } from './pages/BrowseJobsPage.tsx';
import { JobDetailsPage } from './pages/JobDetailsPage.tsx';
import { CompaniesPage } from './pages/CompaniesPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { AuthPortalPage } from './pages/AuthPortalPage.tsx';
import { CandidateDashboard } from './pages/CandidateDashboard.tsx';
import { RecruiterDashboard } from './pages/RecruiterDashboard.tsx';

function CareerHubShell() {
  const { path, search, navigate } = useAppRouter();
  const { authReady, firebaseUser, userAccount } = useAuth();

  const [liveJobs, setLiveJobs] = useState<Job[]>([]);
  const [liveCompanies, setLiveCompanies] = useState<Company[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set());
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadMarketplace = useCallback(async () => {
    setJobsLoading(true);
    try {
      const [jobsRes, companiesRes] = await Promise.all([
        listPublicJobs(60),
        listPublicCompanies(40),
      ]);
      setLiveJobs(jobsRes);
      setLiveCompanies(companiesRes);
    } catch (err) {
      console.error('Failed loading public marketplace:', err);
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const loadCandidateState = useCallback(async () => {
    if (!firebaseUser || userAccount?.role !== 'candidate') {
      setSavedJobIds(new Set());
      setAppliedJobIds(new Set());
      return;
    }
    try {
      const [saved, apps] = await Promise.all([
        fetchCandidateSavedJobs(firebaseUser.uid),
        fetchCandidateApplications(firebaseUser.uid),
      ]);
      setSavedJobIds(new Set(saved.map((s) => s.jobId)));
      setAppliedJobIds(new Set(apps.map((a) => a.jobId)));
    } catch (err) {
      console.error('Failed loading candidate tracking sets:', err);
    }
  }, [firebaseUser, userAccount?.role]);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  useEffect(() => {
    if (authReady) {
      loadCandidateState();
    }
  }, [authReady, loadCandidateState]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  // Merge live Firestore records with clearly marked sample listings (avoiding duplicates)
  const allJobs = useMemo(() => {
    const hasSeededSamples = liveJobs.some((j) => j.id.startsWith('sample_'));
    const fallbackSamples = hasSeededSamples ? [] : DEMO_JOBS;
    return [...liveJobs, ...fallbackSamples];
  }, [liveJobs]);

  const allCompanies = useMemo(() => {
    const existingNames = new Set(liveCompanies.map((c) => c.name.toLowerCase()));
    const fallbackCompanies = DEMO_COMPANIES.filter(
      (c) => !existingNames.has(c.name.toLowerCase()),
    );
    return [...liveCompanies, ...fallbackCompanies];
  }, [liveCompanies]);

  const handleToggleSave = async (job: Job) => {
    if (!firebaseUser || !userAccount) {
      navigate('/candidate/login');
      return;
    }
    if (userAccount.role !== 'candidate') {
      showToast('Sign in with a Candidate account to bookmark jobs.');
      return;
    }
    if (job.id.startsWith('demo_')) {
      showToast('Bookmarking works on all live published roles.');
      return;
    }
    const currentlySaved = savedJobIds.has(job.id);
    const nowSaved = await toggleSavedJob({
      candidateId: firebaseUser.uid,
      job,
      currentlySaved,
    });
    setSavedJobIds((prev) => {
      const next = new Set(prev);
      if (nowSaved) next.add(job.id);
      else next.delete(job.id);
      return next;
    });
    showToast(nowSaved ? 'Saved to your Candidate Dashboard.' : 'Removed from saved jobs.');
  };

  const handleUnsaveById = async (jobId: string) => {
    const job = allJobs.find((j) => j.id === jobId);
    if (!firebaseUser || !job) return;
    await toggleSavedJob({
      candidateId: firebaseUser.uid,
      job,
      currentlySaved: true,
    });
    setSavedJobIds((prev) => {
      const next = new Set(prev);
      next.delete(jobId);
      return next;
    });
  };

  const renderPage = () => {
    if (path === '/' || path === '') {
      return (
        <HomePage
          jobs={allJobs}
          companies={allCompanies}
          savedJobIds={savedJobIds}
          appliedJobIds={appliedJobIds}
          onNavigate={navigate}
          onToggleSave={handleToggleSave}
        />
      );
    }

    if (path === '/jobs') {
      return (
        <BrowseJobsPage
          jobs={allJobs}
          loading={jobsLoading}
          initialSearch={search}
          savedJobIds={savedJobIds}
          appliedJobIds={appliedJobIds}
          onNavigate={navigate}
          onToggleSave={handleToggleSave}
        />
      );
    }

    if (path.startsWith('/jobs/')) {
      const jobId = decodeURIComponent(path.slice('/jobs/'.length));
      const job = allJobs.find((j) => j.id === jobId) || null;
      return (
        <JobDetailsPage
          job={job}
          isSaved={savedJobIds.has(jobId)}
          isApplied={appliedJobIds.has(jobId)}
          onBack={() => navigate('/jobs')}
          onNavigate={navigate}
          onToggleSave={handleToggleSave}
          onApplicationSubmitted={async () => {
            await Promise.all([loadMarketplace(), loadCandidateState()]);
          }}
        />
      );
    }

    if (path === '/companies') {
      return (
        <CompaniesPage
          companies={allCompanies}
          jobs={allJobs}
          onNavigate={navigate}
        />
      );
    }

    if (path === '/about') {
      return <AboutPage onNavigate={navigate} />;
    }

    if (path === '/contact') {
      return <ContactPage />;
    }

    if (path === '/candidate/login') {
      return <AuthPortalPage role="candidate" mode="login" onNavigate={navigate} />;
    }

    if (path === '/candidate/register') {
      return <AuthPortalPage role="candidate" mode="register" onNavigate={navigate} />;
    }

    if (path === '/recruiter/login') {
      return <AuthPortalPage role="recruiter" mode="login" onNavigate={navigate} />;
    }

    if (path === '/recruiter/register') {
      return <AuthPortalPage role="recruiter" mode="register" onNavigate={navigate} />;
    }

    if (path === '/candidate/dashboard') {
      if (!authReady) {
        return <div className="p-16 text-center text-sm text-slate-500">Loading workspace...</div>;
      }
      if (!firebaseUser || !userAccount) {
        return <AuthPortalPage role="candidate" mode="login" onNavigate={navigate} />;
      }
      if (userAccount.role !== 'candidate') {
        return (
          <div className="max-w-lg mx-auto my-20 bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-navy-900">
              Recruiter Account Signed In
            </h1>
            <p className="text-sm text-slate-600">
              Your account is registered as a Recruiter. Open the Recruiter Dashboard to manage jobs and applicants.
            </p>
            <button
              type="button"
              onClick={() => navigate('/recruiter/dashboard')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg"
            >
              Go to Recruiter Dashboard
            </button>
          </div>
        );
      }
      return (
        <CandidateDashboard
          jobs={allJobs}
          onNavigate={navigate}
          onUnsaveJob={handleUnsaveById}
        />
      );
    }

    if (path === '/recruiter/dashboard') {
      if (!authReady) {
        return <div className="p-16 text-center text-sm text-slate-500">Loading workspace...</div>;
      }
      if (!firebaseUser || !userAccount) {
        return <AuthPortalPage role="recruiter" mode="login" onNavigate={navigate} />;
      }
      if (userAccount.role !== 'recruiter') {
        return (
          <div className="max-w-lg mx-auto my-20 bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-navy-900">
              Candidate Account Signed In
            </h1>
            <p className="text-sm text-slate-600">
              Your account is registered as a Candidate. Open your Candidate Dashboard to manage applications and resumes.
            </p>
            <button
              type="button"
              onClick={() => navigate('/candidate/dashboard')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg"
            >
              Go to Candidate Dashboard
            </button>
          </div>
        );
      }
      return (
        <RecruiterDashboard
          onNavigate={navigate}
          onMarketplaceChanged={loadMarketplace}
        />
      );
    }

    return (
      <div className="max-w-lg mx-auto my-24 text-center px-4 space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-900">Page Not Found</h1>
        <p className="text-sm text-slate-600">
          The page you requested does not exist on CareerHub.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg"
        >
          Return Home
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar currentPath={path} onNavigate={navigate} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={path}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-50 bg-navy-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-navy-700"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <CareerHubShell />
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
