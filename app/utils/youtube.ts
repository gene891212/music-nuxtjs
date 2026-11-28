/**
 * YouTube 工具函數
 */

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/

const THUMBNAIL_PLACEHOLDER_SVG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" fill="none">' +
      '<rect width="320" height="180" fill="#18181B"/>' +
      '<circle cx="160" cy="90" r="28" fill="#27272A"/>' +
      '<path d="M153 77L175 90L153 103V77Z" fill="#71717A"/>' +
      '</svg>'
  )

/**
 * 從 YouTube URL 或 ID 字串中提取 11 字元影片 ID
 * @param url - YouTube URL 或原始 11 字元影片 ID
 * @returns 影片 ID，如果無法提取則返回空字串
 */
export const extractYouTubeVideoId = (url: string): string => {
  if (!url || typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed) return ''

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed
  }

  const patterns = [
    /(?:www\.|m\.|music\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([A-Za-z0-9_-]{11})(?:[?&#/]|$)/,
    /youtu\.be\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/,
    /(?:www\.|m\.|music\.)?youtube\.com\/(?:embed|v|shorts|live)\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/,
  ]

  for (const pattern of patterns) {
    const match = trimmed.match(pattern)
    if (match?.[1]) {
      return match[1]
    }
  }

  return ''
}

/**
 * 根據 YouTube 影片 ID 取得縮圖 URL
 * @param youtubeId - YouTube 影片 ID
 * @param quality - 縮圖品質 (default: 120x90, mq: 320x180, hq: 480x360, sd: 640x480, maxres: 1280x720)
 */
export const getYouTubeThumbnail = (
  youtubeId: string | null,
  quality: 'default' | 'mq' | 'hq' | 'sd' | 'maxres' = 'maxres'
): string => {
  if (!youtubeId) {
    return THUMBNAIL_PLACEHOLDER_SVG
  }
  const qualityPrefix = quality === 'default' ? '' : quality
  return `https://i.ytimg.com/vi/${youtubeId}/${qualityPrefix}default.jpg`
}

/**
 * 取得依解析度降冪排列的縮圖備援 URL 清單
 */
export const getYouTubeThumbnailFallbacks = (youtubeId: string | null): string[] => {
  if (!youtubeId) {
    return [THUMBNAIL_PLACEHOLDER_SVG]
  }
  return [
    `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${youtubeId}/sddefault.jpg`,
    `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
  ]
}

/**
 * 根據 YouTube 影片 ID 取得影片 URL
 */
export const getYouTubeVideoUrl = (youtubeId: string | null): string => {
  if (!youtubeId) return ''
  return `https://www.youtube.com/watch?v=${youtubeId}`
}

/**
 * 根據 YouTube 影片 ID 取得嵌入 URL
 */
export const getYouTubeEmbedUrl = (youtubeId: string | null): string => {
  if (!youtubeId) return ''
  return `https://www.youtube.com/embed/${youtubeId}`
}
