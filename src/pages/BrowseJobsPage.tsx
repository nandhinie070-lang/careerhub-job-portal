import { useEffect, useMemo, useState } from 'react';
import { Search, MapPin, RotateCcw } from 'lucide-react';
import { JOB_CATEGORIES } from '../data/demoCatalog.ts';
import type { Job } from '../types/careerhub.ts';
import { JobCard } from '../components/JobCard.tsx';
import { SkeletonCard } from '../components/SkeletonCard.tsx';

interface BrowseJobsPageProps {
  jobs: Job[];
  loading: boolean;
  initialSearch: string;
  savedJobIds: Set<string>;
  appliedJobIds: Set<string>;
  onNavigate: (to: string) => void;
  onToggleSave: (job: Job) => void;
}

const EMPLOYMENT_TYPES = ['All', 'Full-time', 'Part-time', 'Contract', 'Internship'];
const EXPERIENCE_LEVELS = ['All', 'Entry', 'Mid', 'Senior', 'Lead'];
const WORK_MODES = ['All', 'Remote', 'Hybrid', 'On-site'];

export function BrowseJobsPage({
  jobs,
  loading,
  initialSearch,
  savedJobIds,
  appliedJobIds,
  onNavigate,
  onToggleSave,
}: BrowseJobsPageProps) {
  const params = new URLSearchParams(initialSearch);
  const [queryText, setQueryText] = useState(params.get('q') || '');
  const [locationFilter, setLocationFilter] = useState(params.get('location') || '');
  const [categoryFilter, setCategoryFilter] = useState(params.get('category') || 'All');
  const [employmentFilter, setEmploymentFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');
  const [workModeFilter, setWorkModeFilter] = useState('All');

  useEffect(() => {
    const p = new URLSearchParams(initialSearch);
    if (p.has('q')) setQueryText(p.get('q') || '');
    if (p.has('location')) setLocationFilter(p.get('location') || '');
    if (p.has('category')) setCategoryFilter(p.get('category') || 'All');
  }, [initialSearch]);

  const filteredJobs = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    return jobs.filter((job) => {
      if (job.status !== 'Active') return false;
      if (q) {
        const hay = `${job.title} ${job.companyName} ${job.category} ${job.skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (loc) {
        const locHay = `${job.location} ${job.workMode}`.toLowerCase();
        if (!locHay.includes(loc)) return false;
      }
      if (categoryFilter !== 'All' && job.category !== categoryFilter) return false;
      if (employmentFilter !== 'All' && job.employmentType !== employmentFilter) return false;
      if (experienceFilter !== 'All' && job.experienceLevel !== experienceFilter) return false;
      if (workModeFilter !== 'All' && job.workMode !== workModeFilter) return false;
      return true;
    });
  }, [
    jobs,
    queryText,
    locationFilter,
    categoryFilter,
    employmentFilter,
    experienceFilter,
    workModeFilter,
  ]);

  const resetFilters = () => {
    setQueryText('');
    setLocationFilter('');
    setCategoryFilter('All');
    setEmploymentFilter('All');
    setExperienceFilter('All');
    setWorkModeFilter('All');
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      {/* Search Header */}
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
            Browse Open Opportunities
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mb-8">
            Filter active roles by discipline, experience level, employment type, and workplace model.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-2.5 rounded-xl shadow-lg">
            <div className="md:col-span-5 flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search title, skill, or company..."
                aria-label="Search job title, skill, or company"
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="md:col-span-4 flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="City, state, or Remote..."
                aria-label="Filter by location"
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="w-full h-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Categories</option>
                {JOB_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            {/* Employment Type Segmented Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
              {EMPLOYMENT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setEmploymentFilter(type)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    employmentFilter === type
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Experience Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
              {EXPERIENCE_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setExperienceFilter(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    experienceFilter === lvl
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>

            {/* Work Mode Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
              {WORK_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setWorkModeFilter(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    workModeFilter === mode
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode === 'All' ? 'All Modes' : mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <span className="text-sm text-slate-600">
              <strong className="font-mono text-navy-900 tabular-nums">
                {filteredJobs.length}
              </strong>{' '}
              {filteredJobs.length === 1 ? 'role' : 'roles'} matching
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center max-w-xl mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
              No roles match your current filters
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              Try clearing a location or experience filter to view all open positions across CareerHub.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map((job, idx) => (
              <JobCard
                key={job.id}
                job={job}
                index={idx}
                isSaved={savedJobIds.has(job.id)}
                isApplied={appliedJobIds.has(job.id)}
                onSelect={(id) => onNavigate(`/jobs/${id}`)}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
