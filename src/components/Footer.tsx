import { Briefcase } from 'lucide-react';

interface FooterProps {
  onNavigate: (to: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-navy-800">
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="font-display text-lg font-extrabold tracking-tight text-white flex items-center gap-2"
            >
              <Briefcase className="w-5 h-5 text-blue-400" aria-hidden="true" />
              <span>CAREERHUB</span>
            </button>
            <p className="text-sm text-slate-300 max-w-sm leading-relaxed">
              Discover Opportunities. Build Your Future. A structured recruitment workspace built for verified talent and modern engineering teams.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-white tracking-wide">Explore</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('/jobs')} className="hover:text-white transition-colors">
                  Browse Jobs
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/companies')} className="hover:text-white transition-colors">
                  Companies
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/about')} className="hover:text-white transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-white transition-colors">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-white tracking-wide">Candidates</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('/candidate/register')} className="hover:text-white transition-colors">
                  Create Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/candidate/login')} className="hover:text-white transition-colors">
                  Candidate Login
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/candidate/dashboard')} className="hover:text-white transition-colors">
                  Candidate Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-white tracking-wide">Recruiters</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('/recruiter/register')} className="hover:text-white transition-colors">
                  Employer Sign Up
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/recruiter/login')} className="hover:text-white transition-colors">
                  Recruiter Login
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/recruiter/dashboard')} className="hover:text-white transition-colors">
                  Recruiter Dashboard
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} CAREERHUB Recruitment Platform. All rights reserved.</p>
          <p>Discover Opportunities. Build Your Future.</p>
        </div>
      </div>
    </footer>
  );
}
