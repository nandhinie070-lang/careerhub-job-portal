import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Company, Job } from '../types/careerhub.ts';
import { CompanyCard } from '../components/CompanyCard.tsx';

interface CompaniesPageProps {
  companies: Company[];
  jobs: Job[];
  onNavigate: (to: string) => void;
}

export function CompaniesPage({ companies, jobs, onNavigate }: CompaniesPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [industryFilter, setIndustryFilter] = useState('All');

  const industries = useMemo(() => {
    const set = new Set<string>(['All']);
    companies.forEach((c) => set.add(c.industry));
    return Array.from(set);
  }, [companies]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return companies.filter((c) => {
      if (industryFilter !== 'All' && c.industry !== industryFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.industry} ${c.location} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [companies, searchTerm, industryFilter]);

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
            Verified Hiring Organizations
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mb-8">
            Explore engineering-led teams, product studios, and fast-scaling employers actively hiring on CareerHub.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 max-w-2xl bg-white p-2 rounded-xl shadow-lg">
            <div className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search company name, industry, or city..."
                aria-label="Search companies"
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              aria-label="Filter by industry"
              className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind === 'All' ? 'All Industries' : ind}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((company, idx) => {
            const openCount = jobs.filter(
              (j) => j.companyName === company.name && j.status === 'Active',
            ).length;
            return (
              <CompanyCard
                key={company.id}
                company={company}
                openRolesCount={openCount}
                index={idx}
                onExploreJobs={(name) => onNavigate(`/jobs?q=${encodeURIComponent(name)}`)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
