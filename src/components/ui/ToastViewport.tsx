import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast, ToastType } from '@/app/providers/ToastContext';

const ICON_MAP: Record<ToastType, JSX.Element> = {
  success: <CheckCircle2 className="h-4 w-4 text-semantic-success shrink-0" />,
  error: <AlertCircle className="h-4 w-4 text-semantic-error shrink-0" />,
  warning: <AlertTriangle className="h-4 w-4 text-semantic-warning shrink-0" />,
  info: <Info className="h-4 w-4 text-acidtext shrink-0" />,
};

export function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="pointer-events-auto rounded bg-elevated border border-bordergrey border-l-2 border-l-acidtext p-3.5 shadow-2xl flex items-start gap-3"
          >
            <div className="mt-0.5">{ICON_MAP[toast.type]}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-chalk">{toast.title}</p>
              {toast.description && <p className="text-xs text-ash mt-0.5">{toast.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-ash hover:text-chalk p-0.5"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
