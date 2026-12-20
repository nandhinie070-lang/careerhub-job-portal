import { motion } from 'motion/react';
import { ArrowUpRight, Bookmark, Check } from 'lucide-react';
import type { Job } from '../types/careerhub.ts';

interface JobCardProps {
  job: Job;
  index?: number;
  isSaved?: boolean;
  isApplied?: boolean;
  onSelect: (jobId: string) => void;
  onToggleSave?: (job: Job) => void;
}

export function JobCard({
  job,
  index = 0,
  isSaved = false,
  isApplied = false,
  onSelect,
  onToggleSave,
}: JobCardProps) {
  const salaryFormatted = `${job.currency} ${Math.round(job.salaryMin / 1000)}k–${Math.round(
    job.salaryMax / 1000,
  )}k`;

  const initials = job.companyName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.25) }}
      whileHover={{ y: -3 }}
      className="group bg-white border border-slate-200 hover:border-blue-400/80 rounded-xl p-6 transition-all duration-200 hover:shadow-lg hover:shadow-blue-950/5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-navy-900 text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
              {initials || 'CH'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{job.companyName}</p>
              <p className="text-xs text-slate-500 truncate">
                {job.companyIndustry}
                {job.isDemo ? ' · Sample Listing' : ''}
              </p>
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(job);
              }}
              aria-label={isSaved ? 'Remove job bookmark' : 'Save job'}
              className={`p-2 rounded-lg border transition-colors shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center ${
                isSaved
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(job.id)}
          className="text-left w-full group/title focus-visible:outline-none"
        >
          <h3 className="font-display text-lg font-bold text-slate-900 group-hover/title:text-blue-600 transition-colors leading-snug mb-2">
            {job.title}
          </h3>
        </button>

        {/* Zero-pill unboxed metadata with typographic separators */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-4">
          <span>{job.location}</span>
          <span aria-hidden="true">·</span>
          <span>{job.workMode}</span>
          <span aria-hidden="true">·</span>
          <span>{job.employmentType}</span>
          <span aria-hidden="true">·</span>
          <span>{job.experienceLevel}</span>
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-4">
          {job.description}
        </p>

        <div className="text-xs text-slate-500 truncate mb-5">
          {job.skills.slice(0, 4).join(' · ')}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
        <div>
          <span className="font-mono text-sm font-semibold text-navy-900 tabular-nums">
            {salaryFormatted}
          </span>
          <span className="text-xs text-slate-400 ml-1.5">/ yr</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isApplied && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Applied
            </span>
          )}
          <button
            type="button"
            onClick={() => onSelect(job.id)}
            className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>View Role</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
