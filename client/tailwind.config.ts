import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        /* Backgrounds — 5 levels */
        base: 'var(--bg-base)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        'hover-state': 'var(--bg-hover)',
        selected: 'var(--bg-selected)',

        /* Borders */
        subtle: 'var(--border-subtle)',
        'border-default': 'var(--border-default)',
        strong: 'var(--border-strong)',

        /* Accent — warm gold */
        accent: {
          DEFAULT: 'var(--accent)',
          dim: 'var(--accent-dim)',
          border: 'var(--accent-border)',
          hover: 'var(--accent-hover)',
          dark: 'var(--accent-dark)',
        },

        /* Text */
        fg: {
          DEFAULT: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        'on-accent': 'var(--text-on-accent)',

        /* Semantic */
        success: {
          DEFAULT: 'var(--success)',
          dim: 'var(--success-dim)',
          border: 'var(--success-border)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          dim: 'var(--danger-dim)',
          border: 'var(--danger-border)',
        },
        warning: 'var(--warning)',
        info: {
          DEFAULT: 'var(--info)',
          dim: 'var(--info-dim)',
          border: 'var(--info-border)',
        },

        /* Channel type colors */
        'ch-chat': 'var(--ch-chat)',
        'ch-doc': 'var(--ch-doc)',
        'ch-private': 'var(--ch-private)',
      },

      spacing: {
        'sp-1': 'var(--space-1)',
        'sp-2': 'var(--space-2)',
        'sp-3': 'var(--space-3)',
        'sp-4': 'var(--space-4)',
        'sp-5': 'var(--space-5)',
        'sp-6': 'var(--space-6)',
        'sp-8': 'var(--space-8)',
        'sp-10': 'var(--space-10)',
        'sp-12': 'var(--space-12)',
        'sp-16': 'var(--space-16)',
        sidebar: 'var(--sidebar-width)',
        'right-panel': 'var(--right-panel-width)',
      },

      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        full: 'var(--radius-full)',
      },

      fontFamily: {
        inter: ['var(--font-inter)', 'Inter', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
