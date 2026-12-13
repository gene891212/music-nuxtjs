import { getYouTubeThumbnail, getYouTubeThumbnailFallbacks } from '~/utils/youtube'

function isBrokenYouTubeThumb(img: HTMLImageElement): boolean {
  if (!img.complete) return false
  if (img.naturalWidth === 0) return true
  return (
    img.naturalWidth === 120 && img.naturalHeight === 90 && !img.currentSrc.endsWith('/default.jpg')
  )
}

/**
 * 每個元件獨立維護 YouTube 縮圖降級階段，並處理 SSR 水合前已失敗的縮圖補救。
 */
export const useYouTubeThumbnail = () => {
  const fallbackStageByVideoId = reactive<Record<string, number>>({})

  const getThumbUrl = (videoId: string | null | undefined): string => {
    if (!videoId) return getYouTubeThumbnail(null)
    const fallbacks = getYouTubeThumbnailFallbacks(videoId)
    const stage = fallbackStageByVideoId[videoId] ?? 0
    return fallbacks[stage] ?? getYouTubeThumbnail(null)
  }

  const advanceThumbFallback = (
    videoId: string | null | undefined,
    eventOrSrc?: Event | string | null
  ) => {
    if (!videoId) return
    const fallbacks = getYouTubeThumbnailFallbacks(videoId)
    const currentStage = fallbackStageByVideoId[videoId] ?? 0

    let failedSrc: string | null = null
    if (typeof eventOrSrc === 'string') {
      failedSrc = eventOrSrc
    } else if (eventOrSrc && 'target' in eventOrSrc) {
      const target = eventOrSrc.target as HTMLImageElement | null
      failedSrc = target?.getAttribute('src') ?? null
    }

    if (failedSrc && failedSrc !== fallbacks[currentStage]) {
      return
    }
    if (currentStage < fallbacks.length) {
      fallbackStageByVideoId[videoId] = currentStage + 1
    }
  }

  const handleThumbLoad = (event: Event, videoId: string | null | undefined) => {
    const img = event.target as HTMLImageElement | null
    if (img && isBrokenYouTubeThumb(img)) {
      advanceThumbFallback(videoId, event)
    }
  }

  const repairBrokenThumbnails = (root: ParentNode | null | undefined) => {
    if (!root) return
    const images = root.querySelectorAll<HTMLImageElement>('img[data-yt-thumb]')
    images.forEach(img => {
      if (isBrokenYouTubeThumb(img)) {
        advanceThumbFallback(img.dataset.ytThumb, img.getAttribute('src'))
      }
    })
  }

  return {
    getThumbUrl,
    advanceThumbFallback,
    handleThumbLoad,
    repairBrokenThumbnails,
  }
}
