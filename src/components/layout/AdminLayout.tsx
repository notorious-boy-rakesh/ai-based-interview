import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  CalendarCheck2,
  Code2,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Radar,
  Settings,
  Shield,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { PageTransition } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { WorkspaceSkeleton } from '@/components/ui/States';
import { communicationService } from '@/services/communicationService';
import { getInitials } from '@/utils/formatters';

interface NavGroup {
  section: string;
  items: Array<{
    to: string;
    label: string;
    icon: typeof LayoutDashboard;
    end?: boolean;
  }>;
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    section: 'OVERVIEW',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/actions', label: 'Action Center', icon: Zap },
      { to: '/admin/activities', label: 'Activity Feed', icon: Activity },
      { to: '/admin/engagement', label: 'Engagement', icon: Radar },
    ],
  },
  {
    section: 'STUDENT OPERATIONS',
    items: [
      { to: '/admin/students', label: 'All Students', icon: Users },
      { to: '/admin/batches', label: 'Batches & Groups', icon: FolderKanban },
    ],
  },
  {
    section: 'ASSESSMENT MANAGEMENT',
    items: [
      { to: '/admin/assessments', label: 'Assessments', icon: CalendarCheck2 },
      { to: '/admin/questions', label: 'Question Bank', icon: BookOpenCheck },
      { to: '/admin/submissions', label: 'Submissions', icon: Code2 },
      { to: '/admin/interviews', label: 'AI Interviews', icon: Mic },
    ],
  },
  {
    section: 'STUDENT RESOURCES',
    items: [{ to: '/admin/resumes', label: 'Resume Reviews', icon: FileCheck2 }],
  },
  {
    section: 'COMMUNICATION',
    items: [{ to: '/admin/communication', label: 'Communication', icon: MessageSquare }],
  },
  {
    section: 'SYSTEM',
    items: [
      { to: '/admin/reports', label: 'Reports & Export', icon: BarChart3 },
      { to: '/admin/settings', label: 'Settings & Audit', icon: Settings },
    ],
  },
];

export function AdminLayout() {
  const { user, logout, metricsVersion } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadRequests, setUnreadRequests] = useState(0);

  useEffect(() => {
    let active = true;
    communicationService
      .getAdminCommunicationCenter()
      .then((res) => {
        if (active) setUnreadRequests(res.unreadStudentRequests);
      })
      .catch(() => {
        // Ignore silent badge refresh error
      });
    return () => {
      active = false;
    };
  }, [metricsVersion, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = (onItemClick?: () => void) => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-5">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.section} className="space-y-1.5">
            <p className="px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-copper font-semibold">
              {group.section}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onItemClick}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-2.5 px-3 py-2 rounded text-xs sm:text-sm transition-colors ${
                          isActive
                            ? 'bg-acid text-onaccent border border-acidtext/30 dark:border-acid font-semibold shadow-sm'
                            : 'text-ash hover:text-chalk hover:bg-carbon/60 border border-transparent'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.to === '/admin/communication' && unreadRequests > 0 && (
                        <span className="rounded-full bg-copper text-onaccent px-1.5 py-0.5 font-mono text-[10px] font-bold">
                          {unreadRequests}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="pt-4 mt-6 border-t border-bordergrey px-3 space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-wider text-acidtext">
          Role-Isolated Control Center
        </p>
        <p className="text-[11px] text-ash leading-relaxed">
          Changes synchronize with Student portals via shared local services.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-carbon text-chalk">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-bordergrey bg-carbon/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 rounded border border-bordergrey text-ash hover:text-chalk"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
              <span className="h-2.5 w-2.5 rounded-sm bg-acid border border-acidtext/40 rotate-45 shrink-0" aria-hidden="true" />
              <span className="font-display text-sm sm:text-base font-semibold tracking-tight truncate">
                AI-Based Interview Preparation System
              </span>
            </Link>
            <Badge tone="acid" className="hidden sm:inline-flex">
              <Shield className="h-3 w-3" /> Admin Control Center
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/admin/communication"
              aria-label="Open Admin Communication Center"
              className="relative rounded border border-bordergrey bg-elevated p-2 text-ash hover:text-chalk hover:border-acidtext/50 transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              {unreadRequests > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-copper text-onaccent font-mono text-[10px] font-bold flex items-center justify-center">
                  {unreadRequests}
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
                    <span className="block font-mono text-[10px] uppercase text-copper mt-0.5">
                      Administrator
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
                onClick={() => navigate('/admin/settings')}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-chalk hover:bg-charcoal"
              >
                <Settings className="h-3.5 w-3.5 text-ash" /> Platform Settings & Audit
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
      </header>

      <div className="flex-1 mx-auto max-w-[1600px] w-full flex">
        {/* Persistent Desktop Admin Sidebar */}
        <aside
          aria-label="Admin sidebar navigation"
          className="hidden lg:block w-64 shrink-0 border-r border-bordergrey bg-charcoal/70 p-4 overflow-y-auto"
        >
          {renderSidebarContent()}
        </aside>

        {/* Mobile Admin Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-carbon/80" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
            <nav
              aria-label="Mobile admin navigation"
              className="relative z-10 w-72 max-w-[85vw] bg-charcoal border-r border-bordergrey p-5 overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-bordergrey">
                <span className="font-mono text-xs uppercase tracking-widest text-acidtext font-semibold">
                  Admin Control Center
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close admin drawer"
                  className="p-1 text-ash hover:text-chalk"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSidebarContent(() => setDrawerOpen(false))}
            </nav>
          </div>
        )}

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <PageTransition routeKey={location.pathname}>
            <Suspense fallback={<WorkspaceSkeleton />}>
              <Outlet />
            </Suspense>
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
