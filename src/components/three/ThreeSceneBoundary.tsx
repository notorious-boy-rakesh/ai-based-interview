import { Component, ReactNode } from 'react';
import { useTheme } from '@/app/providers/ThemeContext';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';

function ArchitecturalFallback({ label }: { label: string }) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <div
      className="relative h-full w-full flex items-center justify-center rounded-md border border-bordergrey bg-charcoal overflow-hidden"
      aria-label={label}
    >
      <svg viewBox="0 0 320 320" className="w-72 h-72 opacity-95" aria-hidden="true">
        {isLight ? (
          <>
            <line x1="160" y1="36" x2="160" y2="284" stroke="#385012" strokeWidth="1.5" strokeDasharray="4 4" />
            <ellipse cx="160" cy="160" rx="124" ry="44" transform="rotate(-24 160 160)" fill="none" stroke="#385012" strokeWidth="2.5" />
            <ellipse cx="160" cy="160" rx="116" ry="38" transform="rotate(28 160 160)" fill="none" stroke="#C46C45" strokeWidth="2" />
            <path
              d="M158 92 C126 92 104 114 104 146 C104 176 122 198 150 202 L158 214 L158 92 Z"
              fill="#E2988F"
              stroke="#B35B54"
              strokeWidth="2"
            />
            <path
              d="M162 92 C194 92 216 114 216 146 C216 176 198 198 170 202 L162 214 L162 92 Z"
              fill="#E2988F"
              stroke="#B35B54"
              strokeWidth="2"
            />
            <circle cx="256" cy="116" r="8" fill="#385012" />
            <circle cx="64" cy="204" r="8" fill="#C46C45" />
            <circle cx="246" cy="210" r="7" fill="#4E5846" />
          </>
        ) : (
          <>
            <line x1="160" y1="36" x2="160" y2="284" stroke="#C77B55" strokeWidth="1.5" strokeDasharray="4 4" />
            <ellipse cx="160" cy="160" rx="124" ry="44" transform="rotate(-24 160 160)" fill="none" stroke="#D5F36A" strokeWidth="2.2" />
            <ellipse cx="160" cy="160" rx="116" ry="38" transform="rotate(28 160 160)" fill="none" stroke="#C77B55" strokeWidth="2" />
            <path
              d="M158 92 C126 92 104 114 104 146 C104 176 122 198 150 202 L158 214 L158 92 Z"
              fill="#DF948B"
              stroke="#F2BEB5"
              strokeWidth="2"
            />
            <path
              d="M162 92 C194 92 216 114 216 146 C216 176 198 198 170 202 L162 214 L162 92 Z"
              fill="#DF948B"
              stroke="#F2BEB5"
              strokeWidth="2"
            />
            <circle cx="256" cy="116" r="8" fill="#D5F36A" />
            <circle cx="64" cy="204" r="8" fill="#C77B55" />
            <circle cx="246" cy="210" r="7" fill="#EAE7DE" />
          </>
        )}
      </svg>
      <span className="absolute bottom-3 right-3 font-mono text-[10px] uppercase tracking-widest text-ash">
        3D Vector Fallback
      </span>
    </div>
  );
}

class WebGLErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export function ThreeSceneBoundary({
  children,
  fallbackLabel = 'Architectural 3D sculpture',
}: {
  children: ReactNode;
  fallbackLabel?: string;
}) {
  const supported = useWebGLSupport();
  const fallback = <ArchitecturalFallback label={fallbackLabel} />;
  if (!supported) return fallback;
  return <WebGLErrorBoundary fallback={fallback}>{children}</WebGLErrorBoundary>;
}
