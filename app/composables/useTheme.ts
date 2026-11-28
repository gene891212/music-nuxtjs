export type ThemeMode = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'otote_theme'

const isThemeMode = (value: unknown): value is ThemeMode =>
  value === 'system' || value === 'light' || value === 'dark'

const applyMetaColorScheme = (mode: ThemeMode) => {
  if (!import.meta.client) return
  const meta = document.querySelector('meta[name="color-scheme"]')
  const content = mode === 'system' ? 'light dark' : mode
  if (meta) {
    meta.setAttribute('content', content)
  } else {
    const created = document.createElement('meta')
    created.name = 'color-scheme'
    created.content = content
    document.head.appendChild(created)
  }
}

/**
 * 音帖主題切換管理（light / dark / system），同步寫入 localStorage 與 meta[name="color-scheme"]
 */
export const useTheme = () => {
  const themeMode = useState<ThemeMode>('otote-theme', () => 'system')
  const systemPrefersDark = useState<boolean>('otote-system-dark', () => false)
  const initialized = useState<boolean>('otote-theme-init', () => false)

  if (import.meta.client && !initialized.value) {
    initialized.value = true
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (isThemeMode(saved)) {
        themeMode.value = saved
      }
    } catch {
      // Ignore storage access errors
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    systemPrefersDark.value = mediaQuery.matches
    mediaQuery.addEventListener('change', event => {
      systemPrefersDark.value = event.matches
    })

    applyMetaColorScheme(themeMode.value)
  }

  const resolvedTheme = computed<ResolvedTheme>(() => {
    if (themeMode.value === 'light' || themeMode.value === 'dark') {
      return themeMode.value
    }
    return systemPrefersDark.value ? 'dark' : 'light'
  })

  const setTheme = (mode: ThemeMode) => {
    themeMode.value = mode
    if (import.meta.client) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, mode)
      } catch {
        // Ignore storage access errors
      }
      applyMetaColorScheme(mode)
    }
  }

  const toggleTheme = () => {
    const next: ThemeMode = resolvedTheme.value === 'dark' ? 'light' : 'dark'
    setTheme(next)
  }

  return {
    themeMode,
    resolvedTheme,
    setTheme,
    toggleTheme,
  }
}
