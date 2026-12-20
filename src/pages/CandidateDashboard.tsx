import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import {
  fetchCandidateApplications,
  fetchCandidateResumes,
  fetchCandidateSavedJobs,
  removeResumeRecord,
  saveUploadedResumeRecord,
  updateCandidateProfile,
} from '../lib/firestoreService.ts';
import { AnimatedCounter } from '../components/AnimatedCounter.tsx';
import type {
  Application,
  ApplicationStatus,
  Job,
  ResumeRecord,
  SavedJob,
} from '../types/careerhub.ts';

interface CandidateDashboardProps {
  jobs: Job[];
  onNavigate: (to: string) => void;
  onUnsaveJob: (jobId: string) => Promise<void>;
}

type TabKey = 'applications' | 'saved' | 'profile' | 'resumes';

function StatusDisplay({ status }: { status: ApplicationStatus }) {
  const map: Record<ApplicationStatus, { cls: string; icon: typeof Clock }> = {
    Applied: { cls: 'text-slate-700', icon: Clock },
    'Under Review': { cls: 'text-blue-700', icon: Search },
    Shortlisted: { cls: 'text-amber-700', icon: CheckCircle2 },
    Rejected: { cls: 'text-rose-700', icon: XCircle },
    Selected: { cls: 'text-emerald-700', icon: CheckCircle2 },
  };
  const cfg = map[status] || map.Applied;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.cls}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function CandidateDashboard({
  jobs,
  onNavigate,
  onUnsaveJob,
}: CandidateDashboardProps) {
  const { firebaseUser, userAccount, candidateProfile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('applications');
  const [applications, setApplications] = useState<Application[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [experienceYears, setExperienceYears] = useState(1);
  const [bio, setBio] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [education, setEducation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  const loadWorkspace = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [apps, saved, resList] = await Promise.all([
        fetchCandidateApplications(firebaseUser.uid),
        fetchCandidateSavedJobs(firebaseUser.uid),
        fetchCandidateResumes(firebaseUser.uid),
      ]);
      setApplications(apps);
      setSavedJobs(saved);
      setResumes(resList);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load candidate data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (candidateProfile) {
      setFullName(candidateProfile.fullName || userAccount?.fullName || '');
      setHeadline(candidateProfile.headline || '');
      setLocation(candidateProfile.location || '');
      setExperienceYears(candidateProfile.experienceYears || 0);
      setBio(candidateProfile.bio || '');
      setExperienceSummary(candidateProfile.experienceSummary || '');
      setEducation(candidateProfile.education || '');
      setPortfolioUrl(candidateProfile.portfolioUrl || '');
      setSkills(candidateProfile.skills || []);
    }
  }, [candidateProfile, userAccount]);

  const handleAddSkill = () => {
    const clean = skillInput.trim();
    if (!clean || skills.includes(clean) || skills.length >= 25) return;
    setSkills((prev) => [...prev, clean]);
    setSkillInput('');
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingProfile(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await updateCandidateProfile(firebaseUser.uid, {
        fullName,
        headline,
        location,
        experienceYears,
        bio,
        experienceSummary,
        education,
        portfolioUrl,
        skills,
      });
      await refreshProfile();
      setFeedback('Candidate profile updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !firebaseUser) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Resume must be 5 MB or smaller.');
      return;
    }

    setUploadingResume(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const resp = await authFetch('/api/resumes/upload', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          contentBase64: base64,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Resume upload failed');
      }

      const saved = await saveUploadedResumeRecord({
        candidateId: firebaseUser.uid,
        resumeId: data.resumeId,
        fileName: data.fileName,
        mimeType: data.mimeType,
        fileSize: data.fileSize,
        downloadPath: data.downloadPath,
      });

      setResumes((prev) => [saved, ...prev]);
      await refreshProfile();
      setFeedback(`Uploaded ${data.fileName} and set as your active resume.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Resume upload failed.');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleDownloadResume = async (resume: ResumeRecord) => {
    setErrorMsg(null);
    try {
      const resp = await authFetch(resume.downloadPath);
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(body.error || 'Download failed');
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = resume.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to download resume.');
    }
  };

  const handleDeleteResume = async (resumeId: string) => {
    if (!firebaseUser) return;
    try {
      await removeResumeRecord(firebaseUser.uid, resumeId);
      setResumes((prev) => prev.filter((r) => r.id !== resumeId));
      await refreshProfile();
      setFeedback('Resume removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete resume.');
    }
  };

  const shortlistedCount = applications.filter(
    (a) => a.status === 'Under Review' || a.status === 'Shortlisted' || a.status === 'Selected',
  ).length;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Workspace Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 mb-1">Candidate Workspace</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Welcome back, {candidateProfile?.fullName || userAccount?.fullName}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/jobs')}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            Browse Open Jobs
          </button>
        </div>

        {/* KPI Counters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Applications Submitted</p>
            <p className="font-display text-2xl font-extrabold text-navy-900">
              <AnimatedCounter target={applications.length} />
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Active Reviews / Shortlisted</p>
            <p className="font-display text-2xl font-extrabold text-blue-600">
              <AnimatedCounter target={shortlistedCount} />
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Saved Roles</p>
            <p className="font-display text-2xl font-extrabold text-navy-900">
              <AnimatedCounter target={savedJobs.length} />
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Uploaded Resumes</p>
            <p className="font-display text-2xl font-extrabold text-navy-900">
              <AnimatedCounter target={resumes.length} />
            </p>
          </div>
        </div>

        {feedback && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {feedback}
          </div>
        )}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {errorMsg}
          </div>
        )}

        {/* Segmented Tab Controls */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto max-w-full w-fit">
          {[
            { id: 'applications' as TabKey, label: 'Applied Jobs', icon: Briefcase },
            { id: 'saved' as TabKey, label: 'Saved Jobs', icon: Bookmark },
            { id: 'profile' as TabKey, label: 'Profile & Skills', icon: User },
            { id: 'resumes' as TabKey, label: 'Resume Vault', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Views */}
        {activeTab === 'applications' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-navy-900">
                Application Status Tracker
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {applications.length} total
              </span>
            </div>

            {loading ? (
              <div className="p-8 text-sm text-slate-500">Loading applications...</div>
            ) : applications.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  You haven’t submitted any applications yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/jobs')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  Explore Open Roles
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/jobs/${app.jobId}`)}
                        className="font-display text-base font-bold text-slate-900 hover:text-blue-600 text-left truncate block"
                      >
                        {app.jobTitle}
                      </button>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {app.companyName}
                        {app.resumeFileName ? ` · Resume: ${app.resumeFileName}` : ''}
                      </p>
                      {app.recruiterNotes && (
                        <p className="text-xs text-slate-600 mt-2">
                          Hiring note: {app.recruiterNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <StatusDisplay status={app.status} />
                      <button
                        type="button"
                        onClick={() => onNavigate(`/jobs/${app.jobId}`)}
                        className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
                      >
                        View Role
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-navy-900">
                Bookmarked Opportunities
              </h2>
            </div>

            {savedJobs.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  No saved jobs yet. Bookmark interesting openings while browsing.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/jobs')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  Browse Jobs
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {savedJobs.map((saved) => {
                  const liveJob = jobs.find((j) => j.id === saved.jobId);
                  return (
                    <div
                      key={saved.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/jobs/${saved.jobId}`)}
                          className="font-display text-base font-bold text-slate-900 hover:text-blue-600 text-left"
                        >
                          {saved.jobTitle}
                        </button>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {saved.companyName} · {saved.location} · {saved.employmentType} ·{' '}
                          <span className="font-mono tabular-nums">{saved.salaryRange}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {liveJob && (
                          <button
                            type="button"
                            onClick={() => onNavigate(`/jobs/${saved.jobId}`)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                          >
                            Apply
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await onUnsaveJob(saved.jobId);
                            setSavedJobs((prev) => prev.filter((s) => s.id !== saved.id));
                          }}
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                          aria-label="Remove saved job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                Candidate Career Profile
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Recruiters review this information alongside your resume when evaluating your application.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Professional Headline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Senior Full Stack TypeScript Engineer"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="San Francisco, CA / Remote"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Years of Experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Skills ({skills.length}/25)
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add skill (e.g. TypeScript, PostgreSQL, React)"
                  className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-100 text-slate-800 rounded-md border border-slate-200"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((s) => s !== skill))}
                      aria-label={`Remove ${skill}`}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Education
                </label>
                <input
                  type="text"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  placeholder="B.Tech Information Technology"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Portfolio or GitHub URL
                </label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Professional Summary
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Summarize your technical focus and career objectives..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Experience Highlights
              </label>
              <textarea
                rows={4}
                value={experienceSummary}
                onChange={(e) => setExperienceSummary(e.target.value)}
                placeholder="Detail recent roles, shipped systems, and measurable impact..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
              >
                {savingProfile ? 'Saving...' : 'Save Candidate Profile'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'resumes' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Secure Resume Vault
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Upload PDF, DOC, DOCX, or TXT files (up to 5 MB). Only you and recruiters you apply to can download your files.
                </p>
              </div>

              <label className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto">
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{uploadingResume ? 'Uploading...' : 'Upload Resume'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  disabled={uploadingResume}
                  onChange={handleResumeUpload}
                  className="hidden"
                />
              </label>
            </div>

            {resumes.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-50 border border-slate-200 text-center text-sm text-slate-600">
                No resumes uploaded yet. Upload your CV above to attach it when applying to jobs.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {resumes.map((r) => (
                  <div
                    key={r.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {r.fileName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {Math.max(1, Math.round(r.fileSize / 1024))} KB
                          {candidateProfile?.activeResumeId === r.id ? ' · Active Default' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(r)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteResume(r.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                        aria-label={`Delete ${r.fileName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
