/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#F5F2EB',
        coffee: '#6B4226',
        dark: '#2C2A27',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Playfair Display', 'serif'],
      },
      keyframes: {
        // The box starts on the right and expands leftward
        'paint-draw': {
          '0%': { width: '0%', right: '0' },
          '100%': { width: '100%', right: '0' },
        }
      },
      animation: {
        // 1.2 seconds, smooth easing, stays colored at the end
        'paint-draw': 'paint-draw 1.2s cubic-bezier(0.22, 1, 0.36, 1) forwards',
      }
    },
  },
  plugins: [],
}