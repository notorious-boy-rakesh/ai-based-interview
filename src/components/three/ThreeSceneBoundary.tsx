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
      <svg viewBox="0 0 320 320" className="w-64 h-64 opacity-95" aria-hidden="true">
        {isLight ? (
          <>
            <path
              d="M160 56 C214 56 264 96 258 158 C252 220 205 262 152 256 C96 250 60 208 66 150 C72 94 108 56 160 56 Z"
              fill="#DDF477"
              stroke="#385012"
              strokeWidth="1.5"
            />
            <ellipse cx="160" cy="160" rx="112" ry="40" transform="rotate(-22 160 160)" fill="none" stroke="#C9E5B6" strokeWidth="10" />
            <circle cx="238" cy="108" r="18" fill="#F5C8AE" />
            <circle cx="88" cy="212" r="14" fill="#F5DDAA" />
          </>
        ) : (
          <>
            <circle cx="160" cy="160" r="115" fill="none" stroke="#373D36" strokeWidth="1" strokeDasharray="4 6" />
            <ellipse cx="160" cy="160" rx="108" ry="42" transform="rotate(-24 160 160)" fill="none" stroke="#C77B55" strokeWidth="2" />
            <ellipse cx="160" cy="160" rx="92" ry="34" transform="rotate(32 160 160)" fill="none" stroke="#D5F36A" strokeWidth="1.5" strokeOpacity="0.8" />
            <polygon points="160,82 222,160 160,238 98,160" fill="#292D28" stroke="#D5F36A" strokeWidth="1.5" />
            <circle cx="242" cy="116" r="5" fill="#D5F36A" />
            <circle cx="84" cy="202" r="4" fill="#C77B55" />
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
