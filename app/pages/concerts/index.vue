<template>
  <div class="concerts-page min-h-screen" style="color: var(--ink-primary)">
    <div class="max-w-[1320px] mx-auto px-4 sm:px-7 pt-8 pb-20">
      <!-- Editorial Header -->
      <header class="pb-7 border-b" style="border-color: var(--rule)">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div class="space-y-2 max-w-2xl">
            <p class="text-xs font-mono tracking-[0.16em] uppercase" style="color: var(--accent)">
              LIVE SETLISTS · 現場歌單典藏
            </p>
            <h1
              class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight"
              style="color: var(--ink-primary)"
            >
              現場演出紀念票券
            </h1>
            <p class="text-sm leading-relaxed" style="color: var(--ink-secondary)">
              收錄巡演與專場的完整演出曲序。點擊任意票券進入當場鏡面記憶牆，已串連曲庫的作品可直接開啟雙語播放器。
            </p>
          </div>

          <div class="flex items-center gap-3">
            <NuxtLink to="/upload/concerts/new" class="btn-editorial-primary no-underline">
              <span>+</span>
              <span>新增演出歌單</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Search & Artist Filter -->
        <div class="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            class="search-line relative flex items-center border-b max-w-md w-full"
            style="border-color: var(--rule-strong)"
          >
            <svg
              class="w-4 h-4 mr-2.5 flex-shrink-0"
              style="color: var(--ink-muted)"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="篩選現場歌單：巡演名稱、歌手、場館或日期…"
              class="w-full h-10 bg-transparent text-base sm:text-sm outline-none border-0 focus:ring-0 px-0"
              style="color: var(--ink-primary)"
              aria-label="篩選現場歌單"
            />
          </div>

          <div class="flex flex-wrap items-center gap-2" role="group" aria-label="演出歌手篩選">
            <button
              type="button"
              class="chip-editorial"
              :class="{ 'is-active': selectedArtist === 'ALL' }"
              :aria-pressed="selectedArtist === 'ALL'"
              @click="selectedArtist = 'ALL'"
            >
              全部演出 ({{ totalCount }})
            </button>
            <button
              v-for="artist in artists"
              :key="artist"
              type="button"
              class="chip-editorial"
              :class="{ 'is-active': selectedArtist === artist }"
              :aria-pressed="selectedArtist === artist"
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
        class="my-10 p-6 border rounded-[var(--radius-card)] text-sm flex flex-wrap items-center justify-between gap-4"
        style="background: var(--bg-elevated); border-color: var(--rule-strong)"
      >
        <p style="color: var(--ink-secondary)">載入現場歌單失敗：{{ error.message }}</p>
        <button type="button" class="btn-editorial cursor-pointer" @click="refresh()">
          重新載入
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="filteredConcerts.length === 0"
        class="my-12 py-16 px-6 border rounded-[var(--radius-card)] text-center space-y-4"
        style="background: var(--band-a); border-color: var(--rule)"
      >
        <p class="text-xs font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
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
            class="btn-editorial cursor-pointer"
            @click="resetFilters"
          >
            顯示全部演出
          </button>
          <NuxtLink to="/upload/concerts/new" class="btn-editorial-primary no-underline">
            + 新增演出歌單
          </NuxtLink>
        </div>
      </div>

      <!-- Method 05 Commemorative Ticket Grid -->
      <section v-else class="pt-8 space-y-5">
        <div
          class="flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
          style="color: var(--ink-muted)"
        >
          <span>SHOWING {{ filteredConcerts.length }} OF {{ totalCount }} CONCERTS</span>
          <span class="hidden sm:inline">CLICK TICKET TO ENTER MEMORY STAGE</span>
        </div>

        <div class="grid grid-cols-1 gap-5">
          <ConcertTicketCard
            v-for="(concert, index) in filteredConcerts"
            :key="concert.id"
            :concert="concert"
            :serial-index="index"
            heading-tag="h2"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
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

useHead({
  title: '現場歌單典藏 - 音帖',
})
</script>
