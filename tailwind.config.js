/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        canvas: 'rgb(var(--color-canvas) / <alpha-value>)',
        panel: 'rgb(var(--color-panel) / <alpha-value>)',
        ink: {
          900: 'rgb(var(--color-ink-900) / <alpha-value>)',
          700: 'rgb(var(--color-ink-700) / <alpha-value>)',
          500: 'rgb(var(--color-ink-500) / <alpha-value>)',
          300: 'rgb(var(--color-ink-300) / <alpha-value>)',
        },
        line: 'rgb(var(--color-line) / <alpha-value>)',
        brand: {
          50: 'rgb(var(--color-brand-50) / <alpha-value>)',
          100: 'rgb(var(--color-brand-100) / <alpha-value>)',
          500: 'rgb(var(--color-brand-500) / <alpha-value>)',
          600: 'rgb(var(--color-brand-600) / <alpha-value>)',
          700: 'rgb(var(--color-brand-700) / <alpha-value>)',
        },
        good: {
          50: 'rgb(var(--color-good-50) / <alpha-value>)',
          100: 'rgb(var(--color-good-100) / <alpha-value>)',
          500: 'rgb(var(--color-good-500) / <alpha-value>)',
          600: 'rgb(var(--color-good-600) / <alpha-value>)',
          700: 'rgb(var(--color-good-700) / <alpha-value>)',
        },
        warn: {
          50: 'rgb(var(--color-warn-50) / <alpha-value>)',
          100: 'rgb(var(--color-warn-100) / <alpha-value>)',
          500: 'rgb(var(--color-warn-500) / <alpha-value>)',
          600: 'rgb(var(--color-warn-600) / <alpha-value>)',
          700: 'rgb(var(--color-warn-700) / <alpha-value>)',
        },
        bad: {
          50: 'rgb(var(--color-bad-50) / <alpha-value>)',
          100: 'rgb(var(--color-bad-100) / <alpha-value>)',
          500: 'rgb(var(--color-bad-500) / <alpha-value>)',
          600: 'rgb(var(--color-bad-600) / <alpha-value>)',
          700: 'rgb(var(--color-bad-700) / <alpha-value>)',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(15,23,42,0.04), 0 1px 3px 0 rgba(15,23,42,0.04)',
        pop: '0 10px 30px -10px rgba(15,23,42,0.25), 0 4px 12px -4px rgba(15,23,42,0.12)',
      },
      borderRadius: {
        xl: '0.875rem',
      },
    },
  },
  plugins: [],
};
