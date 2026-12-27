/**
 * 歌手名已顯示在旁邊時，去掉場次標題開頭重複的歌手名。
 */
export function stripConcertArtist(title: string, artist: string | null | undefined): string {
  const fullTitle = title.trim()
  const name = artist?.trim()
  if (!name) return fullTitle
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const stripped = fullTitle.replace(new RegExp(`^${escaped}[\\s·・\\-–—:/]+`, 'i'), '').trim()
  return stripped || fullTitle
}
