<template>
  <main
    ref="pageRootRef"
    class="concert-stage-page min-h-screen"
    style="background: var(--bg-clean); color: var(--ink-primary)"
  >
    <div class="max-w-[1320px] mx-auto px-4 sm:px-7 pt-7 pb-20">
      <!-- Top Breadcrumb & Actions -->
      <div
        class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b"
        style="border-color: var(--rule)"
      >
        <NuxtLink
          to="/concerts"
          class="inline-flex items-center gap-2 text-xs no-underline hover:underline underline-offset-4"
          style="color: var(--ink-secondary)"
        >
          <span aria-hidden="true">←</span>
          <span>返回現場歌單典藏</span>
        </NuxtLink>

        <NuxtLink
          v-if="concert"
          :to="`/upload/concerts/new?id=${concert.id}`"
          class="btn-editorial no-underline"
        >
          <span>編輯歌單</span>
          <span style="color: var(--accent)" aria-hidden="true">↗</span>
        </NuxtLink>
      </div>

      <!-- Loading -->
      <div
        v-if="pending"
        class="py-24 text-center text-sm font-mono"
        style="color: var(--ink-muted)"
      >
        載入演出場刊中…
      </div>

      <!-- Error / Not Found -->
      <div
        v-else-if="error || !concert"
        class="my-12 py-16 px-6 border rounded-[var(--radius-card)] text-center space-y-4"
        style="background: var(--band-a); border-color: var(--rule)"
      >
        <h1 class="font-editorial text-2xl font-bold" style="color: var(--ink-primary)">
          找不到這場演出紀錄
        </h1>
        <p class="text-sm" style="color: var(--ink-secondary)">
          {{ error?.message || '該現場歌單可能已被刪除或編號無效。' }}
        </p>
        <div class="pt-2">
          <NuxtLink
            to="/concerts"
            class="inline-block px-4 py-2 text-xs font-semibold border rounded-[var(--radius-control)]"
            style="border-color: var(--rule-strong); color: var(--ink-primary)"
          >
            返回演出列表
          </NuxtLink>
        </div>
      </div>

      <!-- Concert Content -->
      <article v-else class="concert-layout pt-7">
        <!-- Concert Program Header (Desktop Left Sticky Sidebar / Tablet Horizontal / Mobile Centered Stage) -->
        <header class="concert-header-area">
          <div v-if="validCoverUrl" class="poster-frame concert-poster">
            <img
              :src="validCoverUrl"
              :alt="concert.title"
              @error="coverLoadFailed = true"
            />
          </div>

          <div class="concert-identity space-y-4 min-w-0">
            <div class="concert-title-group space-y-2.5">
              <h1
                lang="ja"
                class="concert-title font-editorial text-2xl font-bold leading-[1.32]"
                style="color: var(--ink-primary)"
              >
                {{ concert.title }}
              </h1>

              <!-- Mobile-only compact centered inline metadata -->
              <div class="concert-mobile-meta">
                <p class="concert-mobile-meta-primary">
                  <span v-if="concert.artist" class="font-medium" style="color: var(--ink-primary)">
                    {{ concert.artist }}
                  </span>
                  <span v-if="concert.artist && concert.concert_date" class="meta-dot" aria-hidden="true">·</span>
                  <span v-if="concert.concert_date" class="font-mono tabular-nums">
                    {{ concert.concert_date }}
                  </span>
                  <span v-if="concert.artist || concert.concert_date" class="meta-dot" aria-hidden="true">·</span>
                  <span class="font-mono tabular-nums">
                    {{ items.length }} 首<template v-if="linkedCount > 0 && linkedCount < items.length">（{{ linkedCount }} 首可播）</template>
                  </span>
                </p>
                <p v-if="concert.venue" class="concert-mobile-meta-venue">
                  {{ concert.venue }}
                </p>
              </div>

              <p
                v-if="concert.note"
                class="concert-note text-[13px] leading-relaxed"
              >
                {{ concert.note }}
              </p>
            </div>

            <dl class="concert-meta-list">
              <div v-if="concert.artist" class="concert-meta-row">
                <dt>演出</dt>
                <dd>{{ concert.artist }}</dd>
              </div>
              <div v-if="concert.concert_date" class="concert-meta-row">
                <dt>日期</dt>
                <dd class="font-mono tabular-nums">{{ concert.concert_date }}</dd>
              </div>
              <div v-if="concert.venue" class="concert-meta-row">
                <dt>場館</dt>
                <dd>{{ concert.venue }}</dd>
              </div>
              <div class="concert-meta-row">
                <dt>曲目</dt>
                <dd class="font-mono tabular-nums">
                  <span>{{ items.length }} 首</span>
                  <span
                    v-if="linkedCount > 0 && linkedCount < items.length"
                    class="font-normal"
                    style="color: var(--ink-muted)"
                  >
                    （{{ linkedCount }} 首可播）
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </header>

        <!-- Visual Stage: Blue Period Mirror Memory Wall -->
        <section class="concert-stage-area" aria-label="演出曲目鏡面記憶牆">
            <div class="stage-row">
              <!-- Method 02: Blue Period Mirror Memory Wall -->
              <div
                v-if="linkedCoverItems.length > 0"
                ref="mirrorStageRef"
                class="mirror-stage"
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
                    class="stage-slit"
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
                      <span class="slit-scrim-num">#{{ String(entry.sort_order).padStart(2, '0') }}</span>
                      <span lang="ja" class="slit-scrim-title">{{ entry.display_title }}</span>
                      <span class="slit-scrim-arrow">↗</span>
                    </div>
                  </a>
                </NuxtLink>
              </div>

              <!-- Graceful Fallback when no songs with covers are linked yet -->
              <div
                v-else
                class="mirror-fallback relative overflow-hidden border rounded-[var(--radius-card)] px-6 py-10 sm:py-12 flex-1 flex items-center"
                style="border-color: var(--rule); background: var(--band-b)"
              >
                <div class="mirror-fallback-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div class="relative z-10 w-full flex flex-wrap items-center justify-between gap-4">
                  <div class="space-y-1.5">
                    <p class="text-sm" style="color: var(--ink-secondary)">
                      本場尚未串連具 YouTube 封面的曲庫作品，目前以純曲序典藏模式呈現。
                    </p>
                  </div>
                  <NuxtLink
                    :to="`/upload/concerts/new?id=${concert.id}`"
                    class="btn-editorial no-underline"
                  >
                    串連曲庫作品 →
                  </NuxtLink>
                </div>
              </div>
            </div>
          </section>

        <!-- Sectioned Setlist List -->
        <section class="concert-setlist-area space-y-10" aria-label="演出曲目表">
          <div
            v-if="groupedSections.length === 0"
            class="py-12 text-center border rounded-[var(--radius-card)] text-sm"
            style="border-color: var(--rule); color: var(--ink-muted)"
          >
            這場演出尚未新增任何曲目。
          </div>

          <div v-for="group in groupedSections" :key="group.section" class="space-y-3">
            <div
              class="flex items-baseline justify-between gap-2 pb-2 border-b"
              style="border-color: var(--rule-strong)"
            >
              <h2 class="text-xs font-mono font-medium" style="color: var(--accent)">
                {{ group.section }}
              </h2>
              <span class="text-xs font-mono" style="color: var(--ink-muted)">
                {{ group.items.length }} 首
              </span>
            </div>

            <div class="divide-y" style="border-color: var(--rule)">
              <component
                :is="item.song_id ? NuxtLinkComponent : 'div'"
                v-for="item in group.items"
                :key="item.id"
                :to="item.song_id ? `/player/${item.song_id}` : undefined"
                class="setlist-row group no-underline"
                :class="{
                  'is-linked': Boolean(item.song_id),
                  'is-synced': item.song_id !== null && activeSongId === item.song_id,
                }"
                style="border-color: var(--rule)"
                @pointerenter="item.song_id ? (activeSongId = item.song_id) : undefined"
                @pointerleave="
                  item.song_id && activeSongId === item.song_id ? (activeSongId = null) : undefined
                "
              >
                <!-- Track Order -->
                <span
                  class="setlist-order font-mono text-[11px] tabular-nums"
                  :style="{ color: item.song_id ? 'var(--accent)' : 'var(--ink-muted)' }"
                >
                  {{ String(item.sort_order).padStart(2, '0') }}
                </span>

                <!-- Thumbnail (fills column width cleanly at 16:9, zero overflow into title gap) -->
                <div class="w-full">
                  <div
                    v-if="item.song?.youtube_video_id"
                    class="art-frame w-full aspect-video overflow-hidden"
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
                    class="w-full aspect-video flex items-center justify-center border rounded-[var(--radius-media)] text-xs font-mono"
                    style="
                      border-color: var(--rule);
                      color: var(--ink-muted);
                      background: var(--band-a);
                    "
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
                        ? 'font-medium group-hover:underline underline-offset-4'
                        : ''
                    "
                    :style="{ color: item.song_id ? 'var(--ink-primary)' : 'var(--ink-secondary)' }"
                  >
                    {{ item.display_title }}
                  </p>

                  <p
                    v-if="item.note || (item.song && item.song.title !== item.display_title)"
                    class="text-xs mt-0.5 truncate"
                    style="color: var(--ink-muted)"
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
                  <span v-if="item.song_id" class="setlist-play-cue" aria-hidden="true">
                    <span class="hidden sm:inline">播放</span>
                    <span>↗</span>
                  </span>
                  <span
                    v-else
                    class="hidden sm:inline text-xs"
                    style="color: var(--ink-muted)"
                  >
                    純曲目紀錄
                  </span>
                </div>
              </component>
            </div>
          </div>
        </section>
      </article>
    </div>
  </main>
</template>

<script setup lang="ts">
import type { ConcertItemRecord } from '~/composables/useDatabase'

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

const pageRootRef = ref<HTMLElement | null>(null)
const activeSongId = ref<number | null>(null)
const coverLoadFailed = ref(false)

const mirrorStageRef = ref<HTMLElement | null>(null)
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
    const key = item.section?.trim() || 'MAIN'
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

const totalSlitWeight = computed(
  () => slitWeights.value.reduce((sum, w) => sum + w, 0) || 1
)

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
  typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches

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
  repairBrokenThumbnails(pageRootRef.value)
  document.addEventListener('pointerdown', handleDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
})

watch(concert, () => {
  nextTick(() => repairBrokenThumbnails(pageRootRef.value))
})

useHead({
  title: computed(() =>
    concert.value ? `${concert.value.title} · 現場歌單 - 音帖` : '現場歌單 - 音帖'
  ),
})
</script>

<style scoped>
.concert-stage-page {
  overflow-x: clip;
}

/* Concert Program Layout: Desktop Left Sticky Sidebar + Right Mirror Wall & Setlist */
.concert-layout {
  display: flex;
  flex-direction: column;
}

.concert-header-area {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.concert-stage-area {
  min-width: 0;
}

.concert-setlist-area {
  min-width: 0;
  padding-top: 24px;
}

/* Poster Frame (inset hairline matching .mirror-stage) */
.poster-frame {
  position: relative;
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--band-b);
  flex-shrink: 0;
}

.poster-frame::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
  pointer-events: none;
  z-index: 2;
}

.poster-frame img {
  display: block;
}

/* Editorial Metadata Definition List */
.concert-meta-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 16px;
  border-top: 1px solid var(--rule);
  margin: 0;
}

.concert-meta-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 12px;
  align-items: baseline;
  font-size: 13px;
  line-height: 1.5;
}

.concert-meta-row dt {
  font-size: 12px;
  color: var(--ink-muted);
  white-space: nowrap;
}

.concert-meta-row dd {
  margin: 0;
  min-width: 0;
  color: var(--ink-primary);
  font-weight: 500;
  overflow-wrap: break-word;
}

/* Stage Row */
.stage-row {
  display: flex;
  align-items: stretch;
  gap: 16px;
}

.stage-row .mirror-stage {
  flex: 1;
  min-width: 0;
}

.stage-row .mirror-fallback {
  width: 100%;
}

/* Desktop (>= 1024px): Left 300px Sticky Sidebar + Right Stage & Setlist */
@media (min-width: 1024px) {
  .concert-layout {
    display: grid;
    grid-template-columns: 300px minmax(0, 1fr);
    column-gap: 40px;
    align-items: start;
  }

  .concert-header-area {
    grid-column: 1;
    grid-row: 1 / span 2;
    position: sticky;
    top: 80px;
    padding-bottom: 0;
  }

  .concert-poster {
    width: 100%;
  }

  .concert-poster img {
    width: 100%;
    height: auto;
    max-height: 452px;
    object-fit: cover;
  }

  .concert-stage-area {
    grid-column: 2;
    grid-row: 1;
  }

  .concert-setlist-area {
    grid-column: 2;
    grid-row: 2;
    padding-top: 32px;
  }
}

/* Tablet (640px – 1023px): Balanced Horizontal Masthead above Full-width Stage */
@media (min-width: 640px) and (max-width: 1023px) {
  .concert-header-area {
    flex-direction: row;
    align-items: flex-start;
    gap: 24px;
    padding-bottom: 24px;
  }

  .concert-poster {
    height: 180px;
    width: fit-content;
    max-width: min(320px, 42%);
    min-width: 80px;
  }

  .concert-poster img {
    height: 100%;
    width: auto;
    max-width: 100%;
    object-fit: cover;
  }

  .concert-identity {
    flex: 1;
  }
}

/* Mobile-only inline metadata (hidden on tablet/desktop) */
.concert-note {
  color: var(--ink-secondary);
}

.concert-mobile-meta {
  display: none;
}

.concert-mobile-meta-primary {
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-secondary);
}

.concert-mobile-meta-primary .meta-dot {
  margin-inline: 6px;
  color: var(--ink-muted);
}

.concert-mobile-meta-venue {
  margin-top: 2px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--ink-secondary);
}

/* Mobile (< 640px): Centered Poster + Centered Compact Stage Header (echoing player/[id].vue) */
@media (max-width: 639px) {
  .concert-header-area {
    gap: 20px;
    padding-bottom: 20px;
  }

  .concert-poster {
    margin-inline: auto;
    width: fit-content;
    max-width: 100%;
  }

  .concert-poster img {
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 288px;
    object-fit: contain;
  }

  .concert-identity {
    max-width: 340px;
    width: 100%;
    margin-inline: auto;
    text-align: center;
  }

  .concert-title {
    text-wrap: balance;
  }

  .concert-mobile-meta {
    display: block;
    padding-top: 2px;
  }

  .concert-note {
    font-size: 12px;
    color: var(--ink-muted);
  }

  .concert-meta-list {
    display: none;
  }
}

.mirror-stage {
  position: relative;
  width: 100%;
  height: 216px;
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--band-b);
  display: flex;
  gap: 0;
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

@media (max-width: 720px) {
  .mirror-stage {
    height: 164px;
    touch-action: pan-y;
  }

  .mirror-stage.is-dense-slits .stage-slit::before {
    opacity: 0;
  }
}

.stage-slit {
  position: relative;
  height: 100%;
  overflow: hidden;
  display: block;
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

/* B1: Ultra-light single-line bottom scrim with soft off-white text */
.slit-scrim-caption {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  z-index: 4;
  padding: 18px 12px 9px;
  background: linear-gradient(180deg, transparent 0%, rgba(10, 12, 16, 0.34) 55%, rgba(10, 12, 16, 0.72) 100%);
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

.mirror-fallback-bars {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 18% 12% 24% 1fr;
  pointer-events: none;
  opacity: 0.55;
}

.mirror-fallback-bars span:nth-child(1) {
  background: var(--band-c);
}

.mirror-fallback-bars span:nth-child(2) {
  background: transparent;
}

.mirror-fallback-bars span:nth-child(3) {
  background: var(--band-a);
}

.mirror-fallback-bars span:nth-child(4) {
  background: transparent;
}

.setlist-row {
  display: grid;
  grid-template-columns: max-content 68px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 12px 8px;
  transition: background-color 0.16s var(--ease-out);
}

.setlist-order {
  min-width: 2ch;
  text-align: center;
  line-height: 1;
}

.setlist-row.is-linked {
  cursor: pointer;
}

.setlist-row.is-linked:hover,
.setlist-row.is-synced {
  background-color: var(--hover-surface);
}

.setlist-play-cue {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-muted);
  transition: color 0.16s var(--ease-out);
}

.setlist-row.is-linked:hover .setlist-play-cue,
.setlist-row.is-synced .setlist-play-cue {
  color: var(--accent);
}

@media (max-width: 639px) {
  .setlist-row {
    grid-template-columns: max-content 60px minmax(0, 1fr) auto;
    gap: 12px;
    padding: 12px 4px;
  }
}
</style>
