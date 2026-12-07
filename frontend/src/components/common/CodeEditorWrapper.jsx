import { Suspense, lazy } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { Skeleton } from './Skeleton';

const MonacoEditor = lazy(() => import('@monaco-editor/react'));

export function CodeEditorWrapper({
  value,
  onChange,
  language = 'javascript',
  height = '380px',
  readOnly = false,
  ariaLabel = 'Code editor',
}) {
  const { theme } = useTheme();

  return (
    <div
      className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
      aria-label={ariaLabel}
    >
      <Suspense
        fallback={
          <div className="p-4 space-y-2" style={{ height }}>
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-48 w-full" />
          </div>
        }
      >
        <MonacoEditor
          height={height}
          language={language}
          value={value}
          theme={theme === 'dark' ? 'vs-dark' : 'light'}
          onChange={(val) => onChange?.(val ?? '')}
          options={{
            minimap: { enabled: false },
            fontSize: 13.5,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            readOnly,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </Suspense>
    </div>
  );
}
