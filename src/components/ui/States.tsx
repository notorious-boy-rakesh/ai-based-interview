import { Component, ReactNode } from 'react';
import { AlertTriangle, Inbox, Info, RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-elevated/80 ${className}`} aria-hidden="true" />;
}

export function WorkspaceSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-28 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

export function EmptyState({
  title = 'No records available',
  description = 'Adjust filters or begin a practice activity to populate this view.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-md border border-dashed border-bordergrey bg-charcoal/50 py-12 px-6 text-center">
      <div className="mx-auto mb-3 h-10 w-10 rounded bg-elevated border border-bordergrey flex items-center justify-center text-ash">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-chalk">{title}</h3>
      <p className="mt-1 text-sm text-ash max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load section',
  message = 'An unexpected issue occurred while loading mock data.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-md border border-semantic-error/50 bg-semantic-error/10 p-6 text-center"
    >
      <AlertTriangle className="h-6 w-6 text-semantic-error mx-auto mb-2.5" aria-hidden="true" />
      <h3 className="font-display text-base font-semibold text-chalk">{title}</h3>
      <p className="mt-1 text-sm text-ash max-w-md mx-auto">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={onRetry}
          className="mt-4"
        >
          Retry
        </Button>
      )}
    </div>
  );
}

export function SimulationNotice({
  label = 'Frontend Simulation',
  message,
}: {
  label?: string;
  message: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded border border-copper/40 bg-copper/10 px-3.5 py-2.5 text-xs sm:text-sm text-chalk">
      <Info className="h-4 w-4 text-copper shrink-0 mt-0.5" aria-hidden="true" />
      <p>
        <span className="font-mono text-[11px] uppercase tracking-wider text-copper font-semibold mr-2">
          [{label}]
        </span>
        <span className="text-ash">{message}</span>
      </p>
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] flex flex-col items-center justify-center p-8 text-center bg-charcoal border border-bordergrey rounded-md m-4">
          <AlertTriangle className="h-7 w-7 text-semantic-error mb-3" />
          <h2 className="font-display text-lg font-semibold text-chalk">Interface Recovery</h2>
          <p className="mt-1 text-sm text-ash max-w-md">{this.state.message}</p>
          <Button
            variant="acid"
            size="sm"
            leftIcon={<RotateCcw className="h-4 w-4" />}
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-4"
          >
            Reset View
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
