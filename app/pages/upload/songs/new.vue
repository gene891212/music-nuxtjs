<template>
  <UiPage width="form" class="space-y-8">
    <UiPageHeader
      back-to="/upload"
      back-label="返回管理工作台"
      :title="isEditMode ? '編輯歌曲資訊' : '新增歌曲'"
    >
      <template v-if="isEditMode && editingId" #actions>
        <UiButton :to="`/player/${editingId}`" class="font-mono">播放頁 ↗</UiButton>
        <UiButton :to="`/upload/lyrics/new?songId=${editingId}`" variant="soft" class="font-mono">
          編輯歌詞版本 →
        </UiButton>
      </template>
    </UiPageHeader>

    <UiAsyncState v-if="loadingInitial" state="loading" size="page" message="載入歌曲資料中…" />

    <form v-else class="space-y-7" @submit.prevent="handleSubmit">
      <!-- YouTube URL Auto-Detect & Cover Aspect Preview -->
      <UiSectionCard eyebrow="01" title="YouTube 影片與封面比例">
        <template v-if="extractedVideoId" #actions>
          <span class="text-xs font-mono text-accent">ID: {{ extractedVideoId }}</span>
        </template>

        <UiField
          label="YouTube URL 或 11 碼影片 ID"
          for="youtube-url"
          :hint="metaNotice || undefined"
        >
          <template #default="{ describedBy }">
            <div class="flex flex-col sm:flex-row gap-2">
              <input
                id="youtube-url"
                :aria-describedby="describedBy"
                v-model="youtubeUrl"
                type="text"
                placeholder="https://www.youtube.com/watch?v=... 或直接輸入影片 ID"
                class="editorial-input flex-1 font-mono"
                :disabled="loading"
              />
              <UiButton
                variant="soft"
                :disabled="loading || !extractedVideoId"
                :loading="detectingMeta"
                @click="detectFromYouTube(true)"
              >
                {{ detectingMeta ? '偵測中…' : '自動偵測標題與封面' }}
              </UiButton>
            </div>
          </template>
        </UiField>

        <!-- Cover Preview + Aspect Toggle -->
        <div class="grid grid-cols-1 sm:grid-cols-[minmax(0,220px)_1fr] gap-5 items-center pt-1">
          <div>
            <div
              v-if="extractedVideoId"
              class="art-frame"
              :class="form.cover_aspect === '1:1' ? 'aspect-square max-w-[176px]' : 'aspect-video'"
            >
              <img
                :src="getYouTubeThumbnail(extractedVideoId, 'hq')"
                :alt="form.title || 'YouTube 封面預覽'"
              />
            </div>
            <div
              v-else
              class="art-frame aspect-video flex items-center justify-center text-xs font-mono text-ink-muted"
            >
              輸入連結以預覽封面
            </div>
          </div>

          <div class="space-y-3">
            <p class="text-label font-mono text-ink-muted">
              封面裁切比例（Topic 頻道專輯音軌通常為 1:1，MV / Live 為 16:9）
            </p>
            <UiSegmentedControl
              v-model="form.cover_aspect"
              :options="coverAspectOptions"
              label="封面裁切比例"
              class="font-mono"
            />
          </div>
        </div>
      </UiSectionCard>

      <!-- Song Core Metadata -->
      <UiSectionCard eyebrow="02" title="曲目基本資料">
        <template #actions>
          <span class="text-label text-ink-muted">標有 * 為必填</span>
        </template>

        <div class="space-y-4">
          <!-- Title + Ruby Preview -->
          <UiField label="標題" for="title" required>
            <input
              id="title"
              v-model="form.title"
              type="text"
              required
              placeholder="例如：{星屑|ほしくず}ビーナス 或 Ref:rain"
              aria-describedby="title-note"
              class="editorial-input"
              :disabled="loading"
            />
            <p id="title-note" class="text-xs text-ink-muted">
              支援行內注音語法 <code>{漢字|かな}</code>，儲存時會自動分離純文字標題與注音標記。
            </p>
            <div v-if="hasInlineRuby" class="px-3 py-2 border rounded-card text-sm bg-canvas">
              <span class="text-label font-mono mr-2 text-ink-muted">注音預覽：</span>
              <span lang="ja" class="font-editorial font-semibold">
                <template v-for="(part, idx) in rubyPreviewParts" :key="idx">
                  <ruby v-if="part.type === 'ruby'">
                    <rb>{{ part.content }}</rb>
                    <rt>{{ part.rt }}</rt>
                  </ruby>
                  <template v-else>{{ part.content }}</template>
                </template>
              </span>
            </div>
          </UiField>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UiField label="演唱藝人" for="artist">
              <input
                id="artist"
                v-model="form.artist"
                type="text"
                placeholder="例如：Aimer"
                class="editorial-input"
                :disabled="loading"
              />
            </UiField>

            <UiField label="專輯 / 收錄作品" for="album">
              <input
                id="album"
                v-model="form.album_title"
                type="text"
                placeholder="例如：Sleepless Nights"
                class="editorial-input"
                :disabled="loading"
              />
            </UiField>

            <UiField label="作曲" for="composer">
              <input
                id="composer"
                v-model="form.composer"
                type="text"
                placeholder="作曲者"
                class="editorial-input"
                :disabled="loading"
              />
            </UiField>

            <UiField label="作詞" for="lyricist">
              <input
                id="lyricist"
                v-model="form.lyricist"
                type="text"
                placeholder="作詞者"
                class="editorial-input"
                :disabled="loading"
              />
            </UiField>

            <UiField label="編曲" for="arranger">
              <input
                id="arranger"
                v-model="form.arranger"
                type="text"
                placeholder="編曲者"
                class="editorial-input"
                :disabled="loading"
              />
            </UiField>

            <UiField label="預設語言" for="language" required>
              <select
                id="language"
                v-model="form.default_language_code"
                required
                class="editorial-input"
                :disabled="loading"
              >
                <option value="">-- 選擇語言 --</option>
                <option v-for="lang in ALL_LANGUAGES" :key="lang" :value="lang">
                  {{ getLanguageName(lang) }} ({{ lang }})
                </option>
              </select>
            </UiField>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UiField label="關聯原曲（Cover / Acoustic / Live 變體）" for="parent-song">
              <select
                id="parent-song"
                v-model="form.parent_song_id"
                class="editorial-input"
                :disabled="loading"
              >
                <option value="">— 無（作為獨立原曲） —</option>
                <option v-for="song in parentCandidates" :key="song.id" :value="String(song.id)">
                  {{ song.title }}{{ song.artist ? ` (${song.artist})` : '' }}
                </option>
              </select>
            </UiField>

            <UiField label="全域時間軸偏移（毫秒 ms）" for="offset-ms">
              <input
                id="offset-ms"
                v-model.number="form.lyric_offset_ms"
                type="number"
                step="50"
                placeholder="0"
                class="editorial-input font-mono"
                :disabled="loading"
              />
            </UiField>
          </div>

          <UiField label="搜尋別名 / 譯名 / 羅馬拼音（以逗號分隔）" for="aliases">
            <input
              id="aliases"
              v-model="aliasesInput"
              type="text"
              placeholder="例如：hoshikuzu venus, 星塵維納斯"
              aria-describedby="aliases-note"
              class="editorial-input"
              :disabled="loading"
            />
            <p id="aliases-note" class="text-xs text-ink-muted">
              純假名或含 <code>{漢字|かな}</code> 標題會於建立時自動產生羅馬拼音加入搜尋索引。
            </p>
          </UiField>
        </div>
      </UiSectionCard>

      <!-- Error / Success Banners -->
      <UiAlert v-if="errorMessage" tone="danger" class="text-sm">{{ errorMessage }}</UiAlert>

      <UiAlert v-if="savedSong" tone="accent" :title="successMessage" class="text-sm">
        <div class="pt-2.5 flex flex-wrap items-center gap-2.5">
          <UiButton :to="`/upload/lyrics/new?songId=${savedSong.id}`" variant="accent">
            前往編輯歌詞版本 →
          </UiButton>
          <UiButton :to="`/player/${savedSong.id}`" class="bg-canvas">進入雙語播放器 ↗</UiButton>
        </div>
      </UiAlert>

      <!-- Submit Row -->
      <div class="flex flex-wrap items-center gap-3">
        <UiButton type="submit" variant="accent" :loading="loading">
          {{ loading ? '儲存中…' : isEditMode ? '儲存歌曲變更' : '建立歌曲並前往編輯歌詞' }}
        </UiButton>
        <UiButton to="/upload" class="text-ink-secondary">返回管理台</UiButton>
      </div>
    </form>
  </UiPage>
</template>

<script setup lang="ts">
import type {
  CoverAspect,
  CreateSongInput,
  SongListRecord,
  SongRecord,
} from '~/composables/useDatabase'
import type { SegmentedOption } from '~/components/UiSegmentedControl.vue'
import { ALL_LANGUAGES, getLanguageName } from '~/utils/languages'
import { parseInlineRuby } from '~/utils/lyrics'
import { extractYouTubeVideoId, getYouTubeThumbnail } from '~/utils/youtube'

const route = useRoute()
const router = useRouter()
const { getSongs, getSongById, createSong, updateSong, fetchYouTubeMeta } = useDatabase()

const editingId = computed(() => {
  const raw = Number(route.query.id)
  return Number.isInteger(raw) && raw > 0 ? raw : null
})
const isEditMode = computed(() => editingId.value !== null)

const coverAspectOptions: SegmentedOption<CoverAspect>[] = [
  { value: '16:9', label: '16:9 MV / Live' },
  { value: '1:1', label: '1:1 Topic' },
]

const youtubeUrl = ref('')
const extractedVideoId = computed(() => extractYouTubeVideoId(youtubeUrl.value))
const lastAutoDetectedId = ref('')
const detectingMeta = ref(false)
const metaNotice = ref('')

const existingSongs = ref<SongListRecord[]>([])
const aliasesInput = ref('')

const form = reactive({
  title: '',
  artist: '',
  album_title: '',
  composer: '',
  lyricist: '',
  arranger: '',
  cover_aspect: '16:9' as CoverAspect,
  default_language_code: 'ja',
  parent_song_id: '',
  lyric_offset_ms: 0,
})

const loadingInitial = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const savedSong = ref<SongRecord | null>(null)
let redirectTimer: ReturnType<typeof setTimeout> | null = null

const parentCandidates = computed(() => existingSongs.value.filter(s => s.id !== editingId.value))

const hasInlineRuby = computed(() => /\{[^{}|]+\|[^{}|]+\}/.test(form.title))
const rubyPreviewParts = computed(() => parseInlineRuby(form.title))

const cleanTopicArtist = (authorName: string) =>
  authorName.replace(/\s*-\s*(Topic|主題|トピック)$/i, '').trim()

const detectFromYouTube = async (overwriteFields = false) => {
  const id = extractedVideoId.value
  if (!id || detectingMeta.value) return

  detectingMeta.value = true
  metaNotice.value = ''
  lastAutoDetectedId.value = id

  try {
    const meta = await fetchYouTubeMeta(youtubeUrl.value)
    form.cover_aspect = meta.cover_aspect
    if (meta.title && (overwriteFields || !form.title.trim())) {
      form.title = meta.title
    }
    if (meta.author_name && (overwriteFields || !form.artist.trim())) {
      form.artist = cleanTopicArtist(meta.author_name)
    }
    metaNotice.value = `已偵測：${meta.is_topic ? 'Topic 頻道 (1:1 封面)' : '一般影片 / MV (16:9 封面)'}${meta.author_name ? ` · ${meta.author_name}` : ''}`
  } catch (err) {
    metaNotice.value =
      err instanceof Error ? `無法自動偵測：${err.message}` : '無法自動偵測影片資訊'
  } finally {
    detectingMeta.value = false
  }
}

watch(extractedVideoId, newId => {
  if (!newId || loadingInitial.value) return
  if (!isEditMode.value && newId !== lastAutoDetectedId.value) {
    detectFromYouTube(false)
  }
})

const loadInitial = async () => {
  loadingInitial.value = true
  errorMessage.value = ''
  try {
    const list = await getSongs()
    existingSongs.value = Array.isArray(list) ? list : []

    if (editingId.value) {
      const detail = await getSongById(editingId.value)
      form.title = detail.title_ruby || detail.title
      form.artist = detail.artist ?? ''
      form.album_title = detail.album_title ?? ''
      form.composer = detail.composer ?? ''
      form.lyricist = detail.lyricist ?? ''
      form.arranger = detail.arranger ?? ''
      form.cover_aspect = detail.cover_aspect ?? '16:9'
      form.default_language_code = detail.default_language_code || 'ja'
      form.parent_song_id = detail.parent_song_id ? String(detail.parent_song_id) : ''
      form.lyric_offset_ms = detail.lyric_offset_ms ?? 0
      aliasesInput.value = (detail.aliases ?? []).join(', ')
      if (detail.youtube_video_id) {
        youtubeUrl.value = `https://www.youtube.com/watch?v=${detail.youtube_video_id}`
        lastAutoDetectedId.value = detail.youtube_video_id
      }
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '載入歌曲資料失敗'
  } finally {
    loadingInitial.value = false
  }
}

const handleSubmit = async () => {
  errorMessage.value = ''
  successMessage.value = ''
  savedSong.value = null

  if (!form.title.trim()) {
    errorMessage.value = '請輸入歌曲標題'
    return
  }
  if (!form.default_language_code) {
    errorMessage.value = '請選擇預設語言'
    return
  }

  loading.value = true
  try {
    const aliases = aliasesInput.value
      .split(/[,，]/)
      .map(s => s.trim())
      .filter(Boolean)

    const payload: CreateSongInput = {
      title: form.title.trim(),
      artist: form.artist.trim() || null,
      album_title: form.album_title.trim() || null,
      composer: form.composer.trim() || null,
      lyricist: form.lyricist.trim() || null,
      arranger: form.arranger.trim() || null,
      youtube_video_id: extractedVideoId.value || null,
      cover_aspect: form.cover_aspect,
      default_language_code: form.default_language_code,
      lyric_offset_ms: Number.isFinite(Number(form.lyric_offset_ms))
        ? Math.trunc(Number(form.lyric_offset_ms))
        : 0,
      parent_song_id: form.parent_song_id ? Number(form.parent_song_id) : null,
      aliases,
    }

    if (isEditMode.value && editingId.value) {
      const updated = await updateSong(editingId.value, payload)
      savedSong.value = updated
      successMessage.value = `已更新「${updated.title}」！`
    } else {
      const created = await createSong(payload)
      savedSong.value = created
      successMessage.value = `歌曲「${created.title}」建立成功！即將前往歌詞版本編輯器…`
      redirectTimer = setTimeout(() => {
        router.push(`/upload/lyrics/new?songId=${created.id}`)
      }, 1100)
    }
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : '儲存歌曲失敗（請確認管理員金鑰是否正確）'
  } finally {
    loading.value = false
  }
}

onMounted(loadInitial)

onBeforeUnmount(() => {
  if (redirectTimer) {
    clearTimeout(redirectTimer)
  }
})

useHead({
  title: computed(() => (isEditMode.value ? '編輯歌曲 - 音帖' : '新增歌曲 - 音帖')),
})
</script>
