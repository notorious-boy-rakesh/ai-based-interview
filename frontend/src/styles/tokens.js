/**
 * Centralized SkillNex Design System Tokens
 * Aligned with Linear / Vercel / Stripe aesthetic:
 * Deep Indigo primary, Violet secondary, Slate neutral surfaces.
 */
export const designTokens = {
  colors: {
    primary: '#4f46e5',
    primaryHover: '#4338ca',
    secondary: '#7c3aed',
    success: '#16a34a',
    warning: '#d97706',
    error: '#dc2626',
    info: '#2563eb',
    chartPalette: ['#4f46e5', '#7c3aed', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899'],
  },
  typography: {
    display: 'text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight',
    h1: 'text-2xl sm:text-3xl font-bold tracking-tight',
    h2: 'text-xl sm:text-2xl font-semibold tracking-tight',
    h3: 'text-lg font-semibold',
    body: 'text-sm sm:text-base leading-relaxed',
    caption: 'text-xs font-medium',
  },
  spacing: {
    pagePadding: 'px-4 sm:px-6 lg:px-8 py-6',
    sectionGap: 'space-y-6',
    cardPadding: 'p-5 sm:p-6',
  },
  radii: {
    card: 'rounded-xl',
    control: 'rounded-lg',
    pill: 'rounded-full',
  },
};
