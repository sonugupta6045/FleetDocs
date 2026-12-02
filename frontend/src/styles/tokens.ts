export const tokens = {
  colors: {
    primary: '#1F4E79',
    accent: '#0F766E',
    background: '#F7F8FA',
    surface: '#FFFFFF',
    border: '#E5E7EB',
    textPrimary: '#151C27',
    textSecondary: '#42474F',
    status: {
      valid: '#15803D',
      expiring: '#B45309',
      expired: '#B91C1C',
      missing: '#6B7280',
    },
  },
  typography: {
    fontFamily: 'Inter, system-ui, sans-serif',
    bodyMinPx: 16,
  },
  spacing: {
    radiusPx: 8,
    touchTargetMinPx: 44,
  },
} as const;
