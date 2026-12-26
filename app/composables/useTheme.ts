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
 * Hover transitions (header, chips, buttons) would otherwise fade the new palette in ~150ms
 * behind the page background, which swaps instantly. Hold them off until the new theme has painted.
 */
const suppressTransitionsForThemeSwitch = () => {
  if (!import.meta.client) return
  const root = document.documentElement
  root.classList.add('theme-switching')
  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.classList.remove('theme-switching'))
  })
}

/**
 * 音帖主題切換管理（light / dark / system），於客戶端掛載後同步 localStorage、系統偏好與跨分頁事件，
 * 避免 SSR 與 Hydration 期間狀態分歧，並防止 Unhead 重寫 meta[name="color-scheme"]。
 */
export const useTheme = () => {
  const themeMode = useState<ThemeMode>('otote-theme', () => 'system')
  const systemPrefersDark = useState<boolean>('otote-system-dark', () => false)
  const listenerBound = useState<boolean>('otote-theme-listener-bound', () => false)

  const readStoredMode = (): ThemeMode => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (isThemeMode(saved)) {
        return saved
      }
    } catch {
      // Ignore storage access errors
    }
    return 'system'
  }

  onMounted(() => {
    const stored = readStoredMode()
    themeMode.value = stored

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    systemPrefersDark.value = mediaQuery.matches

    if (!listenerBound.value) {
      listenerBound.value = true
      mediaQuery.addEventListener('change', event => {
        suppressTransitionsForThemeSwitch()
        systemPrefersDark.value = event.matches
      })
      window.addEventListener('storage', event => {
        if (event.key !== THEME_STORAGE_KEY) return
        const next = isThemeMode(event.newValue) ? event.newValue : 'system'
        suppressTransitionsForThemeSwitch()
        themeMode.value = next
        applyMetaColorScheme(next)
      })
    }

    // Re-apply after Nuxt/Unhead hydration so the stored override is never reset to "light dark"
    applyMetaColorScheme(themeMode.value)
  })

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
        if (mode === 'system') {
          window.localStorage.removeItem(THEME_STORAGE_KEY)
        } else {
          window.localStorage.setItem(THEME_STORAGE_KEY, mode)
        }
      } catch {
        // Ignore storage access errors
      }
      suppressTransitionsForThemeSwitch()
      applyMetaColorScheme(mode)
    }
  }

  const toggleTheme = () => {
    const target: ResolvedTheme = resolvedTheme.value === 'dark' ? 'light' : 'dark'
    const systemResolved: ResolvedTheme = systemPrefersDark.value ? 'dark' : 'light'
    // When toggling back to match the OS preference, remove the stored override so system following resumes
    setTheme(target === systemResolved ? 'system' : target)
  }

  return {
    themeMode,
    resolvedTheme,
    setTheme,
    toggleTheme,
  }
}
