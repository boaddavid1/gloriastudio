/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Deep navy & charcoal primary surfaces
        surface: {
          950: '#070B14',
          900: '#0D1526',
          850: '#141E34',
          800: '#1C2943',
          700: '#2A3B5C',
          600: '#3D527D',
        },
        // Distinctive Electric Blue & Violet accents
        accent: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          500: '#4F46E5',
          600: '#4338CA',
          700: '#3730A3',
        },
        electric: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#2563EB',
          600: '#1D4ED8',
          700: '#1E40AF',
        },
        // Clean neutral surfaces for readable course content
        canvas: {
          light: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
          muted: '#64748B',
        },
        // Studio Editorial Palette
        studio: {
          lime: '#d4fb52',
          blue: '#2f8cf0',
          sky: '#4bb4f5',
          navy: '#0d3a66',
          ink: '#0d0d0d',
          mute: '#8a8a8a',
          card: '#f1f1f1',
          err: '#d93a2f',
        },
      },
      fontFamily: {
        sans: [
          '"Inter Tight"',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        tight: [
          '"Inter Tight"',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"Space Mono"',
          'JetBrains Mono',
          'Fira Code',
          'monospace',
        ],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
        card: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
        elevation: '0 10px 15px -3px rgba(0, 0, 0, 0.15), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
      },
    },
  },
  plugins: [],
};
