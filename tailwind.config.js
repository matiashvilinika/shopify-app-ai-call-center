/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tevlo: {
          'primary-blue': '#3B6FFF',
          'deep-navy': '#0A1124',
          'neon-violet': '#9B4DFF',
          'soft-cyan': '#4DFFE3',
          'deep-slate': '#1E293B',
          'graphite-grey': '#D1D5DB',
          'slate-grey': '#64748B',
          white: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'San Francisco',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

