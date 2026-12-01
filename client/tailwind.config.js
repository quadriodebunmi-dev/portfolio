/** Colors and type come from CSS variables in src/styles/tokens.css so the whole theme lives in one place. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'primary-dark': 'var(--color-primary-dark)',
        surface: 'var(--color-surface)',
        ink: 'var(--color-text)',
        muted: 'var(--color-muted)',
        line: 'var(--color-line)',
      },
      fontFamily: { display: 'var(--font-display)', sans: 'var(--font-body)' },
      borderRadius: { sm: 'var(--radius-sm)', md: 'var(--radius-md)' },
      boxShadow: { soft: 'var(--shadow-soft)', lift: 'var(--shadow-lift)' },
      maxWidth: { page: 'var(--page-width)' },
    },
  },
  plugins: [],
};
