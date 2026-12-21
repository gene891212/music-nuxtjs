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

/**
 * Format duration from seconds to MM:SS
 */
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * Format large numbers (e.g., 1000 -> 1K, 1000000 -> 1M)
 */
export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`
  }
  return num.toString()
}
