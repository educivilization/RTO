/* Tailwind Play CDN configuration (must load right after the CDN script) */
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans Devanagari"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#0f172a',
          slate: '#1e293b',
          blue: '#1d4ed8',
          telegram: '#0088cc',
          telegramDark: '#0077b3',
        }
      }
    }
  }
};
