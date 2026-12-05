<template>
  <div
    class="concert-stage-page min-h-screen"
    style="background: var(--bg-clean); color: var(--ink-primary)"
  >
    <div class="max-w-[1320px] mx-auto px-4 sm:px-7 pt-7 pb-20">
      <!-- Top Breadcrumb & Actions -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 pb-5 border-b"
        style="border-color: var(--rule)"
      >
        <NuxtLink
          to="/concerts"
          class="inline-flex items-center gap-2 text-xs font-mono tracking-wider hover:underline underline-offset-4"
          style="color: var(--ink-secondary)"
        >
          <span>←</span>
          <span>返回現場歌單典藏</span>
        </NuxtLink>

        <NuxtLink
          v-if="concert"
          :to="`/upload/concerts/new?id=${concert.id}`"
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border rounded-[var(--radius-control)] transition-colors hover:opacity-85"
          style="
            border-color: var(--rule-strong);
            color: var(--ink-primary);
            background: var(--bg-elevated, var(--band-a));
          "
        >
          <span>編輯歌單</span>
          <span style="color: var(--accent)">↗</span>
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
        <p class="text-xs font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
          CONCERT NOT FOUND
        </p>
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
              :data-order="`#${String(entry.sort_order).padStart(2, '0')} ${entry.display_title}`"
              :style="getSlitStyle(idx)"
              :title="`${entry.display_title} — 點擊前往雙語播放器`"
              @pointerenter="activeSongId = entry.song_id"
              @focus="activeSongId = entry.song_id"
              @blur="activeSongId = null"
            >
              <img
                :src="getYouTubeThumbnail(entry.song!.youtube_video_id, 'maxres')"
                :alt="entry.display_title"
                @error="handleThumbError($event, entry.song!.youtube_video_id)"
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
                class="px-2 py-0.5 text-[11px] font-mono tracking-[0.14em] uppercase rounded-[var(--radius-control)]"
                style="background: rgba(14, 15, 18, 0.72); color: #fff"
              >
                CONCERT COVER · 演出主視覺
              </span>
              <NuxtLink
                :to="`/upload/concerts/new?id=${concert.id}`"
                class="px-3 py-1 text-xs font-medium border rounded-[var(--radius-control)] transition-opacity hover:opacity-90"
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
            <div class="mirror-fallback-glow" aria-hidden="true" />
            <div class="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div class="space-y-1.5">
                <p
                  class="text-[11px] font-mono tracking-[0.14em] uppercase"
                  style="color: var(--accent)"
                >
                  ARCHIVAL SETLIST · 曲序文字典藏
                </p>
                <p class="text-sm" style="color: var(--ink-secondary)">
                  本場尚未串連具 YouTube 封面的曲庫作品，目前以純曲序典藏模式呈現。
                </p>
              </div>
              <NuxtLink
                :to="`/upload/concerts/new?id=${concert.id}`"
                class="px-3.5 py-2 text-xs font-medium border rounded-[var(--radius-control)]"
                style="
                  border-color: var(--accent);
                  color: var(--accent);
                  background: var(--accent-soft);
                "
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
              <div
                class="text-xs font-mono px-3 py-1.5 border rounded-[var(--radius-control)]"
                style="border-color: var(--rule); color: var(--ink-secondary)"
              >
                已串連 {{ linkedCount }} / {{ items.length }} 首可聽
              </div>

              <button
                v-if="linkedCount > 0 && linkedCount < items.length"
                type="button"
                class="px-3 py-1.5 text-xs border rounded-[var(--radius-control)] cursor-pointer transition-colors"
                :style="{
                  borderColor: onlyLinked ? 'var(--accent)' : 'var(--rule-strong)',
                  background: onlyLinked ? 'var(--accent-soft)' : 'transparent',
                  color: onlyLinked ? 'var(--accent)' : 'var(--ink-secondary)',
                }"
                @click="onlyLinked = !onlyLinked"
              >
                {{ onlyLinked ? '✓ 僅顯示可聽曲目' : '顯示完整演出曲序' }}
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
              <h2
                class="text-xs font-mono tracking-[0.14em] uppercase"
                style="color: var(--accent)"
              >
                {{ group.section }}
              </h2>
              <span class="text-xs font-mono" style="color: var(--ink-muted)">
                {{ group.items.length }} TRACKS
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

                <!-- Thumbnail -->
                <div class="flex items-center justify-center">
                  <div
                    v-if="item.song?.youtube_video_id"
                    class="art-frame overflow-hidden"
                    :class="
                      item.song.cover_aspect === '1:1' ? 'w-10 aspect-square' : 'w-16 aspect-video'
                    "
                  >
                    <img
                      :src="getYouTubeThumbnail(item.song.youtube_video_id, 'maxres')"
                      :alt="item.display_title"
                      loading="lazy"
                      class="w-full h-full object-cover block"
                      @error="handleThumbError($event, item.song.youtube_video_id)"
                    />
                  </div>
                  <div
                    v-else
                    class="w-16 h-9 flex items-center justify-center border rounded-[var(--radius-media)] text-[11px] font-mono"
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
                  <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <NuxtLink
                      v-if="item.song_id"
                      lang="ja"
                      :to="`/player/${item.song_id}`"
                      class="text-sm sm:text-base font-semibold hover:underline underline-offset-4 truncate"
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
                    class="text-[11px] mt-0.5 truncate"
                    style="color: var(--ink-muted)"
                  >
                    收錄曲目：<span lang="ja">{{ item.song.title }}</span>
                  </p>
                </div>

                <!-- Action / Archival Status -->
                <div class="flex-shrink-0 text-right">
                  <NuxtLink
                    v-if="item.song_id"
                    :to="`/player/${item.song_id}`"
                    class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono border rounded-[var(--radius-control)] transition-colors"
                    style="
                      border-color: var(--accent);
                      color: var(--accent);
                      background: var(--accent-soft);
                    "
                  >
                    <span>進入播放器 ↗</span>
                  </NuxtLink>
                  <span
                    v-else
                    class="inline-block px-2 py-0.5 text-[11px] font-mono border rounded-[var(--radius-control)]"
                    style="border-color: var(--rule); color: var(--ink-muted)"
                  >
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
import type { ConcertItemRecord } from '~/composables/useDatabase'
import { getYouTubeThumbnail } from '~/utils/youtube'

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

const activeSongId = ref<number | null>(null)
const onlyLinked = ref(false)
const coverLoadFailed = ref(false)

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

const handleThumbError = (event: Event, videoId: string | null) => {
  const img = event.target as HTMLImageElement | null
  if (!img || !videoId) return
  const fallback = getYouTubeThumbnail(videoId, 'default')
  if (img.src !== fallback) {
    img.src = fallback
  }
}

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
  content: attr(data-order);
  position: absolute;
  bottom: 8px;
  left: 8px;
  right: 8px;
  max-width: max-content;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  z-index: 3;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  color: #fff;
  background: rgba(14, 15, 18, 0.66);
  padding: 2px 6px;
  border-radius: var(--radius-control);
  opacity: 0.85;
  transition:
    opacity 0.2s ease,
    background-color 0.2s ease;
}

.mirror-stage.has-active .stage-slit:not(.is-highlighted) {
  opacity: 0.46;
}

.mirror-stage .stage-slit.is-highlighted {
  flex-grow: 1.9 !important;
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
  background: var(--accent);
  opacity: 1;
}

.mirror-fallback-glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse 65% 80% at 22% 40%, var(--accent-soft), transparent 70%);
}

.setlist-row {
  display: grid;
  grid-template-columns: 28px 64px 1fr auto;
  gap: 14px;
  align-items: center;
  padding: 11px 8px;
  transition: background-color 0.15s ease;
}

.setlist-row.is-linked:hover,
.setlist-row.is-synced {
  background-color: var(--accent-soft);
}

@media (max-width: 600px) {
  .setlist-row {
    grid-template-columns: 24px 52px 1fr auto;
    gap: 10px;
    padding: 10px 4px;
  }
}
</style>
