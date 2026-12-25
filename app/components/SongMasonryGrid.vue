<template>
  <div ref="rootRef">
    <!-- Shortest-Column Balanced Waterfall Masonry, positioned by CSS (see the masonry computed) -->
    <div v-if="mode === 'masonry'" class="masonry pt-1">
      <div class="masonry-track relative" :style="masonry.track">
        <article
          v-for="(song, index) in songs"
          :key="song.id"
          class="masonry-card group absolute"
          :style="masonry.cards[index]"
        >
          <NuxtLink :to="`/player/${song.id}`" class="block no-underline">
            <div
              class="cover-frame w-full"
              :class="song.cover_aspect === '1:1' ? 'aspect-square' : 'aspect-video'"
            >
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

            <div class="pt-2 space-y-0.5 min-w-0">
              <h3
                class="text-sm font-semibold truncate group-hover:underline underline-offset-4 text-ink"
              >
                <span lang="ja">{{ song.title }}</span>
              </h3>
              <p class="text-xs truncate text-ink-secondary">
                <span :lang="song.artist ? 'ja' : undefined">{{ song.artist || '未知歌手' }}</span>
                <template v-if="getFirstTranslation(song)">
                  <span class="opacity-55 mx-1" aria-hidden="true">·</span>
                  <span>{{ getFirstTranslation(song) }}</span>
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
        v-for="song in songs"
        :key="song.id"
        :to="`/player/${song.id}`"
        class="group hover-row no-underline grid grid-cols-[72px_minmax(0,1fr)] sm:grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3 sm:gap-4 px-1.5 py-2.5 border-t border-rule last:border-b"
      >
        <div class="cover-frame w-full aspect-video">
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
            class="text-sm font-semibold truncate group-hover:underline underline-offset-4 text-ink"
          >
            {{ song.title }}
          </h3>
          <p class="text-xs truncate text-ink-secondary">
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
          class="hidden sm:block text-xs truncate max-w-[180px] text-ink-muted"
        >
          {{ song.album_title }}
        </div>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SongListRecord } from '~/composables/useDatabase'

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
const { getThumbUrl, advanceThumbFallback, handleThumbLoad, repairBrokenThumbnails } =
  useYouTubeThumbnail()

const getFirstTranslation = (song: SongListRecord): string => {
  const values = Object.values(song.translated_titles || {})
  return values.find(v => typeof v === 'string' && v.trim().length > 0)?.trim() ?? ''
}

// One entry per breakpoint; keep in step with the media queries in <style>
const COLUMN_COUNTS = [2, 3, 4, 5] as const

/**
 * The server cannot know the viewport, so every column count is laid out up front and CSS picks one.
 * That keeps each song in the HTML once, in order, with no reflow after hydration.
 * Cards only come in two heights (16:9 or 1:1 cover plus a fixed caption), so a card's top is
 * "wide cards above" x --wide + "square cards above" x --square.
 */
const masonry = computed(() => {
  const cards: Record<string, number>[] = props.songs.map(() => ({}))
  const track: Record<string, string> = {}

  for (const count of COLUMN_COUNTS) {
    const cols = Array.from({ length: count }, () => ({ weight: 0, wide: 0, square: 0 }))

    props.songs.forEach((song, index) => {
      let target = 0
      for (let i = 1; i < count; i++) {
        if (cols[i]!.weight < cols[target]!.weight) target = i
      }
      const col = cols[target]!
      const isSquare = song.cover_aspect === '1:1'
      Object.assign(cards[index]!, {
        [`--x${count}`]: target,
        [`--w${count}`]: col.wide,
        [`--s${count}`]: col.square,
      })
      if (isSquare) col.square++
      else col.wide++
      col.weight += (isSquare ? 1.28 : 0.84) + (getFirstTranslation(song) ? 0.08 : 0.04)
    })

    const heights = cols.map(c => `${c.wide} * var(--wide) + ${c.square} * var(--square)`)
    track[`--h${count}`] = `max(${heights.join(', ')})`
  }

  return { cards, track }
})

onMounted(() => repairBrokenThumbnails(rootRef.value))

watch([() => props.songs, () => props.mode], () => {
  nextTick(() => repairBrokenThumbnails(rootRef.value))
})
</script>

<style scoped>
.masonry {
  container-type: inline-size;
}

.masonry-track {
  --cols: 2;
  --h: var(--h2);
  --gap: clamp(12px, 1.8vw, 20px);
  --col: calc((100cqw - (var(--cols) - 1) * var(--gap)) / var(--cols));
  /* Caption: pt-2 + title line + space-y-0.5 + artist line */
  --caption: calc(0.5rem + 1.25rem + 0.125rem + 1rem);
  --wide: calc(var(--col) * 9 / 16 + var(--caption) + var(--gap));
  --square: calc(var(--col) + var(--caption) + var(--gap));
  height: calc(var(--h) - var(--gap));
}

.masonry-card {
  --x: var(--x2);
  --w: var(--w2);
  --s: var(--s2);
  width: var(--col);
  left: calc(var(--x) * (var(--col) + var(--gap)));
  top: calc(var(--w) * var(--wide) + var(--s) * var(--square));
}

@media (min-width: 640px) {
  .masonry-track {
    --cols: 3;
    --h: var(--h3);
  }

  .masonry-card {
    --x: var(--x3);
    --w: var(--w3);
    --s: var(--s3);
  }
}

@media (min-width: 1024px) {
  .masonry-track {
    --cols: 4;
    --h: var(--h4);
  }

  .masonry-card {
    --x: var(--x4);
    --w: var(--w4);
    --s: var(--s4);
  }
}

@media (min-width: 1280px) {
  .masonry-track {
    --cols: 5;
    --h: var(--h5);
  }

  .masonry-card {
    --x: var(--x5);
    --w: var(--w5);
    --s: var(--s5);
  }
}
</style>
