<template>
  <UiPage width="wide" class="space-y-5">
    <UiPageHeader title="現場演出紀念票券">
      收錄專場與巡演曲序，點擊票券進入鏡面記憶牆與雙語播放器。
    </UiPageHeader>

    <ArtistFilterBar
      v-model="selectedArtist"
      :artists="artistOptions"
      :total-count="totalCount"
      all-label="全部演出"
      label="演出歌手篩選"
    />

    <UiAsyncState v-if="pending" state="loading" size="page" title="載入現場歌單典藏中…" />

    <UiAsyncState
      v-else-if="error"
      state="error"
      size="page"
      :message="`載入現場歌單失敗：${error.message}`"
      @retry="refresh()"
    />

    <UiAsyncState
      v-else-if="filteredConcerts.length === 0"
      state="empty"
      size="page"
      title="目前尚未收錄現場演出歌單"
      message="專場與巡演曲序收錄後，將以紀念票券形式展示於此。"
    />

    <!-- Method 05 Commemorative Ticket Grid -->
    <section v-else class="pt-3 space-y-5">
      <p class="text-xs font-mono text-ink-muted">
        {{
          filteredConcerts.length === totalCount
            ? `共 ${totalCount} 場演出`
            : `篩選 ${filteredConcerts.length} / ${totalCount} 場演出`
        }}
      </p>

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
  </UiPage>
</template>

<script setup lang="ts">
const { getConcerts } = useDatabase()

const {
  data: concerts,
  pending,
  error,
  refresh,
} = await useAsyncData('concerts-list', () => getConcerts())

// 頁面保留錯誤訊息與重試按鈕，但狀態碼要讓搜尋引擎知道是暫時異常
const requestEvent = useRequestEvent()
if (requestEvent && error.value) setResponseStatus(requestEvent, 503, 'Service Unavailable')

const selectedArtist = ref('ALL')

const concertList = computed(() => concerts.value ?? [])
const totalCount = computed(() => concertList.value.length)

const artistOptions = computed(() => {
  const counts = new Map<string, number>()
  for (const c of concertList.value) {
    const name = c.artist?.trim()
    if (!name) continue
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }))
})

const filteredConcerts = computed(() => {
  if (selectedArtist.value === 'ALL') return concertList.value
  return concertList.value.filter(c => c.artist?.trim() === selectedArtist.value)
})

usePageSeo({
  title: `現場歌單典藏 - ${SITE_NAME}`,
  description: '日本歌手演唱會的現場歌單紀錄：日期、場地與完整曲目，每首歌都能連到歌詞與翻譯。',
})
</script>
