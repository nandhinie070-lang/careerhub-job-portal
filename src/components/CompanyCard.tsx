import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import type { Company } from '../types/careerhub.ts';

interface CompanyCardProps {
  company: Company;
  openRolesCount: number;
  index?: number;
  onExploreJobs: (companyName: string) => void;
}

export function CompanyCard({
  company,
  openRolesCount,
  index = 0,
  onExploreJobs,
}: CompanyCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.06, 0.25) }}
      whileHover={{ y: -3 }}
      className="bg-white border border-slate-200 hover:border-blue-400/80 rounded-xl p-6 transition-all duration-200 hover:shadow-lg hover:shadow-blue-950/5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center gap-4 mb-4">
          <div
            className="w-12 h-12 rounded-xl text-white font-display font-bold text-base flex items-center justify-center shrink-0"
            style={{ backgroundColor: company.accentColor || '#0a1936' }}
          >
            {company.logoInitials}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-slate-900 truncate">
              {company.name}
            </h3>
            <p className="text-xs text-slate-500 truncate">
              {company.industry} · {company.location}
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mb-5">
          {company.description}
        </p>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4 text-xs">
        <span className="text-slate-500">
          {company.size} ·{' '}
          <strong className="font-mono text-navy-900 tabular-nums">{openRolesCount}</strong> open{' '}
          {openRolesCount === 1 ? 'role' : 'roles'}
        </span>

        <button
          type="button"
          onClick={() => onExploreJobs(company.name)}
          className="font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <span>View Jobs</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </motion.article>
  );
}
