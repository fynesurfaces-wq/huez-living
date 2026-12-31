/** @type {import('tailwindcss').Config} */
// Huez Living — premium palette: warm ivory grounds, deep charcoal ink,
// burnished brass accents, with terracotta + sage as quiet supporting hues.
const brass = {
  DEFAULT: '#87683E', // Muted bronze for links and primary accents
  50: '#FAF7F0',
  100: '#F0E7D8',
  200: '#E0CEB2',
  300: '#CBB28A',
  400: '#B39468',
  500: '#9D7D51',
  600: '#87683E',
  700: '#6A5132',
  800: '#4D3B27',
  900: '#34291D',
  foreground: '#FFFFFF',
};
const terracotta = {
  DEFAULT: '#A9654C',
  50: '#FAF1ED',
  100: '#F1DDD4',
  200: '#E4BDAE',
  300: '#D29A84',
  400: '#BD7E64',
  500: '#A9654C',
  600: '#8D503C',
  700: '#6F3F31',
  foreground: '#FFFFFF',
};

module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: { DEFAULT: '1.25rem', sm: '1.5rem', lg: '2.5rem' }, screens: { '2xl': '1400px' } },
    extend: {
      colors: {
        brass,
        terracotta,
        sage: { DEFAULT: '#74816C', 50: '#F0F2ED', 100: '#DDE3D8', 600: '#56644E', 700: '#3F4B39' },
        ivory: '#F5F1E8',
        paper: '#FBF9F4',
        sand: '#E9E1D4',
        ink: { DEFAULT: '#1B261F', soft: '#465148' },
        // Admin tokens (shared component library)
        primary: brass,
        secondary: terracotta,
        background: '#F5F2EB',
        surface: '#FFFFFF',
        border: '#E2DACC',
        muted: { DEFAULT: '#F0ECE3', foreground: '#676357' },
        danger: { DEFAULT: '#B42318', 50: '#FEF3F2', 100: '#FEE4E2' },
        info: { DEFAULT: '#2E5AAC', 50: '#EEF3FB' },
      },
      fontFamily: {
        sans: ['"Manrope Variable"', 'Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Cormorant Garamond"', 'ui-serif', 'Georgia', 'serif'],
      },
      fontSize: {
        'display-xl': ['clamp(3rem, 6.5vw + 1rem, 6.5rem)', { lineHeight: '0.95', letterSpacing: '-0.02em' }],
        'display-lg': ['clamp(2.4rem, 4vw + 1rem, 4.5rem)', { lineHeight: '1', letterSpacing: '-0.015em' }],
        'display-md': ['clamp(1.9rem, 2.4vw + 1rem, 3rem)', { lineHeight: '1.08', letterSpacing: '-0.01em' }],
        eyebrow: ['0.72rem', { lineHeight: '1rem', letterSpacing: '0.24em', fontWeight: '600' }],
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem', '4xl': '2rem' },
      boxShadow: {
        card: '0 1px 2px rgba(28, 26, 23, 0.04), 0 1px 3px rgba(28, 26, 23, 0.06)',
        pop: '0 16px 40px -12px rgba(28, 26, 23, 0.22), 0 4px 10px -4px rgba(28, 26, 23, 0.08)',
        ring: '0 0 0 4px rgba(140, 106, 52, 0.18)',
      },
      transitionTimingFunction: { premium: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'scale-in': { from: { opacity: 0, transform: 'scale(0.97) translateY(4px)' }, to: { opacity: 1, transform: 'scale(1) translateY(0)' } },
        'slide-in-right': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'slide-in-left': { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(0)' } },
      },
      animation: {
        'fade-in': 'fade-in 150ms ease-out',
        'scale-in': 'scale-in 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-in-right': 'slide-in-right 260ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-in-left': 'slide-in-left 260ms cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
