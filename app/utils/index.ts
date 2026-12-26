import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge only knows Tailwind's default scale. Teach it the tokens from tailwind.config.ts,
 * otherwise `text-label` (a font size) is read as a color and dropped next to `text-ink-muted`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['label'],
      radius: ['control', 'media', 'card'],
      tracking: ['eyebrow'],
    },
    classGroups: {
      z: [{ z: ['header', 'overlay', 'sheet', 'popover'] }],
    },
  },
})

/**
 * Merge Tailwind CSS classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
