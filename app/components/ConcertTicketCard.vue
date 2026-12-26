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
          class="w-full h-full flex flex-col items-center justify-center gap-2 p-3 text-center"
          style="background: var(--band-b)"
          aria-hidden="true"
        >
          <span class="inline-flex h-6 w-7 gap-0.5 items-end">
            <span class="flex-1 h-4 rounded-[1px]" style="background: var(--rule-strong)" />
            <span class="flex-1 h-6 rounded-[1px]" style="background: var(--accent)" />
            <span class="flex-1 h-5 rounded-[1px]" style="background: var(--ink-muted); opacity: 0.45" />
          </span>
          <span class="font-editorial text-xs" style="color: var(--ink-muted)">
            {{ SITE_NAME }}
          </span>
        </div>
      </div>

      <!-- Center Ticket Body -->
      <div class="ticket-body">
        <div class="space-y-1">
          <component
            :is="headingTag"
            lang="ja"
            class="font-editorial text-xl sm:text-2xl font-bold leading-[1.3] line-clamp-2 group-hover:underline underline-offset-4"
            style="color: var(--ink-primary)"
          >
            {{ concert.title }}
          </component>

          <p v-if="concert.note" class="text-xs line-clamp-1" style="color: var(--ink-secondary)">
            {{ concert.note }}
          </p>
        </div>

        <div
          v-if="visiblePreviewSongs.length > 0"
          ref="songStripRef"
          class="ticket-songs"
          aria-hidden="true"
        >
          <span
            v-for="song in visiblePreviewSongs"
            :key="song.id"
            class="ticket-song-thumb"
            :class="{ 'is-square': song.cover_aspect === '1:1' }"
            :title="song.title"
          >
            <img
              :src="getThumbUrl(song.youtube_video_id)"
              :data-yt-thumb="song.youtube_video_id || undefined"
              alt=""
              loading="lazy"
              @load="handleThumbLoad($event, song.youtube_video_id)"
              @error="advanceThumbFallback(song.youtube_video_id, $event)"
            />
          </span>
          <span v-if="remainingCount > 0" class="ticket-song-more">
            還有 {{ remainingCount }} 首
          </span>
        </div>

        <!-- Ticket Metadata Fields -->
        <div class="ticket-fields">
          <div class="min-w-0">
            <p class="text-[11px] font-mono tracking-[0.06em]" style="color: var(--ink-muted)">
              ARTIST / 演出
            </p>
            <p
              :lang="concert.artist ? 'ja' : undefined"
              class="text-xs sm:text-sm font-medium truncate mt-0.5"
              style="color: var(--ink-primary)"
            >
              {{ concert.artist || '現場演出' }}
            </p>
          </div>

          <div class="min-w-0">
            <p class="text-[11px] font-mono tracking-[0.06em]" style="color: var(--ink-muted)">
              VENUE / 場館
            </p>
            <p
              :lang="concert.venue ? 'ja' : undefined"
              class="text-xs sm:text-sm font-medium truncate mt-0.5"
              style="color: var(--ink-primary)"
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
        <p class="font-editorial text-2xl font-bold leading-none tabular-nums" style="color: var(--accent)">
          {{ formattedMonthDay }}
        </p>
        <p class="text-xs font-mono mt-1.5" style="color: var(--ink-muted)">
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
          <span class="text-xs" style="color: var(--ink-muted)">{{ serialCode }}</span>
          <span class="ticket-cta text-xs font-medium" style="color: var(--accent)">
            進入場刊 ↗
          </span>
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
  // Keep SSR and initial client hydration identical to prevent Vue from reusing a thumb <span> for .ticket-song-more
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
.ticket-songs {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 2px;
  overflow: hidden;
}

.ticket-song-thumb {
  position: relative;
  width: 64px;
  height: 36px;
  border-radius: var(--radius-media);
  overflow: hidden;
  flex-shrink: 0;
  background: var(--band-b);
}

.ticket-song-thumb::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
}

.ticket-song-thumb.is-square {
  width: 36px;
}

.ticket-song-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ticket-song-more {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--ink-muted);
  white-space: nowrap;
}

@media (max-width: 767px) {
  .ticket-song-thumb {
    width: 57px;
    height: 32px;
  }

  .ticket-song-thumb.is-square {
    width: 32px;
  }
}
</style>
