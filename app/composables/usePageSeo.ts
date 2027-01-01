import type { MaybeRefOrGetter } from 'vue'

export const SITE_NAME = 'Live & Loop'
export const SITE_TAGLINE = '那些走過的現場，和反覆聽著的歌'
export const SITE_AUTHOR = 'Hsiehmin'
export const DEFAULT_DESCRIPTION = `${SITE_TAGLINE}。謝明（Hsiehmin）的個人演唱會紀錄與日語歌單，收錄參加過的現場曲序、觀演心情，以及附假名注音與中文翻譯的雙語同步歌詞。`

interface PageSeoOptions {
  title: MaybeRefOrGetter<string>
  description?: MaybeRefOrGetter<string | null | undefined>
  /** 絕對網址，或以 / 開頭的站內路徑 */
  image?: MaybeRefOrGetter<string | null | undefined>
  type?: 'website' | 'article' | 'music.song'
  /** 內容還不完整的頁面：不進搜尋索引，但仍讓爬蟲跟隨頁面上的連結 */
  noindex?: MaybeRefOrGetter<boolean>
}

/**
 * 統一設定頁面的 title、description、canonical 與 OG / Twitter 分享卡片。
 * canonical 一律用正式網域 + 路徑（不含 query 與結尾斜線），避免同一頁產生重複網址。
 */
export function usePageSeo(options: PageSeoOptions) {
  const route = useRoute()
  const siteUrl = String(useRuntimeConfig().public.siteUrl).replace(/\/+$/, '')

  const canonical = computed(() => `${siteUrl}${route.path.replace(/\/+$/, '') || '/'}`)
  const description = computed(() => toValue(options.description) || DEFAULT_DESCRIPTION)
  const image = computed(() => {
    const value = toValue(options.image)
    if (!value) return undefined
    return value.startsWith('/') ? `${siteUrl}${value}` : value
  })

  useSeoMeta({
    title: () => toValue(options.title),
    ogTitle: () => toValue(options.title),
    description,
    ogDescription: description,
    ogUrl: canonical,
    ogType: options.type ?? 'website',
    ogImage: image,
    robots: () => (toValue(options.noindex) ? 'noindex, follow' : undefined),
    twitterCard: () => (image.value ? 'summary_large_image' : 'summary'),
  })

  useHead({
    link: [{ rel: 'canonical', href: canonical }],
  })
}
