/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0a192f',
          800: '#112240',
          700: '#1d3557',
        },
        ocean: {
          600: '#0369a1',
          500: '#0284c7',
          100: '#e0f2fe',
          50: '#f0f9ff',
        },
        teal: {
          600: '#0d9488',
          500: '#14b8a6',
          50: '#f0fdfa',
        },
      },
    },
  },
  plugins: [],
}
