<template>
  <main class="max-w-[1320px] mx-auto px-4 sm:px-7 pb-16 sm:pb-24">
    <!-- Editorial Masthead: Site Tagline (H1) & Personal Byline -->
    <header
      v-if="!isSearching"
      class="pt-5 sm:pt-7 pb-4 border-b flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-4"
      style="border-color: var(--rule)"
    >
      <h1
        class="font-editorial text-lg sm:text-xl font-bold tracking-tight leading-snug"
        style="color: var(--ink-primary)"
      >
        {{ SITE_TAGLINE }}
      </h1>
      <p
        class="text-xs font-mono flex items-center gap-2 flex-wrap"
        style="color: var(--ink-muted)"
      >
        <span>by {{ SITE_AUTHOR }}</span>
        <span aria-hidden="true">·</span>
        <span class="tabular-nums">{{ concerts.length }} 場現場</span>
        <span aria-hidden="true">·</span>
        <span class="tabular-nums">{{ songs.length }} 首歌</span>
      </p>
    </header>

    <!-- Hero Section: Blue Period Multi-Angle Mirror Collage -->
    <section
      v-if="!isSearching"
      class="grid grid-cols-1 lg:grid-cols-[1.18fr_1fr] gap-8 lg:gap-12 items-center pt-7 sm:pt-10 pb-8 sm:pb-12 border-b"
      style="border-color: var(--rule)"
      aria-label="焦點曲目"
    >
      <!-- Left: Mirror Artwork Frame (Fixed 16:9 Stage) -->
      <div>
        <div
          v-if="heroSong && heroCoverSrc"
          ref="heroFrameRef"
          class="hero-stage"
          @touchstart.passive="handleHeroTouchStart"
          @touchmove.passive="handleHeroTouchMove"
          @touchend.passive="handleHeroTouchEnd"
          @touchcancel.passive="resetHeroTouch"
        >
          <div
            class="lenticular-box cursor-pointer"
            :class="[
              heroSong.cover_aspect === '1:1' ? 'hero-mirror-square' : 'hero-mirror-wide',
              { 'is-touch-reveal': isHeroTouchRevealing },
            ]"
            :style="{ '--px': mirrorPointerX }"
            tabindex="0"
            role="link"
            :aria-label="`開啟播放器：${heroSong.title}`"
            @click="handleHeroOpen"
            @contextmenu="handleHeroContextMenu"
            @keydown.enter.prevent="handleHeroOpen"
            @keydown.space.prevent="handleHeroOpen"
            @keydown.left.prevent="prevHeroSong"
            @keydown.right.prevent="nextHeroSong"
            @pointermove="handleHeroPointerMove"
            @pointerleave="handleHeroPointerLeave"
          >
            <template v-for="(strip, idx) in heroMirrorStrips" :key="`${heroSong.id}-${idx}`">
              <div
                class="mirror-window"
                aria-hidden="true"
                :style="{
                  '--l': `${strip.l}%`,
                  '--r': `${strip.r}%`,
                }"
              >
                <img
                  :src="heroCoverSrc"
                  :data-yt-thumb="heroSong.youtube_video_id || undefined"
                  alt=""
                  aria-hidden="true"
                  :style="{
                    '--tx': `${strip.dx}%`,
                    '--ty': `${strip.dy}%`,
                    '--sc': strip.sc,
                    '--br': strip.br,
                    '--ct': strip.ct,
                    '--sat': strip.sat,
                    '--tilt': strip.tilt,
                  }"
                  @load="handleThumbLoad($event, heroSong.youtube_video_id)"
                  @error="advanceThumbFallback(heroSong.youtube_video_id, $event)"
                />
              </div>
              <div
                class="mirror-sheen"
                aria-hidden="true"
                :style="{
                  '--l': `${strip.l}%`,
                  '--w': `${strip.w}%`,
                  '--sheen-v': strip.sheenV,
                  '--sheen-h': strip.sheenH,
                  '--sheen-op': 1,
                }"
              />
            </template>
          </div>
        </div>

        <!-- Tonal Editorial Placeholder when fewer songs / no cover -->
        <div
          v-else
          class="lenticular-box aspect-video flex flex-col items-center justify-center px-6 text-center"
        >
          <div
            class="grid grid-cols-5 gap-1.5 w-full max-w-[240px] mb-4 opacity-70"
            aria-hidden="true"
          >
            <div class="h-16 rounded-[var(--radius-control)]" style="background: var(--band-c)" />
            <div
              class="h-20 -mt-2 rounded-[var(--radius-control)]"
              style="background: var(--accent-soft)"
            />
            <div class="h-16 rounded-[var(--radius-control)]" style="background: var(--accent)" />
            <div
              class="h-20 mt-1 rounded-[var(--radius-control)]"
              style="background: var(--band-c)"
            />
            <div
              class="h-14 mt-2 rounded-[var(--radius-control)]"
              style="background: var(--rule-strong)"
            />
          </div>
          <p class="font-editorial text-lg font-bold" style="color: var(--ink-primary)">
            尚未收錄焦點封面
          </p>
          <p class="text-xs mt-1" style="color: var(--ink-secondary)">
            曲目收錄後，焦點封面與鏡面視覺會顯示在這裡。
          </p>
        </div>

        <!-- Hero Pagination & Prev/Next Controls -->
        <div
          v-if="heroPool.length > 0"
          class="mt-4 flex items-center justify-center gap-1 text-xs font-mono"
          style="color: var(--ink-muted)"
        >
          <button
            v-if="heroPool.length > 1"
            type="button"
            class="hero-nav-btn"
            aria-label="上一首精選曲目"
            title="上一首精選"
            @click="prevHeroSong"
          >
            <ChevronLeft class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
          </button>

          <button
            v-for="(item, idx) in heroPool"
            :key="item.id"
            type="button"
            class="hero-dot-btn"
            :class="{ 'is-active': idx === heroIndex }"
            :aria-label="`切換精選曲目 ${idx + 1}`"
            :aria-pressed="idx === heroIndex"
            @click="heroIndex = idx"
          >
            {{ String(idx + 1).padStart(2, '0') }}
          </button>

          <button
            v-if="heroPool.length > 1"
            type="button"
            class="hero-nav-btn"
            aria-label="下一首精選曲目"
            title="下一首精選"
            @click="nextHeroSong"
          >
            <ChevronRight class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- Right: Featured Track Editorial Focus -->
      <div v-if="heroSong" class="space-y-4">
        <div class="flex items-center gap-2 text-xs">
          <span class="font-mono" style="color: var(--accent)">
            {{ String(heroIndex + 1).padStart(2, '0') }} /
            {{ String(heroPool.length).padStart(2, '0') }}
          </span>
          <span class="h-px w-6" style="background-color: var(--rule-strong)" />
          <span :lang="heroSong.artist ? 'ja' : undefined" style="color: var(--ink-secondary)">
            {{ heroSong.artist || '未知歌手' }}
          </span>
        </div>

        <div>
          <h2
            lang="ja"
            class="font-editorial text-3xl sm:text-4xl font-bold tracking-tight leading-snug line-clamp-2"
            style="color: var(--ink-primary)"
          >
            {{ heroSong.title }}
          </h2>
          <p
            v-if="getFirstTranslation(heroSong)"
            class="text-sm mt-1"
            style="color: var(--ink-secondary)"
          >
            {{ getFirstTranslation(heroSong) }}
          </p>
        </div>

        <dl v-if="heroCredits.length > 0" class="hero-credits">
          <div v-for="item in heroCredits" :key="item.label" class="hero-credit-pair">
            <dt>{{ item.label }}</dt>
            <dd lang="ja">{{ item.value }}</dd>
          </div>
        </dl>

        <div class="pt-1 flex items-center">
          <NuxtLink :to="`/player/${heroSong.id}`" class="btn-editorial-primary no-underline">
            播放與歌詞 ↗
          </NuxtLink>
        </div>
      </div>

      <!-- Empty Fallback Right -->
      <div v-else class="space-y-4">
        <h2
          class="font-editorial text-3xl sm:text-4xl font-bold tracking-tight leading-snug"
          style="color: var(--ink-primary)"
        >
          {{ SITE_NAME }}
        </h2>
        <p class="text-sm sm:text-base leading-relaxed" style="color: var(--ink-secondary)">
          收錄參加過的現場演出紀錄、日語歌詞與讀音標註。
        </p>
        <div class="pt-1 flex items-center">
          <NuxtLink to="/concerts" class="btn-editorial no-underline"> 現場歌單典藏 </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Live Setlists Section (Method 05 Commemorative Tickets) -->
    <section v-if="!isSearching" class="py-8 sm:py-10 space-y-5" aria-label="現場巡演歌單">
      <div
        class="flex flex-wrap items-end justify-between gap-3 border-b pb-3"
        style="border-color: var(--rule)"
      >
        <div class="flex items-baseline gap-3">
          <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
            現場歌單
          </h2>
          <span class="text-xs font-mono" style="color: var(--ink-muted)">
            {{ concerts.length }} 場專場紀錄
          </span>
        </div>
      </div>

      <!-- Up to 5 recent commemorative tickets -->
      <div v-if="recentConcerts.length > 0" class="space-y-6">
        <div class="space-y-4">
          <ConcertTicketCard
            v-for="(concert, idx) in recentConcerts"
            :key="concert.id"
            :concert="concert"
            :serial-index="idx"
            heading-tag="h3"
          />
        </div>

        <div class="pt-1 flex justify-center">
          <NuxtLink to="/concerts" class="load-more-btn no-underline">
            <span>查看全部</span>
            <template v-if="remainingConcertsCount > 0">
              <span class="load-more-sep" aria-hidden="true">·</span>
              <span class="load-more-count font-mono">還有 {{ remainingConcertsCount }} 場</span>
            </template>
          </NuxtLink>
        </div>
      </div>

      <!-- Empty Concerts Callout -->
      <div v-else class="surface-card px-6 py-8 space-y-1">
        <p class="font-editorial text-base font-bold" style="color: var(--ink-primary)">
          尚未收錄現場巡演歌單
        </p>
        <p class="text-xs" style="color: var(--ink-secondary)">
          專場曲序收錄後，這裡會以紀念票券形式展示並串連曲庫中的雙語播放器。
        </p>
      </div>
    </section>

    <!-- Curated Songs Grid -->
    <section
      class="pt-8 sm:pt-10 space-y-5"
      :class="{ 'border-t': !isSearching }"
      :style="!isSearching ? { borderColor: 'var(--rule-strong)' } : undefined"
      aria-label="精選曲庫"
    >
      <div
        class="flex flex-wrap items-end justify-between gap-3 border-b pb-3"
        style="border-color: var(--rule)"
      >
        <div class="flex items-baseline gap-3">
          <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
            精選曲目
          </h2>
          <span class="text-xs font-mono" style="color: var(--ink-muted)">
            {{ filteredSongs.length }} 首
          </span>
        </div>

        <div class="flex items-center gap-3 self-start sm:self-auto">
          <UiSegmentedControl v-model="layoutMode" :options="layoutOptions" label="曲庫版型切換" />

          <NuxtLink
            to="/songs"
            class="text-xs font-mono whitespace-nowrap no-underline hover:underline underline-offset-4"
            style="color: var(--accent)"
          >
            查看全部 →
          </NuxtLink>
        </div>
      </div>

      <!-- Artist Filter Bar -->
      <ArtistFilterBar
        v-model="selectedArtist"
        :artists="artistOptions"
        :total-count="songs.length"
      />

      <!-- Balanced Waterfall Masonry / Index List -->
      <div v-if="displayedSongs.length > 0" class="space-y-6">
        <SongMasonryGrid :songs="displayedSongs" :mode="layoutMode" />

        <div v-if="remainingSongsCount > 0" class="pt-2 flex justify-center">
          <button type="button" class="load-more-btn" @click="loadMoreSongs">
            <span>載入更多</span>
            <span class="load-more-sep" aria-hidden="true">·</span>
            <span class="load-more-count font-mono">還有 {{ remainingSongsCount }} 首</span>
          </button>
        </div>
      </div>

      <!-- Empty Search / Catalog State -->
      <div v-else class="py-12 text-center border-b space-y-3" style="border-color: var(--rule)">
        <p class="text-sm" style="color: var(--ink-secondary)">
          {{ songs.length === 0 ? '曲庫目前尚無歌曲紀錄' : '找不到符合條件的歌曲' }}
        </p>
        <div v-if="songs.length > 0" class="flex items-center justify-center">
          <button
            type="button"
            class="btn-editorial cursor-pointer"
            @click="resetFilters"
          >
            清除篩選條件
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight, LayoutGrid, List } from 'lucide-vue-next'
import type { ConcertRecord, SongListRecord } from '~/composables/useDatabase'

interface MirrorStrip {
  l: number
  w: number
  r: number
  dx: number
  dy: number
  sc: number
  br: number
  ct: number
  sat: number
  tilt: number
  sheenH: string
  sheenV: string
}

const { getSongs, getConcerts } = useDatabase()

const { data: homeData } = await useAsyncData('home-data', () =>
  Promise.all([getSongs(), getConcerts()])
)

const songs = computed<SongListRecord[]>(() => homeData.value?.[0] ?? [])
const concerts = computed<ConcertRecord[]>(() => homeData.value?.[1] ?? [])

const { searchQuery } = useSongSearch()
const layoutOptions = [
  { value: 'masonry', label: '瀑布流', icon: LayoutGrid },
  { value: 'list', label: '清單', icon: List },
] as const
const layoutMode = ref<'masonry' | 'list'>('masonry')
const selectedArtist = ref('ALL')
const heroIndex = ref(0)
const mirrorPointerX = ref('0')
const isSearching = computed(() => searchQuery.value.trim().length > 0)

const heroFrameRef = ref<HTMLElement | null>(null)
const { getThumbUrl, advanceThumbFallback, handleThumbLoad, repairBrokenThumbnails } =
  useYouTubeThumbnail()

const getFirstTranslation = (song: SongListRecord): string => {
  const values = Object.values(song.translated_titles || {})
  return values.find(v => typeof v === 'string' && v.trim().length > 0)?.trim() ?? ''
}

const heroPool = computed<SongListRecord[]>(() => {
  if (songs.value.length === 0) return []
  const withLyrics = songs.value.filter(s => s.has_lyrics)
  const withoutLyrics = songs.value.filter(s => !s.has_lyrics)
  return [...withLyrics, ...withoutLyrics].slice(0, 5)
})

const heroSong = computed<SongListRecord | null>(() => {
  if (heroPool.value.length === 0) return null
  return heroPool.value[heroIndex.value % heroPool.value.length] ?? null
})

const heroCoverSrc = computed<string>(() => {
  const vid = heroSong.value?.youtube_video_id
  return vid ? getThumbUrl(vid) : ''
})

onMounted(() => {
  repairBrokenThumbnails(heroFrameRef.value)
})

const prevHeroSong = () => {
  if (heroPool.value.length <= 1) return
  heroIndex.value = (heroIndex.value - 1 + heroPool.value.length) % heroPool.value.length
}

const nextHeroSong = () => {
  if (heroPool.value.length <= 1) return
  heroIndex.value = (heroIndex.value + 1) % heroPool.value.length
}

const HERO_HOLD_DELAY_MS = 180
const HERO_HOLD_MOVE_TOLERANCE_PX = 10
const isHeroTouchRevealing = ref(false)
let heroHoldTimer: ReturnType<typeof setTimeout> | null = null
let heroTouchStartX = 0
let heroTouchStartY = 0
let heroTouchLastX = 0
let heroTouchLastY = 0
let isTrackingHeroTouch = false
let suppressHeroClickUntil = 0

const clearHeroHoldTimer = () => {
  if (heroHoldTimer) {
    clearTimeout(heroHoldTimer)
    heroHoldTimer = null
  }
}

watch(heroSong, () => {
  mirrorPointerX.value = '0'
  clearHeroHoldTimer()
  isHeroTouchRevealing.value = false
  nextTick(() => repairBrokenThumbnails(heroFrameRef.value))
})

onBeforeUnmount(() => {
  clearHeroHoldTimer()
})

const endHeroTouchReveal = () => {
  clearHeroHoldTimer()
  if (isHeroTouchRevealing.value) {
    isHeroTouchRevealing.value = false
    suppressHeroClickUntil = Date.now() + 400
  }
}

const resetHeroTouch = () => {
  isTrackingHeroTouch = false
  endHeroTouchReveal()
}

const handleHeroTouchStart = (event: TouchEvent) => {
  if (event.touches.length !== 1) {
    resetHeroTouch()
    return
  }
  const touch = event.touches[0]!
  heroTouchStartX = touch.clientX
  heroTouchStartY = touch.clientY
  heroTouchLastX = touch.clientX
  heroTouchLastY = touch.clientY
  isTrackingHeroTouch = true
  clearHeroHoldTimer()
  heroHoldTimer = setTimeout(() => {
    heroHoldTimer = null
    if (isTrackingHeroTouch) {
      isHeroTouchRevealing.value = true
      suppressHeroClickUntil = Date.now() + 400
    }
  }, HERO_HOLD_DELAY_MS)
}

const handleHeroTouchMove = (event: TouchEvent) => {
  if (!isTrackingHeroTouch || event.touches.length !== 1) return
  const touch = event.touches[0]!
  heroTouchLastX = touch.clientX
  heroTouchLastY = touch.clientY
  const dist = Math.hypot(heroTouchLastX - heroTouchStartX, heroTouchLastY - heroTouchStartY)
  if (dist > HERO_HOLD_MOVE_TOLERANCE_PX) {
    clearHeroHoldTimer()
  }
}

const handleHeroTouchEnd = () => {
  if (!isTrackingHeroTouch) return
  isTrackingHeroTouch = false
  const wasRevealing = isHeroTouchRevealing.value
  endHeroTouchReveal()
  if (wasRevealing || heroPool.value.length <= 1) return

  const dx = heroTouchLastX - heroTouchStartX
  const dy = heroTouchLastY - heroTouchStartY
  if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    suppressHeroClickUntil = Date.now() + 350
    const activeEl = document.activeElement as HTMLElement | null
    if (activeEl && heroFrameRef.value?.contains(activeEl)) {
      activeEl.blur()
    }
    if (dx < 0) {
      nextHeroSong()
    } else {
      prevHeroSong()
    }
  }
}

const handleHeroContextMenu = (event: MouseEvent) => {
  if (isTrackingHeroTouch || isHeroTouchRevealing.value) {
    event.preventDefault()
  }
}

const handleHeroOpen = () => {
  if (Date.now() < suppressHeroClickUntil) return
  if (!heroSong.value) return
  navigateTo(`/player/${heroSong.value.id}`)
}

const handleHeroPointerMove = (event: PointerEvent) => {
  if (event.pointerType === 'touch') return
  const target = event.currentTarget as HTMLElement | null
  if (!target) return
  const rect = target.getBoundingClientRect()
  if (!rect.width) return
  const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mirrorPointerX.value = nx.toFixed(3)
}

const handleHeroPointerLeave = () => {
  mirrorPointerX.value = '0'
}

const clampNum = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

const mulberry32 = (seed: number) => {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const tonalRGBA = (val: number) => {
  if (val >= 0) {
    return `rgba(255,255,255,${clampNum(val, 0, 0.45).toFixed(3)})`
  }
  return `rgba(10,14,22,${clampNum(-val, 0, 0.5).toFixed(3)})`
}

const generateOrganicMirrorStrips = (seed: number): MirrorStrip[] => {
  const rand = mulberry32(seed)
  const rr = (min: number, max: number) => min + rand() * (max - min)

  const primaryCount = rand() < 0.5 ? 4 : 5
  const secondaryCount = 2
  const primaryWidths = Array.from({ length: primaryCount }, () => +rr(2.5, 4.3).toFixed(2))
  const secondaryWidths = Array.from({ length: secondaryCount }, () => +rr(2.8, 4.6).toFixed(2))
  const medWidths = [+rr(6.4, 8.8).toFixed(2), +rr(6.2, 8.6).toFixed(2)]

  const used = [...primaryWidths, ...secondaryWidths, ...medWidths].reduce((a, b) => a + b, 0)
  const remaining = 100 - used
  const wideRaw = [rr(1.0, 1.45), rr(1.05, 1.55), rr(0.95, 1.35), rr(0.85, 1.25)]
  const wideRawSum = wideRaw.reduce((a, b) => a + b, 0)
  const wideWidths = wideRaw.map(v => +((v / wideRawSum) * remaining).toFixed(2))

  const primaryLeft = rand() < 0.55
  const slots: Array<{ type: 'wide' | 'medium' | 'primary' | 'secondary'; w: number | number[] }> =
    primaryLeft
      ? [
          { type: 'wide', w: wideWidths[0]! },
          { type: 'primary', w: primaryWidths },
          { type: 'wide', w: wideWidths[1]! },
          { type: 'medium', w: medWidths[0]! },
          { type: 'secondary', w: secondaryWidths },
          { type: 'wide', w: wideWidths[2]! },
          { type: 'medium', w: medWidths[1]! },
          { type: 'wide', w: wideWidths[3]! },
        ]
      : [
          { type: 'wide', w: wideWidths[0]! },
          { type: 'medium', w: medWidths[0]! },
          { type: 'secondary', w: secondaryWidths },
          { type: 'wide', w: wideWidths[1]! },
          { type: 'primary', w: primaryWidths },
          { type: 'medium', w: medWidths[1]! },
          { type: 'wide', w: wideWidths[2]! },
          { type: 'wide', w: wideWidths[3]! },
        ]

  const rawStrips: Array<{
    type: 'wide' | 'medium' | 'primary' | 'secondary'
    clusterIdx: number
    w: number
  }> = []

  for (const slot of slots) {
    if (Array.isArray(slot.w)) {
      slot.w.forEach((w, idx) => rawStrips.push({ type: slot.type, clusterIdx: idx, w }))
    } else {
      rawStrips.push({ type: slot.type, clusterIdx: 0, w: slot.w })
    }
  }

  const sumW = rawStrips.reduce((acc, s) => acc + s.w, 0)
  let widestIdx = 0
  rawStrips.forEach((s, idx) => {
    if (s.w > rawStrips[widestIdx]!.w) widestIdx = idx
  })
  rawStrips[widestIdx]!.w = +(rawStrips[widestIdx]!.w + (100 - sumW)).toFixed(2)

  const wideTones = [
    { br: 0.78, ct: 1.14, sat: 0.84, hFrom: -0.22, hTo: -0.06, vTop: 0.03, vBot: -0.1 },
    { br: 1.06, ct: 0.98, sat: 0.96, hFrom: 0.14, hTo: -0.04, vTop: 0.06, vBot: -0.04 },
    { br: 0.92, ct: 1.06, sat: 0.98, hFrom: -0.1, hTo: 0.06, vTop: 0.04, vBot: -0.08 },
    { br: 1.15, ct: 0.95, sat: 0.92, hFrom: 0.2, hTo: 0.02, vTop: 0.08, vBot: -0.03 },
  ]
  const fractureTones = [
    { br: 0.62, ct: 1.24, sat: 0.76, hFrom: -0.36, hTo: -0.12, vTop: 0.02, vBot: -0.2 },
    { br: 1.24, ct: 0.92, sat: 0.88, hFrom: 0.28, hTo: 0.04, vTop: 0.09, vBot: -0.03 },
    { br: 0.74, ct: 1.18, sat: 0.84, hFrom: -0.26, hTo: 0.04, vTop: 0.04, vBot: -0.14 },
    { br: 1.14, ct: 0.96, sat: 0.94, hFrom: 0.04, hTo: 0.24, vTop: 0.05, vBot: -0.06 },
    { br: 0.88, ct: 1.1, sat: 0.92, hFrom: 0.06, hTo: -0.2, vTop: 0.02, vBot: -0.12 },
    { br: 0.6, ct: 1.26, sat: 0.74, hFrom: -0.38, hTo: -0.14, vTop: -0.04, vBot: -0.22 },
    { br: 1.26, ct: 0.92, sat: 0.86, hFrom: 0.3, hTo: 0.06, vTop: 0.08, vBot: -0.04 },
  ]

  const echoDir = rand() < 0.72 ? 1 : -1
  let echoDx = echoDir > 0 ? rr(-3.2, -0.8) : rr(0.8, 3.2)
  const secDir = -echoDir
  let cursor = 0
  let prevBr = 1.0

  return rawStrips.map((st, idx) => {
    const l = +cursor.toFixed(2)
    cursor += st.w
    const r = Math.max(0, +(100 - l - st.w).toFixed(2))

    let dx = 0
    let dy = 0
    let tilt = 0
    let tone = wideTones[0]!

    if (st.type === 'wide') {
      dx = +rr(-1.1, 1.1).toFixed(2)
      dy = +rr(-0.25, 0.25).toFixed(2)
      tilt = +rr(-0.45, 0.45).toFixed(2)
      tone = wideTones[(idx + Math.floor(rand() * wideTones.length)) % wideTones.length]!
    } else if (st.type === 'medium') {
      dx = +((rand() < 0.5 ? -1 : 1) * rr(1.8, 3.6)).toFixed(2)
      dy = +rr(-0.5, 0.5).toFixed(2)
      tilt = +((idx % 2 === 0 ? 1 : -1) * rr(0.6, 0.9)).toFixed(2)
      tone = wideTones[(idx + 1) % wideTones.length]!
    } else if (st.type === 'primary') {
      dx = +clampNum(echoDx, -9.8, 9.8).toFixed(2)
      echoDx += echoDir * st.w * rr(0.88, 1.04)
      dy = +((st.clusterIdx % 2 === 0 ? 1 : -1) * rr(0.4, 1.0)).toFixed(2)
      tilt = +((st.clusterIdx % 2 === 0 ? 1 : -1) * rr(1.05, 1.5)).toFixed(2)
      tone = fractureTones[(st.clusterIdx + Math.floor(rand() * 3)) % fractureTones.length]!
    } else {
      dx = +(secDir * (st.clusterIdx === 0 ? rr(4.5, 7.2) : rr(1.2, 3.0))).toFixed(2)
      dy = +((st.clusterIdx % 2 === 0 ? -1 : 1) * rr(0.5, 0.9)).toFixed(2)
      tilt = +(secDir * (st.clusterIdx === 0 ? 1.2 : -1.0)).toFixed(2)
      tone = fractureTones[(st.clusterIdx + 3) % fractureTones.length]!
    }

    let { br, ct, sat, hFrom, hTo, vTop, vBot } = tone
    if (Math.abs(br - prevBr) < 0.14) {
      const alt = fractureTones.find(t => Math.abs(t.br - prevBr) >= 0.24) ?? tone
      ;({ br, ct, sat, hFrom, hTo, vTop, vBot } = alt)
    }
    prevBr = br

    const minCoverScaleX = 1 + (2 * (Math.abs(dx) + Math.abs(tilt) * 1.2)) / 100 + 0.04
    const minCoverScaleY = 1 + (2 * Math.abs(dy)) / 100 + 0.04
    const sc = +Math.max(1.05, minCoverScaleX, minCoverScaleY).toFixed(3)

    return {
      l,
      w: st.w,
      r,
      dx,
      dy,
      sc,
      br: +clampNum(br, 0.48, 1.38).toFixed(2),
      ct: +clampNum(ct, 0.85, 1.36).toFixed(2),
      sat: +clampNum(sat, 0.62, 1.15).toFixed(2),
      tilt: +tilt.toFixed(2),
      sheenH: `linear-gradient(90deg, ${tonalRGBA(hFrom)} 0%, ${tonalRGBA((hFrom + hTo) * 0.5)} 55%, ${tonalRGBA(hTo)} 100%)`,
      sheenV: `linear-gradient(180deg, ${tonalRGBA(vTop)} 0%, transparent 48%, ${tonalRGBA(vBot)} 100%)`,
    }
  })
}

const heroCredits = computed<Array<{ label: string; value: string }>>(() => {
  const s = heroSong.value
  if (!s) return []
  const items: Array<{ label: string; value: string }> = []
  if (s.album_title) items.push({ label: '專輯', value: s.album_title })
  if (s.composer) items.push({ label: '作曲', value: s.composer })
  if (s.lyricist) items.push({ label: '作詞', value: s.lyricist })
  return items
})

const heroMirrorStrips = computed<MirrorStrip[]>(() => {
  if (!heroSong.value) return []
  return generateOrganicMirrorStrips(heroSong.value.id * 97)
})

const artistOptions = computed(() => {
  const counts = new Map<string, number>()
  for (const s of songs.value) {
    const name = s.artist?.trim() || '未知歌手'
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
})

const matchesSongQuery = (song: SongListRecord, query: string): boolean => {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const haystack = [
    song.title,
    song.title_ruby,
    song.artist,
    song.album_title,
    ...(song.aliases ?? []),
    ...Object.values(song.translated_titles ?? {}),
  ]
    .filter((v): v is string => typeof v === 'string' && v.length > 0)
    .join(' ')
    .toLowerCase()
  return haystack.includes(q)
}

const filteredSongs = computed<SongListRecord[]>(() => {
  return songs.value.filter(song => {
    if (selectedArtist.value !== 'ALL') {
      const artistName = song.artist?.trim() || '未知歌手'
      if (artistName !== selectedArtist.value) return false
    }
    return matchesSongQuery(song, searchQuery.value)
  })
})

const INITIAL_SONGS_COUNT = 30
const LOAD_MORE_STEP = 30
const visibleCount = ref(INITIAL_SONGS_COUNT)

const displayedSongs = computed(() => filteredSongs.value.slice(0, visibleCount.value))
const remainingSongsCount = computed(() =>
  Math.max(0, filteredSongs.value.length - displayedSongs.value.length)
)

const loadMoreSongs = () => {
  visibleCount.value += LOAD_MORE_STEP
}

watch([searchQuery, selectedArtist], () => {
  visibleCount.value = INITIAL_SONGS_COUNT
})

const resetFilters = () => {
  searchQuery.value = ''
  selectedArtist.value = 'ALL'
  visibleCount.value = INITIAL_SONGS_COUNT
}

const RECENT_CONCERTS_COUNT = 5
const recentConcerts = computed<ConcertRecord[]>(() =>
  concerts.value.slice(0, RECENT_CONCERTS_COUNT)
)
const remainingConcertsCount = computed(() =>
  Math.max(0, concerts.value.length - recentConcerts.value.length)
)

usePageSeo({
  title: `${SITE_NAME} · ${SITE_TAGLINE}`,
})

// Google 網站名稱：讓搜尋結果顯示「Live & Loop」而不只是網域
const siteUrl = String(useRuntimeConfig().public.siteUrl).replace(/\/+$/, '')
useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        alternateName: `${SITE_NAME} by ${SITE_AUTHOR}`,
        description: DEFAULT_DESCRIPTION,
        author: {
          '@type': 'Person',
          name: '謝明',
          alternateName: SITE_AUTHOR,
        },
        url: `${siteUrl}/`,
        inLanguage: 'zh-Hant',
      }),
    },
  ],
})
</script>

<style scoped>
.hero-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 2;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: pan-y;
}

@media (min-width: 640px) {
  .hero-stage {
    aspect-ratio: 16 / 9;
  }
}

.hero-mirror-wide {
  width: 100%;
  aspect-ratio: 16 / 9;
}

.hero-mirror-square {
  width: auto;
  height: 100%;
  max-width: 100%;
  aspect-ratio: 1 / 1;
  flex-shrink: 0;
}

.hero-nav-btn {
  min-inline-size: 32px;
  min-block-size: 32px;
  border-radius: var(--radius-control);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: var(--ink-muted);
  cursor: pointer;
}

.hero-dot-btn {
  min-block-size: 32px;
  min-inline-size: 32px;
  padding: 4px 8px;
  background: transparent;
  border: 0;
  border-bottom: 1.5px solid transparent;
  color: var(--ink-muted);
  font-weight: 400;
  cursor: pointer;
}

.hero-dot-btn.is-active {
  color: var(--accent);
  font-weight: 700;
  border-bottom-color: var(--accent);
}

.hero-credits {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 16px;
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}

.hero-credit-pair {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
}

.hero-credit-pair dt {
  color: var(--ink-muted);
  font-weight: 400;
}

.hero-credit-pair dd {
  margin: 0;
  color: var(--ink-secondary);
  font-weight: 500;
}

.load-more-btn {
  min-block-size: 36px;
  min-inline-size: 44px;
  padding: 0 16px;
  border-radius: var(--radius-control);
  border: 1px solid var(--rule-strong);
  background: transparent;
  font-size: 13px;
  line-height: 1.25;
  font-weight: 500;
  color: var(--ink-secondary);
  white-space: nowrap;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.load-more-sep {
  color: var(--ink-muted);
  opacity: 0.65;
  user-select: none;
}

.load-more-count {
  font-size: 12px;
  color: var(--ink-muted);
}

@media (hover: hover) and (pointer: fine) {
  .hero-nav-btn:hover {
    background: var(--hover-surface);
    color: var(--ink-primary);
  }

  .hero-dot-btn:hover:not(.is-active) {
    color: var(--ink-primary);
  }

  .load-more-btn:hover {
    border-color: var(--ink-primary);
    color: var(--ink-primary);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .hero-nav-btn {
    transition:
      background-color 0.16s var(--ease-out),
      color 0.16s var(--ease-out),
      transform 0.14s var(--ease-out);
  }

  .hero-nav-btn:active {
    transform: scale(0.96);
  }

  .hero-dot-btn {
    transition:
      color 0.16s var(--ease-out),
      border-color 0.16s var(--ease-out);
  }

  .load-more-btn {
    transition:
      background-color 0.16s var(--ease-out),
      border-color 0.16s var(--ease-out),
      color 0.16s var(--ease-out),
      transform 0.14s var(--ease-out);
  }

  .load-more-btn:active {
    transform: scale(0.98);
  }
}

@media (pointer: coarse) {
  .hero-nav-btn {
    min-inline-size: 44px;
    min-block-size: 44px;
  }

  .hero-dot-btn {
    min-block-size: 44px;
    min-inline-size: 40px;
  }

  .load-more-btn {
    min-block-size: 44px;
  }
}
</style>
