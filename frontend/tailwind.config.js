/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#263638',
          800: '#354747',
          700: '#4c5d5c',
        },
        ocean: {
          600: '#176a63',
          500: '#287f76',
          100: '#d9eeea',
          50: '#eff7f4',
        },
        teal: {
          900: '#11564f',
          800: '#176a63',
          700: '#287f76',
          600: '#3d9186',
          500: '#67aaa0',
          100: '#d9eeea',
          50: '#eff7f4',
        },
      },
    },
  },
  plugins: [],
}
