<template>
  <div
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
      <template v-else>
        <!-- Method 02: Blue Period Mirror Memory Wall Hero -->
        <section class="pt-7 pb-8 border-b space-y-6" style="border-color: var(--rule-strong)">
          <div
            v-if="linkedCoverItems.length > 0"
            class="mirror-stage"
            :class="{ 'has-active': activeSongId !== null }"
            aria-label="本場演出收錄曲目鏡面記憶牆"
            @pointerleave="activeSongId = null"
          >
            <NuxtLink
              v-for="(entry, idx) in linkedCoverItems"
              :key="entry.id"
              :to="`/player/${entry.song_id}`"
              class="stage-slit"
              :class="{ 'is-highlighted': activeSongId === entry.song_id }"
              :data-num="String(entry.sort_order).padStart(2, '0')"
              :data-order="`#${String(entry.sort_order).padStart(2, '0')} ${entry.display_title}`"
              :style="getSlitStyle(idx)"
              :title="`${entry.display_title} — 前往雙語播放器`"
              @pointerenter="activeSongId = entry.song_id"
              @focus="activeSongId = entry.song_id"
              @blur="activeSongId = null"
            >
              <img
                :src="getThumbUrl(entry.song!.youtube_video_id)"
                :data-yt-thumb="entry.song!.youtube_video_id || undefined"
                :alt="entry.display_title"
                @load="handleThumbLoad($event, entry.song!.youtube_video_id)"
                @error="advanceThumbFallback(entry.song!.youtube_video_id, $event)"
              />
            </NuxtLink>
          </div>

          <!-- Editorial Concert Cover Hero Banner when custom cover is set and no mirror covers exist -->
          <div v-else-if="validCoverUrl" class="concert-cover-hero" aria-label="演出主視覺封面">
            <img
              :src="validCoverUrl"
              :alt="concert.title"
              class="w-full h-full object-cover block"
              @error="coverLoadFailed = true"
            />
            <div
              class="absolute inset-0 pointer-events-none"
              style="
                background: linear-gradient(180deg, transparent 40%, rgba(14, 15, 18, 0.72) 100%);
              "
              aria-hidden="true"
            />
            <div
              class="absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2"
            >
              <span
                class="px-2 py-0.5 text-xs rounded-[var(--radius-control)]"
                style="background: rgba(14, 15, 18, 0.72); color: #fff"
              >
                演出主視覺
              </span>
              <NuxtLink
                :to="`/upload/concerts/new?id=${concert.id}`"
                class="px-3 py-1 text-xs font-medium border rounded-[var(--radius-control)] no-underline transition-opacity hover:opacity-90"
                style="
                  border-color: rgba(255, 255, 255, 0.45);
                  color: #fff;
                  background: rgba(14, 15, 18, 0.65);
                "
              >
                串連曲庫作品 →
              </NuxtLink>
            </div>
          </div>

          <!-- Graceful Fallback Hero when no songs with covers are linked yet -->
          <div
            v-else
            class="mirror-fallback relative overflow-hidden border rounded-[var(--radius-card)] px-6 py-10 sm:py-12"
            style="border-color: var(--rule); background: var(--band-b)"
          >
            <div class="mirror-fallback-bars" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div class="relative z-10 flex flex-wrap items-center justify-between gap-4">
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

          <!-- Concert Header Details -->
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div class="flex items-start gap-4 sm:gap-5 max-w-3xl">
              <div
                v-if="linkedCoverItems.length > 0 && validCoverUrl"
                class="w-20 h-28 sm:w-24 sm:h-32 flex-shrink-0 border rounded-[var(--radius-media)] overflow-hidden"
                style="border-color: var(--rule-strong); background: var(--band-b)"
              >
                <img
                  :src="validCoverUrl"
                  :alt="concert.title"
                  class="w-full h-full object-cover block"
                  @error="coverLoadFailed = true"
                />
              </div>

              <div class="space-y-2.5 min-w-0">
                <div
                  class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono"
                  style="color: var(--accent)"
                >
                  <span>{{ concert.concert_date }}</span>
                  <span v-if="concert.artist" style="color: var(--ink-secondary)"
                    >· {{ concert.artist }}</span
                  >
                  <span v-if="concert.venue" style="color: var(--ink-muted)"
                    >· {{ concert.venue }}</span
                  >
                </div>

                <h1
                  lang="ja"
                  class="font-editorial text-3xl sm:text-4xl font-bold tracking-tight"
                  style="color: var(--ink-primary)"
                >
                  {{ concert.title }}
                </h1>

                <p
                  v-if="concert.note"
                  class="text-sm leading-relaxed border-l-2 pl-3.5"
                  style="border-color: var(--accent); color: var(--ink-secondary)"
                >
                  {{ concert.note }}
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-3 flex-shrink-0">
              <span class="text-xs font-mono" style="color: var(--ink-muted)">
                已串連 {{ linkedCount }} / {{ items.length }} 首
              </span>

              <button
                v-if="linkedCount > 0 && linkedCount < items.length"
                type="button"
                class="chip-editorial"
                :class="{ 'is-active': onlyLinked }"
                :aria-pressed="onlyLinked"
                @click="onlyLinked = !onlyLinked"
              >
                <Check v-if="onlyLinked" class="w-3.5 h-3.5" :stroke-width="1.5" aria-hidden="true" />
                <span>{{ onlyLinked ? '僅顯示可聽曲目' : '篩選可聽曲目' }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- Sectioned Setlist List -->
        <section class="pt-8 space-y-10">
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
              <div
                v-for="item in group.items"
                :key="item.id"
                class="setlist-row"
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
                  class="font-mono text-xs tabular-nums"
                  :style="{ color: item.song_id ? 'var(--accent)' : 'var(--ink-muted)' }"
                >
                  {{ String(item.sort_order).padStart(2, '0') }}
                </span>

                <!-- Thumbnail (uniform 16:9 slot aligned across all rows) -->
                <div class="flex items-center">
                  <div
                    v-if="item.song?.youtube_video_id"
                    class="art-frame w-16 h-9 overflow-hidden flex-shrink-0"
                  >
                    <img
                      :src="getThumbUrl(item.song.youtube_video_id)"
                      :data-yt-thumb="item.song.youtube_video_id || undefined"
                      :alt="item.display_title"
                      loading="lazy"
                      class="w-full h-full object-cover block"
                      @load="handleThumbLoad($event, item.song.youtube_video_id)"
                      @error="advanceThumbFallback(item.song.youtube_video_id, $event)"
                    />
                  </div>
                  <div
                    v-else
                    class="w-16 h-9 flex items-center justify-center border rounded-[var(--radius-media)] text-xs font-mono flex-shrink-0"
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
                  <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <NuxtLink
                      v-if="item.song_id"
                      lang="ja"
                      :to="`/player/${item.song_id}`"
                      class="text-sm sm:text-base font-medium no-underline hover:underline underline-offset-4 truncate"
                      style="color: var(--ink-primary)"
                    >
                      {{ item.display_title }}
                    </NuxtLink>
                    <span
                      v-else
                      lang="ja"
                      class="text-sm sm:text-base truncate"
                      style="color: var(--ink-secondary)"
                    >
                      {{ item.display_title }}
                    </span>

                    <span v-if="item.note" class="text-xs" style="color: var(--ink-muted)">
                      · {{ item.note }}
                    </span>
                  </div>

                  <p
                    v-if="item.song && item.song.title !== item.display_title"
                    class="text-xs mt-0.5 truncate"
                    style="color: var(--ink-muted)"
                  >
                    收錄曲目：<span lang="ja">{{ item.song.title }}</span>
                  </p>
                </div>

                <!-- Action / Archival Status (quiet at rest; accent on hover/sync) -->
                <div class="flex-shrink-0 text-right">
                  <NuxtLink
                    v-if="item.song_id"
                    :to="`/player/${item.song_id}`"
                    class="setlist-play-link no-underline"
                  >
                    <span>播放</span>
                    <span aria-hidden="true">↗</span>
                  </NuxtLink>
                  <span v-else class="text-xs" style="color: var(--ink-muted)">
                    純曲目紀錄
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import type { ConcertItemRecord } from '~/composables/useDatabase'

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
const onlyLinked = ref(false)
const coverLoadFailed = ref(false)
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

const visibleItems = computed(() =>
  onlyLinked.value ? items.value.filter(it => it.song_id !== null) : items.value
)

const groupedSections = computed(() => {
  const groups: Array<{ section: string; items: ConcertItemRecord[] }> = []
  const bySection = new Map<string, ConcertItemRecord[]>()

  for (const item of visibleItems.value) {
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

const getSlitStyle = (idx: number) => {
  const tone = SLIT_TONES[idx % SLIT_TONES.length]!
  return {
    flex: `${tone.flex} 1 0%`,
    '--dy': `${tone.dy}px`,
    '--br': String(tone.br),
    '--ct': String(tone.ct),
    '--sheen': tone.sheen,
  }
}

onMounted(() => {
  repairBrokenThumbnails(pageRootRef.value)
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
.mirror-stage {
  position: relative;
  width: 100%;
  height: 236px;
  overflow: hidden;
  border-radius: var(--radius-card);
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
  }
}

.concert-cover-hero {
  position: relative;
  width: 100%;
  height: 236px;
  overflow: hidden;
  border-radius: var(--radius-card);
  background: var(--band-b);
}

.concert-cover-hero::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
  pointer-events: none;
  z-index: 3;
}

@media (max-width: 720px) {
  .concert-cover-hero {
    height: 164px;
  }
}

.stage-slit {
  position: relative;
  height: 100%;
  overflow: hidden;
  display: block;
  transition:
    flex-grow 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.32s ease,
    opacity 0.32s ease;
}

.stage-slit img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  transition:
    transform 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.35s ease;
  filter: brightness(var(--br, 1)) contrast(var(--ct, 1)) saturate(0.92);
  transform: scale(1.06) translateY(var(--dy, 0px));
}

.stage-slit::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--sheen, transparent);
  transition: opacity 0.3s ease;
}

.stage-slit::before {
  content: attr(data-num);
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - 8px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  z-index: 3;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.2;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
  padding: 2px 4px;
  border-radius: var(--radius-control);
  opacity: 0.78;
  transition:
    opacity 0.2s var(--ease-out),
    background-color 0.2s var(--ease-out);
}

.mirror-stage.has-active .stage-slit:not(.is-highlighted) {
  opacity: 0.46;
}

.mirror-stage .stage-slit.is-highlighted {
  flex-grow: 2.2 !important;
  opacity: 1;
  z-index: 2;
}

.mirror-stage .stage-slit.is-highlighted img {
  filter: brightness(1.02) contrast(1.02) saturate(1);
  transform: scale(1.03) translateY(0);
}

.mirror-stage .stage-slit.is-highlighted::after {
  opacity: 0;
}

.mirror-stage .stage-slit.is-highlighted::before {
  content: attr(data-order);
  left: 8px;
  right: 8px;
  transform: none;
  max-width: calc(100% - 16px);
  padding: 3px 6px;
  color: var(--on-accent);
  text-shadow: none;
  background: var(--accent);
  opacity: 1;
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
  grid-template-columns: 28px 64px 1fr auto;
  gap: 16px;
  align-items: center;
  padding: 12px 8px;
  transition: background-color 0.16s var(--ease-out);
}

.setlist-row.is-linked:hover,
.setlist-row.is-synced {
  background-color: var(--hover-surface);
}

.setlist-play-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-muted);
  border-radius: var(--radius-control);
  transition: color 0.16s var(--ease-out);
}

.setlist-row.is-linked:hover .setlist-play-link,
.setlist-row.is-synced .setlist-play-link,
.setlist-play-link:hover {
  color: var(--accent);
}

@media (max-width: 600px) {
  .setlist-row {
    grid-template-columns: 24px 56px 1fr auto;
    gap: 12px;
    padding: 12px 4px;
  }
}
</style>
