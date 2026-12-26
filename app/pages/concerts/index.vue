<template>
  <div class="concerts-page min-h-screen" style="color: var(--ink-primary)">
    <div class="max-w-[1320px] mx-auto px-4 sm:px-7 pt-8 pb-20">
      <!-- Editorial Header -->
      <header class="pb-6 border-b space-y-5" style="border-color: var(--rule)">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div class="space-y-1.5 max-w-2xl">
            <h1
              class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight"
              style="color: var(--ink-primary)"
            >
              現場演出紀念票券
            </h1>
            <p class="text-sm leading-relaxed" style="color: var(--ink-secondary)">
              收錄專場與巡演曲序，點擊票券進入鏡面記憶牆與雙語播放器。
            </p>
          </div>

          <div
            class="search-line relative flex items-center border-b w-full sm:max-w-sm lg:w-[320px] flex-shrink-0"
            style="border-color: var(--rule-strong)"
          >
            <Search
              class="w-4 h-4 mr-2 flex-shrink-0 pointer-events-none"
              :stroke-width="1.5"
              style="color: var(--ink-muted)"
              aria-hidden="true"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="搜尋巡演、歌手或場館"
              class="w-full h-10 bg-transparent text-base sm:text-sm outline-none border-0 focus:ring-0 px-0"
              style="color: var(--ink-primary)"
              aria-label="篩選現場歌單"
            />
          </div>
        </div>

        <ArtistFilterBar
          v-model="selectedArtist"
          :artists="artistOptions"
          :total-count="totalCount"
          all-label="全部演出"
          label="演出歌手篩選"
        />
      </header>

      <!-- Loading -->
      <div
        v-if="pending"
        class="py-20 text-center text-sm font-mono"
        style="color: var(--ink-muted)"
      >
        載入現場歌單典藏中…
      </div>

      <!-- Error -->
      <div
        v-else-if="error"
        class="my-10 p-6 border rounded-[var(--radius-card)] text-sm flex flex-wrap items-center justify-between gap-4"
        style="background: var(--bg-elevated); border-color: var(--rule-strong)"
      >
        <p style="color: var(--ink-secondary)">載入現場歌單失敗：{{ error.message }}</p>
        <button type="button" class="btn-editorial cursor-pointer" @click="refresh()">
          重新載入
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="filteredConcerts.length === 0"
        class="my-12 py-16 px-6 border rounded-[var(--radius-card)] text-center space-y-4"
        style="background: var(--band-a); border-color: var(--rule)"
      >
        <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
          {{ totalCount === 0 ? '目前尚未收錄現場演出歌單' : '找不到符合篩選條件的演出' }}
        </h2>
        <p class="text-sm max-w-md mx-auto" style="color: var(--ink-secondary)">
          {{
            totalCount === 0
              ? '專場與巡演曲序收錄後，將以紀念票券形式展示於此。'
              : '請嘗試更換搜尋關鍵字或清除歌手篩選條件。'
          }}
        </p>
        <div v-if="totalCount > 0" class="pt-2 flex items-center justify-center">
          <button type="button" class="btn-editorial cursor-pointer" @click="resetFilters">
            顯示全部演出
          </button>
        </div>
      </div>

      <!-- Method 05 Commemorative Ticket Grid -->
      <section v-else class="pt-8 space-y-5">
        <div
          class="flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
          style="color: var(--ink-muted)"
        >
          <span>
            {{
              filteredConcerts.length === totalCount
                ? `共 ${totalCount} 場演出`
                : `篩選 ${filteredConcerts.length} / ${totalCount} 場演出`
            }}
          </span>
        </div>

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
    </div>
  </div>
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
