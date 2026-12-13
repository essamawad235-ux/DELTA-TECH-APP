/** Tailwind build for the public site. Compiled at build time, no CDN script. */
module.exports = {
  content: ['./src/**/*.{js,jsx}', './public/index.html', './scripts/prerender.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', '"Segoe UI"', 'Tahoma', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
