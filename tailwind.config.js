/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        carbon: 'rgb(var(--bg-canvas) / <alpha-value>)',
        charcoal: 'rgb(var(--bg-secondary) / <alpha-value>)',
        elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
        acid: 'rgb(var(--accent-fill) / <alpha-value>)',
        acidtext: 'rgb(var(--accent-text) / <alpha-value>)',
        onaccent: 'rgb(var(--on-accent) / <alpha-value>)',
        copper: 'rgb(var(--secondary-accent) / <alpha-value>)',
        chalk: 'rgb(var(--text-primary) / <alpha-value>)',
        moss: 'rgb(var(--support-moss) / <alpha-value>)',
        ash: 'rgb(var(--text-muted) / <alpha-value>)',
        bordergrey: 'rgb(var(--border-line) / <alpha-value>)',
        softgreen: 'rgb(var(--soft-green) / <alpha-value>)',
        warmyellow: 'rgb(var(--warm-yellow) / <alpha-value>)',
        peach: 'rgb(var(--peach-accent) / <alpha-value>)',
        semantic: {
          success: 'rgb(var(--status-success) / <alpha-value>)',
          error: 'rgb(var(--status-error) / <alpha-value>)',
          warning: 'rgb(var(--status-warning) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
};
