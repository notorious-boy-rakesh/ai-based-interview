import { lazy, Suspense } from 'react';
import { useTheme } from '@/app/providers/ThemeContext';
import { Skeleton } from './States';

const MonacoEditor = lazy(() => import('@monaco-editor/react'));

interface CodeEditorSurfaceProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  height?: string;
  ariaLabel?: string;
}

export function CodeEditorSurface({
  value,
  onChange,
  language,
  height = '380px',
  ariaLabel = 'Code editor',
}: CodeEditorSurfaceProps) {
  const { theme } = useTheme();

  return (
    <div
      className="rounded border border-bordergrey bg-elevated dark:bg-carbon overflow-hidden"
      aria-label={ariaLabel}
    >
      <Suspense
        fallback={
          <div className="p-4 space-y-2" style={{ height }}>
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-52 w-full" />
          </div>
        }
      >
        <MonacoEditor
          height={height}
          language={language}
          value={value}
          theme={theme === 'dark' ? 'vs-dark' : 'light'}
          onChange={(val) => onChange(val ?? '')}
          options={{
            minimap: { enabled: false },
            fontSize: 13.5,
            fontFamily: "'JetBrains Mono', monospace",
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            padding: { top: 12, bottom: 12 },
          }}
        />
      </Suspense>
    </div>
  );
}
