import { motion } from 'motion/react';
import { GENERATED_IMAGES } from '../data/demoCatalog.ts';

interface AboutPageProps {
  onNavigate: (to: string) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      <div className="bg-navy-900 text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="text-sm font-semibold text-blue-300 mb-3">About CAREERHUB</p>
          <h1
            className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl leading-[1.1] mb-5"
            style={{ textWrap: 'balance' }}
          >
            Built to make technical recruiting transparent, structured, and human.
          </h1>
          <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
            Discover Opportunities. Build Your Future. CareerHub connects candidates and hiring managers through verified profiles, clear salary disclosures, and real-time application tracking.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-6"
          >
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-slate-100 aspect-[4/3]">
              <img
                src={GENERATED_IMAGES.companyHq}
                alt="CareerHub modern technology campus"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>

          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
              Our Operating Principles
            </h2>
            <div className="space-y-5">
              <div className="pb-5 border-b border-slate-200">
                <h3 className="font-display text-base font-bold text-slate-900 mb-1">
                  01. Zero Black-Hole Applications
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every submitted application is tied to a verified recruiter workspace with explicit review stages from Applied through Selected.
                </p>
              </div>
              <div className="pb-5 border-b border-slate-200">
                <h3 className="font-display text-base font-bold text-slate-900 mb-1">
                  02. Role-Separated Security
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Candidate resumes and personal details remain isolated and accessible exclusively to the candidate and hiring teams they apply to.
                </p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 mb-1">
                  03. Upfront Compensation Clarity
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every listing includes clear location models, experience levels, and compensation bands before candidates invest time applying.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/jobs')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Explore Open Jobs
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="px-5 py-2.5 text-sm font-semibold text-navy-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              >
                Contact Our Team
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
