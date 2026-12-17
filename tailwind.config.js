/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        void: 'rgb(var(--nx-void) / <alpha-value>)',
        panel: 'rgb(var(--nx-panel) / <alpha-value>)',
        raised: 'rgb(var(--nx-raised) / <alpha-value>)',
        edge: 'rgb(var(--nx-edge) / <alpha-value>)',
        ink: 'rgb(var(--nx-ink) / <alpha-value>)',
        mute: 'rgb(var(--nx-mute) / <alpha-value>)',
        crimson: 'rgb(var(--nx-crimson) / <alpha-value>)',
        steel: 'rgb(var(--nx-steel) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', 'Impact', 'sans-serif'],
        body: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
