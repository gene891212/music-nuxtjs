<template>
  <main class="max-w-[1320px] mx-auto px-4 sm:px-7 pb-16 sm:pb-24">
    <!-- Hero Section: Blue Period Multi-Angle Mirror Collage -->
    <section
      v-if="!heroCollapsed"
      class="grid grid-cols-1 lg:grid-cols-[1.18fr_1fr] gap-8 lg:gap-12 items-center py-8 sm:py-11 border-b"
      style="border-color: var(--rule)"
      aria-label="焦點曲目"
    >
      <!-- Left: Mirror Artwork Frame -->
      <div>
        <div
          v-if="heroSong && heroCoverSrc"
          class="lenticular-box cursor-pointer"
          :class="
            heroSong.cover_aspect === '1:1' ? 'aspect-square max-w-[380px] mx-auto' : 'aspect-video'
          "
          :style="{ '--px': mirrorPointerX }"
          tabindex="0"
          role="link"
          :aria-label="`開啟播放器：${heroSong.title}`"
          @click="navigateTo(`/player/${heroSong.id}`)"
          @keydown.enter.prevent="navigateTo(`/player/${heroSong.id}`)"
          @keydown.space.prevent="navigateTo(`/player/${heroSong.id}`)"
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
                @error="advanceThumbFallback(heroSong.youtube_video_id)"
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

        <!-- Tonal Editorial Placeholder when fewer songs / no cover -->
        <div
          v-else
          class="lenticular-box aspect-video flex flex-col items-center justify-center px-6 text-center"
        >
          <div
            class="grid grid-cols-5 gap-1.5 w-full max-w-[240px] mb-4 opacity-70"
            aria-hidden="true"
          >
            <div class="h-16 rounded-[1px]" style="background: var(--band-c)" />
            <div class="h-20 -mt-2 rounded-[1px]" style="background: var(--accent-soft)" />
            <div class="h-16 rounded-[1px]" style="background: var(--accent)" />
            <div class="h-18 mt-1 rounded-[1px]" style="background: var(--band-c)" />
            <div class="h-14 mt-2 rounded-[1px]" style="background: var(--rule-strong)" />
          </div>
          <p
            class="font-editorial text-lg font-bold tracking-wider"
            style="color: var(--ink-primary)"
          >
            音帖 · 曲庫尚未建立封面
          </p>
          <p class="text-xs mt-1" style="color: var(--ink-secondary)">
            新增歌曲與 YouTube 連結後，這裡將呈現《藍色時期》多角度鏡面視覺
          </p>
        </div>

        <!-- Clean Hero Dots + Hover Hint -->
        <div
          v-if="heroPool.length > 0"
          class="mt-3 flex items-center justify-between text-[11px] font-mono"
          style="color: var(--ink-muted)"
        >
          <div class="flex items-center gap-1">
            <button
              v-for="(item, idx) in heroPool"
              :key="item.id"
              type="button"
              class="min-h-[32px] px-2 py-1 bg-transparent border-0 cursor-pointer transition-colors"
              :style="{
                color: idx === heroIndex ? 'var(--accent)' : 'var(--ink-muted)',
                fontWeight: idx === heroIndex ? 700 : 400,
                borderBottom:
                  idx === heroIndex ? '1.5px solid var(--accent)' : '1.5px solid transparent',
              }"
              :aria-label="`切換精選曲目 ${idx + 1}`"
              :aria-pressed="idx === heroIndex"
              @click="heroIndex = idx"
            >
              {{ String(idx + 1).padStart(2, '0') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Right: Featured Track Editorial Focus -->
      <div v-if="heroSong" class="space-y-4">
        <div class="flex items-center justify-between gap-3 text-xs font-mono tracking-[0.14em]">
          <div class="flex items-center gap-2.5" style="color: var(--accent)">
            <span>
              {{ String(heroIndex + 1).padStart(2, '0') }} /
              {{ String(heroPool.length).padStart(2, '0') }}
            </span>
            <span class="h-px w-6" style="background-color: var(--rule-strong)" />
            <span style="color: var(--ink-secondary)">{{ heroSong.artist || '未知歌手' }}</span>
          </div>

          <button
            type="button"
            class="min-h-[32px] bg-transparent border-0 p-0 text-[11px] underline underline-offset-4 cursor-pointer"
            style="color: var(--ink-muted)"
            @click="heroCollapsed = true"
          >
            收合首屏
          </button>
        </div>

        <div>
          <h1
            lang="ja"
            class="font-editorial text-3xl sm:text-4xl font-bold tracking-tight leading-snug"
            style="color: var(--ink-primary)"
          >
            {{ heroSong.title }}
          </h1>
          <p
            v-if="getFirstTranslation(heroSong)"
            class="text-sm mt-1"
            style="color: var(--ink-secondary)"
          >
            {{ getFirstTranslation(heroSong) }}
          </p>
        </div>

        <p
          class="font-editorial font-normal text-base sm:text-lg pl-3.5 border-l-2 leading-relaxed"
          style="border-color: var(--accent); color: var(--ink-secondary)"
        >
          {{ heroCreditLine }}
        </p>

        <div class="pt-1 flex items-center gap-5">
          <NuxtLink :to="`/player/${heroSong.id}`" class="btn-editorial-primary no-underline">
            播放與歌詞 ↗
          </NuxtLink>
          <button
            v-if="heroPool.length > 1"
            type="button"
            class="min-h-[36px] bg-transparent border-0 p-0 text-xs tracking-wider underline underline-offset-4 cursor-pointer"
            style="color: var(--ink-secondary)"
            @click="nextHeroSong"
          >
            下一首精選
          </button>
        </div>
      </div>

      <!-- Empty Fallback Right -->
      <div v-else class="space-y-4">
        <h1
          class="font-editorial text-3xl sm:text-4xl font-bold tracking-tight leading-snug"
          style="color: var(--ink-primary)"
        >
          音帖
        </h1>
        <p class="text-sm sm:text-base leading-relaxed" style="color: var(--ink-secondary)">
          日語歌詞、讀音與現場巡演紀錄。新增第一首曲目以開啟雙語播放器與鏡面視覺。
        </p>
        <div class="pt-1 flex items-center gap-3">
          <NuxtLink to="/upload/songs/new" class="btn-editorial-primary no-underline">
            新增第一首歌曲
          </NuxtLink>
          <NuxtLink to="/concerts" class="btn-editorial no-underline"> 現場歌單典藏 </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Collapsed Hero Restore Strip -->
    <div
      v-else
      class="py-3 border-b flex items-center justify-between text-xs"
      style="border-color: var(--rule)"
    >
      <span style="color: var(--ink-secondary)">
        {{
          searchQuery.trim()
            ? `正在搜尋「${searchQuery.trim()}」（已收合焦點首屏）`
            : '已收合焦點首屏'
        }}
      </span>
      <button
        type="button"
        class="bg-transparent border-0 p-0 underline underline-offset-4 cursor-pointer"
        style="color: var(--accent)"
        @click="heroCollapsed = false"
      >
        顯示焦點首屏
      </button>
    </div>

    <!-- Curated Songs Grid -->
    <section class="py-8 sm:py-10 space-y-5" aria-label="精選曲庫">
      <div
        class="flex flex-wrap items-end justify-between gap-3 border-b pb-3"
        style="border-color: var(--rule)"
      >
        <div class="space-y-1">
          <p class="text-[11px] font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
            Curated Songs
          </p>
          <div class="flex items-baseline gap-3">
            <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
              精選曲目
            </h2>
            <span class="text-xs font-mono" style="color: var(--ink-muted)">
              {{ filteredSongs.length }} 首
            </span>
          </div>
        </div>

        <div class="flex items-center gap-3 self-start sm:self-auto">
          <div
            class="inline-flex rounded-[2px] p-0.5 border"
            style="border-color: var(--rule-strong); background-color: var(--band-b)"
            role="group"
            aria-label="曲庫版型切換"
          >
            <button
              type="button"
              class="min-h-[30px] px-2.5 py-0.5 text-xs rounded-[2px] border-0 cursor-pointer transition-colors"
              :style="{
                backgroundColor: layoutMode === 'masonry' ? 'var(--bg-elevated)' : 'transparent',
                color: layoutMode === 'masonry' ? 'var(--ink-primary)' : 'var(--ink-muted)',
                fontWeight: layoutMode === 'masonry' ? 600 : 400,
              }"
              :aria-pressed="layoutMode === 'masonry'"
              @click="layoutMode = 'masonry'"
            >
              瀑布流
            </button>
            <button
              type="button"
              class="min-h-[30px] px-2.5 py-0.5 text-xs rounded-[2px] border-0 cursor-pointer transition-colors"
              :style="{
                backgroundColor: layoutMode === 'list' ? 'var(--bg-elevated)' : 'transparent',
                color: layoutMode === 'list' ? 'var(--ink-primary)' : 'var(--ink-muted)',
                fontWeight: layoutMode === 'list' ? 600 : 400,
              }"
              :aria-pressed="layoutMode === 'list'"
              @click="layoutMode = 'list'"
            >
              清單
            </button>
          </div>

          <NuxtLink
            to="/songs"
            class="text-xs font-mono whitespace-nowrap no-underline hover:underline underline-offset-4"
            style="color: var(--accent)"
          >
            查看全部 →
          </NuxtLink>
        </div>
      </div>

      <!-- Artist Filter Chips -->
      <div
        v-if="artistOptions.length > 0"
        class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        role="group"
        aria-label="歌手篩選"
      >
        <button
          type="button"
          class="chip-editorial"
          :class="{ 'is-active': selectedArtist === 'ALL' }"
          :aria-pressed="selectedArtist === 'ALL'"
          @click="selectedArtist = 'ALL'"
        >
          全部歌手
          <span class="ml-1 font-mono opacity-75">({{ songs.length }})</span>
        </button>

        <button
          v-for="artist in artistOptions"
          :key="artist.name"
          type="button"
          class="chip-editorial"
          :class="{ 'is-active': selectedArtist === artist.name }"
          :aria-pressed="selectedArtist === artist.name"
          @click="selectedArtist = artist.name"
        >
          {{ artist.name }}
          <span class="ml-1 font-mono opacity-75">({{ artist.count }})</span>
        </button>
      </div>

      <!-- Balanced Waterfall Masonry / Index List -->
      <SongMasonryGrid
        v-if="displayedSongs.length > 0"
        :songs="displayedSongs"
        :mode="layoutMode"
      />

      <!-- Empty Search / Catalog State -->
      <div v-else class="py-12 text-center border-b space-y-3" style="border-color: var(--rule)">
        <p class="text-sm" style="color: var(--ink-secondary)">
          {{ songs.length === 0 ? '曲庫目前尚無歌曲紀錄' : '找不到符合條件的歌曲' }}
        </p>
        <div class="flex items-center justify-center gap-3">
          <button
            v-if="songs.length > 0"
            type="button"
            class="btn-editorial cursor-pointer"
            @click="resetFilters"
          >
            清除篩選條件
          </button>
          <NuxtLink v-else to="/upload/songs/new" class="btn-editorial no-underline">
            前往新增第一首歌曲
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Live Setlists Section (Method 05 Commemorative Tickets) -->
    <section
      class="pt-8 sm:pt-10 border-t space-y-5"
      style="border-color: var(--rule-strong)"
      aria-label="現場巡演歌單"
    >
      <div
        class="flex flex-wrap items-end justify-between gap-3 border-b pb-3"
        style="border-color: var(--rule)"
      >
        <div class="space-y-1">
          <p class="text-[11px] font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
            Live Setlists
          </p>
          <div class="flex items-baseline gap-3">
            <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
              現場歌單
            </h2>
            <span class="text-xs font-mono" style="color: var(--ink-muted)">
              {{ concerts.length }} 場專場紀錄
            </span>
          </div>
        </div>

        <NuxtLink
          to="/concerts"
          class="text-xs font-mono no-underline hover:underline underline-offset-4"
          style="color: var(--accent)"
        >
          查看全部票券 →
        </NuxtLink>
      </div>

      <!-- Up to 3 recent commemorative tickets -->
      <div v-if="recentConcerts.length > 0" class="space-y-4">
        <ConcertTicketCard
          v-for="(concert, idx) in recentConcerts"
          :key="concert.id"
          :concert="concert"
          :serial-index="idx"
          heading-tag="h3"
        />
      </div>

      <!-- Empty Concerts Callout -->
      <div
        v-else
        class="surface-card px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="space-y-1">
          <p class="font-editorial text-base font-bold" style="color: var(--ink-primary)">
            尚未登錄現場巡演歌單
          </p>
          <p class="text-xs" style="color: var(--ink-secondary)">
            建立專場 Setlist 後，這裡會以紀念票券形式展示曲序並串連曲庫中的雙語播放器。
          </p>
        </div>
        <NuxtLink to="/upload/concerts/new" class="btn-editorial no-underline flex-shrink-0">
          新增現場歌單
        </NuxtLink>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import type { ConcertRecord, SongListRecord } from '~/composables/useDatabase'
import { getYouTubeThumbnail, getYouTubeThumbnailFallbacks } from '~/utils/youtube'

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
const layoutMode = ref<'masonry' | 'list'>('masonry')
const selectedArtist = ref('ALL')
const heroIndex = ref(0)
const heroCollapsed = ref(false)
const mirrorPointerX = ref('0')

watch(searchQuery, q => {
  if (q.trim().length > 0) {
    heroCollapsed.value = true
  }
})

const fallbackStageByVideoId = reactive<Record<string, number>>({})

const getThumbUrl = (videoId: string | null | undefined): string => {
  if (!videoId) return getYouTubeThumbnail(null)
  const fallbacks = getYouTubeThumbnailFallbacks(videoId)
  const stage = fallbackStageByVideoId[videoId] ?? 0
  return fallbacks[stage] ?? getYouTubeThumbnail(null)
}

const advanceThumbFallback = (videoId: string | null | undefined) => {
  if (!videoId) return
  const current = fallbackStageByVideoId[videoId] ?? 0
  const maxStage = getYouTubeThumbnailFallbacks(videoId).length
  if (current < maxStage) {
    fallbackStageByVideoId[videoId] = current + 1
  }
}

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

const nextHeroSong = () => {
  if (heroPool.value.length <= 1) return
  heroIndex.value = (heroIndex.value + 1) % heroPool.value.length
}

const handleHeroPointerMove = (event: PointerEvent) => {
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

const heroCreditLine = computed<string>(() => {
  const s = heroSong.value
  if (!s) return ''
  const parts: string[] = []
  if (s.album_title) parts.push(s.album_title)
  if (s.composer) parts.push(`作曲 ${s.composer}`)
  if (s.lyricist) parts.push(`作詞 ${s.lyricist}`)
  return parts.length > 0 ? parts.join(' · ') : '雙語時間軸歌詞手帖'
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

const displayedSongs = computed(() => filteredSongs.value.slice(0, 12))

const resetFilters = () => {
  searchQuery.value = ''
  selectedArtist.value = 'ALL'
}

const recentConcerts = computed<ConcertRecord[]>(() => concerts.value.slice(0, 3))

useHead({
  title: '音帖 · 日語歌詞與現場紀錄',
})
</script>
