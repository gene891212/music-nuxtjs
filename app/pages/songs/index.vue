<template>
  <main class="max-w-[1320px] mx-auto px-4 sm:px-7 py-8 sm:py-10 space-y-6">
    <!-- Header -->
    <div
      class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b pb-5"
      style="border-color: var(--rule)"
    >
      <div class="space-y-1.5">
        <p class="text-xs font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
          SONG CATALOG
        </p>
        <h1
          class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight"
          style="color: var(--ink-primary)"
        >
          全部曲庫
        </h1>
        <p class="text-xs sm:text-sm" style="color: var(--ink-secondary)">
          共收錄 {{ allSongs.length }} 首曲目
          <span v-if="filteredSongs.length !== allSongs.length">
            （目前顯示 {{ filteredSongs.length }} 首）
          </span>
        </p>
      </div>

      <NuxtLink
        to="/upload/songs/new"
        class="btn-editorial-primary no-underline self-start sm:self-auto"
      >
        <Plus class="w-3.5 h-3.5" aria-hidden="true" />
        <span>新增歌曲</span>
      </NuxtLink>
    </div>

    <!-- Active Search Indicator -->
    <div
      v-if="searchQuery.trim()"
      class="px-3.5 py-2 border rounded-[var(--radius-card)] flex items-center justify-between gap-3 text-xs"
      style="
        border-color: var(--rule-strong);
        background-color: var(--band-b);
        color: var(--ink-secondary);
      "
    >
      <span class="truncate">
        正在搜尋：<strong style="color: var(--ink-primary)">「{{ searchQuery.trim() }}」</strong>
      </span>
      <button
        type="button"
        class="font-mono underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer flex-shrink-0"
        style="color: var(--accent)"
        @click="searchQuery = ''"
      >
        清除搜尋
      </button>
    </div>

    <!-- Layout & Sort Controls -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2 flex-wrap">
        <span class="text-xs font-mono" style="color: var(--ink-muted)">版型：</span>
        <div
          class="inline-flex rounded-[2px] p-0.5 border"
          style="border-color: var(--rule-strong); background-color: var(--band-b)"
          role="group"
          aria-label="曲庫版型"
        >
          <button
            type="button"
            class="min-h-[32px] px-3 py-1 text-xs rounded-[2px] border-0 cursor-pointer transition-colors"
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
            class="min-h-[32px] px-3 py-1 text-xs rounded-[2px] border-0 cursor-pointer transition-colors"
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
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <span class="text-xs font-mono" style="color: var(--ink-muted)">排序：</span>
        <div
          class="inline-flex rounded-[2px] p-0.5 border"
          style="border-color: var(--rule-strong); background-color: var(--band-b)"
          role="group"
          aria-label="曲庫排序方式"
        >
          <button
            v-for="opt in sortOptions"
            :key="opt.value"
            type="button"
            class="min-h-[32px] px-3 py-1 text-xs rounded-[2px] border-0 cursor-pointer transition-colors"
            :style="{
              backgroundColor: sortBy === opt.value ? 'var(--bg-elevated)' : 'transparent',
              color: sortBy === opt.value ? 'var(--ink-primary)' : 'var(--ink-muted)',
              fontWeight: sortBy === opt.value ? 600 : 400,
            }"
            :aria-pressed="sortBy === opt.value"
            @click="sortBy = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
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
        <span class="ml-1 font-mono opacity-75">({{ baseSongs.length }})</span>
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
    <SongMasonryGrid v-if="filteredSongs.length > 0" :songs="filteredSongs" :mode="layoutMode" />

    <!-- Empty State -->
    <div
      v-else
      class="py-16 text-center border-t border-b space-y-3"
      style="border-color: var(--rule)"
    >
      <p class="text-sm" style="color: var(--ink-secondary)">
        {{ allSongs.length === 0 ? '目前尚無歌曲紀錄' : '找不到符合搜尋或篩選條件的歌曲' }}
      </p>
      <div class="flex items-center justify-center gap-3">
        <button
          v-if="allSongs.length > 0"
          type="button"
          class="btn-editorial cursor-pointer"
          @click="resetFilters"
        >
          顯示全部曲目
        </button>
        <NuxtLink v-else to="/upload/songs/new" class="btn-editorial-primary no-underline">
          新增第一首歌曲
        </NuxtLink>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import type { SongListRecord } from '~/composables/useDatabase'

type SortKey = 'newest' | 'title'

const sortOptions: Array<{ value: SortKey; label: string }> = [
  { value: 'newest', label: '最新' },
  { value: 'title', label: '歌名' },
]

const route = useRoute()
const { getSongs, searchSongs } = useDatabase()
const { searchQuery } = useSongSearch()

const { data: songsData } = await useAsyncData('songs-catalog', () => getSongs())

const allSongs = computed<SongListRecord[]>(() => songsData.value ?? [])
const serverSearchResults = ref<SongListRecord[] | null>(null)
const selectedArtist = ref('ALL')
const sortBy = ref<SortKey>('newest')
const layoutMode = ref<'masonry' | 'list'>('masonry')

watch(
  () => route.query.q,
  q => {
    if (typeof q === 'string') {
      searchQuery.value = q
    }
  },
  { immediate: true }
)

let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null
let latestSearchToken = 0

watch(searchQuery, value => {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer)
  }

  const trimmed = value.trim()
  if (!trimmed) {
    latestSearchToken++
    serverSearchResults.value = null
    return
  }

  const token = ++latestSearchToken
  searchDebounceTimer = setTimeout(async () => {
    try {
      const results = await searchSongs(trimmed)
      if (token === latestSearchToken) {
        serverSearchResults.value = results
      }
    } catch {
      if (token === latestSearchToken) {
        serverSearchResults.value = null
      }
    }
  }, 220)
})

onBeforeUnmount(() => {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer)
  }
})

const matchesLocalQuery = (song: SongListRecord, query: string): boolean => {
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

const baseSongs = computed<SongListRecord[]>(() => {
  const trimmed = searchQuery.value.trim()
  if (!trimmed) {
    return allSongs.value
  }
  if (serverSearchResults.value !== null) {
    return serverSearchResults.value
  }
  return allSongs.value.filter(song => matchesLocalQuery(song, trimmed))
})

const artistOptions = computed(() => {
  const counts = new Map<string, number>()
  for (const s of baseSongs.value) {
    const name = s.artist?.trim() || '未知歌手'
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
})

watch(artistOptions, options => {
  if (
    selectedArtist.value !== 'ALL' &&
    !options.some(option => option.name === selectedArtist.value)
  ) {
    selectedArtist.value = 'ALL'
  }
})

const filteredSongs = computed<SongListRecord[]>(() => {
  const list = baseSongs.value.filter(song => {
    if (selectedArtist.value === 'ALL') return true
    return (song.artist?.trim() || '未知歌手') === selectedArtist.value
  })

  return [...list].sort((a, b) => {
    if (sortBy.value === 'title') {
      return a.title.localeCompare(b.title, 'ja')
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })
})

const resetFilters = () => {
  searchQuery.value = ''
  selectedArtist.value = 'ALL'
}

useHead({
  title: '曲庫 · 音帖',
})
</script>
