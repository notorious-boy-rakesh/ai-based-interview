import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BookOpen, BrainCircuit, Code2, Database, LayoutDashboard, Users } from 'lucide-react';
import { Sidebar } from '@/components/navigation/Sidebar';
import { Topbar } from '@/components/navigation/Topbar';

const ADMIN_NAV = [
  {
    section: 'Administration',
    links: [
      { to: '/admin/dashboard', label: 'Admin Overview', icon: LayoutDashboard },
      { to: '/admin/students', label: 'Manage Students', icon: Users },
    ],
  },
  {
    section: 'Content Banks (Local Demo)',
    links: [
      { to: '/admin/aptitude', label: 'Aptitude Questions', icon: BrainCircuit },
      { to: '/admin/technical', label: 'Technical Questions', icon: BookOpen },
      { to: '/admin/coding', label: 'Coding Problems', icon: Code2 },
      { to: '/admin/sql', label: 'SQL Problems', icon: Database },
    ],
  },
];

const ADMIN_TITLES = [
  ['/admin/dashboard', 'Admin Dashboard'],
  ['/admin/students', 'Student Cohort Directory'],
  ['/admin/aptitude', 'Manage Aptitude Questions'],
  ['/admin/technical', 'Manage Technical Questions'],
  ['/admin/coding', 'Manage Coding Problems'],
  ['/admin/sql', 'Manage SQL Problems'],
];

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const matched = ADMIN_TITLES.find(([prefix]) => pathname.startsWith(prefix));
  const title = matched ? matched[1] : 'Admin Portal';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        items={ADMIN_NAV}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        footerNote="Admin Demo Mode • CRUD updates persist in LocalStorage."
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
