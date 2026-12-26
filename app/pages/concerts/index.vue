<template>
  <UiPage width="wide" class="space-y-5">
    <UiPageHeader title="現場演出紀念票券" actions-class="w-full sm:w-auto">
      收錄專場與巡演曲序，點擊票券進入鏡面記憶牆與雙語播放器。

      <template #actions>
        <div
          class="search-line relative flex items-center border-b w-full sm:w-80 flex-shrink-0 border-rule-strong"
        >
          <Search
            class="w-4 h-4 mr-2 flex-shrink-0 pointer-events-none text-ink-muted"
            :stroke-width="1.5"
            aria-hidden="true"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="搜尋巡演、歌手或場館"
            class="w-full h-10 bg-transparent text-base sm:text-sm outline-none border-0 focus:ring-0 px-0 text-ink"
            aria-label="篩選現場歌單"
          />
        </div>
      </template>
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
      :title="totalCount === 0 ? '目前尚未收錄現場演出歌單' : '找不到符合篩選條件的演出'"
      :message="
        totalCount === 0
          ? '專場與巡演曲序收錄後，將以紀念票券形式展示於此。'
          : '請嘗試更換搜尋關鍵字或清除歌手篩選條件。'
      "
    >
      <template v-if="totalCount > 0" #actions>
        <UiButton @click="resetFilters">顯示全部演出</UiButton>
      </template>
    </UiAsyncState>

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
import { Search } from 'lucide-vue-next'

const { getConcerts } = useDatabase()

const {
  data: concerts,
  pending,
  error,
  refresh,
} = await useAsyncData('concerts-list', () => getConcerts())

const searchQuery = ref('')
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
  const q = searchQuery.value.trim().toLowerCase()
  return concertList.value.filter(c => {
    if (selectedArtist.value !== 'ALL' && (c.artist?.trim() || '') !== selectedArtist.value) {
      return false
    }
    if (!q) return true
    const haystack = [c.title, c.artist, c.venue, c.concert_date, c.note]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
})

const resetFilters = () => {
  searchQuery.value = ''
  selectedArtist.value = 'ALL'
}

usePageSeo({
  title: `現場歌單典藏 - ${SITE_NAME}`,
  description: '日本歌手演唱會的現場歌單紀錄：日期、場地與完整曲目，每首歌都能連到歌詞與翻譯。',
})
</script>
