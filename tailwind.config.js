/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // Keep the existing CEMS component styles stable while enabling Tailwind utilities.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        cems: {
          bg: 'var(--bg)',
          card: 'var(--card)',
          ink: 'var(--ink)',
          mute: 'var(--mute)',
          line: 'var(--line)',
          brand: 'var(--brand)',
          ok: 'var(--ok)',
          warn: 'var(--warn)',
          bad: 'var(--bad)',
        },
      },
      borderRadius: { cems: 'var(--r)' },
    },
  },
  plugins: [],
};
