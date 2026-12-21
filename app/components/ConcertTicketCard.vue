<template>
  <NuxtLink :to="`/concerts/${concert.id}`" class="ticket-stub group block no-underline text-left">
    <div ref="ticketMainRef" class="ticket-main">
      <!-- Decorative cover. The title below names the link. -->
      <div class="ticket-spine">
        <img
          v-if="ticketCoverUrl"
          :src="ticketCoverUrl"
          alt=""
          loading="lazy"
          @error="coverFailed = true"
        />
        <img
          v-else-if="leadVideoId"
          :src="getThumbUrl(leadVideoId)"
          :data-yt-thumb="leadVideoId || undefined"
          alt=""
          loading="lazy"
          @load="handleThumbLoad($event, leadVideoId)"
          @error="advanceThumbFallback(leadVideoId, $event)"
        />
        <div
          v-else
          class="w-full h-full flex flex-col items-center justify-center gap-2 p-3 text-center bg-band-b"
          aria-hidden="true"
        >
          <span class="inline-flex h-6 w-7 gap-0.5 items-end">
            <span class="flex-1 h-4 rounded-[1px] bg-rule-strong" />
            <span class="flex-1 h-6 rounded-[1px] bg-accent" />
            <span class="flex-1 h-5 rounded-[1px] bg-ink-muted opacity-45" />
          </span>
          <span class="font-editorial text-xs text-ink-muted">音帖</span>
        </div>
      </div>

      <!-- Center Ticket Body -->
      <div class="ticket-body">
        <div class="space-y-1">
          <component
            :is="headingTag"
            lang="ja"
            class="font-editorial text-xl sm:text-2xl font-bold leading-[1.3] line-clamp-2 group-hover:underline underline-offset-4 text-ink"
          >
            {{ concert.title }}
          </component>

          <p v-if="concert.note" class="text-xs line-clamp-1 text-ink-secondary">
            {{ concert.note }}
          </p>
        </div>

        <div
          v-if="visiblePreviewSongs.length > 0"
          ref="songStripRef"
          class="flex items-center gap-2 pt-0.5 overflow-hidden"
          aria-hidden="true"
        >
          <span
            v-for="song in visiblePreviewSongs"
            :key="song.id"
            class="ticket-song-thumb relative h-8 md:h-9 rounded-media overflow-hidden flex-shrink-0 bg-band-b"
            :class="song.cover_aspect === '1:1' ? 'w-8 md:w-9' : 'w-[57px] md:w-16'"
            :title="song.title"
          >
            <img
              :src="getThumbUrl(song.youtube_video_id)"
              :data-yt-thumb="song.youtube_video_id || undefined"
              alt=""
              loading="lazy"
              class="w-full h-full object-cover block"
              @load="handleThumbLoad($event, song.youtube_video_id)"
              @error="advanceThumbFallback(song.youtube_video_id, $event)"
            />
          </span>
          <span
            v-if="remainingCount > 0"
            class="flex-shrink-0 text-xs text-ink-muted whitespace-nowrap"
          >
            還有 {{ remainingCount }} 首
          </span>
        </div>

        <!-- Ticket Metadata Fields -->
        <div class="ticket-fields">
          <div class="min-w-0">
            <p class="text-label font-mono tracking-[0.06em] text-ink-muted">ARTIST / 演出</p>
            <p
              :lang="concert.artist ? 'ja' : undefined"
              class="text-xs sm:text-sm font-medium truncate mt-0.5 text-ink"
            >
              {{ concert.artist || '現場演出' }}
            </p>
          </div>

          <div class="min-w-0">
            <p class="text-label font-mono tracking-[0.06em] text-ink-muted">VENUE / 場館</p>
            <p
              :lang="concert.venue ? 'ja' : undefined"
              class="text-xs sm:text-sm font-medium truncate mt-0.5 text-ink"
            >
              {{ concert.venue || '未標註場館' }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Right Perforated Stub -->
    <div class="ticket-stub-right">
      <div>
        <p class="font-editorial text-2xl font-bold leading-none tabular-nums text-accent">
          {{ formattedMonthDay }}
        </p>
        <p class="text-xs font-mono mt-1.5 text-ink-muted">
          {{ formattedYear }} · {{ concert.linked_count ?? 0 }}/{{ concert.item_count ?? 0 }} 首
        </p>
      </div>

      <div class="ticket-stub-footer">
        <div
          v-if="qrData"
          class="ticket-qr"
          :title="`手機掃描開啟：${concertUrl}`"
          aria-hidden="true"
        >
          <svg
            :viewBox="`0 0 ${qrData.size} ${qrData.size}`"
            shape-rendering="crispEdges"
            class="w-full h-full block"
          >
            <rect width="100%" height="100%" fill="#ffffff" />
            <path :d="qrData.path" fill="#141518" />
          </svg>
        </div>

        <div class="ticket-stub-action font-mono">
          <span class="text-xs text-ink-muted">{{ serialCode }}</span>
          <span class="ticket-cta text-xs font-medium text-accent"> 進入場刊 ↗ </span>
        </div>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import { encode } from 'uqr'
import type { ConcertRecord } from '~/composables/useDatabase'

const props = withDefaults(
  defineProps<{
    concert: ConcertRecord
    serialIndex?: number
    headingTag?: 'h2' | 'h3'
  }>(),
  {
    serialIndex: 0,
    headingTag: 'h2',
  }
)

const ticketMainRef = ref<HTMLElement | null>(null)
const coverFailed = ref(false)
const { getThumbUrl, advanceThumbFallback, handleThumbLoad, repairBrokenThumbnails } =
  useYouTubeThumbnail()

watch(
  () => props.concert.cover_image_url,
  () => {
    coverFailed.value = false
  }
)

const ticketCoverUrl = computed(() =>
  !coverFailed.value && props.concert.cover_image_url?.trim()
    ? props.concert.cover_image_url.trim()
    : null
)

const previewSongs = computed(() => props.concert.preview_songs ?? [])
const totalPreviewableSongs = computed(() =>
  Math.max(props.concert.linked_count ?? 0, previewSongs.value.length)
)
const isHydrated = ref(false)
const songStripRef = ref<HTMLElement | null>(null)
const { width: songStripWidth } = useElementSize(songStripRef)
const isMobileTicket = useMediaQuery('(max-width: 767px)')

const songPreviewLimit = computed(() => {
  const list = previewSongs.value
  if (list.length === 0) return 0
  // Keep SSR and initial client hydration identical to prevent Vue from reusing a thumb <span> for the "還有 N 首" label
  if (!isHydrated.value || !songStripWidth.value) return Math.min(list.length, 4)

  const gap = 8
  const wideWidth = isMobileTicket.value ? 57 : 64
  const squareWidth = isMobileTicket.value ? 32 : 36
  const remainingLabelWidth = 76
  const maxWidth = songStripWidth.value

  const getItemWidth = (idx: number) =>
    list[idx]?.cover_aspect === '1:1' ? squareWidth : wideWidth

  if (totalPreviewableSongs.value <= list.length) {
    let totalWidth = 0
    for (let i = 0; i < list.length; i++) {
      totalWidth += (i > 0 ? gap : 0) + getItemWidth(i)
    }
    if (totalWidth <= maxWidth) return list.length
  }

  const budget = Math.max(0, maxWidth - remainingLabelWidth - gap)
  let usedWidth = 0
  let count = 0
  for (let i = 0; i < list.length; i++) {
    const nextWidth = (i > 0 ? gap : 0) + getItemWidth(i)
    if (usedWidth + nextWidth > budget) break
    usedWidth += nextWidth
    count += 1
  }

  return Math.max(1, count)
})

const visiblePreviewSongs = computed(() => previewSongs.value.slice(0, songPreviewLimit.value))
const remainingCount = computed(
  () => totalPreviewableSongs.value - visiblePreviewSongs.value.length
)

const leadVideoId = computed(
  () => previewSongs.value.find(song => Boolean(song.youtube_video_id))?.youtube_video_id ?? null
)

onMounted(() => {
  isHydrated.value = true
  repairBrokenThumbnails(ticketMainRef.value)
})

const formattedYear = computed(() => {
  const match = props.concert.concert_date.match(/(\d{4})/)
  return match?.[1] ?? 'LIVE'
})

const formattedMonthDay = computed(() => {
  const match = props.concert.concert_date.match(/\d{4}[-./](\d{1,2})[-./](\d{1,2})/)
  if (match) {
    return `${match[1]!.padStart(2, '0')}.${match[2]!.padStart(2, '0')}`
  }
  return props.concert.concert_date.slice(0, 10)
})

const requestUrl = useRequestURL()

const concertUrl = computed(() => new URL(`/concerts/${props.concert.id}`, requestUrl.origin).href)

const qrData = computed(() => {
  const url = concertUrl.value
  if (!url) return null
  const { size, data } = encode(url, { ecc: 'M', border: 2 })
  const commands: string[] = []
  for (let y = 0; y < size; y++) {
    const row = data[y]
    if (!row) continue
    for (let x = 0; x < size; x++) {
      if (row[x]) {
        commands.push(`M${x} ${y}h1v1h-1z`)
      }
    }
  }
  return { size, path: commands.join('') }
})

const serialCode = computed(() => {
  const compact = props.concert.concert_date.replace(/[^0-9]/g, '').slice(0, 8) || 'LIVE'
  return `${compact}-${String(props.concert.id).padStart(2, '0')}`
})
</script>

<style scoped>
/* Method 05 Commemorative Admission Ticket & Perforated Stub */
.ticket-stub {
  --ticket-h: 232px;
  position: relative;
  width: 100%;
  height: var(--ticket-h);
  display: grid;
  grid-template-columns: 1fr 216px;
  background: var(--bg-elevated);
  border: 1px solid var(--rule);
  border-radius: var(--radius-card);
  box-shadow: var(--cover-shadow);
  transition: border-color 0.16s var(--ease-out);
}

.ticket-stub:hover {
  border-color: var(--rule-strong);
}

.ticket-main {
  display: grid;
  grid-template-columns: var(--ticket-h) minmax(0, 1fr);
  min-width: 0;
  height: 100%;
}

/* Full-bleed exact 1:1 cover flush with the left ticket edge */
.ticket-spine {
  position: relative;
  width: var(--ticket-h);
  height: 100%;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: calc(var(--radius-card) - 1px) 0 0 calc(var(--radius-card) - 1px);
  background: var(--band-b);
}

.ticket-spine img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}

.ticket-spine::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  box-shadow: inset -1px 0 0 var(--cover-edge);
}

.ticket-body {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  min-height: 0;
}

.ticket-fields {
  display: grid;
  grid-template-columns: minmax(120px, 1fr) minmax(0, 2fr);
  gap: 12px 24px;
  padding-top: 12px;
  border-top: 1px solid var(--rule);
}

.ticket-stub-right {
  position: relative;
  padding: 16px 18px;
  border-left: 1px dashed var(--rule-strong);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}

.ticket-cta {
  display: inline-block;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.ticket-stub:hover .ticket-cta {
  transform: translateX(2px);
}

.ticket-stub-right::before,
.ticket-stub-right::after {
  content: '';
  position: absolute;
  left: -9px;
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  background: var(--bg-clean);
  border: 1px solid var(--rule);
  z-index: 2;
  pointer-events: none;
}

.ticket-stub-right::before {
  top: -9px;
  border-top-color: transparent;
  border-left-color: transparent;
  border-right-color: transparent;
}

.ticket-stub-right::after {
  bottom: -9px;
  border-bottom-color: transparent;
  border-left-color: transparent;
  border-right-color: transparent;
}

.ticket-stub-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.ticket-qr {
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  border-radius: var(--radius-control);
  overflow: hidden;
  border: 1px solid var(--cover-edge);
  background: #ffffff;
}

.ticket-stub-action {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  min-width: 0;
}

@media (max-width: 1023px) {
  .ticket-stub {
    --ticket-h: 212px;
  }

  .ticket-body {
    padding: 14px 16px;
  }
}

@media (max-width: 767px) {
  .ticket-stub {
    height: auto;
    grid-template-columns: 1fr;
  }

  .ticket-main {
    height: auto;
    grid-template-columns: minmax(0, 1fr);
  }

  .ticket-spine {
    width: 100%;
    height: auto;
    aspect-ratio: 2 / 1;
    border-radius: calc(var(--radius-card) - 1px) calc(var(--radius-card) - 1px) 0 0;
  }

  .ticket-spine::after {
    box-shadow: inset 0 -1px 0 var(--cover-edge);
  }

  .ticket-body {
    padding: 14px;
  }

  .ticket-fields {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    gap: 12px 16px;
  }

  .ticket-stub-right {
    border-left: 0;
    border-top: 1px dashed var(--rule-strong);
    flex-direction: row;
    align-items: center;
    padding: 12px 16px;
  }

  .ticket-stub-right::before,
  .ticket-stub-right::after {
    top: -9px;
    bottom: auto;
    border-color: transparent;
  }

  .ticket-stub-right::before {
    left: -9px;
    right: auto;
    border-right-color: var(--rule);
  }

  .ticket-stub-right::after {
    left: auto;
    right: -9px;
    border-left-color: var(--rule);
  }

  .ticket-qr {
    display: none;
  }

  .ticket-stub-footer {
    align-items: center;
  }
}

/* Hairline cover edge over the thumbnail */
.ticket-song-thumb::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
}
</style>
