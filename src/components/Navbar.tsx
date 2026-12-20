import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCheck,
  Building2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface NavbarProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Browse Jobs', path: '/jobs' },
  { label: 'Companies', path: '/companies' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const { userAccount, firebaseUser, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const isActive = (linkPath: string) => {
    if (linkPath === '/') return currentPath === '/';
    return currentPath.startsWith(linkPath);
  };

  const handleLink = (to: string) => {
    setDropdownOpen(false);
    setMobileOpen(false);
    onNavigate(to);
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await logout();
    onNavigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Clean Single-Element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="font-display text-lg font-extrabold tracking-tight text-navy-900 hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <Briefcase className="w-5 h-5 text-blue-600" aria-hidden="true" />
          <span>CAREERHUB</span>
        </button>

        {/* Zone 2: 5 Clean Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                  active ? 'text-navy-900' : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-blue-600 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action Zone */}
        <div className="flex items-center gap-3 shrink-0" ref={dropdownRef}>
          {firebaseUser && userAccount ? (
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className="px-4 py-2 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <LayoutDashboard className="w-4 h-4 text-blue-400" aria-hidden="true" />
                <span className="max-w-[140px] truncate">{userAccount.fullName}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50"
                  >
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-medium text-slate-500 capitalize">
                        {userAccount.role} Account
                      </p>
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {userAccount.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleLink(
                          userAccount.role === 'recruiter'
                            ? '/recruiter/dashboard'
                            : '/candidate/dashboard',
                        )
                      }
                      className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600 flex items-center gap-2.5 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {userAccount.role === 'recruiter'
                          ? 'Recruiter Dashboard'
                          : 'Candidate Dashboard'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-4 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>Access Portal</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-2 z-50"
                  >
                    <p className="px-3 py-1.5 text-xs font-semibold text-slate-400">
                      For Job Seekers
                    </p>
                    <button
                      type="button"
                      onClick={() => handleLink('/candidate/login')}
                      className="w-full px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-600 rounded-lg flex items-center gap-2.5 transition-colors"
                    >
                      <UserCheck className="w-4 h-4 text-blue-600" aria-hidden="true" />
                      <span>Candidate Login</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLink('/candidate/register')}
                      className="w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50 hover:text-blue-600 rounded-lg transition-colors pl-9"
                    >
                      Create Candidate Profile
                    </button>

                    <div className="my-1.5 border-t border-slate-100" />

                    <p className="px-3 py-1.5 text-xs font-semibold text-slate-400">
                      For Hiring Teams
                    </p>
                    <button
                      type="button"
                      onClick={() => handleLink('/recruiter/login')}
                      className="w-full px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-600 rounded-lg flex items-center gap-2.5 transition-colors"
                    >
                      <Building2 className="w-4 h-4 text-navy-800" aria-hidden="true" />
                      <span>Recruiter Login</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLink('/recruiter/register')}
                      className="w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50 hover:text-blue-600 rounded-lg transition-colors pl-9"
                    >
                      Register Employer Account
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2.5 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-slate-200 bg-white overflow-hidden"
          >
            <div className="px-4 py-4 space-y-1">
              {NAV_LINKS.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLink(item.path)}
                  className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] transition-colors ${
                    isActive(item.path)
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}

              <div className="pt-3 mt-3 border-t border-slate-100 space-y-2">
                {firebaseUser && userAccount ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleLink(
                          userAccount.role === 'recruiter'
                            ? '/recruiter/dashboard'
                            : '/candidate/dashboard',
                        )
                      }
                      className="w-full px-4 py-3 text-sm font-semibold text-white bg-navy-900 rounded-lg min-h-[44px]"
                    >
                      Open {userAccount.role === 'recruiter' ? 'Recruiter' : 'Candidate'} Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-4 py-3 text-sm font-medium text-rose-600 bg-rose-50 rounded-lg min-h-[44px]"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleLink('/candidate/login')}
                      className="px-3 py-3 text-sm font-semibold text-white bg-blue-600 rounded-lg min-h-[44px]"
                    >
                      Candidate Login
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLink('/recruiter/login')}
                      className="px-3 py-3 text-sm font-semibold text-navy-900 bg-slate-100 rounded-lg min-h-[44px]"
                    >
                      Recruiter Login
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
