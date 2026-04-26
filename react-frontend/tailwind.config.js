/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink:       '#0f0f0d',
        cream:     '#f5f0e8',
        warm:      '#e8dece',
        gold: {
          DEFAULT: '#c9a96e',
          light:   '#e8c97a',
        },
        sage:      '#7a8c6e',
        rust:      '#b85c38',
        'off-white': '#fefcf8',
        border:    'rgba(201,169,110,0.25)',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans:  ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-ink': 'linear-gradient(0deg, rgba(15,15,13,0.92) 0%, transparent 55%)',
      },
    },
  },
  plugins: [],
};
