/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        canvas: '#F4F8F8',
        surface: '#FFFFFF',
        ink: {
          900: '#16262A',
          700: '#33474C',
          500: '#5C7176',
          300: '#8FA3A6',
        },
        line: {
          DEFAULT: '#DEE7E8',
          soft: '#EAF0F0',
        },
        brand: {
          900: '#0A3F47',
          800: '#0C4C55',
          700: '#0E6670',
          600: '#12808C',
          500: '#159AA6',
          100: '#DFF2F3',
          50: '#F0FAFA',
        },
        accent: {
          blue: '#2D6FA3',
          'blue-100': '#E4EEF6',
        },
        critical: {
          DEFAULT: '#B3402C',
          100: '#F8E4E0',
        },
        warning: {
          DEFAULT: '#A6701A',
          100: '#F6EAD6',
        },
        success: {
          DEFAULT: '#276B49',
          100: '#DFEEE5',
        },
      },
      boxShadow: {
        panel: '0 1px 2px rgba(16, 38, 42, 0.06)',
        pop: '0 12px 32px rgba(10, 40, 45, 0.18)',
      },
      borderRadius: {
        card: '10px',
      },
    },
  },
  plugins: [],
};
