<template>
  <NuxtLink :to="`/concerts/${concert.id}`" class="ticket-stub group block no-underline text-left">
    <div class="ticket-main">
      <!-- Square cover. Decorative: the link's name comes from the title below. -->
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
          alt=""
          loading="lazy"
          @error="advanceThumbFallback(leadVideoId)"
        />
        <div
          v-else
          class="w-full h-full flex flex-col items-center justify-center p-2 text-center"
          style="background: var(--band-b)"
          aria-hidden="true"
        >
          <span class="font-mono text-[11px] tracking-[0.14em]" style="color: var(--accent)">
            LIVE
          </span>
          <span class="font-editorial text-xs mt-1" style="color: var(--ink-muted)">音帖</span>
        </div>
      </div>

      <!-- Center Ticket Body -->
      <div class="ticket-body">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center justify-between gap-2 font-mono">
            <span class="text-[11px] tracking-[0.14em]" style="color: var(--accent)">
              ADMIT ONE · LIVE ARCHIVE #{{ serialNumber }}
            </span>
            <span class="text-xs" style="color: var(--ink-muted)">
              {{ concert.item_count ?? 0 }} 首曲目 · {{ concert.linked_count ?? 0 }} 首可聽
            </span>
          </div>

          <component
            :is="headingTag"
            lang="ja"
            class="font-editorial text-xl sm:text-2xl font-bold leading-snug group-hover:underline underline-offset-4"
            style="color: var(--ink-primary)"
          >
            {{ concert.title }}
          </component>

          <p v-if="concert.note" class="text-xs line-clamp-1" style="color: var(--ink-secondary)">
            {{ concert.note }}
          </p>
        </div>

        <!-- Mini Cover Strip from preview_songs (decorative) -->
        <div
          v-if="concert.preview_songs && concert.preview_songs.length > 0"
          class="flex items-center gap-2 pt-0.5"
          aria-hidden="true"
        >
          <div
            v-for="song in concert.preview_songs.slice(0, 4)"
            :key="song.id"
            class="art-frame flex-shrink-0"
            :class="song.cover_aspect === '1:1' ? 'w-8 aspect-square' : 'w-14 aspect-video'"
            :title="song.title"
          >
            <img
              :src="getThumbUrl(song.youtube_video_id)"
              alt=""
              loading="lazy"
              class="w-full h-full object-cover block"
              @error="advanceThumbFallback(song.youtube_video_id)"
            />
          </div>
          <span
            v-if="(concert.linked_count ?? 0) > concert.preview_songs.length"
            class="text-xs font-mono pl-1"
            style="color: var(--ink-muted)"
          >
            +{{ (concert.linked_count ?? 0) - concert.preview_songs.length }}
          </span>
        </div>

        <!-- Ticket Metadata Fields -->
        <div class="ticket-fields">
          <div class="min-w-0">
            <p class="text-[11px] font-mono tracking-[0.14em]" style="color: var(--ink-muted)">
              ARTIST / 演出
            </p>
            <p
              class="text-xs sm:text-sm font-semibold truncate mt-0.5"
              style="color: var(--ink-primary)"
            >
              {{ concert.artist || '現場演出' }}
            </p>
          </div>

          <div class="min-w-0">
            <p class="text-[11px] font-mono tracking-[0.14em]" style="color: var(--ink-muted)">
              DATE / 日期
            </p>
            <p
              class="text-xs sm:text-sm font-mono truncate mt-0.5"
              style="color: var(--ink-primary)"
            >
              {{ concert.concert_date }}
            </p>
          </div>

          <div class="min-w-0 col-span-2 md:col-span-1">
            <p class="text-[11px] font-mono tracking-[0.14em]" style="color: var(--ink-muted)">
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
        <p class="text-[11px] font-mono tracking-[0.14em]" style="color: var(--ink-muted)">
          STUB · 副券
        </p>
        <p
          class="font-editorial text-2xl font-bold leading-none mt-1.5"
          style="color: var(--accent)"
        >
          {{ formattedMonthDay }}
        </p>
        <p class="text-xs font-mono mt-1" style="color: var(--ink-muted)">
          {{ formattedYear }} · {{ concert.linked_count ?? 0 }}/{{ concert.item_count ?? 0 }}
          TRACKS
        </p>
      </div>

      <div class="space-y-1.5">
        <div class="ticket-barcode" aria-hidden="true" />
        <div class="flex items-center justify-between gap-2 font-mono">
          <span class="text-[11px]" style="color: var(--ink-muted)">{{ serialCode }}</span>
          <span class="ticket-cta text-xs font-semibold" style="color: var(--accent)">
            進入場刊 ↗
          </span>
        </div>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { ConcertRecord } from '~/composables/useDatabase'
import { getYouTubeThumbnail, getYouTubeThumbnailFallbacks } from '~/utils/youtube'

const props = withDefaults(
  defineProps<{
    concert: ConcertRecord
    serialIndex: number
    headingTag?: 'h2' | 'h3'
  }>(),
  {
    headingTag: 'h2',
  }
)

const coverFailed = ref(false)
const fallbackStageByVideoId = reactive<Record<string, number>>({})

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

const leadVideoId = computed(
  () =>
    props.concert.preview_songs?.find(s => Boolean(s.youtube_video_id))?.youtube_video_id ?? null
)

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

const serialNumber = computed(() => String(props.serialIndex + 1).padStart(2, '0'))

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

const serialCode = computed(() => {
  const compact = props.concert.concert_date.replace(/[^0-9]/g, '').slice(0, 8) || 'LIVE'
  return `${compact}-${String(props.concert.id).padStart(2, '0')}`
})
</script>
