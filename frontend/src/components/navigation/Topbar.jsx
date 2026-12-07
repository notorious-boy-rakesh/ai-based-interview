import { Bell, LogOut, Menu, Moon, Settings, Sun, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Dropdown } from '@/components/common/Dropdown';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useAppStore } from '@/store/useAppStore';
import { getInitials } from '@/utils/formatters';

export function Topbar({ onOpenSidebar, title = 'Workspace' }) {
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, markAllNotificationsRead } = useAppStore();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        {/* Notifications */}
        <Dropdown
          trigger={
            <span
              className="relative inline-flex rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-600" />
              )}
            </span>
          }
        >
          <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">Notifications</span>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((n) => (
              <div key={n.id} className="px-3.5 py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{n.title}</p>
                  {n.unread && <span className="h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" />}
                </div>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-1">{n.time}</p>
              </div>
            ))}
          </div>
        </Dropdown>

        {/* Profile dropdown */}
        <Dropdown
          trigger={
            <span className="inline-flex items-center gap-2.5 rounded-lg py-1 px-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors">
              <span className="h-8 w-8 rounded-full bg-brand-600 text-white text-xs font-semibold flex items-center justify-center">
                {getInitials(user?.fullName)}
              </span>
              <span className="hidden sm:block text-left">
                <span className="block text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                  {user?.fullName || 'Demo User'}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                  {user?.role || 'student'}
                </span>
              </span>
            </span>
          }
        >
          <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{user?.fullName}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
          </div>
          {!isAdmin && (
            <>
              <button
                type="button"
                onClick={() => navigate('/student/profile')}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <User className="h-4 w-4" /> Profile
              </button>
              <button
                type="button"
                onClick={() => navigate('/student/settings')}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Settings className="h-4 w-4" /> Settings
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </Dropdown>
      </div>
    </header>
  );
}
