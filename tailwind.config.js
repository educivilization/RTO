/** Build: npm run build:css  (outputs public/assets/css/tailwind.css, committed) */
module.exports = {
  content: ['./public/**/*.html', './public/assets/js/**/*.js'],
  theme: {
    extend: {
      fontFamily: { sans: ['Mukta', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'], display: ['Khand', 'Mukta', 'sans-serif'] },
      colors: {
        slate: { 50: '#f6f7f9', 100: '#eceef2', 200: '#d9dde5', 300: '#b9c0ce', 400: '#8a93a6', 500: '#646e84', 600: '#4a5368', 700: '#353d52', 800: '#1e2742', 900: '#0e1b3d', 950: '#08122b' },
        brand: { navy: '#0e1b3d', red: '#c4161c', saffron: '#f2a900', telegram: '#0088cc', telegramDark: '#0077b3' }
      }
    }
  }
};
