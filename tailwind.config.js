/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: '#0A0A0C',
        card: '#121316',
        card2: '#15171B',
        line: '#1F2229',
        t1: '#F4F4F5',
        t2: '#B4B5BD',
        t3: '#9A9BA5',
        accent: '#F59E0B',
        danger: '#F26A6A',
      },
      fontFamily: {
        display: ['SpaceGrotesk_700Bold'],
        displaySemi: ['SpaceGrotesk_600SemiBold'],
        body: ['Inter_400Regular'],
        bodySemi: ['Inter_600SemiBold'],
      },
    },
  },
  plugins: [],
};
