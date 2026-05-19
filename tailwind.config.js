/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        primary:   { DEFAULT: '#534AB7', light: '#EEEDFE', dark: '#3C3489' },
        success:   { DEFAULT: '#1D9E75', light: '#E1F5EE' },
        warning:   { DEFAULT: '#BA7517', light: '#FAEEDA' },
        error:     { DEFAULT: '#A32D2D', light: '#FCEBEB' },
        forest:    { DEFAULT: '#3B6D11', light: '#EAF3DE' },
        surface:   'var(--sur)',
        bg:        'var(--bg)',
        border:    'var(--bdr)',
        tx1:       'var(--tx1)',
        tx2:       'var(--tx2)',
        tx3:       'var(--tx3)',
      },
      borderRadius: {
        card: '10px',
        sm:   '6px',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', "'Segoe UI'", 'Helvetica', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      maxWidth: { app: '700px' },
      boxShadow: {
        fab: '0 4px 14px rgba(83,74,183,.45)',
      },
    },
  },
  plugins: [],
};
