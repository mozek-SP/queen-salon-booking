import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FBF8F3',
        cream: '#F4EEE4',
        champagne: { DEFAULT: '#C9A96E', light: '#E6D5B3', dark: '#A8874D' },
        ink: { DEFAULT: '#1F1A17', soft: '#4A423C', muted: '#8A8079' },
        rose: { soft: '#F3E3E0' },
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-prompt)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxe: '0 10px 30px -12px rgba(31, 26, 23, 0.18)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.4s ease-out both',
      },
    },
  },
  plugins: [],
}

export default config
