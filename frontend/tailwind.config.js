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
        brand: {
          50: '#f2f8f5',
          100: '#e1efe7',
          200: '#c5dfd1',
          300: '#9bc6b2',
          400: '#6ca78d',
          500: '#488b71',
          600: '#35705a',
          700: '#25483c',
          800: '#1b382e',
          900: '#0f5132', // Deep Green
          950: '#082c1b',
        },
        darkBg: '#0b0f19',    // Sleek primary dark mode background
        darkCard: '#151c2c',  // Modern card background for dark mode
        darkBorder: '#222f46' // Border color for dark mode elements
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
