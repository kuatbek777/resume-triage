/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts}',
  ],
  safelist: [
    'bg-green-600', 'bg-green-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500',
    'bg-green-100', 'bg-yellow-100', 'bg-red-100',
    'text-green-700', 'text-yellow-700', 'text-red-700',
    'border-green-200', 'border-yellow-200', 'border-red-200',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
