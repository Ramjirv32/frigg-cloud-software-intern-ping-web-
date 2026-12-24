/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#090d16',
        surface: '#111827',
        panel: '#161f33',
      },
    },
  },
  plugins: [],
};
