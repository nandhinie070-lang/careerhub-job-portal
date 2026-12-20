import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Briefcase, MapPin, Search, ShieldCheck, CheckCircle2 } from 'lucide-react';
import {
  GENERATED_IMAGES,
  JOB_CATEGORIES,
  TESTIMONIALS,
} from '../data/demoCatalog.ts';
import type { Company, Job } from '../types/careerhub.ts';
import { AnimatedCounter } from '../components/AnimatedCounter.tsx';
import { JobCard } from '../components/JobCard.tsx';
import { CompanyCard } from '../components/CompanyCard.tsx';

interface HomePageProps {
  jobs: Job[];
  companies: Company[];
  savedJobIds: Set<string>;
  appliedJobIds: Set<string>;
  onNavigate: (to: string) => void;
  onToggleSave: (job: Job) => void;
}

export function HomePage({
  jobs,
  companies,
  savedJobIds,
  appliedJobIds,
  onNavigate,
  onToggleSave,
}: HomePageProps) {
  const [queryText, setQueryText] = useState('');
  const [locationText, setLocationText] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const featuredJobs = jobs.filter((j) => j.status === 'Active').slice(0, 6);
  const featuredCompanies = companies.slice(0, 4);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
    if (locationText.trim()) params.set('location', locationText.trim());
    const qs = params.toString();
    onNavigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  return (
    <div className="bg-slate-50">
      {/* 1. Animated Navy & Electric Blue Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
        {/* Ambient Moving Decorative Gradient Elements */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl animate-float-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 w-80 h-80 rounded-full bg-blue-400/15 blur-3xl animate-float-subtle"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-blue-300 tracking-wide mb-4">
                Discover Opportunities. Build Your Future.
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
              >
                Where high-impact talent meets verified engineering teams.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed mb-8">
                Search transparent compensation bands, track every application stage in real time, and connect directly with hiring managers across technology, design, and product teams.
              </p>

              {/* Job Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="bg-white/95 backdrop-blur-md p-2 rounded-xl shadow-2xl shadow-navy-950/40 border border-white/20 flex flex-col sm:flex-row gap-2 max-w-2xl"
              >
                <div className="flex-1 flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    placeholder="Role title, skill, or company"
                    aria-label="Search job title, skill, or company"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="sm:w-48 flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="City or Remote"
                    aria-label="Filter by location"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
                >
                  Search Jobs
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  Verified employer profiles
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  Live application stage tracking
                </span>
              </div>
            </motion.div>

            {/* Right Visual Column with Architectural Media & Floating Job Preview Cards */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5 relative min-h-[340px] lg:min-h-[420px]"
            >
              <div className="relative h-full w-full rounded-2xl overflow-hidden border border-white/15 bg-navy-800 shadow-2xl">
                {!heroImgFailed ? (
                  <img
                    src={GENERATED_IMAGES.heroWorkspace}
                    alt="Modern technology studio headquarters"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-navy-800 to-blue-900 p-8">
                    <Briefcase className="w-16 h-16 text-blue-300/60" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/30 to-transparent" />

                {/* Floating Animated Job Card 1 */}
                {featuredJobs[0] && (
                  <div className="absolute bottom-5 left-5 right-5 sm:right-auto sm:w-80 bg-white/95 backdrop-blur-md text-slate-900 rounded-xl p-4 shadow-xl border border-white/40 animate-float-slow">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-blue-700">
                        {featuredJobs[0].companyName}
                      </span>
                      <span className="font-mono text-xs font-semibold text-navy-900 tabular-nums">
                        ${Math.round(featuredJobs[0].salaryMin / 1000)}k–${Math.round(featuredJobs[0].salaryMax / 1000)}k
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-slate-900 truncate mb-1">
                      {featuredJobs[0].title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {featuredJobs[0].location} · {featuredJobs[0].workMode}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Platform Statistics Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-navy-900">
                <AnimatedCounter target={1420} suffix="+" />
              </p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">Active Open Roles</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-navy-900">
                <AnimatedCounter target={380} suffix="+" />
              </p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">Verified Hiring Teams</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-navy-900">
                <AnimatedCounter target={28500} suffix="+" />
              </p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">Candidate Profiles</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-blue-600">
                <AnimatedCounter target={72} suffix=" hrs" />
              </p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">Median First Response</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Job Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              Featured Opportunities
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Curated roles with transparent salary ranges and direct recruiter review.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/jobs')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
          >
            <span>Browse All Jobs</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredJobs.map((job, idx) => (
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
      </section>

      {/* 4. Job Categories */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              Explore by Discipline
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Jump directly into specialized engineering, product, and operational tracks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {JOB_CATEGORIES.map((cat, idx) => (
              <motion.button
                key={cat.name}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                whileHover={{ y: -2 }}
                onClick={() => onNavigate(`/jobs?category=${encodeURIComponent(cat.name)}`)}
                className="text-left p-6 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50/50 hover:bg-white transition-all group"
              >
                <div className="flex items-center justify-between gap-4 mb-2">
                  <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {cat.name}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    {cat.openCount} roles
                  </span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{cat.summary}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Popular Companies */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              Hiring Organizations
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Teams actively reviewing applications and publishing open requisitions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/companies')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
          >
            <span>All Companies</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredCompanies.map((company, idx) => {
            const count = jobs.filter(
              (j) => j.companyName === company.name && j.status === 'Active',
            ).length;
            return (
              <CompanyCard
                key={company.id}
                company={company}
                openRolesCount={count}
                index={idx}
                onExploreJobs={(name) => onNavigate(`/jobs?q=${encodeURIComponent(name)}`)}
              />
            );
          })}
        </div>
      </section>

      {/* 6. How CareerHub Works */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
                  How CareerHub Works
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-2">
                  Built to replace opaque job boards with structured hiring accountability.
                </p>
              </div>

              <div className="space-y-6">
                <div className="pb-6 border-b border-slate-100">
                  <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                    01. Build a Verified Profile & Resume
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Candidates document core skills, years of experience, and upload validated PDF or DOCX resumes securely to apply in seconds.
                  </p>
                </div>

                <div className="pb-6 border-b border-slate-100">
                  <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                    02. Apply Directly With Duplicate Protection
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Submit tailored cover notes directly to the hiring team. CareerHub enforces single-submission integrity and instant dashboard visibility.
                  </p>
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                    03. Track Every Decision Stage Live
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Recruiters review resumes, shortlist top candidates, and update statuses from Applied through Under Review, Shortlisted, and Selected.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-slate-100 aspect-[4/3]">
                <img
                  src={GENERATED_IMAGES.recruiterCollab}
                  alt="Hiring directors reviewing candidate profiles together"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Attributable Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
            Trusted by Candidates & Talent Leaders
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            Real outcomes from professionals and recruiting teams using CareerHub.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item, idx) => (
            <motion.blockquote
              key={item.name}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: idx * 0.06 }}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <p className="text-sm text-slate-700 leading-relaxed mb-6">“{item.quote}”</p>
              <footer className="pt-4 border-t border-slate-100 flex items-center gap-3">
                {idx === 0 ? (
                  <img
                    src={GENERATED_IMAGES.candidatePortrait}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-navy-900 text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {item.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {item.role} · {item.company}
                  </p>
                </div>
              </footer>
            </motion.blockquote>
          ))}
        </div>
      </section>

      {/* 8. Dual-Path Call-to-Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-blue-900 rounded-2xl p-8 sm:p-12 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-xl">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-3">
              Ready to take your next career or hiring step?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Join CareerHub as a candidate to build your profile and track applications, or register as a recruiter to publish openings and manage applicants.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/candidate/register')}
              className="px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
            >
              Join as Candidate
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/recruiter/register')}
              className="px-6 py-3 text-sm font-semibold text-navy-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              Hire on CareerHub
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
