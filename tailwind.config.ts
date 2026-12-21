import type { Config } from 'tailwindcss'

/**
 * Design tokens live as CSS variables in app/assets/css/main.css (light-dark() pairs, so the
 * manual theme toggle keeps working). Tailwind only points at them.
 *
 * Colors are wrapped in color-mix() so opacity modifiers such as `bg-accent/10` work; with a
 * bare var() Tailwind cannot split the channels and silently emits no CSS for `/10`.
 * At full opacity color-mix(X 100%, transparent) resolves to X, so unmodified classes render
 * exactly like the variable.
 *
 * Do not use the `dark:` variant: dark mode follows meta[name=color-scheme] + light-dark(),
 * not prefers-color-scheme, so `dark:` would disagree with the manual toggle.
 */
const token = (name: string) =>
  `color-mix(in srgb, var(${name}) calc(<alpha-value> * 100%), transparent)`

export default {
  // Content paths come from @nuxtjs/tailwindcss (it scans app/ for Nuxt 4).
  // hover: utilities only apply on devices that can hover, so touch screens keep no sticky hover
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    // Replaces Tailwind's radius scale: the editorial scale is near-square, so `rounded-lg`
    // and friends intentionally do not exist.
    borderRadius: {
      none: '0',
      DEFAULT: 'var(--radius-control)',
      control: 'var(--radius-control)',
      media: 'var(--radius-media)',
      card: 'var(--radius-card)',
      full: '9999px',
    },
    extend: {
      colors: {
        ink: {
          DEFAULT: token('--ink-primary'),
          secondary: token('--ink-secondary'),
          muted: token('--ink-muted'),
        },
        accent: {
          DEFAULT: token('--accent'),
          soft: token('--accent-soft'),
        },
        'on-accent': token('--on-accent'),
        danger: {
          DEFAULT: token('--danger'),
          soft: token('--danger-soft'),
        },
        rule: {
          DEFAULT: token('--rule'),
          strong: token('--rule-strong'),
        },
        canvas: token('--bg-clean'),
        elevated: token('--bg-elevated'),
        bar: token('--bg-bar'),
        band: {
          a: token('--band-a'),
          b: token('--band-b'),
          c: token('--band-c'),
          tint: token('--band-tint'),
        },
        'hover-surface': token('--hover-surface'),
        'cover-edge': token('--cover-edge'),
      },
      borderColor: {
        DEFAULT: 'var(--rule)',
      },
      fontSize: {
        // Labels, eyebrows and meta lines; font-size only, like the text-[11px] it replaces
        label: '11px',
      },
      letterSpacing: {
        // Uppercase mono eyebrows above titles
        eyebrow: '0.14em',
      },
      // Page-level stacking layers. Small numbers inside one component (z-[1]…z-[6]) stay local.
      zIndex: {
        header: '40',
        overlay: '45',
        sheet: '55',
        popover: '60',
      },
      // Font stacks live as CSS variables in main.css so [lang='ja'] can swap CJK glyphs
      fontFamily: {
        sans: ['var(--font-sans)'],
        serif: ['var(--font-serif)'],
        mono: ['var(--font-mono)'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
} satisfies Config
