<template>
  <NuxtLayout name="split-screen">
    <template #left>
      <!-- Video Section -->
      <div
        class="aspect-video bg-black flex items-center justify-center relative rounded-t-lg md:rounded-t-xl overflow-hidden flex-shrink-0"
      >
        <!-- YouTube Player -->
        <YouTubePlayer
          v-if="currentSongData?.youtube_video_id"
          :video-id="currentSongData.youtube_video_id"
          :autoplay="false"
          @ready="onPlayerReady"
          @state-change="onPlayerStateChange"
        />

        <!-- Fallback for songs without YouTube ID -->
        <div v-else class="absolute inset-0">
          <div class="w-full h-full bg-gray-900" />

          <!-- Video overlay with text -->
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="text-center text-white">
              <div v-if="currentSongData" class="text-4xl md:text-8xl opacity-20 mb-4">
                {{ currentSongData.title }}
              </div>
              <p class="text-lg md:text-xl opacity-60">Music Video</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Controls Section -->
      <div class="p-3 md:p-6 lg:p-8 bg-white rounded-b-lg md:rounded-b-xl flex-1 overflow-y-auto">
        <!-- Song Info -->
        <div class="flex items-start justify-between mb-3 md:mb-6">
          <div class="flex-1 min-w-0">
            <!-- 歌曲標題（支援行內 Ruby 注音） -->
            <h1 class="text-lg md:text-2xl font-semibold text-gray-900 mb-0.5 md:mb-1">
              <template v-if="currentSongData">
                <template
                  v-for="(part, partIndex) in parseInlineRuby(
                    currentSongData.title_ruby || currentSongData.title
                  )"
                  :key="partIndex"
                >
                  <ruby v-if="part.type === 'ruby'" class="ruby-text">
                    <rb>{{ part.content }}</rb>
                    <rt class="text-[0.5em] leading-tight select-none whitespace-nowrap opacity-75">
                      {{ part.rt }}
                    </rt>
                  </ruby>
                  <template v-else>{{ part.content }}</template>
                </template>
              </template>
              <template v-else>未播放歌曲</template>
            </h1>
            <!-- 標題翻譯 -->
            <p
              v-if="currentTitleTranslation"
              class="text-sm md:text-lg text-gray-600 truncate mb-2 md:mb-3"
            >
              {{ currentTitleTranslation }}
            </p>
            <p class="text-xs md:text-base text-gray-500 truncate mb-2 md:mb-3">
              {{ currentSongData?.artist || '未知藝人' }}
            </p>

            <!-- Additional Info: Composer, Lyricist, Arranger -->
            <div class="mt-1.5 md:mt-3 space-y-0.5 md:space-y-1.5">
              <p v-if="currentSongData?.composer" class="text-xs md:text-sm text-gray-600">
                <span class="font-medium">作曲：{{ currentSongData.composer }}</span>
              </p>
              <p v-if="currentSongData?.lyricist" class="text-xs md:text-sm text-gray-600">
                <span class="font-medium">作詞：{{ currentSongData.lyricist }}</span>
              </p>
              <p v-if="currentSongData?.arranger" class="text-xs md:text-sm text-gray-600">
                <span class="font-medium">編曲：{{ currentSongData.arranger }}</span>
              </p>
            </div>
          </div>
          <div class="flex items-center gap-1.5 md:gap-3 ml-2 md:ml-6">
            <Button variant="ghost" size="icon" class="h-7 w-7 md:h-10 md:w-10">
              <Heart class="w-3.5 h-3.5 md:w-5 md:h-5" />
            </Button>
            <Button variant="ghost" size="icon" class="h-7 w-7 md:h-10 md:w-10">
              <Share2 class="w-3.5 h-3.5 md:w-5 md:h-5" />
            </Button>
          </div>
        </div>

        <!-- 其他版本 -->
        <div v-if="currentSongData?.related_versions?.length" class="mb-3 md:mb-6">
          <h3 class="text-xs font-semibold text-gray-500 mb-1.5">其他版本</h3>
          <div class="flex flex-wrap gap-1.5">
            <NuxtLink
              v-for="rel in currentSongData.related_versions"
              :key="rel.id"
              :to="`/player/${rel.id}`"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <span class="truncate max-w-[180px]">{{ rel.title }}</span>
              <span v-if="rel.artist" class="text-gray-400">· {{ rel.artist }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- 歌詞來源和譯者資訊 -->
        <div
          v-if="selectedVersion"
          class="mb-3 md:mb-6 p-2.5 md:p-3 bg-gray-50 rounded-lg border border-gray-200"
        >
          <h3 class="text-xs font-semibold text-gray-700 mb-1.5 md:mb-2">歌詞資訊</h3>
          <div class="space-y-1 text-xs text-gray-600">
            <div>
              <span class="font-medium text-gray-900">
                {{ selectedVersion.label || getLanguageName(selectedVersion.language_code) }}
              </span>
              <span v-if="selectedVersion.label" class="text-gray-500 ml-1">
                ({{ getLanguageName(selectedVersion.language_code) }})
              </span>
            </div>
            <div v-if="selectedVersion.source">
              來源：
              <a
                v-if="isHttpUrl(selectedVersion.source)"
                :href="selectedVersion.source"
                target="_blank"
                rel="noopener noreferrer"
                class="text-red-500 hover:underline break-all"
              >
                {{ selectedVersion.source }}
              </a>
              <template v-else>{{ selectedVersion.source }}</template>
            </div>
            <div v-if="selectedVersion.translator">譯者：{{ selectedVersion.translator }}</div>
            <div v-if="selectedVersion.note" class="whitespace-pre-line text-gray-500">
              <div>備註：{{ selectedVersion.note }}</div>
            </div>
          </div>
        </div>

        <!-- Playback Controls -->
        <div class="flex items-center justify-center gap-3 md:gap-6 mt-2 md:mt-4">
          <!-- 上一句 -->
          <Button
            variant="ghost"
            size="icon"
            class="h-9 w-9 md:h-12 md:w-12"
            :disabled="!activeLines.length || highlightedLineIndex <= 0"
            @click="goToPreviousLine"
          >
            <SkipBack class="w-4 h-4 md:w-6 md:h-6" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            class="h-11 w-11 md:h-16 md:w-16"
            @click="togglePlayPause"
          >
            <Play v-if="!isPlaying" class="w-5 h-5 md:w-8 md:h-8" />
            <Pause v-else class="w-5 h-5 md:w-8 md:h-8" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            class="h-9 w-9 md:h-12 md:w-12"
            :disabled="!activeLines.length || highlightedLineIndex >= activeLines.length - 1"
            @click="goToNextLine"
          >
            <SkipForward class="w-4 h-4 md:w-6 md:h-6" />
          </Button>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-2 mt-2 md:mt-4">
          <Button
            :variant="isRepeatCurrentLine ? 'default' : 'ghost'"
            size="sm"
            class="gap-2 text-xs md:text-sm"
            :disabled="!activeLines.length"
            @click="toggleRepeatCurrentLine"
          >
            <Repeat1 class="w-3 h-3 md:w-4 md:h-4" />
            <span>重複當前句</span>
          </Button>

          <!-- 時間軸微調 (-0.5s / +0.5s) -->
          <div
            v-if="currentSongData"
            class="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-xs text-gray-600"
            title="歌詞時間軸偏移微調"
          >
            <button
              type="button"
              class="px-1.5 py-0.5 rounded hover:bg-gray-200 transition-colors disabled:opacity-50"
              :disabled="isSavingOffset"
              @click="adjustLyricOffset(-500)"
            >
              -0.5s
            </button>
            <span class="min-w-[3.5rem] text-center font-mono text-[11px] text-gray-500">
              {{ formattedOffset }}
            </span>
            <button
              type="button"
              class="px-1.5 py-0.5 rounded hover:bg-gray-200 transition-colors disabled:opacity-50"
              :disabled="isSavingOffset"
              @click="adjustLyricOffset(500)"
            >
              +0.5s
            </button>
          </div>
        </div>
      </div>
    </template>

    <template #right>
      <!-- Tabs -->
      <div class="flex items-center border-b border-gray-200 px-1 md:px-2 flex-shrink-0">
        <button
          v-for="tab in tabs"
          :key="tab"
          class="flex-1 px-3 md:px-6 py-2.5 md:py-4 text-xs md:text-sm font-medium transition-colors"
          :class="[
            activeTab === tab.toLowerCase()
              ? 'text-red-500 border-b-2 border-red-500'
              : 'text-gray-500 hover:text-gray-700',
          ]"
          @click="activeTab = tab.toLowerCase()"
        >
          {{ tab }}
        </button>
      </div>

      <!-- Lyrics Content -->
      <div class="flex-1 overflow-y-auto">
        <div v-if="activeTab === '歌詞'" class="p-3 md:p-6 lg:p-8">
          <!-- 版本切換 -->
          <div
            v-if="availableVersions.length > 1"
            class="flex flex-wrap items-center gap-2 mb-4 pb-3 border-b border-gray-100"
          >
            <button
              v-for="version in availableVersions"
              :key="version.id"
              type="button"
              class="px-3 py-1.5 rounded-full text-xs md:text-sm font-medium transition-colors"
              :class="
                selectedVersion?.id === version.id
                  ? 'bg-red-500 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              "
              @click="selectVersion(version.id)"
            >
              {{ getVersionDisplayLabel(version) }}
            </button>
          </div>

          <template v-for="(cue, index) in activeLines" :key="index">
            <div
              class="transition-all duration-50 cursor-pointer p-3 md:p-4 rounded-lg"
              :class="[
                highlightedLineIndex === index
                  ? 'bg-red-50 border-l-4 border-red-500'
                  : 'hover:bg-gray-100',
              ]"
              @click="seekToLine(index)"
            >
              <div
                v-if="cue.text"
                class="text-base md:text-lg font-medium whitespace-pre-line"
                :class="highlightedLineIndex === index ? 'text-red-500' : 'text-gray-900'"
              >
                <template
                  v-for="(part, partIndex) in parseInlineRuby(cue.text, cue.ruby)"
                  :key="partIndex"
                >
                  <ruby v-if="part.type === 'ruby'" class="ruby-text">
                    <rb>{{ part.content }}</rb>
                    <rt
                      class="text-[0.7em] leading-tight select-none whitespace-nowrap opacity-75"
                      :class="highlightedLineIndex === index ? 'opacity-85' : ''"
                      >{{ part.rt }}</rt
                    >
                  </ruby>
                  <template v-else>{{ part.content }}</template>
                </template>
              </div>

              <div
                v-if="cue.translation"
                class="mt-1.5 text-sm md:text-base whitespace-pre-line"
                :class="
                  highlightedLineIndex === index ? 'text-red-500 opacity-80' : 'text-gray-700'
                "
              >
                <div>{{ cue.translation }}</div>
              </div>

              <p v-if="cue.note" class="text-xs text-gray-500 mt-1">{{ cue.note }}</p>
            </div>
            <hr v-if="index < activeLines.length - 1" class="my-2 border-gray-200" />
          </template>

          <div v-if="activeLines.length === 0" class="text-center text-gray-400 py-12 md:py-16">
            <p class="text-sm md:text-base">暫無歌詞</p>
          </div>
        </div>

        <div v-else-if="activeTab === '留言'" class="text-center text-gray-500 py-12 md:py-16">
          <p class="text-sm md:text-base">暫無留言</p>
        </div>
      </div>
    </template>
  </NuxtLayout>
</template>

<script setup lang="ts">
import { Play, Pause, Heart, Share2, SkipBack, SkipForward, Repeat1 } from 'lucide-vue-next'
import { ref, computed, watch, onUnmounted } from 'vue'
import Button from '~/components/ui/Button.vue'
import type { LyricVersionRecord, SongDetailRecord } from '~/composables/useDatabase'
import type { LyricsLine } from '~/types'
import { getLanguageName } from '~/utils/languages'
import { parseInlineRuby } from '~/utils/lyrics'

definePageMeta({
  layout: false,
})

const router = useRouter()
const route = useRoute()
const { getSongById, updateSong } = useDatabase()

// 響應式狀態
const currentSongData = ref<SongDetailRecord | null>(null)
const selectedVersionId = ref<number | null>(null)
const isSavingOffset = ref(false)

// 從路由參數取得歌曲 ID
const songId = computed(() => Number(route.params.id))

const availableVersions = computed(() =>
  (currentSongData.value?.lyric_versions || []).filter(v => v.lines && v.lines.length > 0)
)

const selectedVersion = computed<LyricVersionRecord | null>(() => {
  if (!availableVersions.value.length) return null
  return (
    availableVersions.value.find(v => v.id === selectedVersionId.value) ??
    availableVersions.value[0] ??
    null
  )
})

const activeLines = computed<LyricsLine[]>(() => selectedVersion.value?.lines ?? [])

const currentTitleTranslation = computed(
  () =>
    selectedVersion.value?.translated_title ||
    currentSongData.value?.lyric_versions?.find(v => v.translated_title)?.translated_title ||
    ''
)

const getVersionDisplayLabel = (version: LyricVersionRecord) => {
  return (
    version.label ||
    (version.translator
      ? `${getLanguageName(version.language_code)} · ${version.translator}`
      : getLanguageName(version.language_code))
  )
}

const formattedOffset = computed(() => {
  const offsetSec = (currentSongData.value?.lyric_offset_ms || 0) / 1000
  const prefix = offsetSec > 0 ? '+' : ''
  return `${prefix}${offsetSec.toFixed(1)}s`
})

const isHttpUrl = (value: string | null) => {
  return Boolean(value && /^https?:\/\//i.test(value))
}

// 播放狀態管理
const isPlaying = ref(false)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const youtubePlayerRef = ref<any>(null)

// 動態歌詞同步狀態
const currentTime = ref(0)
let animationFrameId: number | null = null

// 重複播放當前句子
const isRepeatCurrentLine = ref(false)
const repeatLineIndex = ref(-1)
let repeatCheckIntervalId: ReturnType<typeof setInterval> | null = null

const stopTimeTracking = () => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
}

const stopRepeatCheck = () => {
  if (repeatCheckIntervalId) {
    clearInterval(repeatCheckIntervalId)
    repeatCheckIntervalId = null
  }
}

const selectVersion = (versionId: number) => {
  selectedVersionId.value = versionId
  if (isRepeatCurrentLine.value) {
    isRepeatCurrentLine.value = false
    repeatLineIndex.value = -1
    stopRepeatCheck()
  }
}

const toggleRepeatCurrentLine = () => {
  isRepeatCurrentLine.value = !isRepeatCurrentLine.value

  if (isRepeatCurrentLine.value) {
    repeatLineIndex.value = highlightedLineIndex.value
    startRepeatCheck()
  } else {
    repeatLineIndex.value = -1
    stopRepeatCheck()
  }
}

const applySongData = (song: SongDetailRecord | null | undefined) => {
  if (!song) {
    currentSongData.value = null
    selectedVersionId.value = null
    return
  }

  currentSongData.value = song
  const versions = (song.lyric_versions || []).filter(v => v.lines && v.lines.length > 0)
  selectedVersionId.value = versions.find(v => v.is_default)?.id ?? versions[0]?.id ?? null
}

const { data: fetchedSong, error: fetchError } = await useAsyncData(
  () => `song-${songId.value}`,
  () => getSongById(songId.value),
  { watch: [songId] }
)

watch(
  fetchedSong,
  song => {
    applySongData(song)
  },
  { immediate: true }
)

watch(
  fetchError,
  err => {
    if (err && import.meta.client) {
      console.error('載入資料失敗:', err)
      router.push('/')
    }
  },
  { immediate: true }
)

watch(songId, () => {
  if (import.meta.client) {
    stopTimeTracking()
    stopRepeatCheck()
    isRepeatCurrentLine.value = false
    repeatLineIndex.value = -1
    currentTime.value = 0
  }
})

useHead(() => ({
  title: currentSongData.value ? `${currentSongData.value.title} - YouTube Music` : 'YouTube Music',
}))

// 調整歌詞時間偏移
const adjustLyricOffset = async (deltaMs: number) => {
  if (!currentSongData.value || isSavingOffset.value) return

  const previousOffset = currentSongData.value.lyric_offset_ms || 0
  const nextOffset = previousOffset + deltaMs
  currentSongData.value.lyric_offset_ms = nextOffset
  isSavingOffset.value = true

  try {
    const updated = await updateSong(songId.value, { lyric_offset_ms: nextOffset })
    currentSongData.value.lyric_offset_ms = updated.lyric_offset_ms
  } catch (error) {
    console.error('更新歌詞偏移失敗:', error)
    currentSongData.value.lyric_offset_ms = previousOffset
  } finally {
    isSavingOffset.value = false
  }
}

// 計算當前應該高亮的行索引（套用 lyric_offset_ms）
const highlightedLineIndex = computed(() => {
  const lines = activeLines.value
  if (!lines.length) return -1

  const hasTimestamps = lines.some(line => line.start_ms !== undefined && line.start_ms !== null)
  if (!hasTimestamps) return -1

  const effectiveTime = currentTime.value - (currentSongData.value?.lyric_offset_ms || 0)

  let index = -1
  for (let i = 0; i < lines.length; i++) {
    const startMs = lines[i]?.start_ms
    if (startMs === undefined || startMs === null) continue

    if (effectiveTime >= startMs) {
      index = i
    } else {
      break
    }
  }

  if (index >= 0) {
    const currentLine = lines[index]
    if (currentLine?.end_ms != null && effectiveTime >= currentLine.end_ms) {
      return -1
    }
  }

  return index
})

const activeTab = ref('歌詞')
const tabs = ['歌詞', '留言']

const startTimeTracking = () => {
  if (animationFrameId) return

  const updateFrame = () => {
    if (youtubePlayerRef.value && isPlaying.value) {
      currentTime.value = youtubePlayerRef.value.getCurrentTime() * 1000
    }
    if (isPlaying.value) {
      animationFrameId = requestAnimationFrame(updateFrame)
    }
  }
  animationFrameId = requestAnimationFrame(updateFrame)
}

// 點擊歌詞行跳轉到該時間（套用 lyric_offset_ms）
const seekToLine = (lineIndex: number) => {
  if (!youtubePlayerRef.value) return

  const line = activeLines.value[lineIndex]
  if (!line || line.start_ms === undefined) return

  const offset = currentSongData.value?.lyric_offset_ms || 0
  const targetSeconds = Math.max(0, (line.start_ms + offset) / 1000)
  youtubePlayerRef.value.seekTo(targetSeconds, true)
  youtubePlayerRef.value.playVideo()
  isPlaying.value = true
}

const startRepeatCheck = () => {
  if (repeatCheckIntervalId) return

  repeatCheckIntervalId = setInterval(() => {
    if (!isRepeatCurrentLine.value || !youtubePlayerRef.value) return

    const lines = activeLines.value
    if (!lines.length) return

    if (repeatLineIndex.value < 0 || repeatLineIndex.value >= lines.length) {
      return
    }

    const currentIndex = highlightedLineIndex.value
    if (currentIndex !== repeatLineIndex.value) {
      seekToLine(repeatLineIndex.value)
    }
  }, 100)
}

const togglePlayPause = () => {
  if (!youtubePlayerRef.value) return

  if (isPlaying.value) {
    youtubePlayerRef.value.pauseVideo()
  } else {
    youtubePlayerRef.value.playVideo()
  }
  isPlaying.value = !isPlaying.value
}

const goToPreviousLine = () => {
  if (!youtubePlayerRef.value) return

  const lines = activeLines.value
  if (!lines.length) return

  const currentIndex = highlightedLineIndex.value
  const previousIndex = Math.max(0, currentIndex - 1)
  seekToLine(previousIndex)
}

const goToNextLine = () => {
  if (!youtubePlayerRef.value) return

  const lines = activeLines.value
  if (!lines.length) return

  const currentIndex = highlightedLineIndex.value
  const nextIndex = Math.min(lines.length - 1, currentIndex + 1)
  seekToLine(nextIndex)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const onPlayerReady = (player: any) => {
  youtubePlayerRef.value = player
}

const onPlayerStateChange = (state: number) => {
  if (state === 1) {
    isPlaying.value = true
    startTimeTracking()
    if (isRepeatCurrentLine.value) {
      startRepeatCheck()
    }
  } else {
    isPlaying.value = false
    stopTimeTracking()
    stopRepeatCheck()
  }
}

onUnmounted(() => {
  stopTimeTracking()
  stopRepeatCheck()
})
</script>

<style scoped>
/* Ruby 注音位置 (Tailwind 無法設定) */
.ruby-text {
  ruby-position: over;
  ruby-align: center;
}
</style>
