import { Link } from 'react-router-dom';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-carbon text-chalk px-4 text-center">
      <EditorialReveal className="flex flex-col items-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-copper">Error 404</p>
        <h1 className="font-display text-4xl font-bold mt-2">Route Not Found</h1>
        <p className="text-sm text-ash mt-2 max-w-md">
          The requested route does not exist in the AI-Based Interview Preparation System.
        </p>
        <div className="mt-6 flex gap-3">
          <Link to="/"><Button variant="acid">Landing Page</Button></Link>
          <Link to="/login"><Button variant="outline">Sign In</Button></Link>
        </div>
      </EditorialReveal>
    </div>
  );
}
