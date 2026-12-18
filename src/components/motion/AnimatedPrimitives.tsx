import { MouseEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function EditorialReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Page-level route transition wrapper (opacity-based so fixed/Monaco overlays stay crisp).
 */
export function PageTransition({ children, routeKey }: { children: ReactNode; routeKey: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGroup({
  children,
  className = '',
  stagger = 0.05,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedProgressBar({
  percent,
  tone = 'acid',
  heightClass = 'h-1.5',
}: {
  percent: number;
  tone?: 'acid' | 'copper' | 'moss';
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const fillClass = tone === 'copper' ? 'bg-copper' : tone === 'moss' ? 'bg-moss' : 'bg-acid';

  return (
    <div className={`w-full ${heightClass} rounded-sm bg-carbon border border-bordergrey overflow-hidden`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`h-full ${fillClass}`}
      />
    </div>
  );
}

/**
 * Interactive 3D perspective card with cursor-tracked specular sheen.
 * Falls back to static render when prefers-reduced-motion is enabled.
 */
export function TiltSurface({
  children,
  className = '',
  intensity = 7,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const rawRotX = useMotionValue(0);
  const rawRotY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const rotX = useSpring(rawRotX, { stiffness: 220, damping: 22 });
  const rotY = useSpring(rawRotY, { stiffness: 220, damping: 22 });
  const spotlight = useMotionTemplate`radial-gradient(280px circle at ${glowX}% ${glowY}%, rgba(213, 243, 106, 0.09), transparent 72%)`;

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawRotX.set((0.5 - py) * intensity * 2);
    rawRotY.set((px - 0.5) * intensity * 2);
    glowX.set(px * 100);
    glowY.set(py * 100);
  };

  const handleLeave = () => {
    rawRotX.set(0);
    rawRotY.set(0);
  };

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        rotateX: rotX,
        rotateY: rotY,
        transformPerspective: 1000,
        transformStyle: 'preserve-3d',
      }}
      className={`relative transition-shadow duration-200 ${className}`}
    >
      <motion.div
        aria-hidden="true"
        style={{ background: spotlight }}
        className="pointer-events-none absolute inset-0 rounded-md"
      />
      {children}
    </motion.div>
  );
}

/**
 * Smooth animated numeric counter for metrics and readiness scores.
 */
export function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return undefined;
    }
    const controls = animate(0, value, {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, reduced]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}

/**
 * Editorial kinetic marquee band (pauses on hover, static wrap under reduced-motion).
 */
export function KineticTicker({ items }: { items: string[] }) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <div className="flex flex-wrap gap-4 py-3 px-4 font-mono text-xs uppercase tracking-[0.16em] text-ash">
        {items.map((item) => (
          <span key={item}>• {item}</span>
        ))}
      </div>
    );
  }

  const repeated = [...items, ...items];

  return (
    <div className="relative overflow-hidden py-3.5 select-none group">
      <motion.div
        className="flex w-max gap-8 whitespace-nowrap font-mono text-xs uppercase tracking-[0.18em] text-ash"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
      >
        {repeated.map((item, idx) => (
          <span key={`${item}-${idx}`} className="inline-flex items-center gap-3">
            <span className="h-1.5 w-1.5 rotate-45 bg-acidtext inline-block" aria-hidden="true" />
            <span className="group-hover:text-chalk transition-colors">{item}</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}
