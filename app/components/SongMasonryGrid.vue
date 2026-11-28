<template>
  <!-- Shortest-Column Balanced Waterfall Masonry -->
  <div v-if="mode === 'masonry'" class="flex items-start gap-4 sm:gap-5 pt-1">
    <div
      v-for="(col, colIdx) in columns"
      :key="colIdx"
      class="flex-1 min-w-0 flex flex-col gap-6 sm:gap-7"
    >
      <article v-for="item in col" :key="item.song.id" class="group">
        <NuxtLink :to="`/player/${item.song.id}`" class="block no-underline">
          <div
            class="art-frame w-full"
            :class="item.song.cover_aspect === '1:1' ? 'aspect-square' : 'aspect-video'"
          >
            <img
              :src="getThumbUrl(item.song.youtube_video_id)"
              :alt="item.song.title"
              loading="lazy"
              class="group-hover:scale-[1.03]"
              @error="advanceThumbFallback(item.song.youtube_video_id)"
            />
          </div>

          <div class="pt-2.5 space-y-0.5 min-w-0">
            <h3
              class="text-sm font-semibold truncate group-hover:underline underline-offset-4"
              style="color: var(--ink-primary)"
            >
              <span class="font-mono-code text-[11px] mr-1.5" style="color: var(--accent)">
                {{ String(item.index + 1).padStart(2, '0') }}
              </span>
              {{ item.song.title }}
            </h3>
            <p class="text-xs truncate" style="color: var(--ink-secondary)">
              {{ formatSubtitle(item.song) }}
            </p>
          </div>
        </NuxtLink>
      </article>
    </div>
  </div>

  <!-- Dense Editorial Index Rows -->
  <div v-else class="pt-1">
    <NuxtLink
      v-for="(song, idx) in songs"
      :key="song.id"
      :to="`/player/${song.id}`"
      class="group grid grid-cols-[28px_56px_1fr] sm:grid-cols-[34px_64px_1fr_auto] items-center gap-3 sm:gap-4 py-2.5 px-1.5 border-t last:border-b no-underline transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
      style="border-color: var(--rule)"
    >
      <span class="font-mono-code text-xs" style="color: var(--accent)">
        {{ String(idx + 1).padStart(2, '0') }}
      </span>
      <div class="art-frame w-full aspect-video">
        <img
          :src="getThumbUrl(song.youtube_video_id)"
          :alt="song.title"
          loading="lazy"
          @error="advanceThumbFallback(song.youtube_video_id)"
        />
      </div>
      <div class="min-w-0">
        <h3
          class="text-sm font-semibold truncate group-hover:underline underline-offset-4"
          style="color: var(--ink-primary)"
        >
          {{ song.title }}
        </h3>
        <p class="text-xs truncate" style="color: var(--ink-secondary)">
          {{ formatSubtitle(song) }}
        </p>
      </div>
      <div
        v-if="song.album_title"
        class="hidden sm:block text-[11px] truncate max-w-[180px]"
        style="color: var(--ink-muted)"
      >
        {{ song.album_title }}
      </div>
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
import type { SongListRecord } from '~/composables/useDatabase'
import { getYouTubeThumbnail, getYouTubeThumbnailFallbacks } from '~/utils/youtube'

interface ColumnEntry {
  song: SongListRecord
  index: number
}

const props = withDefaults(
  defineProps<{
    songs: SongListRecord[]
    mode?: 'masonry' | 'list'
  }>(),
  {
    mode: 'masonry',
  }
)

const columnCount = ref(4)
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

const formatSubtitle = (song: SongListRecord): string => {
  const parts: string[] = [song.artist || '未知歌手']
  const trans = getFirstTranslation(song)
  if (trans) parts.push(trans)
  return parts.join(' · ')
}

const columns = computed<ColumnEntry[][]>(() => {
  const count = Math.max(1, columnCount.value)
  const cols: ColumnEntry[][] = Array.from({ length: count }, () => [])
  const heights = Array.from({ length: count }, () => 0)

  props.songs.forEach((song, index) => {
    let shortestIdx = 0
    for (let i = 1; i < count; i++) {
      if (heights[i]! < heights[shortestIdx]!) {
        shortestIdx = i
      }
    }
    cols[shortestIdx]!.push({ song, index })
    const coverWeight = song.cover_aspect === '1:1' ? 1.28 : 0.84
    const captionWeight = getFirstTranslation(song) ? 0.08 : 0.04
    heights[shortestIdx]! += coverWeight + captionWeight
  })

  return cols
})

let mqLg: MediaQueryList | null = null
let mqSm: MediaQueryList | null = null

const syncColumnCount = () => {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(min-width: 1024px)').matches) {
    columnCount.value = 4
  } else if (window.matchMedia('(min-width: 640px)').matches) {
    columnCount.value = 3
  } else {
    columnCount.value = 2
  }
}

onMounted(() => {
  syncColumnCount()
  mqLg = window.matchMedia('(min-width: 1024px)')
  mqSm = window.matchMedia('(min-width: 640px)')
  mqLg.addEventListener('change', syncColumnCount)
  mqSm.addEventListener('change', syncColumnCount)
})

onBeforeUnmount(() => {
  mqLg?.removeEventListener('change', syncColumnCount)
  mqSm?.removeEventListener('change', syncColumnCount)
})
</script>
