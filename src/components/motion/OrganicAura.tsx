import { motion } from 'motion/react';
import { useTheme } from '@/app/providers/ThemeContext';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Playful floating organic blobs for the Buttercream × Pistachio × Acid Lime light theme.
 * In dark mode, returns null so Carbon × Acid × Copper remains crisp.
 */
export function OrganicAura({ variant = 'hero' }: { variant?: 'hero' | 'subtle' }) {
  const { theme } = useTheme();
  const reduced = useReducedMotion();

  if (theme === 'dark') return null;

  const opacityClass = variant === 'hero' ? 'opacity-70' : 'opacity-45';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${opacityClass}`}
    >
      {/* Pistachio + Soft Green floating organic blob */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                x: [0, 22, -14, 0],
                y: [0, -18, 12, 0],
                scale: [1, 1.06, 0.96, 1],
              }
        }
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-20 h-80 w-80 rounded-[44%_56%_62%_38%/48%_42%_58%_52%] bg-softgreen/55 blur-2xl"
      />

      {/* Warm Yellow + Acid Lime floating blob */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                x: [0, -24, 16, 0],
                y: [0, 16, -12, 0],
                scale: [1, 0.95, 1.05, 1],
              }
        }
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-10 right-[-4rem] h-72 w-72 rounded-[58%_42%_38%_62%/42%_58%_42%_58%] bg-warmyellow/60 blur-2xl"
      />

      {/* Peach organic accent blob */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                x: [0, 18, -12, 0],
                y: [0, 14, -10, 0],
              }
        }
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-[52%_48%_44%_56%/58%_44%_56%_42%] bg-peach/55 blur-2xl"
      />
    </div>
  );
}
