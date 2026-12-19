import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Moon, Sun, User, X } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { PageTransition } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { WorkspaceSkeleton } from '@/components/ui/States';
import { communicationService } from '@/services/communicationService';
import { getInitials } from '@/utils/formatters';

const STUDENT_LINKS = [
  { to: '/dashboard', code: '01', label: 'Overview' },
  { to: '/aptitude', code: '02', label: 'Aptitude' },
  { to: '/technical', code: '03', label: 'Technical' },
  { to: '/coding', code: '04', label: 'Coding' },
  { to: '/sql', code: '05', label: 'SQL' },
  { to: '/resume', code: '06', label: 'Resume' },
  { to: '/interview/setup', code: '07', label: 'Interview' },
  { to: '/analytics', code: '08', label: 'Analytics' },
];

export function AppShell() {
  const { user, metricsVersion, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    communicationService
      .getStudentInbox()
      .then((res) => {
        if (active) setUnreadCount(res.unreadCount);
      })
      .catch(() => {
        // Ignore silent badge refresh failure
      });
    return () => {
      active = false;
    };
  }, [metricsVersion, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-carbon text-chalk">
      {/* Top Editorial Bar */}
      <header className="sticky top-0 z-30 border-b border-bordergrey bg-carbon/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open module navigation"
              className="xl:hidden p-2 rounded border border-bordergrey text-ash hover:text-chalk"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
              <span className="h-2.5 w-2.5 rounded-sm bg-acid border border-acidtext/40 rotate-45 shrink-0" aria-hidden="true" />
              <span className="font-display text-sm sm:text-base font-semibold tracking-tight truncate">
                AI-Based Interview Preparation System
              </span>
            </Link>
            <Badge tone="copper" className="hidden sm:inline-flex">
              Frontend Demo
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/notifications"
              aria-label="Notifications & Admin Feedback"
              className="relative rounded border border-bordergrey bg-elevated p-2 text-ash hover:text-chalk hover:border-acidtext/50 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-copper text-onaccent font-mono text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="rounded border border-bordergrey bg-elevated p-2 text-ash hover:text-chalk hover:border-acidtext/50 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Dropdown
              trigger={
                <span className="inline-flex items-center gap-2.5 rounded border border-bordergrey bg-elevated dark:bg-charcoal px-2.5 py-1.5 hover:border-moss cursor-pointer">
                  <span className="h-6 w-6 rounded-sm bg-acid text-onaccent border border-acidtext/25 font-mono text-xs font-bold flex items-center justify-center">
                    {getInitials(user?.fullName)}
                  </span>
                  <span className="hidden sm:block text-left">
                    <span className="block text-xs font-medium text-chalk leading-none">
                      {user?.fullName}
                    </span>
                    <span className="block font-mono text-[10px] uppercase text-ash mt-0.5">
                      {user?.role}
                    </span>
                  </span>
                </span>
              }
            >
              <div className="px-3.5 py-2 border-b border-bordergrey">
                <p className="text-xs font-medium text-chalk truncate">{user?.fullName}</p>
                <p className="font-mono text-[11px] text-ash truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2 text-xs text-chalk hover:bg-charcoal"
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="h-3.5 w-3.5 text-ash" /> Notifications & Inbox
                </span>
                {unreadCount > 0 && (
                  <span className="font-mono text-[10px] font-bold text-copper">{unreadCount}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-chalk hover:bg-charcoal"
              >
                <User className="h-3.5 w-3.5 text-ash" /> Profile & Settings
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-semantic-error hover:bg-charcoal"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </Dropdown>
          </div>
        </div>

        {/* Horizontal Architectural Index Strip (Desktop) */}
        <nav
          className="hidden xl:block border-t border-bordergrey bg-charcoal/80"
          aria-label="Primary module index"
        >
          <div className="mx-auto max-w-[1440px] px-6 flex items-center gap-1 overflow-x-auto">
            {STUDENT_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-acidtext text-acidtext bg-carbon/60 font-semibold'
                      : 'border-transparent text-ash hover:text-chalk'
                  }`
                }
              >
                <span className="font-mono text-[10px] opacity-70">{item.code}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <div className="fixed inset-0 bg-carbon/80" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <nav
            aria-label="Mobile navigation"
            className="relative z-10 w-72 max-w-[85vw] bg-charcoal border-r border-bordergrey p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-bordergrey">
                <span className="font-mono text-xs uppercase tracking-widest text-acidtext">Modules</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation drawer"
                  className="p-1 text-ash hover:text-chalk"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-4 space-y-1">
                {STUDENT_LINKS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-colors ${
                          isActive ? 'bg-carbon text-acidtext border border-bordergrey font-medium' : 'text-ash hover:text-chalk'
                        }`
                      }
                    >
                      <span className="font-mono text-xs text-copper">{item.code}</span>
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
                <li>
                  <NavLink
                    to="/notifications"
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-3 px-3 py-2.5 rounded text-sm transition-colors ${
                        isActive ? 'bg-carbon text-acidtext border border-bordergrey font-medium' : 'text-ash hover:text-chalk'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-xs text-copper">09</span>
                      <span>Notifications & Inbox</span>
                    </span>
                    {unreadCount > 0 && <Badge tone="copper">{unreadCount}</Badge>}
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/profile"
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-colors ${
                        isActive ? 'bg-carbon text-acidtext border border-bordergrey font-medium' : 'text-ash hover:text-chalk'
                      }`
                    }
                  >
                    <span className="font-mono text-xs text-copper">10</span>
                    <span>Profile & Settings</span>
                  </NavLink>
                </li>
              </ul>
            </div>
            <p className="font-mono text-[10px] text-ash pt-4 border-t border-bordergrey">
              Frontend Simulation Mode • Local State
            </p>
          </nav>
        </div>
      )}

      <main className="flex-1 mx-auto max-w-[1440px] w-full px-4 sm:px-6 py-6 sm:py-8">
        <PageTransition routeKey={location.pathname}>
          <Suspense fallback={<WorkspaceSkeleton />}>
            <Outlet />
          </Suspense>
        </PageTransition>
      </main>
    </div>
  );
}
