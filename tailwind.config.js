/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./views/**/*.ejs', './public/js/**/*.js'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#06265C',
          dark: '#041B40',
          blue: '#009FE3',
          orange: '#FF6900',
          green: '#008C45',
          yellow: '#FFBF00'
        }
      },
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
        heading: ['"Manrope"', 'sans-serif']
      }
    }
  },
  plugins: []
};
