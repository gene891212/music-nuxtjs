<template>
  <UiPage width="editor" class="space-y-6">
    <UiPageHeader back-to="/upload" back-label="返回管理工作台" title="多版本雙語歌詞編輯器">
      <template v-if="selectedSongId" #actions>
        <UiButton :to="`/upload/songs/new?id=${selectedSongId}`" class="text-ink-secondary">
          編輯歌曲資料
        </UiButton>
        <UiButton
          :to="`/upload/translations/new?songId=${selectedSongId}`"
          class="text-ink-secondary"
        >
          版本標題速管
        </UiButton>
        <UiButton :to="`/player/${selectedSongId}`" variant="soft" class="font-mono">
          前往播放頁 ↗
        </UiButton>
      </template>
    </UiPageHeader>

    <!-- Two-Column Workspace -->
    <div
      class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] gap-6 items-start"
    >
      <!-- Left Panel: Song, Versions, Metadata & Line Editor -->
      <div class="space-y-6">
        <!-- Song Selector -->
        <UiSectionCard>
          <UiField label="選擇歌曲" for="song-select" required>
            <div class="flex flex-col sm:flex-row gap-2">
              <select
                id="song-select"
                v-model="selectedSongId"
                class="editorial-input flex-1"
                :disabled="loadingInitial"
                @change="onSongSelected()"
              >
                <option value="">-- 請選擇曲庫中的歌曲 --</option>
                <option v-for="song in songs" :key="song.id" :value="String(song.id)">
                  {{ song.title }}{{ song.artist ? ` (${song.artist})` : '' }}
                </option>
              </select>
              <UiButton to="/upload/songs/new" variant="soft">+ 新增歌曲</UiButton>
            </div>
          </UiField>
        </UiSectionCard>

        <template v-if="selectedSong">
          <!-- Existing Versions List -->
          <UiSectionCard :title="`現有歌詞版本 (${existingVersions.length})`">
            <template #actions>
              <UiButton
                size="sm"
                :variant="editingVersionId === null ? 'accent' : 'soft'"
                :aria-pressed="editingVersionId === null"
                @click="startNewVersion()"
              >
                + 新增版本
              </UiButton>
            </template>

            <div v-if="existingVersions.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                v-for="version in existingVersions"
                :key="version.id"
                type="button"
                class="text-left p-3 border rounded-card cursor-pointer space-y-1.5 transition-[border-color,background-color] duration-150 ease-[ease]"
                :class="
                  editingVersionId === version.id
                    ? 'border-accent bg-accent-soft'
                    : 'border-rule bg-canvas hover:border-rule-strong'
                "
                :aria-pressed="editingVersionId === version.id"
                @click="selectVersionForEdit(version)"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span
                      class="px-1.5 py-0.5 text-label font-mono border rounded-control border-rule-strong text-ink"
                    >
                      {{ version.language_code }}
                    </span>
                    <span
                      v-if="version.is_default"
                      class="px-1.5 py-0.5 text-label font-mono rounded-control bg-accent text-on-accent"
                    >
                      預設
                    </span>
                    <span
                      v-if="version.license_status"
                      class="px-1.5 py-0.5 text-label font-mono border rounded-control border-rule text-ink-secondary"
                    >
                      {{ getLicenseLabel(version.license_status) }}
                    </span>
                  </div>
                  <span class="text-label font-mono text-ink-muted">
                    {{ version.line_count }} 句
                  </span>
                </div>

                <p class="text-sm font-semibold truncate text-ink">
                  {{ version.label || getLanguageName(version.language_code) }}
                </p>
                <p v-if="version.translated_title" class="text-xs truncate text-ink-secondary">
                  譯題：{{ version.translated_title }}
                </p>
              </button>
            </div>

            <!-- Copy Draft Helper when creating a new version -->
            <div
              v-if="editingVersionId === null && existingVersions.length > 0"
              class="p-3 border rounded-card border-rule-strong bg-band-b"
            >
              <UiField label="複製現有版本原文與時間軸作為底稿" for="copy-source-version">
                <div class="flex flex-col sm:flex-row gap-2">
                  <select
                    id="copy-source-version"
                    v-model="copySourceVersionId"
                    class="editorial-input flex-1 sm:text-xs"
                    :disabled="loading"
                  >
                    <option v-for="v in existingVersions" :key="v.id" :value="String(v.id)">
                      {{ v.label || getLanguageName(v.language_code) }} ({{ v.line_count }} 句)
                    </option>
                  </select>
                  <UiButton
                    variant="soft"
                    :disabled="loading || !copySourceVersionId"
                    @click="copyDraftFromVersion"
                  >
                    帶入原文與時間軸
                  </UiButton>
                </div>
              </UiField>
            </div>
          </UiSectionCard>

          <!-- Version Metadata -->
          <UiSectionCard
            :title="editingVersionId === null ? '新增版本設定' : `編輯版本 #${editingVersionId}`"
          >
            <template #actions>
              <label
                class="inline-flex items-center gap-2 min-h-[30px] [@media(pointer:coarse)]:min-h-[44px] text-xs cursor-pointer select-none"
              >
                <input
                  v-model="form.is_default"
                  type="checkbox"
                  class="h-4 w-4"
                  :disabled="loading"
                />
                <span class="text-ink">設為預設版本</span>
              </label>
            </template>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <UiField label="語言代碼" for="version-lang" required>
                <select
                  id="version-lang"
                  v-model="form.language_code"
                  class="editorial-input"
                  :disabled="loading"
                >
                  <option v-for="lang in languageOptions" :key="lang" :value="lang">
                    {{ getLanguageName(lang) }} ({{ lang }})
                  </option>
                </select>
              </UiField>

              <UiField label="版本標籤" for="version-label">
                <input
                  id="version-label"
                  v-model="form.label"
                  type="text"
                  placeholder="日文+官方中譯 / Live 版 / AI 初譯"
                  class="editorial-input"
                  :disabled="loading"
                />
              </UiField>

              <UiField label="授權狀態" for="version-license">
                <select
                  id="version-license"
                  v-model="form.license_status"
                  class="editorial-input"
                  :disabled="loading"
                >
                  <option v-for="opt in LICENSE_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
              </UiField>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
              <UiField label="版本譯名（選填）" for="translated-title" class="sm:col-span-2">
                <input
                  id="translated-title"
                  v-model="form.translated_title"
                  type="text"
                  placeholder="此版本對應的歌曲譯名"
                  class="editorial-input"
                  :disabled="loading"
                />
              </UiField>

              <UiField label="譯者" for="version-translator">
                <input
                  id="version-translator"
                  v-model="form.translator"
                  type="text"
                  placeholder="譯者名稱"
                  class="editorial-input"
                  :disabled="loading"
                />
              </UiField>

              <UiField label="排序權重" for="version-sort">
                <input
                  id="version-sort"
                  v-model.number="form.sort_order"
                  type="number"
                  class="editorial-input font-mono"
                  :disabled="loading"
                />
              </UiField>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <UiField label="來源 / 連結" for="version-source">
                <input
                  id="version-source"
                  v-model="form.source"
                  type="text"
                  placeholder="URL 或來源說明"
                  class="editorial-input"
                  :disabled="loading"
                />
              </UiField>
              <UiField label="版本備註" for="version-note">
                <input
                  id="version-note"
                  v-model="form.note"
                  type="text"
                  placeholder="授權備註、字幕校對說明"
                  class="editorial-input"
                  :disabled="loading"
                />
              </UiField>
            </div>
          </UiSectionCard>

          <!-- Bilingual Line Editor (Quick Import / Line-by-Line Table) -->
          <UiSectionCard>
            <div class="pb-3 border-b flex flex-wrap items-center justify-between gap-3">
              <UiSegmentedControl
                :model-value="editorMode"
                :options="editorModeOptions"
                label="歌詞編輯模式"
                @update:model-value="switchEditorMode"
              />

              <div class="flex items-center gap-2 text-xs font-mono text-ink-muted">
                <span>共 {{ editorLines.length }} 句</span>
                <UiButton
                  v-if="editorMode === 'quick'"
                  size="sm"
                  class="text-ink-secondary"
                  :aria-pressed="showExportPreview"
                  @click="showExportPreview = !showExportPreview"
                >
                  {{ showExportPreview ? '隱藏匯出預覽' : 'LRC / JSON 匯出' }}
                </UiButton>
              </div>
            </div>

            <!-- Mode A: Quick Text Import -->
            <div v-if="editorMode === 'quick'" class="space-y-4">
              <UiField
                label="原文歌詞（支援 LRC / SRT / 純文字、{漢字|かな}）"
                for="original-textarea"
              >
                <template #aside>
                  <span class="text-label font-mono text-ink-muted">parseAuto 即時解析</span>
                </template>
                <textarea
                  id="original-textarea"
                  v-model="originalContent"
                  rows="8"
                  placeholder="[00:12.34] {星屑|ほしくず}の夜..."
                  class="editorial-input font-mono sm:text-sm min-h-[180px]"
                  :disabled="loading"
                  @input="syncQuickTextToLines"
                />
              </UiField>

              <UiField
                label="貼上對應翻譯（選填：支援 LRC / SRT 時間軸、逐行對應或空行分段）"
                for="translation-textarea"
              >
                <textarea
                  id="translation-textarea"
                  v-model="translationContent"
                  rows="6"
                  placeholder="留空即為純原文版本；貼入逐行翻譯會自動對應填入 line.translation"
                  class="editorial-input font-mono sm:text-sm min-h-[140px]"
                  :disabled="loading"
                  @input="syncQuickTextToLines"
                />
              </UiField>

              <!-- LRC / JSON Export Preview -->
              <div
                v-if="showExportPreview"
                class="p-3.5 border rounded-card space-y-2.5 border-rule-strong bg-canvas"
              >
                <div class="flex items-center justify-between gap-2">
                  <UiSegmentedControl
                    v-model="exportFormat"
                    :options="exportFormatOptions"
                    label="匯出格式"
                    class="font-mono"
                  />
                  <UiButton size="sm" class="font-mono" @click="copyExportText">
                    {{ copiedExport ? '✓ 已複製' : '複製內容' }}
                  </UiButton>
                </div>
                <pre
                  class="max-h-48 overflow-auto text-label font-mono p-2.5 border rounded-control whitespace-pre-wrap bg-band-b text-ink-secondary"
                  >{{ exportedText }}</pre
                >
              </div>
            </div>

            <!-- Mode B: Line-by-Line Bilingual Table -->
            <div v-else class="space-y-3">
              <UiAsyncState
                v-if="editorLines.length === 0"
                state="empty"
                message="目前尚無歌詞句。"
              >
                <template #actions>
                  <UiButton size="sm" variant="soft" @click="insertLineAt(0)"
                    >+ 新增第一句</UiButton
                  >
                </template>
              </UiAsyncState>

              <div
                v-for="(line, index) in editorLines"
                :key="index"
                class="p-3 border rounded-card space-y-2.5"
                :class="
                  highlightedLineIndex === index
                    ? 'border-accent bg-accent-soft'
                    : 'border-rule bg-canvas'
                "
              >
                <!-- Line Header Bar -->
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      class="min-h-[30px] [@media(pointer:coarse)]:min-h-[44px] font-mono text-xs font-semibold px-2 py-0.5 border rounded-control cursor-pointer text-accent"
                      :title="line.start_ms != null ? '點擊跳轉至此句時間' : '尚未設定時間'"
                      @click="seekToLine(index)"
                    >
                      #{{ String(index + 1).padStart(2, '0') }}
                      <span v-if="line.start_ms != null" aria-hidden="true">▶</span>
                    </button>

                    <div class="flex items-center gap-1.5 text-xs font-mono">
                      <label :for="`line-${index}-start`" class="text-label text-ink-muted"
                        >開始</label
                      >
                      <input
                        :id="`line-${index}-start`"
                        :value="formatEditableMs(line.start_ms)"
                        type="text"
                        placeholder="00:00.00"
                        class="editorial-input w-24 min-h-[30px] [@media(pointer:coarse)]:min-h-[44px] py-1 px-2 text-xs font-mono"
                        @change="
                          onTimeFieldChange(
                            index,
                            'start_ms',
                            ($event.target as HTMLInputElement).value
                          )
                        "
                      />
                      <label :for="`line-${index}-end`" class="text-label pl-1 text-ink-muted"
                        >結束</label
                      >
                      <input
                        :id="`line-${index}-end`"
                        :value="formatEditableMs(line.end_ms)"
                        type="text"
                        placeholder="選填"
                        class="editorial-input w-24 min-h-[30px] [@media(pointer:coarse)]:min-h-[44px] py-1 px-2 text-xs font-mono"
                        @change="
                          onTimeFieldChange(
                            index,
                            'end_ms',
                            ($event.target as HTMLInputElement).value
                          )
                        "
                      />
                    </div>

                    <UiButton
                      v-if="youtubePlayerRef"
                      size="sm"
                      variant="soft"
                      class="font-mono text-label"
                      @click="stampCurrentTime(index)"
                    >
                      套用目前播放時間 ({{ formatTime(currentTime) }})
                    </UiButton>
                  </div>

                  <div class="flex items-center gap-1">
                    <UiButton
                      size="sm"
                      class="w-8 [@media(pointer:coarse)]:w-11 px-0 text-label text-ink-secondary"
                      title="上方插入"
                      aria-label="上方插入"
                      @click="insertLineAt(index)"
                    >
                      ↑+
                    </UiButton>
                    <UiButton
                      size="sm"
                      class="w-8 [@media(pointer:coarse)]:w-11 px-0 text-label text-ink-secondary"
                      title="下方插入"
                      aria-label="下方插入"
                      @click="insertLineAt(index + 1)"
                    >
                      ↓+
                    </UiButton>
                    <UiButton
                      size="sm"
                      variant="danger"
                      class="w-8 [@media(pointer:coarse)]:w-11 px-0 text-label"
                      title="刪除此句"
                      aria-label="刪除此句"
                      @click="removeLineAt(index)"
                    >
                      ×
                    </UiButton>
                  </div>
                </div>

                <!-- Bilingual Inputs -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <UiField label="原文 (支援 {漢字|かな})" :for="`line-${index}-text`">
                    <textarea
                      :id="`line-${index}-text`"
                      v-model="line.text"
                      rows="2"
                      placeholder="原文歌詞…"
                      class="editorial-input"
                    />
                  </UiField>
                  <UiField label="翻譯（選填，純原文可留空）" :for="`line-${index}-translation`">
                    <textarea
                      :id="`line-${index}-translation`"
                      :value="line.translation ?? ''"
                      rows="2"
                      placeholder="對應翻譯…"
                      class="editorial-input"
                      @input="
                        setLineOptionalField(
                          index,
                          'translation',
                          ($event.target as HTMLTextAreaElement).value
                        )
                      "
                    />
                  </UiField>
                </div>

                <input
                  :value="line.note ?? ''"
                  type="text"
                  placeholder="單句譯註 / 備註（選填）"
                  aria-label="單句譯註 / 備註"
                  class="editorial-input min-h-[32px] [@media(pointer:coarse)]:min-h-[44px] py-1 sm:text-xs"
                  @input="
                    setLineOptionalField(index, 'note', ($event.target as HTMLInputElement).value)
                  "
                />
              </div>

              <div class="pt-1">
                <UiButton
                  class="w-full border-dashed text-accent"
                  @click="insertLineAt(editorLines.length)"
                >
                  + 新增空白句
                </UiButton>
              </div>
            </div>
          </UiSectionCard>

          <!-- Messages -->
          <UiAlert v-if="errorMessage" tone="danger" class="text-sm">{{ errorMessage }}</UiAlert>

          <UiAlert v-if="successMessage" tone="accent" class="text-sm items-center">
            {{ successMessage }}
            <template #actions>
              <NuxtLink
                :to="`/player/${selectedSongId}`"
                class="flex-shrink-0 inline-flex items-center [@media(pointer:coarse)]:min-h-[44px] font-mono text-xs underline underline-offset-4 text-accent"
              >
                立即前往播放頁查看 ↗
              </NuxtLink>
            </template>
          </UiAlert>

          <!-- Save / Delete Actions -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <UiButton
              variant="accent"
              class="flex-1 min-w-[200px]"
              :disabled="editorLines.length === 0"
              :loading="loading"
              @click="handleSubmit"
            >
              {{
                loading ? '儲存中…' : editingVersionId === null ? '新增此歌詞版本' : '儲存版本變更'
              }}
            </UiButton>

            <UiButton
              v-if="editingVersionId !== null"
              variant="danger"
              :disabled="loading"
              @click="handleDeleteVersion"
            >
              刪除此版本
            </UiButton>
          </div>
        </template>
      </div>

      <!-- Right Panel: Sticky YouTube Reference Player & Live Synced Preview -->
      <aside class="lg:sticky lg:top-6 space-y-4">
        <div v-if="selectedSong" class="border rounded-card overflow-hidden bg-elevated">
          <!-- YouTube Video -->
          <div class="w-full aspect-video bg-black">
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
              class="w-full h-full flex items-center justify-center text-xs font-mono bg-band-b text-ink-muted"
            >
              此歌曲尚未設定 YouTube 影片
            </div>
          </div>

          <!-- Playback Status Bar -->
          <div
            class="px-4 py-2.5 border-t border-b flex items-center justify-between gap-3 text-xs font-mono bg-band-b text-ink-secondary"
          >
            <span lang="ja" class="truncate">{{ selectedSong.title }}</span>
            <span class="flex-shrink-0 text-accent">
              {{ youtubePlayerRef ? `⏱ ${formatTime(currentTime)}` : 'PLAYER STANDBY' }}
            </span>
          </div>

          <!-- Synced Preview List -->
          <div class="p-4 max-h-[54vh] overflow-y-auto space-y-2">
            <div class="flex items-center justify-between text-xs font-mono pb-1 text-ink-muted">
              <span>即時雙語預覽（點擊句行跳轉）</span>
              <span>{{ editorLines.length }} 句</span>
            </div>

            <p v-if="editorLines.length === 0" class="py-10 text-center text-xs text-ink-muted">
              輸入或匯入歌詞後可在此預覽與點擊對時
            </p>

            <button
              v-for="(cue, index) in editorLines"
              :key="index"
              type="button"
              class="w-full text-left p-2.5 border rounded-control flex gap-3 items-start cursor-pointer transition-[border-color,background-color] duration-150 ease-[ease]"
              :class="
                highlightedLineIndex === index
                  ? 'border-accent bg-accent-soft'
                  : 'border-rule bg-canvas hover:border-rule-strong'
              "
              @click="seekToLine(index)"
            >
              <span
                class="flex-shrink-0 w-14 text-label font-mono pt-0.5"
                :class="highlightedLineIndex === index ? 'text-accent' : 'text-ink-muted'"
              >
                {{ cue.start_ms != null ? formatTime(cue.start_ms) : `#${index + 1}` }}
              </span>

              <div class="flex-1 min-w-0 space-y-0.5">
                <div
                  v-if="cue.text"
                  lang="ja"
                  class="text-sm font-medium leading-[2] whitespace-pre-line text-ink"
                >
                  <template
                    v-for="(part, partIndex) in parseInlineRuby(cue.text, cue.ruby)"
                    :key="partIndex"
                  >
                    <ruby v-if="part.type === 'ruby'">
                      <rb>{{ part.content }}</rb>
                      <rt>{{ part.rt }}</rt>
                    </ruby>
                    <template v-else>{{ part.content }}</template>
                  </template>
                </div>
                <div v-if="cue.translation" class="text-xs whitespace-pre-line text-ink-secondary">
                  {{ cue.translation }}
                </div>
                <div v-if="cue.note" class="text-label italic text-ink-muted">
                  註：{{ cue.note }}
                </div>
              </div>
            </button>
          </div>
        </div>

        <UiAsyncState
          v-else
          state="empty"
          message="請先於左側選擇一首歌曲，即可啟用 YouTube 對時播放器與版本管理。"
          class="py-10 bg-band-a"
        />
      </aside>
    </div>
  </UiPage>
</template>

<script setup lang="ts">
import type { LicenseStatus, LyricVersionRecord, SongListRecord } from '~/composables/useDatabase'
import type { LyricsLine } from '~/types'
import type { SegmentedOption } from '~/components/UiSegmentedControl.vue'
import { ALL_LANGUAGES, getLanguageName } from '~/utils/languages'
import { convertRubyOffsetsToInline, parseAuto, parseInlineRuby } from '~/utils/lyrics'

definePageMeta({
  layout: false,
})

const LICENSE_OPTIONS: Array<{ value: LicenseStatus; label: string }> = [
  { value: 'official', label: '官方歌詞 (official)' },
  { value: 'authorized', label: '授權翻譯 (authorized)' },
  { value: 'self', label: '個人自譯 (self)' },
  { value: 'ai_draft', label: 'AI 初譯 (ai_draft)' },
  { value: 'unknown', label: '未標示 (unknown)' },
]

const getLicenseLabel = (status: LicenseStatus) => {
  switch (status) {
    case 'official':
      return '官方'
    case 'authorized':
      return '授權'
    case 'self':
      return '自譯'
    case 'ai_draft':
      return 'AI 初譯'
    default:
      return '未標示'
  }
}

const route = useRoute()
const { getSongs, getSongById, createLyrics, updateLyrics, deleteLyrics } = useDatabase()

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
  license_status: 'unknown' as LicenseStatus,
  is_default: false,
  sort_order: 0,
  source: '',
  translator: '',
  note: '',
})

const languageOptions = computed(() => {
  const list = [...ALL_LANGUAGES] as string[]
  if (form.language_code && !list.includes(form.language_code)) {
    list.push(form.language_code)
  }
  return list
})

const editorMode = ref<'quick' | 'table'>('quick')
const editorModeOptions = computed<SegmentedOption<'quick' | 'table'>[]>(() => [
  { value: 'quick', label: '快速文字匯入模式' },
  { value: 'table', label: `逐句雙語細修表 (${editorLines.value.length})` },
])
const originalContent = ref('')
const translationContent = ref('')
const editorLines = ref<LyricsLine[]>([])
const showExportPreview = ref(false)
const exportFormat = ref<'lrc' | 'json'>('lrc')
const exportFormatOptions: SegmentedOption<'lrc' | 'json'>[] = [
  { value: 'lrc', label: 'LRC' },
  { value: 'json', label: 'JSON' },
]
const copiedExport = ref(false)

const loadingInitial = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const formatTime = (ms: number) => {
  const safe = Math.max(0, Math.round(ms))
  const totalSeconds = Math.floor(safe / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const centiseconds = Math.floor((safe % 1000) / 10)
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`
}

const formatEditableMs = (ms: number | null | undefined) => {
  if (ms === undefined || ms === null) return ''
  return formatTime(ms)
}

const parseTimeInput = (raw: string): number | undefined => {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed)
  }
  const match = trimmed.match(/^(\d{1,3}):(\d{1,2})(?:\.(\d{1,3}))?$/)
  if (!match) return undefined
  const min = Number(match[1])
  const sec = Number(match[2])
  const frac = match[3] ? Number(match[3].padEnd(3, '0').slice(0, 3)) : 0
  return min * 60000 + sec * 1000 + frac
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

const syncQuickTextToLines = () => {
  const origLines = originalContent.value.trim() ? parseAuto(originalContent.value).lines : []
  const transLines = parseTranslationContent(translationContent.value, origLines.length)

  if (origLines.length === 0 && transLines.length === 0) {
    editorLines.value = []
    return
  }

  if (origLines.length === 0) {
    editorLines.value = transLines.map(trans => ({
      ...(trans.start_ms !== undefined ? { start_ms: trans.start_ms } : {}),
      ...(trans.end_ms !== undefined ? { end_ms: trans.end_ms } : {}),
      text: '',
      translation: trans.text,
    }))
    return
  }

  if (transLines.length === 0) {
    editorLines.value = origLines.map((orig, idx) => ({
      ...orig,
      ...(editorLines.value[idx]?.note ? { note: editorLines.value[idx]!.note } : {}),
    }))
    return
  }

  const maxCount = Math.max(origLines.length, transLines.length)
  const combined: LyricsLine[] = []

  for (let i = 0; i < maxCount; i++) {
    const orig = origLines[i]
    const trans = transLines[i]
    const prev = editorLines.value[i]
    const useOrigTime = orig?.start_ms !== undefined
    const startMs = useOrigTime ? orig?.start_ms : trans?.start_ms
    const endMs = useOrigTime ? orig?.end_ms : trans?.end_ms

    const line: LyricsLine = {
      text: orig?.text ?? '',
    }
    if (startMs !== undefined) line.start_ms = startMs
    if (endMs !== undefined) line.end_ms = endMs
    if (trans?.text && trans.text.trim() !== '') {
      line.translation = trans.text
    }
    if (orig?.ruby) line.ruby = orig.ruby
    if (orig?.note || prev?.note) line.note = orig?.note ?? prev?.note
    combined.push(line)
  }

  editorLines.value = combined
}

const switchEditorMode = (nextMode: 'quick' | 'table') => {
  if (nextMode === editorMode.value) return
  if (nextMode === 'quick') {
    originalContent.value = formatLinesToOriginalText(editorLines.value)
    translationContent.value = formatLinesToTranslationText(editorLines.value)
  }
  editorMode.value = nextMode
}

const exportedText = computed(() => {
  if (exportFormat.value === 'json') {
    return JSON.stringify(editorLines.value, null, 2)
  }
  return formatLinesToOriginalText(editorLines.value, true)
})

const copyExportText = async () => {
  if (!import.meta.client) return
  try {
    await navigator.clipboard.writeText(exportedText.value)
    copiedExport.value = true
    setTimeout(() => {
      copiedExport.value = false
    }, 1500)
  } catch {
    // ignore clipboard error
  }
}

const insertLineAt = (index: number) => {
  editorLines.value.splice(index, 0, { text: '' })
}

const removeLineAt = (index: number) => {
  editorLines.value.splice(index, 1)
}

const setLineOptionalField = (index: number, key: 'translation' | 'note', value: string) => {
  const target = editorLines.value[index]
  if (!target) return
  if (value.trim() === '') {
    delete target[key]
  } else {
    target[key] = value
  }
}

const onTimeFieldChange = (index: number, field: 'start_ms' | 'end_ms', raw: string) => {
  const target = editorLines.value[index]
  if (!target) return
  const parsed = parseTimeInput(raw)
  if (parsed === undefined) {
    if (field === 'start_ms') {
      delete target.start_ms
    } else {
      target.end_ms = null
    }
  } else {
    target[field] = parsed
  }
}

const stampCurrentTime = (index: number) => {
  const target = editorLines.value[index]
  if (!target) return
  const ms = youtubePlayerRef.value
    ? Math.round(youtubePlayerRef.value.getCurrentTime() * 1000)
    : Math.round(currentTime.value)
  target.start_ms = ms
}

// YouTube Player Tracking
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
    if (youtubePlayerRef.value?.getCurrentTime) {
      currentTime.value = youtubePlayerRef.value.getCurrentTime() * 1000
    }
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
  const lines = editorLines.value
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
  const line = editorLines.value[index]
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
  form.license_status = 'unknown'
  form.is_default = existingVersions.value.length === 0
  form.sort_order = existingVersions.value.length
  form.source = ''
  form.translator = ''
  form.note = ''
  originalContent.value = ''
  translationContent.value = ''
  editorLines.value = []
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
  form.license_status = version.license_status || 'unknown'
  form.is_default = Boolean(version.is_default)
  form.sort_order = version.sort_order ?? 0
  form.source = version.source || ''
  form.translator = version.translator || ''
  form.note = version.note || ''

  const clonedLines = (version.lines || []).map(l => ({
    ...l,
    text: getLineInlineText(l),
  }))
  editorLines.value = clonedLines
  originalContent.value = formatLinesToOriginalText(clonedLines)
  translationContent.value = formatLinesToTranslationText(clonedLines)

  if (clearMessages) {
    errorMessage.value = ''
    successMessage.value = ''
  }
}

const copyDraftFromVersion = () => {
  const source = existingVersions.value.find(v => v.id === Number(copySourceVersionId.value))
  if (!source) return
  const draftLines: LyricsLine[] = (source.lines || []).map(l => ({
    text: getLineInlineText(l),
    ...(l.start_ms !== undefined ? { start_ms: l.start_ms } : {}),
    ...(l.end_ms !== undefined ? { end_ms: l.end_ms } : {}),
  }))
  editorLines.value = draftLines
  originalContent.value = formatLinesToOriginalText(draftLines, true)
  translationContent.value = ''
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

const onSongSelected = async (preferredVersionId?: number | null) => {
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
    await reloadSongVersions(preferredVersionId)
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? `載入既有歌詞失敗：${err.message}` : '載入既有歌詞失敗'
  }
}

const handleSubmit = async () => {
  errorMessage.value = ''
  successMessage.value = ''

  if (!selectedSongId.value) {
    errorMessage.value = '請先選擇歌曲'
    return
  }
  if (!form.language_code.trim()) {
    errorMessage.value = '請選擇語言代碼'
    return
  }

  const sanitizedLines = editorLines.value
    .filter(line => line.text.trim() !== '' || (line.translation && line.translation.trim() !== ''))
    .map(line => {
      const cleaned: LyricsLine = {
        text: line.text,
      }
      if (line.start_ms !== undefined && line.start_ms !== null) cleaned.start_ms = line.start_ms
      if (line.end_ms !== undefined && line.end_ms !== null) cleaned.end_ms = line.end_ms
      if (line.translation && line.translation.trim() !== '') cleaned.translation = line.translation
      if (line.note && line.note.trim() !== '') cleaned.note = line.note.trim()
      return cleaned
    })

  if (sanitizedLines.length === 0) {
    errorMessage.value = '請至少輸入一句原文或翻譯歌詞'
    return
  }

  loading.value = true
  const isCreating = editingVersionId.value === null

  try {
    const payload = {
      language_code: form.language_code.trim(),
      label: form.label.trim() || null,
      translated_title: form.translated_title.trim() || null,
      license_status: form.license_status,
      is_default: form.is_default,
      sort_order: Number.isFinite(Number(form.sort_order))
        ? Math.trunc(Number(form.sort_order))
        : 0,
      lines: sanitizedLines,
      source: form.source.trim() || null,
      translator: form.translator.trim() || null,
      note: form.note.trim() || null,
    }

    const saved = isCreating
      ? await createLyrics({
          song_id: Number(selectedSongId.value),
          ...payload,
        })
      : await updateLyrics(editingVersionId.value!, payload)

    await reloadSongVersions(saved.id)
    successMessage.value = isCreating ? '歌詞版本建立成功！' : '歌詞版本已更新！'
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : '儲存歌詞失敗（請確認管理員金鑰是否正確）'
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
    successMessage.value = '歌詞版本已刪除。'
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '刪除歌詞版本失敗'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  loadingInitial.value = true
  try {
    const result = await getSongs()
    songs.value = Array.isArray(result) ? result : []

    const querySongId = route.query.songId
    const queryVersionId = Number(route.query.versionId)
    const targetVersionId =
      Number.isInteger(queryVersionId) && queryVersionId > 0 ? queryVersionId : null

    if (querySongId) {
      selectedSongId.value = String(querySongId)
      await onSongSelected(targetVersionId)
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? `載入歌曲失敗：${err.message}` : '載入歌曲失敗'
  } finally {
    loadingInitial.value = false
  }
})

useHead({
  title: '多版本歌詞編輯器 - 音帖',
})
</script>
