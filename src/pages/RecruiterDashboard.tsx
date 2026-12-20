import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  Building2,
  Download,
  Edit3,
  Eye,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import {
  createOrUpdateJob,
  deleteJobPosting,
  fetchCandidateForRecruiter,
  fetchRecruiterApplications,
  fetchRecruiterCompanies,
  fetchRecruiterJobs,
  seedSampleMarketplaceOnce,
  updateApplicationStatus,
  upsertRecruiterCompany,
} from '../lib/firestoreService.ts';
import { JOB_CATEGORIES } from '../data/demoCatalog.ts';
import { AnimatedCounter } from '../components/AnimatedCounter.tsx';
import type {
  Application,
  ApplicationStatus,
  CandidateProfile,
  Company,
  EmploymentType,
  ExperienceLevel,
  Job,
  JobStatus,
  WorkMode,
} from '../types/careerhub.ts';

interface RecruiterDashboardProps {
  onNavigate: (to: string) => void;
  onMarketplaceChanged: () => Promise<void>;
}

type TabKey = 'jobs' | 'applicants' | 'company';

const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Rejected',
  'Selected',
];

export function RecruiterDashboard({
  onNavigate,
  onMarketplaceChanged,
}: RecruiterDashboardProps) {
  const { firebaseUser, userAccount, recruiterProfile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('jobs');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Company form
  const activeCompany = companies[0] || null;
  const [compName, setCompName] = useState('');
  const [compIndustry, setCompIndustry] = useState('Software & Cloud');
  const [compLocation, setCompLocation] = useState('San Francisco, CA');
  const [compSize, setCompSize] = useState('50–200 employees');
  const [compWebsite, setCompWebsite] = useState('');
  const [compFounded, setCompFounded] = useState(2021);
  const [compDescription, setCompDescription] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);

  // Job composer modal
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | undefined>(undefined);
  const [jobTitle, setJobTitle] = useState('');
  const [jobCategory, setJobCategory] = useState(JOB_CATEGORIES[0].name);
  const [jobLocation, setJobLocation] = useState('Remote');
  const [jobWorkMode, setJobWorkMode] = useState<WorkMode>('Remote');
  const [jobEmploymentType, setJobEmploymentType] = useState<EmploymentType>('Full-time');
  const [jobExperienceLevel, setJobExperienceLevel] = useState<ExperienceLevel>('Mid');
  const [salaryMin, setSalaryMin] = useState(110000);
  const [salaryMax, setSalaryMax] = useState(150000);
  const [jobDescription, setJobDescription] = useState('');
  const [jobResponsibilities, setJobResponsibilities] = useState('');
  const [jobRequirements, setJobRequirements] = useState('');
  const [jobSkills, setJobSkills] = useState('TypeScript, React, Node.js');
  const [jobStatus, setJobStatus] = useState<JobStatus>('Active');
  const [jobFeatured, setJobFeatured] = useState(true);
  const [savingJob, setSavingJob] = useState(false);

  // Applicant inspection
  const [filterJobId, setFilterJobId] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [inspectedCandidate, setInspectedCandidate] = useState<CandidateProfile | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);

  const loadRecruiterWorkspace = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [compList, jobList, appList] = await Promise.all([
        fetchRecruiterCompanies(firebaseUser.uid),
        fetchRecruiterJobs(firebaseUser.uid),
        fetchRecruiterApplications(firebaseUser.uid),
      ]);
      setCompanies(compList);
      setJobs(jobList);
      setApplications(appList);
      if (compList[0]) {
        const c = compList[0];
        setCompName(c.name);
        setCompIndustry(c.industry);
        setCompLocation(c.location);
        setCompSize(c.size);
        setCompWebsite(c.website || '');
        setCompFounded(c.foundedYear || 2021);
        setCompDescription(c.description);
      } else if (recruiterProfile?.companyName) {
        setCompName(recruiterProfile.companyName);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load recruiter workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecruiterWorkspace();
  }, [firebaseUser?.uid]);

  const handleSaveCompany = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingCompany(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const updated = await upsertRecruiterCompany({
        uid: firebaseUser.uid,
        companyId: activeCompany?.id,
        name: compName,
        industry: compIndustry,
        location: compLocation,
        size: compSize,
        website: compWebsite,
        foundedYear: compFounded,
        description: compDescription,
      });
      setCompanies([updated]);
      await refreshProfile();
      await onMarketplaceChanged();
      setFeedback('Company profile saved and synced.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save company profile.');
    } finally {
      setSavingCompany(false);
    }
  };

  const openNewJobModal = () => {
    if (!activeCompany) {
      setErrorMsg('Create your Company Profile first before publishing a job posting.');
      setActiveTab('company');
      return;
    }
    setEditingJobId(undefined);
    setJobTitle('');
    setJobCategory(JOB_CATEGORIES[0].name);
    setJobLocation(activeCompany.location || 'Remote');
    setJobWorkMode('Hybrid');
    setJobEmploymentType('Full-time');
    setJobExperienceLevel('Mid');
    setSalaryMin(120000);
    setSalaryMax(160000);
    setJobDescription('');
    setJobResponsibilities('');
    setJobRequirements('');
    setJobSkills('TypeScript, React, Node.js');
    setJobStatus('Active');
    setJobFeatured(true);
    setJobModalOpen(true);
  };

  const openEditJobModal = (job: Job) => {
    setEditingJobId(job.id);
    setJobTitle(job.title);
    setJobCategory(job.category);
    setJobLocation(job.location);
    setJobWorkMode(job.workMode);
    setJobEmploymentType(job.employmentType);
    setJobExperienceLevel(job.experienceLevel);
    setSalaryMin(job.salaryMin);
    setSalaryMax(job.salaryMax);
    setJobDescription(job.description);
    setJobResponsibilities(job.responsibilities.join('\n'));
    setJobRequirements(job.requirements.join('\n'));
    setJobSkills(job.skills.join(', '));
    setJobStatus(job.status);
    setJobFeatured(job.isFeatured);
    setJobModalOpen(true);
  };

  const handleSaveJob = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeCompany) return;
    setSavingJob(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const saved = await createOrUpdateJob({
        recruiterId: firebaseUser.uid,
        company: activeCompany,
        jobId: editingJobId,
        title: jobTitle,
        category: jobCategory,
        location: jobLocation,
        workMode: jobWorkMode,
        employmentType: jobEmploymentType,
        experienceLevel: jobExperienceLevel,
        salaryMin,
        salaryMax,
        currency: 'USD',
        description: jobDescription,
        responsibilities: jobResponsibilities
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: jobRequirements
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        skills: jobSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        status: jobStatus,
        isFeatured: jobFeatured,
      });

      setJobs((prev) => {
        const exists = prev.some((j) => j.id === saved.id);
        return exists ? prev.map((j) => (j.id === saved.id ? saved : j)) : [saved, ...prev];
      });
      await onMarketplaceChanged();
      setJobModalOpen(false);
      setFeedback(editingJobId ? 'Job posting updated.' : 'New job posting published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save job posting.');
    } finally {
      setSavingJob(false);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    setErrorMsg(null);
    try {
      await deleteJobPosting(jobId);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      await onMarketplaceChanged();
      setFeedback('Job posting deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete job posting.');
    }
  };

  const handleInspectApplicant = async (app: Application) => {
    setSelectedApp(app);
    setNotesDraft(app.recruiterNotes || '');
    setInspectedCandidate(null);
    try {
      const profile = await fetchCandidateForRecruiter(app.candidateId);
      setInspectedCandidate(profile);
    } catch {
      // Applicant snapshot fields remain visible even if optional profile lookup is absent
    }
  };

  const handleStatusChange = async (app: Application, nextStatus: ApplicationStatus) => {
    setUpdatingStatus(true);
    setErrorMsg(null);
    try {
      await updateApplicationStatus({
        applicationId: app.id,
        status: nextStatus,
        recruiterNotes: notesDraft,
      });
      setApplications((prev) =>
        prev.map((item) =>
          item.id === app.id
            ? { ...item, status: nextStatus, recruiterNotes: notesDraft }
            : item,
        ),
      );
      setSelectedApp((prev) =>
        prev && prev.id === app.id
          ? { ...prev, status: nextStatus, recruiterNotes: notesDraft }
          : prev,
      );
      setFeedback(`Application marked as ${nextStatus}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update application status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDownloadApplicantResume = async (app: Application) => {
    if (!app.resumeUrl) return;
    setErrorMsg(null);
    try {
      const resp = await authFetch(app.resumeUrl);
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(body.error || 'Resume file unavailable');
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = app.resumeFileName || 'candidate-resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to download candidate resume.');
    }
  };

  const handleSeedSamples = async () => {
    if (!firebaseUser) return;
    setSeedingSample(true);
    setErrorMsg(null);
    try {
      const didSeed = await seedSampleMarketplaceOnce(firebaseUser.uid);
      if (didSeed) {
        await loadRecruiterWorkspace();
        await onMarketplaceChanged();
        setFeedback('Published sample company and 4 live openings to Firestore.');
      } else {
        setFeedback('Sample marketplace roles have already been published.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to seed sample listings.');
    } finally {
      setSeedingSample(false);
    }
  };

  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      if (filterJobId !== 'All' && a.jobId !== filterJobId) return false;
      if (filterStatus !== 'All' && a.status !== filterStatus) return false;
      return true;
    });
  }, [applications, filterJobId, filterStatus]);

  const activeJobsCount = jobs.filter((j) => j.status === 'Active').length;
  const shortlistedCount = applications.filter((a) => a.status === 'Shortlisted').length;
  const selectedCount = applications.filter((a) => a.status === 'Selected').length;

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 mb-1">Recruiter Workspace</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              {activeCompany?.name || userAccount?.fullName || 'Hiring Studio'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {jobs.length === 0 && (
              <button
                type="button"
                disabled={seedingSample}
                onClick={handleSeedSamples}
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>{seedingSample ? 'Publishing...' : 'Publish Sample Roles'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openNewJobModal}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Post New Job</span>
            </button>
          </div>
        </div>

        {/* Recruitment Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Active Openings</p>
            <p className="font-display text-2xl font-extrabold text-navy-900">
              <AnimatedCounter target={activeJobsCount} />
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Total Applicants</p>
            <p className="font-display text-2xl font-extrabold text-blue-600">
              <AnimatedCounter target={applications.length} />
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Shortlisted Candidates</p>
            <p className="font-display text-2xl font-extrabold text-navy-900">
              <AnimatedCounter target={shortlistedCount} />
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 mb-1">Selected / Offers</p>
            <p className="font-display text-2xl font-extrabold text-emerald-700">
              <AnimatedCounter target={selectedCount} />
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

        {/* Segmented Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto max-w-full w-fit">
          {[
            { id: 'jobs' as TabKey, label: 'Posted Jobs', icon: Briefcase },
            { id: 'applicants' as TabKey, label: 'Applicants', icon: Users },
            { id: 'company' as TabKey, label: 'Company Profile', icon: Building2 },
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

        {/* Tab 1: Posted Jobs */}
        {activeTab === 'jobs' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-navy-900">
                Your Job Requisitions
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {jobs.length} total
              </span>
            </div>

            {loading ? (
              <div className="p-8 text-sm text-slate-500">Loading job postings...</div>
            ) : jobs.length === 0 ? (
              <div className="p-10 text-center space-y-4">
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {activeCompany
                    ? 'No job postings created yet. Publish your first role to start receiving candidate applications.'
                    : 'Start by saving your Company Profile, or publish sample roles to preview the pipeline.'}
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={openNewJobModal}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                  >
                    Create Job Posting
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/jobs/${job.id}`)}
                        className="font-display text-base font-bold text-slate-900 hover:text-blue-600 text-left truncate block"
                      >
                        {job.title}
                      </button>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {job.location} · {job.workMode} · {job.employmentType} · Status:{' '}
                        <strong className="text-slate-800">{job.status}</strong> ·{' '}
                        <span className="font-mono tabular-nums">
                          {job.applicantsCount} applicants
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setFilterJobId(job.id);
                          setActiveTab('applicants');
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                      >
                        Applicants
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditJobModal(job)}
                        aria-label={`Edit ${job.title}`}
                        className="p-2 text-slate-500 hover:text-navy-900 rounded-lg"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteJob(job.id)}
                        aria-label={`Delete ${job.title}`}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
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

        {/* Tab 2: Applicants Pipeline */}
        {activeTab === 'applicants' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-navy-900">
                Candidate Applications
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterJobId}
                  onChange={(e) => setFilterJobId(e.target.value)}
                  aria-label="Filter applicants by job"
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="All">All Jobs</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  aria-label="Filter applicants by status"
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="All">All Statuses</option>
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredApplications.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-600">
                No applications match the selected filter yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredApplications.map((app) => (
                  <div
                    key={app.id}
                    className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-slate-900">
                        {app.candidateName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Applied for <strong className="text-slate-700">{app.jobTitle}</strong> ·{' '}
                        {app.candidateEmail}
                        {app.candidateSkills.length > 0
                          ? ` · ${app.candidateSkills.slice(0, 4).join(', ')}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-semibold text-navy-900">{app.status}</span>
                      {app.resumeUrl && (
                        <button
                          type="button"
                          onClick={() => handleDownloadApplicantResume(app)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Resume</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleInspectApplicant(app)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Review</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Company Profile */}
        {activeTab === 'company' && (
          <form
            onSubmit={handleSaveCompany}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                Employer Organization Profile
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Shown publicly on the Companies directory and alongside every job you publish.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  placeholder="Acme Cloud Engineering"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Industry
                </label>
                <input
                  type="text"
                  required
                  value={compIndustry}
                  onChange={(e) => setCompIndustry(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Headquarters Location
                </label>
                <input
                  type="text"
                  required
                  value={compLocation}
                  onChange={(e) => setCompLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Company Size
                </label>
                <select
                  value={compSize}
                  onChange={(e) => setCompSize(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="1–50 employees">1–50 employees</option>
                  <option value="50–200 employees">50–200 employees</option>
                  <option value="250–500 employees">250–500 employees</option>
                  <option value="500–1,000 employees">500–1,000 employees</option>
                  <option value="1,000+ employees">1,000+ employees</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Website URL
                </label>
                <input
                  type="url"
                  value={compWebsite}
                  onChange={(e) => setCompWebsite(e.target.value)}
                  placeholder="https://company.example.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Founded Year
                </label>
                <input
                  type="number"
                  min={1800}
                  max={2030}
                  value={compFounded}
                  onChange={(e) => setCompFounded(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Company Overview
              </label>
              <textarea
                rows={4}
                required
                value={compDescription}
                onChange={(e) => setCompDescription(e.target.value)}
                placeholder="Describe your company mission, engineering culture, and products..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingCompany}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
              >
                {savingCompany ? 'Saving...' : 'Save Company Profile'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Job Create / Edit Modal */}
      <AnimatePresence>
        {jobModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="font-display text-xl font-bold text-navy-900">
                  {editingJobId ? 'Edit Job Posting' : 'Publish New Job Posting'}
                </h2>
                <button
                  type="button"
                  onClick={() => setJobModalOpen(false)}
                  aria-label="Close job editor"
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveJob} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Job Title
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Senior Backend TypeScript Engineer"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      value={jobCategory}
                      onChange={(e) => setJobCategory(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      {JOB_CATEGORIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      required
                      value={jobLocation}
                      onChange={(e) => setJobLocation(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Work Mode
                    </label>
                    <select
                      value={jobWorkMode}
                      onChange={(e) => setJobWorkMode(e.target.value as WorkMode)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="Remote">Remote</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="On-site">On-site</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Employment Type
                    </label>
                    <select
                      value={jobEmploymentType}
                      onChange={(e) => setJobEmploymentType(e.target.value as EmploymentType)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Contract">Contract</option>
                      <option value="Internship">Internship</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Experience Level
                    </label>
                    <select
                      value={jobExperienceLevel}
                      onChange={(e) => setJobExperienceLevel(e.target.value as ExperienceLevel)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="Entry">Entry</option>
                      <option value="Mid">Mid</option>
                      <option value="Senior">Senior</option>
                      <option value="Lead">Lead</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Listing Status
                    </label>
                    <select
                      value={jobStatus}
                      onChange={(e) => setJobStatus(e.target.value as JobStatus)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      <option value="Active">Active</option>
                      <option value="Paused">Paused</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Minimum Salary (USD)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={salaryMin}
                      onChange={(e) => setSalaryMin(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Maximum Salary (USD)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={salaryMax}
                      onChange={(e) => setSalaryMax(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={jobSkills}
                    onChange={(e) => setJobSkills(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Role Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Responsibilities (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={jobResponsibilities}
                      onChange={(e) => setJobResponsibilities(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Requirements (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={jobRequirements}
                      onChange={(e) => setJobRequirements(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={jobFeatured}
                    onChange={(e) => setJobFeatured(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Highlight in Featured Opportunities</span>
                </label>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setJobModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingJob}
                    className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
                  >
                    {savingJob ? 'Saving...' : editingJobId ? 'Save Changes' : 'Publish Job'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Candidate Inspection & Status Modal */}
      <AnimatePresence>
        {selectedApp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl my-8"
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 mb-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-navy-900">
                    {selectedApp.candidateName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedApp.candidateHeadline || 'Candidate'} · {selectedApp.candidateEmail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  aria-label="Close applicant review"
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1">Applied Position</p>
                  <p className="font-semibold text-slate-900">{selectedApp.jobTitle}</p>
                </div>

                {selectedApp.coverNote && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">Cover Note</p>
                    <p className="text-slate-700 bg-slate-50 p-3.5 rounded-lg border border-slate-200 leading-relaxed">
                      {selectedApp.coverNote}
                    </p>
                  </div>
                )}

                {inspectedCandidate && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <p className="font-semibold text-slate-900">
                      Experience: {inspectedCandidate.experienceYears} years ·{' '}
                      {inspectedCandidate.location}
                    </p>
                    {inspectedCandidate.education && (
                      <p className="text-slate-600">Education: {inspectedCandidate.education}</p>
                    )}
                    {inspectedCandidate.experienceSummary && (
                      <p className="text-slate-700 leading-relaxed">
                        {inspectedCandidate.experienceSummary}
                      </p>
                    )}
                    {inspectedCandidate.portfolioUrl && (
                      <a
                        href={inspectedCandidate.portfolioUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 font-semibold hover:underline inline-block"
                      >
                        View Candidate Portfolio
                      </a>
                    )}
                  </div>
                )}

                {selectedApp.resumeUrl && (
                  <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200">
                    <span className="text-xs font-medium text-slate-700 truncate">
                      Resume: {selectedApp.resumeFileName || 'Attached file'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadApplicantResume(selectedApp)}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recruiter Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    disabled={
                      selectedApp.status === 'Rejected' || selectedApp.status === 'Selected'
                    }
                    placeholder="Add interview feedback or next-step notes..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    Update Pipeline Stage
                    {(selectedApp.status === 'Rejected' || selectedApp.status === 'Selected') &&
                      ' (Finalized)'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {APPLICATION_STATUSES.map((st) => {
                      const isCurrent = selectedApp.status === st;
                      const isLocked =
                        selectedApp.status === 'Rejected' || selectedApp.status === 'Selected';
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={updatingStatus || isLocked || isCurrent}
                          onClick={() => handleStatusChange(selectedApp, st)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                            isCurrent
                              ? 'bg-navy-900 text-white border-navy-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-blue-500 disabled:opacity-50'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
