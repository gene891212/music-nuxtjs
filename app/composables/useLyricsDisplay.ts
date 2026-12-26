export interface LyricsDisplay {
  ruby: 'on' | 'off'
  size: 'md' | 'lg'
  focus: 'on' | 'off'
}

/**
 * 歌詞顯示設定（振假名、字體大小、聚焦），所有歌曲共用。
 * 存在 cookie 而非 localStorage，伺服器才能直接輸出正確樣式，載入時不會閃動。
 */
export const useLyricsDisplay = () => {
  const cookie = useCookie<(Partial<LyricsDisplay> & { seen?: string }) | null>('otote_lyrics', {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })

  const prefs = ref<LyricsDisplay>({
    ruby: cookie.value?.ruby === 'off' ? 'off' : 'on',
    size: cookie.value?.size === 'lg' ? 'lg' : 'md',
    focus: cookie.value?.focus === 'on' ? 'on' : 'off',
  })

  const save = () => {
    cookie.value = { ...prefs.value, seen: new Date().toISOString().slice(0, 10) }
  }

  watch(prefs, save, { deep: true })

  // Safari drops script-written cookies after 7 days, so a returning visitor renews theirs daily
  onMounted(() => {
    if (cookie.value) save()
  })

  return prefs
}
