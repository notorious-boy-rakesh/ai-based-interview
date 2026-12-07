import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/common/Button';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-slate-50 dark:bg-slate-950">
      <div className="rounded-full bg-brand-50 dark:bg-brand-950/60 p-4 text-brand-600 dark:text-brand-400 mb-4">
        <Compass className="h-8 w-8" />
      </div>
      <p className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">404 Error</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md">
        The route you requested does not exist in SkillNex. Return to the landing page or your workspace.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button variant="primary">Go Home</Button>
        </Link>
        <Link to="/login">
          <Button variant="outline">Login</Button>
        </Link>
      </div>
    </div>
  );
}
