/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./pages/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  important: '[data-limelight-shell]',
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        black: '#111111',
        indigo: '#3730a3',
        violet: '#845ef7',
        darkblue: '#0f172a',
        limegreen: '#4ade80',
      },
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],
        circular: ['Circular', 'Poppins', 'sans-serif'],
      },
      backgroundImage: {
        'primary-gradient':
          'radial-gradient(13049.81% 159.76% at -150.74% -47.54%, #612F86 0%, #9C2A52 47.28%, #0F6B8E 100%)',
        'dark-linear':
          'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(10,10,10,1) 53%, rgba(15,15,15,1) 100%)',
        'dark-gradient':
          'linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(10,10,10,1) 53%, rgba(15,15,15,1) 100%)',
        'fade-gradient':
          'linear-gradient(90deg, rgba(10,10,10,1) 0%, rgba(10,10,10,.7479) 100%)',
      },
      animation: {
        slideup: 'slideup 1s ease-in-out',
        slideleft: 'slideleft 1s ease-in-out',
        slideright: 'slideright 1s ease-in-out',
        slowfade: 'slowfade 2.2s ease-in-out',
        hoverscale: 'hoverscale .2s ease-out',
        musicwavesLg: 'musicwavesLg 1.2s linear infinite',
        musicwavesPh: 'musicwavesPh 1.2s linear infinite',
      },
      keyframes: {
        slowfade: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideup: {
          from: { opacity: 0, transform: 'translateY(25%)' },
          to: { opacity: 1, transform: 'none' },
        },
        slideleft: {
          from: { opacity: 0, transform: 'translateX(-20px)' },
          to: { opacity: 1, transform: 'translateX(0)' },
        },
        slideright: {
          from: { opacity: 0, transform: 'translateX(20px)' },
          to: { opacity: 1, transform: 'translateX(0)' },
        },
        hoverscale: {
          from: { opacity: 0, transform: 'scale(.96)' },
          to: { opacity: 1, transform: 'scale(1)' },
        },
        musicwavesLg: {
          '50%': { height: '.7rem' },
          '100%': { height: '1.75rem' },
        },
        musicwavesPh: {
          '50%': { height: '.3rem' },
          '100%': { height: '.75rem' },
        },
      },
    },
  },
  plugins: [],
};
