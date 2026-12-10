import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        subtle: 'var(--subtle)',
        edge: 'var(--edge)',
        'edge-strong': 'var(--edge-strong)',
        primary: 'var(--primary)',
        'primary-ink': 'var(--primary-ink)',
        'primary-hover': 'var(--primary-hover)',
        accent: 'var(--accent)',
        info: 'var(--info)',
        success: 'var(--success)',
        warn: 'var(--warn)',
        danger: 'var(--danger)',
        orange: 'var(--orange)',
        lime: 'var(--lime)',
        green: 'var(--green)',
        amber: 'var(--amber)',
        // Couleurs fixes (ne changent pas avec le thème)
        night: '#0e1a15',
        sidebar: '#14231d',
        'sidebar-2': '#1d3229',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'Consolas', 'monospace'],
      },
      borderRadius: { card: '14px', input: '10px' },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
      },
      letterSpacing: { wider2: '0.12em' },
    },
  },
  plugins: [],
};

export default config;
