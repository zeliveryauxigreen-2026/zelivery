/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF3ED',
          100: '#FFE4D4',
          200: '#FFC4A8',
          300: '#FF9D70',
          400: '#FF7B45',
          500: '#FF6B35',
          600: '#E55A2B',
          700: '#C44A22',
          800: '#9C3B1C',
          900: '#7D3118',
          DEFAULT: '#FF6B35',
        },
        secondary: {
          50: '#ECFEFF',
          100: '#CFFAFE',
          200: '#A5F3FC',
          300: '#67E8F9',
          400: '#22D3EE',
          500: '#00D9FF',
          600: '#00B8D9',
          700: '#0097B2',
          800: '#007A8F',
          900: '#006375',
          DEFAULT: '#00D9FF',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
