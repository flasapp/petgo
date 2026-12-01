/** @type {import('tailwindcss').Config} */
const colors = require('tailwindcss/colors');

module.exports = {
    darkMode: ['selector', '[class*="app-dark"]'],
    content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
    plugins: [require('tailwindcss-primeui')],
    theme: {
        fontFamily: {
            sans: ['Nunito Sans', 'Avenir Next', 'sans-serif'],
            mono: ['Nunito Sans', 'Avenir Next', 'sans-serif']
        },
        screens: {
            sm: '576px',
            md: '768px',
            lg: '992px',
            xl: '1200px',
            '2xl': '1920px'
        },
        extend: {
            colors: {
                gray: colors.gray,
                green: {
                    50: '#f3fbf5',
                    100: '#e5f6eb',
                    200: '#caecd8',
                    300: '#9ce6bd',
                    400: '#62b98a',
                    500: '#27664b',
                    600: '#205f45',
                    700: '#1f553e',
                    800: '#194632',
                    900: '#123827',
                    950: '#0d271c'
                },
                purple: colors.purple,
                red: colors.red
            }
        }
    }
};
