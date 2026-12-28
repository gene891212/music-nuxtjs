<template>
  <UiPage ref="pageRootRef" width="wide" class="min-h-screen bg-canvas text-ink">
    <UiAsyncState v-if="pending" state="loading" title="載入現場歌單中…" size="page" />

    <!-- Concert Content；找不到演出時由 app/error.vue 顯示 -->
    <!-- Mobile (< sm): centered stage header · Tablet (sm–lg): horizontal masthead · Desktop (lg+): 300px sticky sidebar -->
    <!-- The sidebar never outgrows the viewport: the poster shrinks to fit. On short screens
         (landscape Android tablets, <= 640px) it is not sticky and simply scrolls with the page.
         will-change gives it its own layer, or iPadOS lets it lag behind the scroll and jitter -->
    <article
      v-else-if="concert"
      class="flex flex-col lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-x-10"
    >
      <header
        :style="lockedViewportStyle"
        class="flex min-w-0 flex-col gap-5 max-sm:pb-5 sm:max-lg:flex-row sm:max-lg:items-start sm:max-lg:gap-6 sm:max-lg:pb-6 lg:top-[97px] lg:[@media(min-height:641px)]:sticky lg:[@media(min-height:641px)]:max-h-[calc(min(100svh,var(--locked-vh,100svh))-7.5rem)] lg:[@media(min-height:641px)]:will-change-transform lg:col-start-1 lg:row-span-2 lg:row-start-1"
      >
        <div
          v-if="validCoverUrl"
          class="poster-frame relative shrink-0 overflow-hidden rounded-card bg-band-b max-sm:mx-auto max-sm:w-fit max-sm:max-w-full sm:max-lg:h-[180px] sm:max-lg:w-fit sm:max-lg:min-w-20 sm:max-lg:max-w-[min(320px,42%)] lg:contents lg:after:hidden"
        >
          <img
            :src="validCoverUrl"
            :alt="concert.title"
            class="block object-cover max-sm:max-h-[288px] max-sm:max-w-full max-sm:object-contain sm:max-lg:h-full sm:max-lg:max-w-full lg:max-h-[240px] lg:[@media(min-height:641px)]:max-h-[452px] lg:[@media(min-height:641px)]:min-h-[150px] lg:self-center lg:rounded-card lg:outline lg:outline-1 lg:-outline-offset-1 lg:outline-[color:var(--cover-edge)]"
            @error="coverLoadFailed = true"
          />
        </div>

        <div
          class="min-w-0 space-y-4 max-sm:mx-auto max-sm:w-full max-sm:max-w-[340px] max-sm:text-center sm:max-lg:flex-1 lg:shrink-0"
        >
          <div class="space-y-2.5">
            <h1
              lang="ja"
              class="font-editorial text-2xl font-bold leading-[1.32] text-ink max-sm:text-balance"
            >
              {{ concert.title }}
            </h1>

            <!-- Mobile-only compact centered inline metadata; same colors as the desktop <dl> values -->
            <div class="hidden max-sm:block max-sm:pt-0.5">
              <p class="text-sm leading-normal text-ink">
                <span v-if="concert.artist" lang="ja">
                  {{ concert.artist }}
                </span>
                <span
                  v-if="concert.artist && concert.concert_date"
                  class="mx-1.5 text-ink-muted"
                  aria-hidden="true"
                  >·</span
                >
                <span v-if="concert.concert_date" class="font-mono tabular-nums">
                  {{ concert.concert_date }}
                </span>
                <span
                  v-if="concert.artist || concert.concert_date"
                  class="mx-1.5 text-ink-muted"
                  aria-hidden="true"
                  >·</span
                >
                <span class="font-mono tabular-nums">
                  {{ items.length }} 首<span
                    v-if="linkedCount > 0 && linkedCount < items.length"
                    class="font-normal text-ink-muted"
                    >（{{ linkedCount }} 首可播）</span
                  >
                </span>
              </p>
              <p v-if="concert.venue" lang="ja" class="mt-0.5 text-sm leading-normal text-ink">
                {{ concert.venue }}
              </p>
            </div>

            <p v-if="concert.note" class="text-sm leading-relaxed text-ink-secondary">
              {{ concert.note }}
            </p>
          </div>

          <dl class="m-0 flex flex-col gap-2 border-t border-rule pt-4 max-sm:hidden">
            <div v-if="concert.artist" :class="META_ROW">
              <dt :class="META_TERM">演出</dt>
              <dd lang="ja" :class="META_VALUE">{{ concert.artist }}</dd>
            </div>
            <div v-if="concert.concert_date" :class="META_ROW">
              <dt :class="META_TERM">日期</dt>
              <dd :class="META_VALUE" class="font-mono tabular-nums">{{ concert.concert_date }}</dd>
            </div>
            <div v-if="concert.venue" :class="META_ROW">
              <dt :class="META_TERM">場館</dt>
              <dd lang="ja" :class="META_VALUE">{{ concert.venue }}</dd>
            </div>
            <div :class="META_ROW">
              <dt :class="META_TERM">曲目</dt>
              <dd :class="META_VALUE" class="font-mono tabular-nums">
                <span>{{ items.length }} 首</span>
                <span
                  v-if="linkedCount > 0 && linkedCount < items.length"
                  class="font-normal text-ink-muted"
                >
                  （{{ linkedCount }} 首可播）
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <!-- Visual Stage: Blue Period Mirror Memory Wall -->
      <section
        v-if="linkedCoverItems.length > 0"
        class="min-w-0 lg:col-start-2 lg:row-start-1"
        aria-label="演出曲目鏡面記憶牆"
      >
        <div class="flex items-stretch gap-4">
          <!-- Method 02: Blue Period Mirror Memory Wall -->
          <div
            ref="mirrorStageRef"
            class="mirror-stage relative flex h-[216px] w-full min-w-0 flex-1 overflow-hidden rounded-card bg-band-b max-sm:h-[164px] max-sm:touch-pan-y"
            :class="{
              'has-active': activeSongId !== null,
              'is-dense-slits': linkedCoverItems.length > 10,
            }"
            aria-label="本場演出收錄曲目鏡面記憶牆"
            @pointerdown="handleStagePointerDown"
            @pointermove="handleStagePointerMove"
            @pointerup="handleStagePointerUp"
            @pointercancel="handleStagePointerUp"
            @pointerleave="handleStagePointerLeave"
          >
            <NuxtLink
              v-for="(entry, idx) in linkedCoverItems"
              :key="entry.id"
              v-slot="{ href, navigate }"
              custom
              :to="`/player/${entry.song_id}`"
            >
              <a
                :href="href"
                class="stage-slit relative block h-full overflow-hidden"
                :class="{ 'is-highlighted': activeSongId === entry.song_id }"
                :data-num="String(entry.sort_order).padStart(2, '0')"
                :style="getSlitStyle(idx, entry)"
                :title="`${entry.display_title} — 前往雙語播放器`"
                @click="handleSlitClick($event, entry, navigate)"
                @focus="handleSlitFocus($event, entry)"
                @blur="handleSlitBlur"
              >
                <img
                  :src="getThumbUrl(entry.song!.youtube_video_id)"
                  :data-yt-thumb="entry.song!.youtube_video_id || undefined"
                  :alt="entry.display_title"
                  @load="handleThumbLoad($event, entry.song!.youtube_video_id)"
                  @error="advanceThumbFallback(entry.song!.youtube_video_id, $event)"
                />

                <div class="slit-scrim-caption" aria-hidden="true">
                  <span class="slit-scrim-num"
                    >#{{ String(entry.sort_order).padStart(2, '0') }}</span
                  >
                  <span lang="ja" class="slit-scrim-title">{{ entry.display_title }}</span>
                  <span class="slit-scrim-arrow">↗</span>
                </div>
              </a>
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- Sectioned Setlist List -->
      <section
        class="min-w-0 space-y-10 lg:col-start-2"
        :class="linkedCoverItems.length > 0 ? 'pt-6 lg:row-start-2 lg:pt-8' : 'lg:row-start-1'"
        aria-label="演出曲目表"
      >
        <UiAsyncState
          v-if="groupedSections.length === 0"
          state="empty"
          message="這場演出尚未收錄任何曲目。"
        />

        <div v-for="group in groupedSections" :key="group.section" class="space-y-3">
          <div class="flex items-baseline justify-between gap-2 pb-2 border-b border-rule-strong">
            <h2 class="text-xs font-mono font-medium text-accent">
              {{ group.section }}
            </h2>
          </div>

          <div class="divide-y divide-rule">
            <component
              :is="item.song_id ? NuxtLinkComponent : 'div'"
              v-for="item in group.items"
              :key="item.id"
              :to="item.song_id ? `/player/${item.song_id}` : undefined"
              class="setlist-row group grid grid-cols-[max-content_68px_minmax(0,1fr)_auto] items-center gap-4 px-2 py-3 no-underline max-sm:grid-cols-[max-content_60px_minmax(0,1fr)_auto] max-sm:gap-3 max-sm:px-1"
              :class="{
                'is-linked cursor-pointer': Boolean(item.song_id),
                'is-synced': item.song_id !== null && activeSongId === item.song_id,
              }"
              @pointerenter="item.song_id ? (activeSongId = item.song_id) : undefined"
              @pointerleave="
                item.song_id && activeSongId === item.song_id ? (activeSongId = null) : undefined
              "
            >
              <!-- Track Order -->
              <span
                class="min-w-[2ch] text-center font-mono text-label leading-none tabular-nums"
                :class="item.song_id ? 'text-accent' : 'text-ink-muted'"
              >
                {{ String(item.sort_order).padStart(2, '0') }}
              </span>

              <!-- Thumbnail (fills column width cleanly at 16:9, zero overflow into title gap) -->
              <div class="w-full">
                <div
                  v-if="item.song?.youtube_video_id"
                  class="cover-frame w-full aspect-video overflow-hidden"
                >
                  <img
                    :src="getThumbUrl(item.song.youtube_video_id)"
                    :data-yt-thumb="item.song.youtube_video_id || undefined"
                    :alt="item.display_title"
                    loading="lazy"
                    class="w-full h-full object-cover block group-hover:opacity-90"
                    @load="handleThumbLoad($event, item.song.youtube_video_id)"
                    @error="advanceThumbFallback(item.song.youtube_video_id, $event)"
                  />
                </div>
                <div
                  v-else
                  class="w-full aspect-video flex items-center justify-center border rounded-media text-xs font-mono border-rule text-ink-muted bg-band-a"
                >
                  —
                </div>
              </div>

              <!-- Title & Note -->
              <div class="min-w-0">
                <p
                  lang="ja"
                  class="text-sm sm:text-base truncate"
                  :class="
                    item.song_id
                      ? 'text-ink group-hover:underline underline-offset-4'
                      : 'text-ink-secondary'
                  "
                >
                  {{ item.display_title }}
                </p>

                <p
                  v-if="item.note || (item.song && item.song.title !== item.display_title)"
                  class="text-xs mt-0.5 truncate text-ink-muted"
                >
                  <span v-if="item.note">{{ item.note }}</span>
                  <span
                    v-if="item.note && item.song && item.song.title !== item.display_title"
                    class="mx-1.5 opacity-60"
                    aria-hidden="true"
                    >·</span
                  >
                  <span v-if="item.song && item.song.title !== item.display_title">
                    收錄曲目：<span lang="ja">{{ item.song.title }}</span>
                  </span>
                </p>
              </div>

              <!-- Action / Archival Status (mobile: quiet arrow only; desktop: quiet label) -->
              <div class="flex-shrink-0 text-right">
                <span
                  v-if="item.song_id"
                  class="setlist-play-cue inline-flex items-center gap-1 py-1 text-xs font-medium"
                  aria-hidden="true"
                >
                  <span class="hidden sm:inline">播放</span>
                  <span>↗</span>
                </span>
                <span v-else class="hidden sm:inline text-xs text-ink-muted"> 純曲目紀錄 </span>
              </div>
            </component>
          </div>
        </div>
      </section>
    </article>
  </UiPage>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { ConcertItemRecord } from '~/composables/useDatabase'

const META_ROW = 'grid grid-cols-[40px_minmax(0,1fr)] items-baseline gap-3 text-sm leading-normal'
const META_TERM = 'whitespace-nowrap text-xs text-ink-muted'
const META_VALUE = 'm-0 min-w-0 break-words text-ink'

definePageMeta({
  validate: route => isPositiveIntParam(route.params.id),
})

const NuxtLinkComponent = resolveComponent('NuxtLink')
const route = useRoute()
const { getConcertById } = useDatabase()

const concertId = computed(() => Number(route.params.id))

const {
  data: concert,
  pending,
  error,
} = await useAsyncData(`concert-${concertId.value}`, () => getConcertById(concertId.value), {
  watch: [concertId],
})

if (error.value || !concert.value) {
  throw createPageError(error.value, 'concert')
}

// 用戶端切換到不存在的演出時，同樣改顯示錯誤頁
watch(error, err => {
  if (err) showError(createPageError(err, 'concert'))
})

// UiPage renders the <main>; its $el is the root the thumbnail repair scans
const pageRootRef = ref<ComponentPublicInstance | null>(null)
const pageRootEl = () => pageRootRef.value?.$el as HTMLElement | undefined
const activeSongId = ref<number | null>(null)
const coverLoadFailed = ref(false)

const mirrorStageRef = ref<HTMLElement | null>(null)
// Touch browsers resize the viewport when the URL bar folds while scrolling, and some (Chrome on iOS)
// change svh too. Keep the first height so the poster does not jump; rotation changes the width.
const { width: windowWidth } = useWindowSize()
const lockedViewportStyle = ref<Record<string, string>>()
const lockViewportHeight = () => {
  lockedViewportStyle.value = window.matchMedia('(pointer: coarse)').matches
    ? { '--locked-vh': `${window.innerHeight}px` }
    : undefined
}
onMounted(lockViewportHeight)
watch(windowWidth, lockViewportHeight, { flush: 'post' })

const { width: mirrorStageWidth, height: mirrorStageHeight } = useElementSize(mirrorStageRef)

const { getThumbUrl, advanceThumbFallback, handleThumbLoad, repairBrokenThumbnails } =
  useYouTubeThumbnail()

watch([concertId, () => concert.value?.cover_image_url], () => {
  coverLoadFailed.value = false
})

const validCoverUrl = computed(
  () => (!coverLoadFailed.value && concert.value?.cover_image_url?.trim()) || null
)

const items = computed<ConcertItemRecord[]>(() =>
  [...(concert.value?.items ?? [])].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
)

const linkedCount = computed(() => items.value.filter(it => it.song_id !== null).length)

const linkedCoverItems = computed(() => {
  const seen = new Set<number>()
  const result: ConcertItemRecord[] = []
  for (const item of items.value) {
    if (item.song_id && item.song?.youtube_video_id && !seen.has(item.song_id)) {
      seen.add(item.song_id)
      result.push(item)
    }
  }
  return result
})

const groupedSections = computed(() => {
  const groups: Array<{ section: string; items: ConcertItemRecord[] }> = []
  const bySection = new Map<string, ConcertItemRecord[]>()

  for (const item of items.value) {
    const key = item.section?.trim() || 'Main'
    let list = bySection.get(key)
    if (!list) {
      list = []
      bySection.set(key, list)
      groups.push({ section: key, items: list })
    }
    list.push(item)
  }

  return groups
})

const SLIT_TONES = [
  {
    flex: 1.35,
    dy: -6,
    br: 0.78,
    ct: 1.15,
    sheen: 'linear-gradient(180deg, rgba(10,14,22,0.28) 0%, transparent 55%)',
  },
  {
    flex: 0.85,
    dy: 8,
    br: 1.14,
    ct: 0.94,
    sheen: 'linear-gradient(90deg, rgba(255,255,255,0.20) 0%, transparent 75%)',
  },
  {
    flex: 1.55,
    dy: -4,
    br: 0.86,
    ct: 1.12,
    sheen: 'linear-gradient(180deg, transparent 45%, rgba(10,14,22,0.34) 100%)',
  },
  {
    flex: 0.95,
    dy: 7,
    br: 1.12,
    ct: 0.95,
    sheen: 'linear-gradient(90deg, rgba(10,14,22,0.22) 0%, transparent 65%)',
  },
  {
    flex: 1.25,
    dy: -7,
    br: 0.82,
    ct: 1.14,
    sheen: 'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, transparent 50%)',
  },
  {
    flex: 0.9,
    dy: 5,
    br: 1.08,
    ct: 0.96,
    sheen: 'linear-gradient(180deg, transparent 50%, rgba(10,14,22,0.28) 100%)',
  },
  {
    flex: 1.15,
    dy: -5,
    br: 0.88,
    ct: 1.1,
    sheen: 'linear-gradient(90deg, rgba(255,255,255,0.16) 0%, transparent 70%)',
  },
] as const

const slitWeights = computed(() =>
  linkedCoverItems.value.map((_, idx) => SLIT_TONES[idx % SLIT_TONES.length]!.flex)
)

const totalSlitWeight = computed(() => slitWeights.value.reduce((sum, w) => sum + w, 0) || 1)

const computeAspectGrow = (idx: number, coverAspect?: string) => {
  const count = linkedCoverItems.value.length
  const restFlex = slitWeights.value[idx] ?? 1
  if (count <= 1) return restFlex

  const stageW = mirrorStageWidth.value || 924
  const stageH = mirrorStageHeight.value || 216
  const ratio = coverAspect === '1:1' ? 1 : 16 / 9
  const idealWidth = stageH * ratio

  const minSiblingWidth = stageW < 720 ? 5 : 10
  const maxAvailableWidth = Math.max(
    stageH * 0.7,
    Math.min(stageW * 0.72, stageW - (count - 1) * minSiblingWidth)
  )
  const targetWidth = Math.min(idealWidth, maxAvailableWidth)
  const targetShare = Math.min(0.82, Math.max(0.12, targetWidth / stageW))
  const otherWeight = Math.max(0.1, totalSlitWeight.value - restFlex)
  const exactGrow = otherWeight * (targetShare / (1 - targetShare))

  return Number(Math.max(restFlex * 1.15, exactGrow).toFixed(3))
}

const getSlitStyle = (idx: number, entry: ConcertItemRecord) => {
  const tone = SLIT_TONES[idx % SLIT_TONES.length]!
  return {
    flex: `${tone.flex} 1 0%`,
    '--dy': `${tone.dy}px`,
    '--br': String(tone.br),
    '--ct': String(tone.ct),
    '--sheen': tone.sheen,
    '--slit-grow-b': String(computeAspectGrow(idx, entry.song?.cover_aspect)),
  }
}

const slitRanges = computed(() => {
  const total = totalSlitWeight.value
  let acc = 0
  return slitWeights.value.map(w => {
    const start = acc / total
    acc += w
    const end = acc / total
    return { start, end }
  })
})

const isCompactStage = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches

let touchStartX = 0
let touchStartY = 0
let isTouchPointerActive = false
let didTouchScrub = false
let lastScrubTimestamp = 0
let wasActiveIdAtDown: number | null = null
let lastPointerWasTouch = false

const pickSlitByClientX = (clientX: number) => {
  const el = mirrorStageRef.value
  const list = linkedCoverItems.value
  if (!el || list.length === 0) return null
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0) return null
  const ratio = Math.min(0.9999, Math.max(0, (clientX - rect.left) / rect.width))
  const idx = slitRanges.value.findIndex(r => ratio >= r.start && ratio <= r.end)
  return list[idx >= 0 ? idx : list.length - 1] ?? null
}

const handleStagePointerDown = (event: PointerEvent) => {
  lastPointerWasTouch = event.pointerType === 'touch'
  wasActiveIdAtDown = activeSongId.value
  didTouchScrub = false

  if (event.pointerType === 'touch') {
    isTouchPointerActive = true
    touchStartX = event.clientX
    touchStartY = event.clientY
  }
}

const handleStagePointerMove = (event: PointerEvent) => {
  if (event.pointerType === 'touch') {
    if (!isTouchPointerActive) return
    const dx = Math.abs(event.clientX - touchStartX)
    const dy = Math.abs(event.clientY - touchStartY)
    if (!didTouchScrub) {
      if (dx < 6 || dy > dx) return
      didTouchScrub = true
    }
    const target = pickSlitByClientX(event.clientX)
    if (target && activeSongId.value !== target.song_id) {
      activeSongId.value = target.song_id
    }
    return
  }

  // Desktop mouse scrub using fixed resting slit slots
  const target = pickSlitByClientX(event.clientX)
  if (target && activeSongId.value !== target.song_id) {
    activeSongId.value = target.song_id
  }
}

const handleStagePointerUp = (event: PointerEvent) => {
  if (event.pointerType === 'touch') {
    if (didTouchScrub) {
      lastScrubTimestamp = Date.now()
    }
    isTouchPointerActive = false
    didTouchScrub = false
  }
}

const handleStagePointerLeave = (event: PointerEvent) => {
  if (event.pointerType === 'touch' || isCompactStage()) return
  activeSongId.value = null
}

const handleSlitFocus = (event: FocusEvent, entry: ConcertItemRecord) => {
  const el = event.currentTarget as HTMLElement | null
  if (el?.matches(':focus-visible')) {
    activeSongId.value = entry.song_id
  }
}

const handleSlitBlur = () => {
  if (!isCompactStage() && !lastPointerWasTouch) {
    activeSongId.value = null
  }
}

const handleSlitClick = (
  event: MouseEvent,
  entry: ConcertItemRecord,
  navigate: (e?: MouseEvent) => Promise<void | unknown>
) => {
  if (Date.now() - lastScrubTimestamp < 350) {
    event.preventDefault()
    return
  }

  // Two-tap interaction on mobile / touch: 1st tap expands cover & title, 2nd tap opens player
  if (isCompactStage() || lastPointerWasTouch) {
    if (wasActiveIdAtDown !== entry.song_id) {
      event.preventDefault()
      activeSongId.value = entry.song_id
      return
    }
    navigate(event)
    return
  }

  // Desktop WYSIWYG safeguard when clicking mid-animation
  if (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    activeSongId.value !== null &&
    activeSongId.value !== entry.song_id
  ) {
    event.preventDefault()
    navigateTo(`/player/${activeSongId.value}`)
    return
  }

  navigate(event)
}

const handleDocumentPointerDown = (event: PointerEvent) => {
  if (activeSongId.value === null) return
  const target = event.target as HTMLElement | null
  if (!target) return
  if (mirrorStageRef.value?.contains(target)) return
  if (target.closest('.setlist-row')) return
  activeSongId.value = null
}

onMounted(() => {
  repairBrokenThumbnails(pageRootEl())
  document.addEventListener('pointerdown', handleDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
})

watch(concert, () => {
  nextTick(() => repairBrokenThumbnails(pageRootEl()))
})

usePageSeo({
  title: () =>
    concert.value ? `${concert.value.title} · 現場歌單 - ${SITE_NAME}` : `現場歌單 - ${SITE_NAME}`,
  description: () => {
    const c = concert.value
    if (!c) return null
    const when = [c.concert_date, c.venue].filter(Boolean).join('・')
    const titles = (c.items ?? []).map(item => item.display_title).filter(Boolean)
    const preview = titles.slice(0, 6).join('、')
    const artistPrefix = c.artist && !c.title.includes(c.artist) ? `${c.artist} ` : ''
    return [
      `${artistPrefix}${c.title}${when ? `（${when}）` : ''}的現場歌單`,
      titles.length
        ? `，共 ${titles.length} 首。演出曲目：${preview}${titles.length > 6 ? '…' : ''}`
        : '。',
    ].join('')
  },
  image: () => {
    const c = concert.value
    if (!c) return null
    if (c.cover_image_url) return c.cover_image_url
    const videoId = c.items?.find(item => item.song?.youtube_video_id)?.song?.youtube_video_id
    return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null
  },
})
</script>

<style scoped>
/* Inset hairline over the poster, matching .mirror-stage */
.poster-frame::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
  pointer-events: none;
  z-index: 2;
}

.mirror-stage::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
  pointer-events: none;
  z-index: 5;
}

/* Below sm (Tailwind max-sm): dense walls drop the per-slit number chips */
@media (max-width: 639px) {
  .mirror-stage.is-dense-slits .stage-slit::before {
    opacity: 0;
  }
}

.stage-slit {
  transition:
    flex-grow 0.62s var(--ease-out),
    filter 0.52s var(--ease-out),
    opacity 0.52s var(--ease-out);
}

.stage-slit img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  transition:
    transform 0.62s var(--ease-out),
    filter 0.52s var(--ease-out);
  filter: brightness(var(--br, 1)) contrast(var(--ct, 1)) saturate(0.92);
  transform: scale(1.06) translateY(var(--dy, 0px));
}

.stage-slit::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--sheen, transparent);
  transition: opacity 0.56s var(--ease-out);
}

/* Number chip over the photo (always on a dark image) */
.stage-slit::before {
  content: attr(data-num);
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - 6px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  z-index: 3;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.2;
  color: #fff;
  background: rgba(14, 15, 18, 0.66);
  padding: 2px 5px;
  border-radius: var(--radius-control);
  opacity: 0.85;
  transition:
    opacity 0.2s var(--ease-out),
    background-color 0.2s var(--ease-out),
    color 0.2s var(--ease-out);
}

.mirror-stage.has-active .stage-slit:not(.is-highlighted) {
  opacity: 0.44;
}

.mirror-stage .stage-slit.is-highlighted {
  flex-grow: var(--slit-grow-b, 6) !important;
  opacity: 1;
  z-index: 2;
}

.mirror-stage .stage-slit.is-highlighted img {
  filter: brightness(1.02) contrast(1.02) saturate(1);
  transform: scale(1) translateY(0);
}

.mirror-stage .stage-slit.is-highlighted::after {
  opacity: 0;
}

.mirror-stage .stage-slit.is-highlighted::before {
  opacity: 0;
}

/* B1: Ultra-light single-line bottom scrim with soft off-white text (over-photo colors) */
.slit-scrim-caption {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  z-index: 4;
  padding: 18px 12px 9px;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(10, 12, 16, 0.34) 55%,
    rgba(10, 12, 16, 0.72) 100%
  );
  display: flex;
  align-items: baseline;
  gap: 8px;
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition:
    opacity 0.34s var(--ease-out),
    transform 0.42s var(--ease-out);
}

.mirror-stage .stage-slit.is-highlighted .slit-scrim-caption {
  opacity: 1;
  transform: translateY(0);
}

.slit-scrim-num {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.2;
  color: rgba(240, 241, 244, 0.68);
}

.slit-scrim-title {
  min-width: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  color: rgba(240, 241, 244, 0.92);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
}

.slit-scrim-arrow {
  margin-left: auto;
  flex-shrink: 0;
  font-size: 11px;
  line-height: 1.2;
  color: rgba(240, 241, 244, 0.68);
}

.setlist-row {
  transition: background-color 0.16s var(--ease-out);
}

.setlist-row.is-synced {
  background-color: var(--hover-surface);
}

.setlist-play-cue {
  color: var(--ink-muted);
  transition: color 0.16s var(--ease-out);
}

.setlist-row.is-synced .setlist-play-cue {
  color: var(--accent);
}

@media (hover: hover) and (pointer: fine) {
  .setlist-row.is-linked:hover {
    background-color: var(--hover-surface);
  }

  .setlist-row.is-linked:hover .setlist-play-cue {
    color: var(--accent);
  }
}
</style>
