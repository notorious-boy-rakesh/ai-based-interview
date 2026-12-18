export const CARBON_TOKENS = {
  colors: {
    carbon: '#151714',
    charcoal: '#202421',
    elevated: '#292D28',
    acid: '#D5F36A',
    copper: '#C77B55',
    chalk: '#EAE7DE',
    moss: '#52685A',
    ash: '#A7ADA3',
    borderGrey: '#373D36',
    success: '#B7D7A8',
    error: '#D98262',
    warning: '#E4B76B',
  },
  fonts: {
    display: 'Space Grotesk',
    body: 'DM Sans',
    mono: 'JetBrains Mono',
  },
  radii: {
    none: '0px',
    sharp: '2px',
    panel: '6px',
    control: '4px',
  },
  motion: {
    easeEditorial: [0.22, 1, 0.36, 1] as const,
    durationFast: 0.18,
    durationBase: 0.32,
  },
} as const;
