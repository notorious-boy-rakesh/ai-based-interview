import { Suspense, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { PageTransition } from '@/components/motion/AnimatedPrimitives';
import { Button } from '@/components/ui/Button';
import { WorkspaceSkeleton } from '@/components/ui/States';

export function PublicHeader() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-carbon text-chalk">
      <header className="sticky top-0 z-30 border-b border-bordergrey bg-carbon/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-3 focus:outline-none">
            <span className="h-3 w-3 rounded-sm bg-acid border border-acidtext/40 inline-block rotate-45 shrink-0" aria-hidden="true" />
            <span className="font-display text-sm sm:text-base font-semibold tracking-tight text-chalk">
              AI-Based Interview Preparation System
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-mono uppercase tracking-[0.12em] text-ash" aria-label="Public navigation">
            <a href="/#architecture" className="hover:text-acidtext transition-colors">
              Modules
            </a>
            <a href="/#workflow" className="hover:text-acidtext transition-colors">
              Workflow
            </a>
            <a href="/#diagnostics" className="hover:text-acidtext transition-colors">
              Diagnostics
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="rounded border border-bordergrey bg-elevated/80 p-2 text-ash hover:text-chalk hover:border-acidtext/50 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <Link to={isAdmin ? '/admin' : '/dashboard'}>
                <Button variant="acid" size="sm">
                  Open Workspace
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="acid" size="sm">
                    Create Account
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 text-ash hover:text-chalk border border-bordergrey rounded"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-label="Toggle public navigation"
              className="p-2 text-ash hover:text-chalk border border-bordergrey rounded"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden border-t border-bordergrey bg-charcoal px-4 py-4 space-y-3">
            <a href="/#architecture" onClick={() => setOpen(false)} className="block text-sm text-ash hover:text-acidtext">
              Modules
            </a>
            <a href="/#workflow" onClick={() => setOpen(false)} className="block text-sm text-ash hover:text-acidtext">
              Workflow
            </a>
            <a href="/#diagnostics" onClick={() => setOpen(false)} className="block text-sm text-ash hover:text-acidtext">
              Diagnostics
            </a>
            <div className="pt-2 flex flex-col gap-2">
              <Link to="/login" onClick={() => setOpen(false)}>
                <Button variant="outline" className="w-full">Sign In</Button>
              </Link>
              <Link to="/register" onClick={() => setOpen(false)}>
                <Button variant="acid" className="w-full">Create Account</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <PageTransition routeKey={location.pathname}>
          <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10"><WorkspaceSkeleton /></div>}>
            <Outlet />
          </Suspense>
        </PageTransition>
      </main>
    </div>
  );
}
