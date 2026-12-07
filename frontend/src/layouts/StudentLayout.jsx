import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  BrainCircuit,
  Code2,
  Database,
  FileSearch,
  LayoutDashboard,
  Lightbulb,
  MessageSquareCode,
  Settings,
  User,
} from 'lucide-react';
import { Sidebar } from '@/components/navigation/Sidebar';
import { Topbar } from '@/components/navigation/Topbar';

const STUDENT_NAV = [
  {
    section: 'Overview',
    links: [
      { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/student/analytics', label: 'Performance Analytics', icon: BarChart3 },
      { to: '/student/recommendations', label: 'Recommendations', icon: Lightbulb },
    ],
  },
  {
    section: 'Preparation Modules',
    links: [
      { to: '/student/aptitude', label: 'Aptitude Prep', icon: BrainCircuit },
      { to: '/student/technical', label: 'Technical Prep', icon: BookOpen },
      { to: '/student/coding', label: 'Coding Practice', icon: Code2 },
      { to: '/student/sql', label: 'SQL Practice', icon: Database },
      { to: '/student/resume', label: 'AI Resume Analyzer', icon: FileSearch },
      { to: '/student/interview', label: 'AI Mock Interview', icon: MessageSquareCode },
    ],
  },
  {
    section: 'Account',
    links: [
      { to: '/student/profile', label: 'Student Profile', icon: User },
      { to: '/student/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ROUTE_TITLES = [
  ['/student/dashboard', 'Student Dashboard'],
  ['/student/aptitude', 'Aptitude Preparation'],
  ['/student/technical', 'Technical Interview Preparation'],
  ['/student/coding', 'Coding Practice Workspace'],
  ['/student/sql', 'SQL Practice Sandbox'],
  ['/student/resume', 'AI Resume Analyzer'],
  ['/student/interview', 'AI Mock Interview'],
  ['/student/analytics', 'Performance Analytics'],
  ['/student/recommendations', 'Personalized Recommendations'],
  ['/student/profile', 'Student Profile'],
  ['/student/settings', 'Account Settings'],
];

export function StudentLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const matched = ROUTE_TITLES.find(([prefix]) => pathname.startsWith(prefix));
  const title = matched ? matched[1] : 'Student Workspace';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        items={STUDENT_NAV}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        footerNote="Frontend Demo Mode • Data saved locally in browser storage."
      />
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Topbar onOpenSidebar={() => setMobileOpen(true)} title={title} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
