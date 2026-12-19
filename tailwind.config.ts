import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Valores por tema em src/index.css.
        ink: 'var(--ink)',
        slate: 'var(--slate)',
        // As variantes "texto" existem porque os tons base não atingem contraste AA em texto.
        gold: { DEFAULT: 'var(--gold)', texto: 'var(--gold-texto)' },
        sand: 'var(--sand)',
        cream: 'var(--cream)',
        card: 'var(--card)',
        up: { DEFAULT: 'var(--up)', texto: 'var(--up-texto)' },
        down: { DEFAULT: '#B5534A', texto: 'var(--down-texto)' },
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 8px 24px rgba(16,20,24,0.06)' },
    },
  },
} satisfies Config
