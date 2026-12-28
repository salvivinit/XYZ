const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { paper: v('paper'), surface: v('surface'), ink: v('ink'), muted: v('muted'), line: v('line'), accent: v('accent') },
    fontFamily: { display: ['"Fraunces Variable"', 'serif'], sans: ['"Inter Variable"', 'sans-serif'] },
  } },
};
