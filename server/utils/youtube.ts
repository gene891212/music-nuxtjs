import { extractYouTubeVideoId } from '../../app/utils/youtube'

const TOPIC_CHANNEL_PATTERN = /\s-\s(Topic|主題|トピック)$/i

/**
 * 將傳入的 YouTube 網址或影片 ID 正規化為 11 字元影片 ID
 */
export function normalizeYouTubeVideoId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  return extractYouTubeVideoId(trimmed) || trimmed
}

/**
 * 透過 YouTube oEmbed 判斷是否為 Topic 頻道（1:1 封面）或一般影片（16:9）
 */
export async function detectCoverAspect(youtubeVideoId: string): Promise<'16:9' | '1:1'> {
  const normalizedId = extractYouTubeVideoId(youtubeVideoId)
  if (!normalizedId) return '16:9'

  try {
    const response = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${normalizedId}&format=json`,
      { signal: AbortSignal.timeout(2000) }
    )
    if (!response.ok) return '16:9'
    const data = (await response.json()) as { author_name?: string }
    if (typeof data.author_name === 'string' && TOPIC_CHANNEL_PATTERN.test(data.author_name)) {
      return '1:1'
    }
  } catch {
    // 查詢失敗時靜默回退為 '16:9'
  }
  return '16:9'
}
