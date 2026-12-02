/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1F4E79',
          foreground: '#FFFFFF',
        },
        accent: {
          DEFAULT: '#0F766E',
          foreground: '#FFFFFF',
        },
        background: '#F7F8FA',
        surface: '#FFFFFF',
        status: {
          valid: '#15803D',
          expiring: '#B45309',
          expired: '#B91C1C',
          missing: '#6B7280',
        },
      },
      borderRadius: {
        lg: '8px',
        md: '6px',
        sm: '4px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
