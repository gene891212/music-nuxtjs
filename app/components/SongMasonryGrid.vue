<template>
  <div ref="rootRef">
    <!-- Shortest-Column Balanced Waterfall Masonry -->
    <div v-if="mode === 'masonry'" class="masonry-grid flex items-start pt-1">
      <div
        v-for="(col, colIdx) in columns"
        :key="colIdx"
        class="masonry-col flex-1 min-w-0 flex flex-col"
      >
        <article v-for="item in col" :key="item.song.id" class="group w-full min-w-0">
          <NuxtLink :to="`/player/${item.song.id}`" class="block no-underline">
            <div
              class="art-frame w-full"
              :class="item.song.cover_aspect === '1:1' ? 'aspect-square' : 'aspect-video'"
            >
                <img
                  :src="getThumbUrl(item.song.youtube_video_id)"
                  :data-yt-thumb="item.song.youtube_video_id || undefined"
                  :alt="item.song.title"
                  loading="lazy"
                  class="group-hover:opacity-90"
                  @load="handleThumbLoad($event, item.song.youtube_video_id)"
                  @error="advanceThumbFallback(item.song.youtube_video_id, $event)"
                />
            </div>

            <div class="pt-2 space-y-0.5 min-w-0">
              <h3
                class="text-sm font-semibold truncate group-hover:underline underline-offset-4"
                style="color: var(--ink-primary)"
              >
                <span class="font-mono text-xs mr-1.5" style="color: var(--accent)">
                  {{ String(item.index + 1).padStart(2, '0') }}
                </span>
                <span lang="ja">{{ item.song.title }}</span>
              </h3>
              <p class="text-xs truncate" style="color: var(--ink-secondary)">
                <span :lang="item.song.artist ? 'ja' : undefined">{{
                  item.song.artist || '未知歌手'
                }}</span>
                <template v-if="getFirstTranslation(item.song)">
                  <span class="opacity-55 mx-1" aria-hidden="true">·</span>
                  <span>{{ getFirstTranslation(item.song) }}</span>
                </template>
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
        class="song-list-row group hover-row no-underline"
      >
        <span class="song-list-idx font-mono text-xs" style="color: var(--accent)">
          {{ String(idx + 1).padStart(2, '0') }}
        </span>
        <div class="art-frame w-full aspect-video">
          <img
            :src="getThumbUrl(song.youtube_video_id)"
            :data-yt-thumb="song.youtube_video_id || undefined"
            :alt="song.title"
            loading="lazy"
            class="group-hover:opacity-90"
            @load="handleThumbLoad($event, song.youtube_video_id)"
            @error="advanceThumbFallback(song.youtube_video_id, $event)"
          />
        </div>
        <div class="min-w-0">
          <h3
            lang="ja"
            class="text-sm font-semibold truncate group-hover:underline underline-offset-4"
            style="color: var(--ink-primary)"
          >
            {{ song.title }}
          </h3>
          <p class="text-xs truncate" style="color: var(--ink-secondary)">
            <span :lang="song.artist ? 'ja' : undefined">{{ song.artist || '未知歌手' }}</span>
            <template v-if="getFirstTranslation(song)">
              <span class="opacity-55 mx-1" aria-hidden="true">·</span>
              <span>{{ getFirstTranslation(song) }}</span>
            </template>
          </p>
        </div>
        <div
          v-if="song.album_title"
          lang="ja"
          class="hidden sm:block text-xs truncate max-w-[180px]"
          style="color: var(--ink-muted)"
        >
          {{ song.album_title }}
        </div>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SongListRecord } from '~/composables/useDatabase'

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

const rootRef = ref<HTMLElement | null>(null)
const columnCount = ref(5)
const { getThumbUrl, advanceThumbFallback, handleThumbLoad, repairBrokenThumbnails } =
  useYouTubeThumbnail()

const getFirstTranslation = (song: SongListRecord): string => {
  const values = Object.values(song.translated_titles || {})
  return values.find(v => typeof v === 'string' && v.trim().length > 0)?.trim() ?? ''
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

let mqXl: MediaQueryList | null = null
let mqLg: MediaQueryList | null = null
let mqSm: MediaQueryList | null = null

const syncColumnCount = () => {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(min-width: 1280px)').matches) {
    columnCount.value = 5
  } else if (window.matchMedia('(min-width: 1024px)').matches) {
    columnCount.value = 4
  } else if (window.matchMedia('(min-width: 640px)').matches) {
    columnCount.value = 3
  } else {
    columnCount.value = 2
  }
}

onMounted(() => {
  syncColumnCount()
  mqXl = window.matchMedia('(min-width: 1280px)')
  mqLg = window.matchMedia('(min-width: 1024px)')
  mqSm = window.matchMedia('(min-width: 640px)')
  mqXl.addEventListener('change', syncColumnCount)
  mqLg.addEventListener('change', syncColumnCount)
  mqSm.addEventListener('change', syncColumnCount)
  repairBrokenThumbnails(rootRef.value)
})

watch([() => props.songs, () => props.mode], () => {
  nextTick(() => repairBrokenThumbnails(rootRef.value))
})

onBeforeUnmount(() => {
  mqXl?.removeEventListener('change', syncColumnCount)
  mqLg?.removeEventListener('change', syncColumnCount)
  mqSm?.removeEventListener('change', syncColumnCount)
})
</script>

<style scoped>
.masonry-grid {
  --masonry-gap: clamp(12px, 1.8vw, 20px);
  gap: var(--masonry-gap);
}

.masonry-col {
  gap: var(--masonry-gap);
}

/* List mode: Mobile (no index, 72px thumb) + Desktop (34px + 72px + 1fr + auto) */
.song-list-row {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 10px 6px;
  border-top: 1px solid var(--rule);
}

.song-list-row:last-child {
  border-bottom: 1px solid var(--rule);
}

.song-list-idx {
  display: none;
}

@media (min-width: 640px) {
  .song-list-row {
    grid-template-columns: 34px 72px minmax(0, 1fr) auto;
    gap: 16px;
  }

  .song-list-idx {
    display: block;
  }
}
</style>
