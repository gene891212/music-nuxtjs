<template>
  <div
    class="concerts-page min-h-screen"
    style="background: var(--bg-clean); color: var(--ink-primary)"
  >
    <div class="max-w-[1320px] mx-auto px-4 sm:px-7 pt-8 pb-20">
      <!-- Editorial Header -->
      <header class="pb-7 border-b" style="border-color: var(--rule)">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div class="space-y-2 max-w-2xl">
            <p
              class="text-[11px] font-mono tracking-[0.18em] uppercase"
              style="color: var(--accent)"
            >
              LIVE SETLISTS · 現場歌單典藏
            </p>
            <h1
              class="font-editorial text-3xl sm:text-4xl font-bold tracking-tight"
              style="color: var(--ink-primary)"
            >
              現場演出紀念票券
            </h1>
            <p class="text-sm leading-relaxed" style="color: var(--ink-secondary)">
              收錄巡演與專場的完整演出曲序。點擊任意票券進入當場鏡面記憶牆，已串連曲庫的作品可直接開啟雙語播放器。
            </p>
          </div>

          <div class="flex items-center gap-3">
            <NuxtLink
              to="/upload/concerts/new"
              class="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase border transition-opacity hover:opacity-90"
              style="
                background: var(--ink-primary);
                color: var(--bg-clean);
                border-color: var(--ink-primary);
              "
            >
              <span>+</span>
              <span>新增演出歌單</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Search & Artist Filter -->
        <div class="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            class="relative flex items-center border-b max-w-md w-full"
            style="border-color: var(--rule-strong)"
          >
            <svg
              class="w-4 h-4 mr-2.5 flex-shrink-0"
              style="color: var(--ink-muted)"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="搜尋巡演名稱、歌手、場館或日期…"
              class="w-full h-9 bg-transparent text-sm outline-none"
              style="color: var(--ink-primary)"
            />
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="px-3 py-1.5 text-xs border transition-colors cursor-pointer"
              :style="artistChipStyle('ALL')"
              @click="selectedArtist = 'ALL'"
            >
              全部演出 ({{ totalCount }})
            </button>
            <button
              v-for="artist in artists"
              :key="artist"
              type="button"
              class="px-3 py-1.5 text-xs border transition-colors cursor-pointer"
              :style="artistChipStyle(artist)"
              @click="selectedArtist = artist"
            >
              {{ artist }}
            </button>
          </div>
        </div>
      </header>

      <!-- Loading -->
      <div
        v-if="pending"
        class="py-20 text-center text-sm font-mono"
        style="color: var(--ink-muted)"
      >
        載入現場歌單典藏中…
      </div>

      <!-- Error -->
      <div
        v-else-if="error"
        class="my-10 p-6 border text-sm flex flex-wrap items-center justify-between gap-4"
        style="background: var(--bg-elevated); border-color: var(--rule-strong)"
      >
        <p style="color: var(--ink-secondary)">載入現場歌單失敗：{{ error.message }}</p>
        <button
          type="button"
          class="px-3 py-1.5 text-xs border cursor-pointer"
          style="border-color: var(--rule-strong); color: var(--ink-primary)"
          @click="refresh()"
        >
          重新載入
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="filteredConcerts.length === 0"
        class="my-12 py-16 px-6 border text-center space-y-4"
        style="background: var(--band-a); border-color: var(--rule)"
      >
        <p class="text-xs font-mono tracking-[0.18em] uppercase" style="color: var(--accent)">
          NO TICKETS FOUND
        </p>
        <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
          {{ totalCount === 0 ? '尚未建立任何現場演出歌單' : '找不到符合篩選條件的演出' }}
        </h2>
        <p class="text-sm max-w-md mx-auto" style="color: var(--ink-secondary)">
          {{
            totalCount === 0
              ? '建立第一場演唱會紀念票券，記錄曲序並串連已收錄的雙語歌詞曲目。'
              : '請嘗試更換搜尋關鍵字或清除歌手篩選條件。'
          }}
        </p>
        <div class="pt-2 flex items-center justify-center gap-3">
          <button
            v-if="totalCount > 0"
            type="button"
            class="px-4 py-2 text-xs border cursor-pointer"
            style="border-color: var(--rule-strong); color: var(--ink-primary)"
            @click="resetFilters"
          >
            顯示全部演出
          </button>
          <NuxtLink
            to="/upload/concerts/new"
            class="px-4 py-2 text-xs font-semibold border"
            style="background: var(--accent); color: #fff; border-color: var(--accent)"
          >
            + 新增演出歌單
          </NuxtLink>
        </div>
      </div>

      <!-- Method 05 Commemorative Ticket Grid -->
      <section v-else class="pt-8 space-y-5">
        <div
          class="flex items-center justify-between text-xs font-mono"
          style="color: var(--ink-muted)"
        >
          <span>SHOWING {{ filteredConcerts.length }} OF {{ totalCount }} CONCERTS</span>
          <span>CLICK TICKET TO ENTER MEMORY STAGE</span>
        </div>

        <div class="grid grid-cols-1 gap-5">
          <NuxtLink
            v-for="(concert, index) in filteredConcerts"
            :key="concert.id"
            :to="`/concerts/${concert.id}`"
            class="ticket-stub group block no-underline"
          >
            <div class="ticket-main">
              <!-- Left Vertical Spine Artwork -->
              <div class="ticket-spine">
                <img
                  v-if="getTicketCoverUrl(concert)"
                  :src="getTicketCoverUrl(concert)!"
                  :alt="concert.title"
                  loading="lazy"
                  @error="failedCoverIds[concert.id] = true"
                />
                <img
                  v-else-if="getLeadVideoId(concert)"
                  :src="getYouTubeThumbnail(getLeadVideoId(concert), 'maxres')"
                  :alt="concert.title"
                  loading="lazy"
                  @error="handleThumbError($event, getLeadVideoId(concert))"
                />
                <div
                  v-else
                  class="w-full h-full flex flex-col items-center justify-center p-2 text-center"
                  style="background: var(--band-b)"
                >
                  <span class="font-mono text-[10px] tracking-widest" style="color: var(--accent)">
                    LIVE
                  </span>
                  <span class="font-editorial text-xs mt-1" style="color: var(--ink-muted)">
                    音帖
                  </span>
                </div>
              </div>

              <!-- Center Ticket Body -->
              <div class="ticket-body">
                <div class="space-y-2">
                  <div
                    class="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tracking-[0.16em]"
                  >
                    <span style="color: var(--accent)">
                      ADMIT ONE · LIVE ARCHIVE #{{ formatSerialIndex(index) }}
                    </span>
                    <span style="color: var(--ink-muted)">
                      {{ concert.item_count ?? 0 }} 首曲目 · {{ concert.linked_count ?? 0 }} 首可聽
                    </span>
                  </div>

                  <h2
                    class="font-editorial text-xl sm:text-2xl font-bold leading-snug group-hover:underline underline-offset-4"
                    style="color: var(--ink-primary)"
                  >
                    {{ concert.title }}
                  </h2>

                  <p
                    v-if="concert.note"
                    class="text-xs line-clamp-1"
                    style="color: var(--ink-secondary)"
                  >
                    {{ concert.note }}
                  </p>
                </div>

                <!-- Mini Cover Strip from preview_songs -->
                <div
                  v-if="concert.preview_songs && concert.preview_songs.length > 0"
                  class="flex items-center gap-2 pt-1"
                >
                  <div
                    v-for="song in concert.preview_songs.slice(0, 4)"
                    :key="song.id"
                    class="art-frame flex-shrink-0"
                    :class="song.cover_aspect === '1:1' ? 'w-8 aspect-square' : 'w-14 aspect-video'"
                    :title="song.title"
                  >
                    <img
                      :src="getYouTubeThumbnail(song.youtube_video_id, 'maxres')"
                      :alt="song.title"
                      loading="lazy"
                      class="w-full h-full object-cover block"
                      @error="handleThumbError($event, song.youtube_video_id)"
                    />
                  </div>
                  <span
                    v-if="(concert.linked_count ?? 0) > concert.preview_songs.length"
                    class="text-[11px] font-mono pl-1"
                    style="color: var(--ink-muted)"
                  >
                    +{{ (concert.linked_count ?? 0) - concert.preview_songs.length }}
                  </span>
                </div>

                <!-- Ticket Metadata Fields -->
                <div class="ticket-fields">
                  <div class="min-w-0">
                    <p class="text-[10px] font-mono tracking-wider" style="color: var(--ink-muted)">
                      ARTIST / 演出
                    </p>
                    <p
                      class="text-xs sm:text-sm font-semibold truncate mt-0.5"
                      style="color: var(--ink-primary)"
                    >
                      {{ concert.artist || '—' }}
                    </p>
                  </div>
                  <div class="min-w-0">
                    <p class="text-[10px] font-mono tracking-wider" style="color: var(--ink-muted)">
                      DATE / 日期
                    </p>
                    <p
                      class="text-xs sm:text-sm font-mono truncate mt-0.5"
                      style="color: var(--ink-primary)"
                    >
                      {{ concert.concert_date }}
                    </p>
                  </div>
                  <div class="min-w-0 col-span-2 sm:col-span-1">
                    <p class="text-[10px] font-mono tracking-wider" style="color: var(--ink-muted)">
                      VENUE / 場館
                    </p>
                    <p class="text-xs truncate mt-0.5" style="color: var(--ink-secondary)">
                      {{ concert.venue || '未標註場館' }}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right Perforated Stub -->
            <div class="ticket-stub-right">
              <div>
                <p class="text-[10px] font-mono tracking-[0.18em]" style="color: var(--ink-muted)">
                  STUB · 副券
                </p>
                <p
                  class="font-editorial text-2xl font-bold leading-none mt-1.5"
                  style="color: var(--accent)"
                >
                  {{ formatMonthDay(concert.concert_date) }}
                </p>
                <p class="text-[11px] font-mono mt-1" style="color: var(--ink-muted)">
                  {{ formatYear(concert.concert_date) }} · {{ concert.linked_count ?? 0 }}/{{
                    concert.item_count ?? 0
                  }}
                  TRACKS
                </p>
              </div>

              <div class="space-y-1.5">
                <div class="ticket-barcode" aria-hidden="true" />
                <div class="flex items-center justify-between text-[10px] font-mono">
                  <span style="color: var(--ink-muted)">{{ formatSerialCode(concert) }}</span>
                  <span style="color: var(--accent); font-weight: 600">進入場刊 ↗</span>
                </div>
              </div>
            </div>
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ConcertRecord } from '~/composables/useDatabase'
import { getYouTubeThumbnail } from '~/utils/youtube'

const { getConcerts } = useDatabase()

const {
  data: concerts,
  pending,
  error,
  refresh,
} = await useAsyncData('concerts-list', () => getConcerts())

const searchQuery = ref('')
const selectedArtist = ref('ALL')

const concertList = computed(() => concerts.value ?? [])
const totalCount = computed(() => concertList.value.length)

const artists = computed(() => {
  const set = new Set<string>()
  for (const c of concertList.value) {
    if (c.artist?.trim()) {
      set.add(c.artist.trim())
    }
  }
  return Array.from(set)
})

const filteredConcerts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return concertList.value.filter(c => {
    if (selectedArtist.value !== 'ALL' && (c.artist?.trim() || '') !== selectedArtist.value) {
      return false
    }
    if (!q) return true
    const haystack = [c.title, c.artist, c.venue, c.concert_date, c.note]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
})

const resetFilters = () => {
  searchQuery.value = ''
  selectedArtist.value = 'ALL'
}

const artistChipStyle = (artist: string) => {
  const active = selectedArtist.value === artist
  return {
    borderColor: active ? 'var(--accent)' : 'var(--rule)',
    background: active ? 'var(--accent-soft)' : 'transparent',
    color: active ? 'var(--accent)' : 'var(--ink-secondary)',
    fontWeight: active ? '600' : '400',
  }
}

const failedCoverIds = reactive<Record<number, boolean>>({})

const getTicketCoverUrl = (concert: ConcertRecord): string | null => {
  return !failedCoverIds[concert.id] && concert.cover_image_url?.trim()
    ? concert.cover_image_url.trim()
    : null
}

const getLeadVideoId = (concert: ConcertRecord): string | null => {
  const found = concert.preview_songs?.find(s => Boolean(s.youtube_video_id))
  return found?.youtube_video_id ?? null
}

const handleThumbError = (event: Event, videoId: string | null) => {
  const img = event.target as HTMLImageElement | null
  if (!img || !videoId) return
  const fallback = getYouTubeThumbnail(videoId, 'default')
  if (img.src !== fallback) {
    img.src = fallback
  }
}

const formatSerialIndex = (index: number) => String(index + 1).padStart(2, '0')

const formatYear = (dateStr: string) => {
  const match = dateStr.match(/(\d{4})/)
  return match?.[1] ?? 'LIVE'
}

const formatMonthDay = (dateStr: string) => {
  const match = dateStr.match(/\d{4}[-./](\d{1,2})[-./](\d{1,2})/)
  if (match) {
    return `${match[1]!.padStart(2, '0')}.${match[2]!.padStart(2, '0')}`
  }
  return dateStr.slice(0, 10)
}

const formatSerialCode = (concert: ConcertRecord) => {
  const compact = concert.concert_date.replace(/[^0-9]/g, '').slice(0, 8) || '00000000'
  return `${compact}-${String(concert.id).padStart(2, '0')}`
}

useHead({
  title: '現場歌單典藏 - 音帖',
})
</script>

<style scoped>
.ticket-spine {
  min-height: 116px;
}
</style>
