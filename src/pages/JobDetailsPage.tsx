import { useEffect, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  FileText,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  fetchCandidateResumes,
  submitJobApplication,
} from '../lib/firestoreService.ts';
import type { Job, ResumeRecord } from '../types/careerhub.ts';

interface JobDetailsPageProps {
  job: Job | null;
  isSaved: boolean;
  isApplied: boolean;
  onBack: () => void;
  onNavigate: (to: string) => void;
  onToggleSave: (job: Job) => void;
  onApplicationSubmitted: () => Promise<void>;
}

export function JobDetailsPage({
  job,
  isSaved,
  isApplied,
  onBack,
  onNavigate,
  onToggleSave,
  onApplicationSubmitted,
}: JobDetailsPageProps) {
  const { firebaseUser, userAccount, candidateProfile } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseUser && userAccount?.role === 'candidate') {
      fetchCandidateResumes(firebaseUser.uid)
        .then((list) => {
          setResumes(list);
          if (candidateProfile?.activeResumeId) {
            setSelectedResumeId(candidateProfile.activeResumeId);
          } else if (list[0]) {
            setSelectedResumeId(list[0].id);
          }
        })
        .catch(() => {});
    }
  }, [firebaseUser, userAccount, candidateProfile]);

  if (!job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 mb-3">
          Job Listing Not Found
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          This position may have been closed or removed by the employer.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Back to Browse Jobs
        </button>
      </div>
    );
  }

  const salaryFormatted = `${job.currency} ${job.salaryMin.toLocaleString()} – ${job.salaryMax.toLocaleString()}`;
  const isSampleOnly = job.id.startsWith('demo_');

  const handleOpenApply = () => {
    setErrorMsg(null);
    if (!firebaseUser || !userAccount) {
      onNavigate('/candidate/login');
      return;
    }
    if (userAccount.role !== 'candidate') {
      setErrorMsg('Switch to a Candidate account to apply for positions.');
      return;
    }
    if (isSampleOnly) {
      setErrorMsg(
        'This is a preview listing. Sign in as a Recruiter to publish live sample or custom roles to Firestore, or apply to any live published role.',
      );
      return;
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userAccount || !candidateProfile) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const chosenResume = resumes.find((r) => r.id === selectedResumeId);
      await submitJobApplication({
        job,
        candidateId: firebaseUser.uid,
        candidateName: candidateProfile.fullName || userAccount.fullName,
        candidateEmail: userAccount.email,
        candidateHeadline: candidateProfile.headline || '',
        candidateSkills: candidateProfile.skills || [],
        resumeId: chosenResume?.id || '',
        resumeFileName: chosenResume?.fileName || '',
        resumeUrl: chosenResume?.downloadPath || '',
        coverNote,
      });
      await onApplicationSubmitted();
      setModalOpen(false);
      setSuccessMsg('Application submitted and recorded in your Candidate Dashboard.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-navy-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Job Listings</span>
        </button>

        {successMsg && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              {successMsg}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/candidate/dashboard')}
              className="text-xs font-semibold underline shrink-0"
            >
              Track Application
            </button>
          </div>
        )}

        {errorMsg && !modalOpen && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-8 border-b border-slate-200">
            <div>
              <p className="text-sm font-semibold text-blue-600 mb-2">
                {job.companyName} · {job.companyIndustry}
                {job.isDemo ? ' · Sample Listing' : ''}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-navy-900 tracking-tight mb-3">
                {job.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-500">
                <span>{job.location}</span>
                <span aria-hidden="true">·</span>
                <span>{job.workMode}</span>
                <span aria-hidden="true">·</span>
                <span>{job.employmentType}</span>
                <span aria-hidden="true">·</span>
                <span>{job.experienceLevel} Level</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-navy-900 tabular-nums">
                  {salaryFormatted} / yr
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {!isSampleOnly && (
                <button
                  type="button"
                  onClick={() => onToggleSave(job)}
                  className={`px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors inline-flex items-center gap-2 ${
                    isSaved
                      ? 'border-blue-300 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save Role'}</span>
                </button>
              )}

              {isApplied ? (
                <button
                  type="button"
                  onClick={() => onNavigate('/candidate/dashboard')}
                  className="px-6 py-2.5 text-sm font-semibold text-emerald-800 bg-emerald-100 rounded-lg inline-flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Application Submitted</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenApply}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-xs whitespace-nowrap"
                >
                  Apply Now
                </button>
              )}
            </div>
          </div>

          {/* Body Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8">
            <div className="lg:col-span-8 space-y-8">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900 mb-3">
                  Role Overview
                </h2>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                  {job.description}
                </p>
              </div>

              {job.responsibilities.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900 mb-3">
                    Key Responsibilities
                  </h2>
                  <ul className="space-y-2.5 text-sm sm:text-base text-slate-700 list-disc pl-5">
                    {job.responsibilities.map((item, i) => (
                      <li key={i} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {job.requirements.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900 mb-3">
                    Qualifications & Requirements
                  </h2>
                  <ul className="space-y-2.5 text-sm sm:text-base text-slate-700 list-disc pl-5">
                    {job.requirements.map((item, i) => (
                      <li key={i} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 space-y-6">
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <h3 className="font-display text-base font-bold text-navy-900">
                  Role Summary
                </h3>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Department</dt>
                    <dd className="font-medium text-slate-900 text-right">{job.category}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Experience</dt>
                    <dd className="font-medium text-slate-900 text-right">{job.experienceLevel}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Employment</dt>
                    <dd className="font-medium text-slate-900 text-right">{job.employmentType}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Applicants</dt>
                    <dd className="font-mono font-semibold text-navy-900 tabular-nums">
                      {job.applicantsCount}
                    </dd>
                  </div>
                </dl>

                <div className="pt-4 border-t border-slate-200">
                  <p className="text-xs font-semibold text-slate-500 mb-2">Core Skills</p>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {job.skills.join(' · ')}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {/* Application Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-navy-900">
                    Apply to {job.title}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">{job.companyName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close application modal"
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Select Uploaded Resume
                  </label>
                  {resumes.length > 0 ? (
                    <select
                      value={selectedResumeId}
                      onChange={(e) => setSelectedResumeId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.fileName} ({Math.round(r.fileSize / 1024)} KB)
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-600 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        No resume uploaded yet. You can still apply with your profile or upload one first.
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('/candidate/dashboard')}
                        className="text-xs font-semibold text-blue-600 hover:underline shrink-0"
                      >
                        Upload
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="coverNote"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Cover Note for Hiring Team
                  </label>
                  <textarea
                    id="coverNote"
                    rows={4}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Share a brief summary of relevant projects, impact, and availability..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg inline-flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
