<template>
  <NuxtLayout name="split-screen" left-class="overflow-y-auto">
    <template #left>
      <div class="p-4 md:p-6 space-y-6">
        <!-- Header / Back Button -->
        <div>
          <NuxtLink
            to="/upload"
            class="inline-flex items-center text-red-500 hover:text-red-600 mb-3"
          >
            <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            返回
          </NuxtLink>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 class="text-2xl md:text-3xl font-bold text-gray-900">管理歌詞版本</h1>
              <p class="mt-1 text-sm text-gray-600">為歌曲建立或編輯多個歌詞與翻譯版本</p>
            </div>
            <NuxtLink
              v-if="selectedSongId"
              :to="`/player/${selectedSongId}`"
              class="inline-flex items-center px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
            >
              前往播放頁 →
            </NuxtLink>
          </div>
        </div>

        <!-- Song Selection -->
        <div>
          <label for="song-select" class="block text-sm font-medium text-gray-700 mb-1">
            選擇歌曲 <span class="text-red-500">*</span>
          </label>
          <div class="flex gap-2">
            <select
              id="song-select"
              v-model="selectedSongId"
              required
              class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              :disabled="loadingInitial"
              @change="onSongSelected"
            >
              <option value="">-- 選擇歌曲 --</option>
              <option v-for="song in songs" :key="song.id" :value="String(song.id)">
                {{ song.title }} {{ song.artist ? `(${song.artist})` : '' }}
              </option>
            </select>
            <NuxtLink
              to="/upload/songs/new"
              class="px-4 py-2 border border-red-500 text-red-500 font-medium rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              新增
            </NuxtLink>
          </div>
        </div>

        <!-- Song Info -->
        <div v-if="selectedSong" class="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="font-medium text-gray-900 mb-1">{{ selectedSong.title }}</h3>
              <div class="space-y-1 text-xs md:text-sm text-gray-600">
                <p v-if="selectedSong.artist">藝人: {{ selectedSong.artist }}</p>
                <p v-if="selectedSong.album_title">專輯: {{ selectedSong.album_title }}</p>
                <p>
                  預設語言:
                  <span class="font-medium">
                    {{ getLanguageName(selectedSong.default_language_code || 'ja') }}
                  </span>
                </p>
              </div>
            </div>
            <NuxtLink
              :to="`/upload/translations/new?songId=${selectedSong.id}`"
              class="text-xs text-gray-600 hover:text-red-500 underline whitespace-nowrap"
            >
              管理別名
            </NuxtLink>
          </div>
        </div>

        <!-- Version Management -->
        <div v-if="selectedSong" class="space-y-5">
          <!-- Version Selector Pills -->
          <div>
            <div class="text-xs font-medium text-gray-500 mb-2">歌詞版本</div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                v-for="version in existingVersions"
                :key="version.id"
                type="button"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-medium transition-colors border"
                :class="
                  editingVersionId === version.id
                    ? 'bg-red-500 text-white border-red-500 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                "
                @click="selectVersionForEdit(version)"
              >
                <span>{{ getVersionDisplayLabel(version) }}</span>
                <span
                  v-if="version.is_default"
                  class="px-1.5 py-0.5 text-[10px] rounded-full"
                  :class="
                    editingVersionId === version.id
                      ? 'bg-white/20 text-white'
                      : 'bg-red-100 text-red-600'
                  "
                >
                  預設
                </span>
              </button>

              <button
                type="button"
                class="inline-flex items-center px-3 py-1.5 rounded-full text-xs md:text-sm font-medium transition-colors border border-dashed"
                :class="
                  editingVersionId === null
                    ? 'bg-red-50 text-red-600 border-red-400'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-red-400 hover:text-red-500'
                "
                @click="startNewVersion()"
              >
                + 新增版本
              </button>
            </div>
          </div>

          <!-- Quick Copy Draft from Existing Version -->
          <div
            v-if="editingVersionId === null && existingVersions.length > 0"
            class="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2"
          >
            <div class="text-xs font-medium text-amber-900">複製現有版本原文與時間軸作為底稿</div>
            <div class="flex flex-col sm:flex-row gap-2">
              <select
                v-model="copySourceVersionId"
                class="flex-1 px-2.5 py-1.5 text-sm bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                :disabled="loading"
              >
                <option v-for="v in existingVersions" :key="v.id" :value="String(v.id)">
                  {{ getVersionDisplayLabel(v) }} ({{ v.line_count }} 行)
                </option>
              </select>
              <button
                type="button"
                class="px-3 py-1.5 text-xs md:text-sm font-medium bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors whitespace-nowrap"
                :disabled="loading || !copySourceVersionId"
                @click="copyDraftFromVersion"
              >
                帶入原文與時間軸
              </button>
            </div>
          </div>

          <!-- Version Metadata Fields -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="version-lang" class="block text-sm font-medium text-gray-700 mb-1">
                語言 <span class="text-red-500">*</span>
              </label>
              <select
                id="version-lang"
                v-model="form.language_code"
                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                :disabled="loading"
              >
                <option v-for="lang in ALL_LANGUAGES" :key="lang" :value="lang">
                  {{ getLanguageName(lang) }}
                </option>
              </select>
            </div>

            <div>
              <label for="version-label" class="block text-sm font-medium text-gray-700 mb-1">
                版本標籤
              </label>
              <input
                id="version-label"
                v-model="form.label"
                type="text"
                placeholder="例如：原文、官方字幕、某大授權翻譯"
                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                :disabled="loading"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label for="translated-title" class="block text-sm font-medium text-gray-700 mb-1">
                翻譯標題（選填）
              </label>
              <input
                id="translated-title"
                v-model="form.translated_title"
                type="text"
                placeholder="此版本對應的歌曲譯名"
                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                :disabled="loading"
              />
            </div>

            <label class="inline-flex items-center gap-2 py-2 cursor-pointer select-none">
              <input
                v-model="form.is_default"
                type="checkbox"
                class="h-4 w-4 rounded border-gray-300 text-red-500 focus:ring-red-500"
                :disabled="loading"
              />
              <span class="text-sm text-gray-700">設為此歌曲預設顯示版本</span>
            </label>
          </div>

          <!-- Original Content Textarea -->
          <div>
            <div class="flex justify-between items-center mb-1">
              <label for="original-textarea" class="block text-sm font-medium text-gray-700">
                原文歌詞內容
              </label>
              <div class="text-xs text-gray-500 space-x-1.5">
                <span class="bg-gray-100 px-1.5 py-0.5 rounded">LRC</span>
                <span class="bg-gray-100 px-1.5 py-0.5 rounded">SRT</span>
                <span class="bg-gray-100 px-1.5 py-0.5 rounded">純文字</span>
              </div>
            </div>
            <textarea
              id="original-textarea"
              v-model="originalContent"
              rows="8"
              placeholder="[00:12.34] {星屑|ほしくず}の夜..."
              class="w-full min-h-[180px] px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono text-sm"
              :disabled="loading"
            />
            <p class="mt-1 text-xs text-gray-500">
              支援 LRC / SRT / 純文字、無時間軸續行組成多行段落，以及
              <code>{漢字|かな}</code> 行內注音。
            </p>
          </div>

          <!-- Translation Content Textarea -->
          <div>
            <label for="translation-textarea" class="block text-sm font-medium text-gray-700 mb-1">
              翻譯歌詞內容（選填）
            </label>
            <textarea
              id="translation-textarea"
              v-model="translationContent"
              rows="6"
              placeholder="可貼 LRC/SRT 時間軸或逐行對應純文字；若用空行分段且段落數與原文一致也自動對齊"
              class="w-full min-h-[140px] px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono text-sm"
              :disabled="loading"
            />
          </div>

          <!-- Source / Translator / Note -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="source" class="block text-sm font-medium text-gray-700 mb-1">來源</label>
              <input
                id="source"
                v-model="form.source"
                type="text"
                placeholder="URL 或來源說明"
                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                :disabled="loading"
              />
            </div>
            <div>
              <label for="translator" class="block text-sm font-medium text-gray-700 mb-1">
                譯者
              </label>
              <input
                id="translator"
                v-model="form.translator"
                type="text"
                placeholder="譯者名稱"
                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                :disabled="loading"
              />
            </div>
          </div>

          <div>
            <label for="version-note" class="block text-sm font-medium text-gray-700 mb-1">
              版本備註
            </label>
            <textarea
              id="version-note"
              v-model="form.note"
              rows="2"
              placeholder="例如：授權說明、翻譯備註（選填）"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              :disabled="loading"
            />
          </div>

          <!-- Messages -->
          <div
            v-if="errorMessage"
            class="rounded-lg bg-red-50 p-3 border border-red-200 text-sm text-red-700"
          >
            {{ errorMessage }}
          </div>
          <div
            v-if="successMessage"
            class="rounded-lg bg-green-50 p-3 border border-green-200 text-sm text-green-700 flex flex-wrap items-center justify-between gap-2"
          >
            <span>{{ successMessage }}</span>
            <NuxtLink
              v-if="selectedSongId"
              :to="`/player/${selectedSongId}`"
              class="font-medium underline hover:text-green-800"
            >
              立即前往播放頁查看
            </NuxtLink>
          </div>

          <!-- Actions -->
          <div class="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              :disabled="loading || parsedLines.length === 0"
              class="flex-1 px-4 py-2.5 bg-red-500 text-white font-medium rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center shadow-sm"
              @click="handleSubmit"
            >
              <span v-if="loading">處理中...</span>
              <span v-else>{{ editingVersionId === null ? '新增此版本' : '儲存版本變更' }}</span>
            </button>

            <button
              v-if="editingVersionId !== null"
              type="button"
              :disabled="loading"
              class="px-4 py-2.5 border border-red-300 text-red-600 font-medium rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors"
              @click="handleDeleteVersion"
            >
              刪除此版本
            </button>
          </div>
        </div>
      </div>
    </template>

    <template #right>
      <div v-if="selectedSong" class="h-full flex flex-col">
        <!-- YouTube Player -->
        <div class="w-full aspect-video bg-black flex-shrink-0">
          <YouTubePlayer
            v-if="selectedSong.youtube_video_id"
            :key="selectedSong.youtube_video_id"
            :video-id="selectedSong.youtube_video_id"
            :autoplay="false"
            @ready="onPlayerReady"
            @state-change="onPlayerStateChange"
          />
          <div
            v-else
            class="w-full h-full flex items-center justify-center text-gray-400 bg-gray-900"
          >
            <div class="text-center">
              <svg
                class="w-16 h-16 mx-auto mb-3 opacity-50"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p>此歌曲無 YouTube 影片</p>
            </div>
          </div>
        </div>

        <!-- Lyrics Preview -->
        <div class="flex-1 overflow-y-auto p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-900">歌詞預覽</h3>
            <span v-if="parsedLines.length > 0" class="text-xs text-gray-500">
              共 {{ parsedLines.length }} 段
            </span>
          </div>

          <div v-if="parsedLines.length > 0" class="space-y-3">
            <div
              v-for="(cue, index) in parsedLines"
              :key="index"
              class="p-3 bg-white rounded-lg border border-gray-200 hover:border-red-300 transition-colors cursor-pointer flex gap-3 items-start"
              :class="{
                'bg-red-50 border-red-500 ring-1 ring-red-500': highlightedLineIndex === index,
              }"
              @click="seekToLine(index)"
            >
              <!-- Timestamp Column -->
              <div class="flex-shrink-0 w-16 text-xs font-mono text-gray-400 text-right pt-0.5">
                <template v-if="cue.start_ms !== undefined && cue.start_ms !== null">
                  {{ formatTime(cue.start_ms) }}
                </template>
              </div>

              <!-- Cue Content Column -->
              <div class="flex-1 min-w-0 space-y-1">
                <div
                  v-if="cue.text"
                  class="text-gray-900 font-medium text-base whitespace-pre-line"
                  :class="highlightedLineIndex === index ? 'text-red-700' : ''"
                >
                  <template
                    v-for="(part, partIndex) in parseInlineRuby(cue.text, cue.ruby)"
                    :key="partIndex"
                  >
                    <ruby v-if="part.type === 'ruby'" class="ruby-text">
                      <rb>{{ part.content }}</rb>
                      <rt
                        class="text-[0.65em] leading-tight select-none whitespace-nowrap opacity-75"
                        >{{ part.rt }}</rt
                      >
                    </ruby>
                    <template v-else>{{ part.content }}</template>
                  </template>
                </div>

                <div
                  v-if="cue.translation"
                  class="text-sm text-gray-600 whitespace-pre-line"
                  :class="highlightedLineIndex === index ? 'text-red-600' : ''"
                >
                  <div>{{ cue.translation }}</div>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="text-center text-gray-400 py-12">
            <svg
              class="w-12 h-12 mx-auto mb-3 opacity-50"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <p>開始輸入歌詞以預覽</p>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="h-full flex items-center justify-center text-gray-400">
        <div class="text-center p-8">
          <svg
            class="w-16 h-16 mx-auto mb-4 opacity-50"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
            />
          </svg>
          <p class="text-lg">選擇歌曲以開始</p>
        </div>
      </div>
    </template>
  </NuxtLayout>
</template>

<script setup lang="ts">
import type { LyricVersionRecord, SongListRecord } from '~/composables/useDatabase'
import type { LyricsLine } from '~/types'
import { ALL_LANGUAGES, getLanguageName } from '~/utils/languages'
import { convertRubyOffsetsToInline, parseAuto, parseInlineRuby } from '~/utils/lyrics'

definePageMeta({
  layout: false,
})

const route = useRoute()
const { getSongs, getSongById, createLyrics, updateLyrics, deleteLyrics } = useDatabase()

// 響應式狀態
const songs = ref<SongListRecord[]>([])
const selectedSongId = ref<string>('')
const selectedSong = computed(() => {
  if (!selectedSongId.value) return undefined
  const id = Number(selectedSongId.value)
  return songs.value.find(song => song.id === id)
})

const existingVersions = ref<LyricVersionRecord[]>([])
const editingVersionId = ref<number | null>(null)
const copySourceVersionId = ref<string>('')

const form = reactive({
  language_code: 'ja',
  label: '',
  translated_title: '',
  is_default: false,
  source: '',
  translator: '',
  note: '',
})

const originalContent = ref('')
const translationContent = ref('')

const loadingInitial = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// 格式化時間（毫秒轉為 mm:ss.ms）
const formatTime = (ms: number) => {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const milliseconds = Math.floor((ms % 1000) / 10)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(2, '0')}`
}

const getVersionDisplayLabel = (version: LyricVersionRecord) => {
  return (
    version.label ||
    (version.translator
      ? `${getLanguageName(version.language_code)} · ${version.translator}`
      : getLanguageName(version.language_code))
  )
}

const getLineInlineText = (line: LyricsLine) => {
  if (line.ruby && line.ruby.length > 0 && !/\{[^{}|]+\|[^{}|]+\}/.test(line.text)) {
    return convertRubyOffsetsToInline(line.text, line.ruby)
  }
  return line.text || ''
}

const formatLinesToOriginalText = (lines: LyricsLine[], forceIncludeEmpty = false): string => {
  if (!lines.length) return ''
  const hasOriginalText = lines.some(line => line.text && line.text.trim() !== '')
  if (!hasOriginalText && !forceIncludeEmpty) return ''

  return lines
    .map(line => {
      const text = getLineInlineText(line)
      if (line.start_ms !== undefined && line.start_ms !== null) {
        return `[${formatTime(line.start_ms)}]${text}`
      }
      return text
    })
    .join('\n')
}

const formatLinesToTranslationText = (lines: LyricsLine[]): string => {
  if (!lines.length) return ''
  const hasTranslation = lines.some(line => line.translation && line.translation.trim() !== '')
  if (!hasTranslation) return ''

  const hasTimestamps = lines.some(line => line.start_ms !== undefined && line.start_ms !== null)
  if (hasTimestamps) {
    return lines
      .map(line => {
        const translation = line.translation ?? ''
        if (line.start_ms !== undefined && line.start_ms !== null) {
          return `[${formatTime(line.start_ms)}]${translation}`
        }
        return translation
      })
      .join('\n')
  }

  const hasMultilineTranslation = lines.some(line => line.translation?.includes('\n'))
  return lines.map(line => line.translation ?? '').join(hasMultilineTranslation ? '\n\n' : '\n')
}

const parseTranslationContent = (content: string, origCount: number): LyricsLine[] => {
  const normalized = content.replace(/\r\n?/g, '\n').trim()
  if (!normalized) return []

  const autoParsed = parseAuto(normalized).lines
  const hasTimestamps = autoParsed.some(
    line => line.start_ms !== undefined && line.start_ms !== null
  )

  if (!hasTimestamps && origCount > 1 && /\n{2,}/.test(normalized)) {
    const blocks = normalized
      .split(/\n{2,}/)
      .map(block => block.trim())
      .filter(Boolean)
    if (blocks.length === origCount) {
      return blocks.map(text => ({ text }))
    }
  }

  return autoParsed
}

const parsedLines = computed<LyricsLine[]>(() => {
  const origLines = originalContent.value.trim() ? parseAuto(originalContent.value).lines : []
  const transLines = parseTranslationContent(translationContent.value, origLines.length)

  if (origLines.length === 0 && transLines.length === 0) {
    return []
  }

  if (origLines.length === 0) {
    return transLines.map(trans => ({
      ...(trans.start_ms !== undefined ? { start_ms: trans.start_ms } : {}),
      ...(trans.end_ms !== undefined ? { end_ms: trans.end_ms } : {}),
      text: '',
      translation: trans.text,
    }))
  }

  if (transLines.length === 0) {
    return origLines
  }

  const maxCount = Math.max(origLines.length, transLines.length)
  const combined: LyricsLine[] = []

  for (let i = 0; i < maxCount; i++) {
    const orig = origLines[i]
    const trans = transLines[i]
    const useOrigTime = orig?.start_ms !== undefined
    const startMs = useOrigTime ? orig?.start_ms : trans?.start_ms
    const endMs = useOrigTime ? orig?.end_ms : trans?.end_ms

    const line: LyricsLine = {
      text: orig?.text ?? '',
    }
    if (startMs !== undefined) {
      line.start_ms = startMs
    }
    if (endMs !== undefined) {
      line.end_ms = endMs
    }
    if (trans?.text && trans.text.trim() !== '') {
      line.translation = trans.text
    }
    if (orig?.ruby) {
      line.ruby = orig.ruby
    }
    if (orig?.note) {
      line.note = orig.note
    }
    combined.push(line)
  }

  return combined
})

// YouTube Player 相關
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const youtubePlayerRef = ref<any>(null)
const isPlaying = ref(false)
const currentTime = ref(0)
let animationFrameId: number | null = null

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const onPlayerReady = (player: any) => {
  youtubePlayerRef.value = player
}

const onPlayerStateChange = (state: number) => {
  if (state === 1) {
    isPlaying.value = true
    startTimeTracking()
  } else {
    isPlaying.value = false
    stopTimeTracking()
  }
}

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

const stopTimeTracking = () => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
}

const highlightedLineIndex = computed(() => {
  const lines = parsedLines.value
  if (!lines.length) return -1

  const hasTimestamps = lines.some(line => line.start_ms !== undefined && line.start_ms !== null)
  if (!hasTimestamps) return -1

  let index = -1
  for (let i = 0; i < lines.length; i++) {
    const startMs = lines[i]?.start_ms
    if (startMs === undefined || startMs === null) continue

    if (currentTime.value >= startMs) {
      index = i
    } else {
      break
    }
  }

  if (index >= 0) {
    const currentLine = lines[index]
    if (currentLine?.end_ms != null && currentTime.value >= currentLine.end_ms) {
      return -1
    }
  }

  return index
})

const seekToLine = (index: number) => {
  if (!youtubePlayerRef.value) return

  const line = parsedLines.value[index]
  if (line && line.start_ms !== undefined && line.start_ms !== null) {
    youtubePlayerRef.value.seekTo(line.start_ms / 1000, true)
    youtubePlayerRef.value.playVideo()
  }
}

onUnmounted(() => {
  stopTimeTracking()
})

const startNewVersion = (clearMessages = true) => {
  editingVersionId.value = null
  form.language_code = selectedSong.value?.default_language_code || 'ja'
  form.label = ''
  form.translated_title = ''
  form.is_default = existingVersions.value.length === 0
  form.source = ''
  form.translator = ''
  form.note = ''
  originalContent.value = ''
  translationContent.value = ''
  if (existingVersions.value.length > 0) {
    const defaultVer = existingVersions.value.find(v => v.is_default) ?? existingVersions.value[0]
    copySourceVersionId.value = defaultVer ? String(defaultVer.id) : ''
  } else {
    copySourceVersionId.value = ''
  }
  if (clearMessages) {
    errorMessage.value = ''
    successMessage.value = ''
  }
}

const selectVersionForEdit = (version: LyricVersionRecord, clearMessages = true) => {
  editingVersionId.value = version.id
  form.language_code = version.language_code || selectedSong.value?.default_language_code || 'ja'
  form.label = version.label || ''
  form.translated_title = version.translated_title || ''
  form.is_default = Boolean(version.is_default)
  form.source = version.source || ''
  form.translator = version.translator || ''
  form.note = version.note || ''
  originalContent.value = formatLinesToOriginalText(version.lines || [])
  translationContent.value = formatLinesToTranslationText(version.lines || [])
  if (clearMessages) {
    errorMessage.value = ''
    successMessage.value = ''
  }
}

const copyDraftFromVersion = () => {
  const source = existingVersions.value.find(v => v.id === Number(copySourceVersionId.value))
  if (!source) return
  originalContent.value = formatLinesToOriginalText(source.lines || [], true)
}

const reloadSongVersions = async (targetVersionId?: number | null) => {
  if (!selectedSongId.value) return
  const detail = await getSongById(Number(selectedSongId.value))
  existingVersions.value = detail.lyric_versions || []

  if (targetVersionId) {
    const matched = existingVersions.value.find(v => v.id === targetVersionId)
    if (matched) {
      selectVersionForEdit(matched, false)
      return
    }
  }

  if (existingVersions.value.length > 0) {
    const defaultVer = existingVersions.value.find(v => v.is_default) ?? existingVersions.value[0]!
    selectVersionForEdit(defaultVer, false)
  } else {
    startNewVersion(false)
  }
}

const onSongSelected = async () => {
  stopTimeTracking()
  isPlaying.value = false
  currentTime.value = 0
  errorMessage.value = ''
  successMessage.value = ''

  if (!selectedSong.value) {
    existingVersions.value = []
    startNewVersion(false)
    return
  }

  try {
    await reloadSongVersions()
  } catch (err) {
    console.error('載入既有歌詞失敗:', err)
    errorMessage.value = '載入既有歌詞失敗'
  }
}

const validateForm = () => {
  if (!selectedSongId.value) {
    errorMessage.value = '請選擇歌曲'
    return false
  }

  if (!form.language_code) {
    errorMessage.value = '請選擇語言'
    return false
  }

  if (parsedLines.value.length === 0) {
    errorMessage.value = '請至少輸入原文或翻譯歌詞內容'
    return false
  }

  return true
}

const handleSubmit = async () => {
  errorMessage.value = ''
  successMessage.value = ''

  if (!validateForm()) {
    return
  }

  loading.value = true
  const isCreating = editingVersionId.value === null

  try {
    const payload = {
      language_code: form.language_code,
      label: form.label.trim() || null,
      translated_title: form.translated_title.trim() || null,
      is_default: form.is_default,
      lines: parsedLines.value,
      source: form.source.trim() || null,
      translator: form.translator.trim() || null,
      note: form.note.trim() || null,
    }

    let saved: LyricVersionRecord
    if (isCreating) {
      saved = await createLyrics({
        song_id: Number(selectedSongId.value),
        ...payload,
      })
    } else {
      saved = await updateLyrics(editingVersionId.value!, payload)
    }

    await reloadSongVersions(saved.id)
    successMessage.value = isCreating ? '歌詞版本建立成功！' : '歌詞版本已更新！'
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    errorMessage.value = error.message || '儲存歌詞失敗'
  } finally {
    loading.value = false
  }
}

const handleDeleteVersion = async () => {
  if (editingVersionId.value === null) return
  if (!confirm('確定要刪除此歌詞版本嗎？此操作無法復原。')) return

  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    await deleteLyrics(editingVersionId.value)
    await reloadSongVersions()
    successMessage.value = '歌詞版本已刪除'
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    errorMessage.value = error.message || '刪除歌詞版本失敗'
  } finally {
    loading.value = false
  }
}

// 初始化
onMounted(async () => {
  loadingInitial.value = true

  try {
    const result = await getSongs()
    songs.value = Array.isArray(result) ? result : result ? [result] : []

    const queryId = route.query.songId
    if (queryId) {
      selectedSongId.value = String(queryId)
      await onSongSelected()
    }
  } catch (err) {
    errorMessage.value = '載入歌曲失敗: ' + ((err as Error).message || '未知錯誤')
  } finally {
    loadingInitial.value = false
  }
})

useHead({
  title: '管理歌詞版本 - YouTube Music',
})
</script>

<style scoped>
.ruby-text {
  ruby-position: over;
  ruby-align: center;
}
</style>
