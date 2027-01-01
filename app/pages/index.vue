<template>
  <UiPage width="wide" class="space-y-12 sm:space-y-16">
    <!-- Hero Section: Blue Period Multi-Angle Mirror Collage -->
    <section
      class="grid grid-cols-1 lg:grid-cols-[1.18fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-12"
      aria-label="焦點曲目"
    >
      <!-- Site tagline (H1): above the cover, or above the song title from lg up -->
      <h1
        class="hero-tagline -mt-4 sm:-mt-3 lg:mt-0 mb-5 sm:mb-10 lg:mb-9 lg:pt-2 xl:pt-14 lg:col-start-2 font-editorial text-[1.8rem] lg:text-[clamp(1.75rem,2.75vw,2.35rem)] font-bold tracking-tight leading-tight text-ink"
        :style="{ '--tagline-length': SITE_TAGLINE.length }"
      >
        <span v-for="part in taglineParts" :key="part">{{ part }}</span>
      </h1>

      <!-- Left: Mirror Artwork Frame (Fixed 16:9 Stage) -->
      <div class="max-lg:mb-8 lg:col-start-1 lg:row-start-1 lg:row-span-2">
        <div
          v-if="heroSong && heroCoverSrc"
          ref="heroFrameRef"
          class="relative w-full aspect-[3/2] sm:aspect-video flex items-center justify-center touch-pan-y"
          @touchstart.passive="handleHeroTouchStart"
          @touchmove.passive="handleHeroTouchMove"
          @touchend.passive="handleHeroTouchEnd"
          @touchcancel.passive="resetHeroTouch"
        >
          <div
            class="hero-mirror cursor-pointer"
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
                class="hero-mirror-slice"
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
                class="hero-mirror-sheen"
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
          class="hero-mirror aspect-video flex flex-col items-center justify-center px-6 text-center"
        >
          <div
            class="grid grid-cols-5 gap-1.5 w-full max-w-[240px] mb-4 opacity-70"
            aria-hidden="true"
          >
            <div class="h-16 rounded-control bg-band-c" />
            <div class="h-20 -mt-2 rounded-control bg-accent-soft" />
            <div class="h-16 rounded-control bg-accent" />
            <div class="h-20 mt-1 rounded-control bg-band-c" />
            <div class="h-14 mt-2 rounded-control bg-rule-strong" />
          </div>
          <p class="font-editorial text-lg font-bold text-ink">尚未收錄焦點封面</p>
          <p class="text-xs mt-1 text-ink-secondary">
            曲目收錄後，焦點封面與鏡面視覺會顯示在這裡。
          </p>
        </div>

        <!-- Hero Pagination & Prev/Next Controls -->
        <div
          v-if="heroPool.length > 0"
          class="mt-4 flex items-center justify-center gap-1 text-xs font-mono text-ink-muted"
        >
          <button
            v-if="heroPool.length > 1"
            type="button"
            class="hero-nav-btn inline-flex items-center justify-center min-w-8 min-h-8 [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px] rounded-control bg-transparent text-ink-muted cursor-pointer"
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
            class="hero-dot-btn min-w-8 min-h-8 [@media(pointer:coarse)]:min-w-10 [@media(pointer:coarse)]:min-h-[44px] px-2 py-1 bg-transparent border-b-[1.5px] cursor-pointer"
            :class="
              idx === heroIndex
                ? 'is-active border-accent text-accent font-bold'
                : 'border-transparent text-ink-muted font-normal'
            "
            :aria-label="`切換精選曲目 ${idx + 1}`"
            :aria-pressed="idx === heroIndex"
            @click="heroIndex = idx"
          >
            {{ String(idx + 1).padStart(2, '0') }}
          </button>

          <button
            v-if="heroPool.length > 1"
            type="button"
            class="hero-nav-btn inline-flex items-center justify-center min-w-8 min-h-8 [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:min-h-[44px] rounded-control bg-transparent text-ink-muted cursor-pointer"
            aria-label="下一首精選曲目"
            title="下一首精選"
            @click="nextHeroSong"
          >
            <ChevronRight class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- Right: the song (title, artist, credits), then the concert it was heard at -->
      <div v-if="heroSong" class="lg:col-start-2">
        <h2
          lang="ja"
          class="font-editorial text-2xl font-bold tracking-tight leading-snug line-clamp-2 text-ink"
        >
          {{ heroSong.title }}
        </h2>
        <p v-if="getFirstTranslation(heroSong)" class="text-sm mt-1 text-ink-secondary">
          {{ getFirstTranslation(heroSong) }}
        </p>
        <p class="mt-1.5 text-base font-medium text-ink" :lang="heroSong.artist ? 'ja' : undefined">
          {{ heroSong.artist || '未知歌手' }}
        </p>

        <dl
          v-if="heroCredits.length > 0"
          class="mt-1.5 mb-0 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-ink-muted"
        >
          <div
            v-for="item in heroCredits"
            :key="item.label"
            class="inline-flex items-baseline gap-1.5"
          >
            <dt>{{ item.label }}</dt>
            <dd lang="ja" class="m-0 font-medium text-ink-secondary">{{ item.value }}</dd>
          </div>
        </dl>

        <NuxtLink
          v-if="heroConcert"
          :to="`/concerts/${heroConcert.id}`"
          class="mt-7 flex w-fit max-w-full flex-col items-start justify-center gap-1 no-underline hover:underline underline-offset-4 text-ink [@media(pointer:coarse)]:min-h-[44px]"
          :title="heroConcert.title"
        >
          <span class="font-mono text-xs tabular-nums text-accent">{{
            heroConcert.concert_date
          }}</span>
          <span lang="ja" class="line-clamp-2 text-balance text-sm leading-normal">{{
            keepYearRange(heroConcert.title)
          }}</span>
        </NuxtLink>

        <div class="mt-6 flex items-center">
          <UiButton variant="primary" :to="`/songs/${heroSong.id}`" class="no-underline">
            播放與歌詞 ↗
          </UiButton>
        </div>
      </div>

      <!-- Empty Fallback Right -->
      <div v-else class="space-y-4 lg:col-start-2">
        <h2 class="font-editorial text-2xl font-bold tracking-tight leading-snug text-ink">
          {{ SITE_NAME }}
        </h2>
        <p class="text-sm sm:text-base leading-relaxed text-ink-secondary">
          收錄參加過的現場演出紀錄、日語歌詞與讀音標註。
        </p>
        <div class="pt-1 flex items-center">
          <UiButton to="/concerts" class="no-underline">現場歌單典藏</UiButton>
        </div>
      </div>
    </section>

    <!-- Live Setlists Section (Method 05 Commemorative Tickets) -->
    <section class="space-y-5" aria-label="現場巡演歌單">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex items-baseline gap-3">
          <h2 class="font-editorial text-[1.375rem] sm:text-2xl font-bold text-ink">現場歌單</h2>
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
          <UiButton to="/concerts" class="no-underline">
            <span>查看全部</span>
            <template v-if="remainingConcertsCount > 0">
              <span class="text-ink-muted opacity-65 select-none" aria-hidden="true">·</span>
              <span class="font-mono text-xs text-ink-muted"
                >還有 {{ remainingConcertsCount }} 場</span
              >
            </template>
          </UiButton>
        </div>
      </div>

      <!-- Empty Concerts Callout -->
      <UiAsyncState
        v-else
        state="empty"
        title="尚未收錄現場巡演歌單"
        message="專場曲序收錄後，這裡會以紀念票券形式展示並串連曲庫中的雙語播放器。"
      />
    </section>

    <!-- Curated Songs Grid -->
    <section class="space-y-5" aria-label="精選曲庫">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex items-baseline gap-3">
          <h2 class="font-editorial text-[1.375rem] sm:text-2xl font-bold text-ink">精選曲目</h2>
        </div>

        <NuxtLink
          to="/songs"
          class="text-xs font-mono whitespace-nowrap no-underline hover:underline underline-offset-4 text-accent"
        >
          查看全部 →
        </NuxtLink>
      </div>

      <!-- Artist Filter Bar -->
      <ArtistFilterBar
        v-model="selectedArtist"
        :artists="artistOptions"
        :total-count="songs.length"
      />

      <!-- Balanced Waterfall Masonry -->
      <div v-if="displayedSongs.length > 0" class="space-y-6">
        <SongMasonryGrid :songs="displayedSongs" mode="masonry" />

        <div v-if="remainingSongsCount > 0" class="pt-2 flex justify-center">
          <UiButton @click="loadMoreSongs">
            <span>載入更多</span>
            <span class="text-ink-muted opacity-65 select-none" aria-hidden="true">·</span>
            <span class="font-mono text-xs text-ink-muted">還有 {{ remainingSongsCount }} 首</span>
          </UiButton>
        </div>
      </div>

      <UiAsyncState v-else state="empty" message="曲庫目前尚無歌曲紀錄" />
    </section>
  </UiPage>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import type { ConcertRecord, FeaturedSongRef, SongListRecord } from '~/composables/useDatabase'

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

const { getSongs, getConcerts, getFeatured } = useDatabase()

const { data: homeData, error: homeError } = await useAsyncData('home-data', () =>
  Promise.all([getSongs(), getConcerts(), getFeatured()])
)

if (homeError.value) throw createUnavailableError()

const songs = computed<SongListRecord[]>(() => homeData.value?.[0] ?? [])
const concerts = computed<ConcertRecord[]>(() => homeData.value?.[1] ?? [])
const featured = computed<FeaturedSongRef[]>(() => homeData.value?.[2] ?? [])

const selectedArtist = ref('ALL')
const heroIndex = ref(0)
const mirrorPointerX = ref('0')

const heroFrameRef = ref<HTMLElement | null>(null)
const { getThumbUrl, advanceThumbFallback, handleThumbLoad, repairBrokenThumbnails } =
  useYouTubeThumbnail()

const getFirstTranslation = (song: SongListRecord): string => {
  const values = Object.values(song.translated_titles || {})
  return values.find(v => typeof v === 'string' && v.trim().length > 0)?.trim() ?? ''
}

const heroPool = computed<SongListRecord[]>(() => {
  const songById = new Map(songs.value.map(s => [s.id, s]))
  const fromConcerts = featured.value.flatMap(f => songById.get(f.song_id) ?? [])
  if (fromConcerts.length > 0) return fromConcerts

  // 還沒有可用的演唱會歌單時，退回最新收錄
  const withLyrics = songs.value.filter(s => s.has_lyrics)
  const withoutLyrics = songs.value.filter(s => !s.has_lyrics)
  return [...withLyrics, ...withoutLyrics].slice(0, 5)
})

const heroSong = computed<SongListRecord | null>(() => {
  if (heroPool.value.length === 0) return null
  return heroPool.value[heroIndex.value % heroPool.value.length] ?? null
})

const heroConcert = computed(
  () => featured.value.find(f => f.song_id === heroSong.value?.id)?.concert ?? null
)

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
  navigateTo(`/songs/${heroSong.value.id}`)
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

// "2026-2027" must not break across lines at its hyphen
const keepYearRange = (title: string) => title.replace(/(\d)-(?=\d)/g, '$1\u2011')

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

const filteredSongs = computed<SongListRecord[]>(() => {
  if (selectedArtist.value === 'ALL') return songs.value
  return songs.value.filter(song => (song.artist?.trim() || '未知歌手') === selectedArtist.value)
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

watch(selectedArtist, () => {
  visibleCount.value = INITIAL_SONGS_COUNT
})

const RECENT_CONCERTS_COUNT = 5
const recentConcerts = computed<ConcertRecord[]>(() =>
  concerts.value.slice(0, RECENT_CONCERTS_COUNT)
)
const remainingConcertsCount = computed(() =>
  Math.max(0, concerts.value.length - recentConcerts.value.length)
)

// Split after the comma, the only place the tagline may wrap
const taglineBreak = SITE_TAGLINE.indexOf('，') + 1
const taglineParts = [SITE_TAGLINE.slice(0, taglineBreak), SITE_TAGLINE.slice(taglineBreak)].filter(
  Boolean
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
.hero-tagline span {
  display: inline-block;
}

/* Phones: one line while the tagline fits, otherwise the second half goes to the right edge
   of its own line. The width test is about one em per character. */
@media (max-width: 639.98px) {
  .hero-tagline {
    display: flex;
    flex-wrap: wrap;
  }

  .hero-tagline span + span {
    min-width: clamp(0px, (var(--tagline-length) * 1em - 100%) * 999, 100%);
    text-align: right;
  }
}

/* Blue Period multi-angle mirror hero (moved from main.css) */
.hero-mirror {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-media);
  background: var(--band-b);
  box-shadow: var(--cover-shadow);
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  --px: 0;
}

.hero-mirror::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
  pointer-events: none;
  z-index: 6;
}

.hero-mirror-slice {
  position: absolute;
  inset: 0;
  clip-path: inset(0 var(--r) 0 var(--l));
  pointer-events: none;
}

.hero-mirror-slice img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  transform: translate3d(calc(var(--tx) + var(--px) * var(--tilt) * 1%), var(--ty), 0)
    scale(var(--sc));
  filter: brightness(var(--br)) contrast(var(--ct)) saturate(var(--sat, 1));
  transition:
    transform 0.62s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.62s cubic-bezier(0.22, 1, 0.36, 1);
}

.hero-mirror-sheen {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--l);
  width: var(--w);
  background: var(--sheen-v), var(--sheen-h);
  opacity: var(--sheen-op, 1);
  pointer-events: none;
  transition: opacity 0.62s cubic-bezier(0.22, 1, 0.36, 1);
}

@media (hover: hover) and (pointer: fine) {
  .hero-mirror:hover .hero-mirror-slice img {
    will-change: transform, filter;
    transform: translate3d(0, 0, 0) scale(1);
    filter: brightness(1) contrast(1) saturate(1);
  }

  .hero-mirror:hover .hero-mirror-sheen {
    opacity: 0;
  }
}

.hero-mirror:focus-visible .hero-mirror-slice img,
.hero-mirror.is-touch-reveal .hero-mirror-slice img {
  will-change: transform, filter;
  transform: translate3d(0, 0, 0) scale(1);
  filter: brightness(1) contrast(1) saturate(1);
}

.hero-mirror:focus-visible .hero-mirror-sheen,
.hero-mirror.is-touch-reveal .hero-mirror-sheen {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .hero-mirror-slice img {
    transform: translate3d(0, 0, 0) scale(1) !important;
    filter: none !important;
  }

  .hero-mirror-sheen {
    opacity: 0 !important;
  }
}

/* Hero mirror sizing: overrides the .hero-mirror width above */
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

@media (hover: hover) and (pointer: fine) {
  .hero-nav-btn:hover {
    background: var(--hover-surface);
    color: var(--ink-primary);
  }

  .hero-dot-btn:hover:not(.is-active) {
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
}
</style>
