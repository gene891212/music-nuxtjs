<template>
  <div class="song-editor-page min-h-screen" style="color: var(--ink-primary)">
    <div class="max-w-3xl mx-auto px-4 sm:px-7 pt-8 pb-20 space-y-8">
      <!-- Header -->
      <header
        class="pb-5 border-b flex flex-wrap items-end justify-between gap-4"
        style="border-color: var(--rule)"
      >
        <div class="space-y-1.5">
          <NuxtLink
            to="/upload"
            class="inline-flex items-center gap-1.5 text-xs font-mono tracking-wider hover:underline underline-offset-4"
            style="color: var(--ink-secondary)"
          >
            <span>←</span>
            <span>返回管理工作台</span>
          </NuxtLink>
          <p
            class="text-[11px] font-mono tracking-[0.14em] uppercase pt-1"
            style="color: var(--accent)"
          >
            {{ isEditMode ? `EDIT SONG #${editingId}` : 'NEW ARCHIVE ENTRY' }}
          </p>
          <h1
            class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight"
            style="color: var(--ink-primary)"
          >
            {{ isEditMode ? '編輯歌曲資訊' : '新增歌曲' }}
          </h1>
        </div>

        <div v-if="isEditMode && editingId" class="flex items-center gap-2">
          <NuxtLink :to="`/player/${editingId}`" class="btn-editorial font-mono no-underline">
            播放頁 ↗
          </NuxtLink>
          <NuxtLink
            :to="`/upload/lyrics/new?songId=${editingId}`"
            class="inline-flex items-center min-h-[36px] px-3.5 py-2 text-xs font-mono border rounded-[var(--radius-control)] no-underline"
            style="
              border-color: var(--accent);
              color: var(--accent);
              background: var(--accent-soft);
            "
          >
            編輯歌詞版本 →
          </NuxtLink>
        </div>
      </header>

      <div
        v-if="loadingInitial"
        class="py-16 text-center text-sm font-mono"
        style="color: var(--ink-muted)"
      >
        載入歌曲資料中…
      </div>

      <form v-else class="space-y-7" @submit.prevent="handleSubmit">
        <!-- YouTube URL Auto-Detect & Cover Aspect Preview -->
        <section
          class="p-6 border rounded-[var(--radius-card)] space-y-5"
          style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
        >
          <div
            class="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
            style="border-color: var(--rule)"
          >
            <h2 class="text-xs font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
              01 · YouTube 影片與封面比例
            </h2>
            <span v-if="extractedVideoId" class="text-xs font-mono" style="color: var(--accent)">
              ID: {{ extractedVideoId }}
            </span>
          </div>

          <div class="space-y-2">
            <label
              for="youtube-url"
              class="block text-xs font-medium"
              style="color: var(--ink-secondary)"
            >
              YouTube URL 或 11 碼影片 ID
            </label>
            <div class="flex flex-col sm:flex-row gap-2">
              <input
                id="youtube-url"
                v-model="youtubeUrl"
                type="text"
                placeholder="https://www.youtube.com/watch?v=... 或直接輸入影片 ID"
                class="editorial-input flex-1 font-mono"
                :disabled="loading"
              />
              <button
                type="button"
                :disabled="loading || detectingMeta || !extractedVideoId"
                class="px-4 py-2 text-xs font-medium border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-45 whitespace-nowrap"
                style="
                  border-color: var(--accent);
                  color: var(--accent);
                  background: var(--accent-soft);
                "
                @click="detectFromYouTube(true)"
              >
                {{ detectingMeta ? '偵測中…' : '自動偵測標題與封面' }}
              </button>
            </div>
            <p v-if="metaNotice" class="text-xs" style="color: var(--ink-secondary)">
              {{ metaNotice }}
            </p>
          </div>

          <!-- Cover Preview + Aspect Toggle -->
          <div class="grid grid-cols-1 sm:grid-cols-[minmax(0,220px)_1fr] gap-5 items-center pt-1">
            <div>
              <div
                v-if="extractedVideoId"
                class="art-frame overflow-hidden"
                :class="
                  form.cover_aspect === '1:1' ? 'aspect-square max-w-[176px]' : 'aspect-video'
                "
              >
                <img
                  :src="getYouTubeThumbnail(extractedVideoId, 'hq')"
                  :alt="form.title || 'YouTube 封面預覽'"
                  class="w-full h-full object-cover block"
                />
              </div>
              <div
                v-else
                class="art-frame aspect-video flex items-center justify-center text-xs font-mono"
                style="color: var(--ink-muted)"
              >
                輸入連結以預覽封面
              </div>
            </div>

            <div class="space-y-3">
              <p class="text-xs font-medium" style="color: var(--ink-secondary)">
                封面裁切比例（Topic 頻道專輯音軌通常為 1:1，MV / Live 為 16:9）
              </p>
              <div
                class="inline-flex border rounded-[var(--radius-control)] p-0.5"
                style="border-color: var(--rule-strong); background: var(--bg-clean)"
                role="group"
                aria-label="封面裁切比例"
              >
                <button
                  type="button"
                  class="px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] cursor-pointer transition-colors"
                  :style="
                    form.cover_aspect === '16:9'
                      ? 'background: var(--accent); color: var(--on-accent);'
                      : 'background: transparent; color: var(--ink-secondary);'
                  "
                  :aria-pressed="form.cover_aspect === '16:9'"
                  @click="form.cover_aspect = '16:9'"
                >
                  16:9 MV / Live
                </button>
                <button
                  type="button"
                  class="px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] cursor-pointer transition-colors"
                  :style="
                    form.cover_aspect === '1:1'
                      ? 'background: var(--accent); color: var(--on-accent);'
                      : 'background: transparent; color: var(--ink-secondary);'
                  "
                  :aria-pressed="form.cover_aspect === '1:1'"
                  @click="form.cover_aspect = '1:1'"
                >
                  1:1 Topic
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- Song Core Metadata -->
        <section
          class="p-6 border rounded-[var(--radius-card)] space-y-5"
          style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
        >
          <div
            class="flex items-center justify-between border-b pb-3"
            style="border-color: var(--rule)"
          >
            <h2 class="text-xs font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
              02 · 曲目基本資料
            </h2>
            <span class="text-[11px]" style="color: var(--ink-muted)">標有 * 為必填</span>
          </div>

          <div class="space-y-4">
            <!-- Title + Ruby Preview -->
            <div>
              <label
                for="title"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                標題 *
              </label>
              <input
                id="title"
                v-model="form.title"
                type="text"
                required
                placeholder="例如：{星屑|ほしくず}ビーナス 或 Ref:rain"
                class="editorial-input w-full"
                :disabled="loading"
              />
              <p class="mt-1.5 text-xs" style="color: var(--ink-muted)">
                支援行內注音語法 <code>{漢字|かな}</code>，儲存時會自動分離純文字標題與注音標記。
              </p>
              <div
                v-if="hasInlineRuby"
                class="mt-2 px-3 py-2 border rounded-[var(--radius-card)] text-sm"
                style="border-color: var(--rule); background: var(--bg-clean)"
              >
                <span class="text-[11px] font-mono mr-2" style="color: var(--ink-muted)"
                  >注音預覽：</span
                >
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
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  for="artist"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  演唱藝人
                </label>
                <input
                  id="artist"
                  v-model="form.artist"
                  type="text"
                  placeholder="例如：Aimer"
                  class="editorial-input w-full"
                  :disabled="loading"
                />
              </div>

              <div>
                <label
                  for="album"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  專輯 / 收錄作品
                </label>
                <input
                  id="album"
                  v-model="form.album_title"
                  type="text"
                  placeholder="例如：Sleepless Nights"
                  class="editorial-input w-full"
                  :disabled="loading"
                />
              </div>

              <div>
                <label
                  for="composer"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  作曲
                </label>
                <input
                  id="composer"
                  v-model="form.composer"
                  type="text"
                  placeholder="作曲者"
                  class="editorial-input w-full"
                  :disabled="loading"
                />
              </div>

              <div>
                <label
                  for="lyricist"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  作詞
                </label>
                <input
                  id="lyricist"
                  v-model="form.lyricist"
                  type="text"
                  placeholder="作詞者"
                  class="editorial-input w-full"
                  :disabled="loading"
                />
              </div>

              <div>
                <label
                  for="arranger"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  編曲
                </label>
                <input
                  id="arranger"
                  v-model="form.arranger"
                  type="text"
                  placeholder="編曲者"
                  class="editorial-input w-full"
                  :disabled="loading"
                />
              </div>

              <div>
                <label
                  for="language"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  預設語言 *
                </label>
                <select
                  id="language"
                  v-model="form.default_language_code"
                  required
                  class="editorial-input w-full"
                  :disabled="loading"
                >
                  <option value="">-- 選擇語言 --</option>
                  <option v-for="lang in ALL_LANGUAGES" :key="lang" :value="lang">
                    {{ getLanguageName(lang) }} ({{ lang }})
                  </option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  for="parent-song"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  關聯原曲（Cover / Acoustic / Live 變體）
                </label>
                <select
                  id="parent-song"
                  v-model="form.parent_song_id"
                  class="editorial-input w-full"
                  :disabled="loading"
                >
                  <option value="">— 無（作為獨立原曲） —</option>
                  <option v-for="song in parentCandidates" :key="song.id" :value="String(song.id)">
                    {{ song.title }}{{ song.artist ? ` (${song.artist})` : '' }}
                  </option>
                </select>
              </div>

              <div>
                <label
                  for="offset-ms"
                  class="block text-xs font-medium mb-1.5"
                  style="color: var(--ink-secondary)"
                >
                  全域時間軸偏移（毫秒 ms）
                </label>
                <input
                  id="offset-ms"
                  v-model.number="form.lyric_offset_ms"
                  type="number"
                  step="50"
                  placeholder="0"
                  class="editorial-input w-full font-mono"
                  :disabled="loading"
                />
              </div>
            </div>

            <div>
              <label
                for="aliases"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                搜尋別名 / 譯名 / 羅馬拼音（以逗號分隔）
              </label>
              <input
                id="aliases"
                v-model="aliasesInput"
                type="text"
                placeholder="例如：hoshikuzu venus, 星塵維納斯"
                class="editorial-input w-full"
                :disabled="loading"
              />
              <p class="mt-1.5 text-xs" style="color: var(--ink-muted)">
                純假名或含 <code>{漢字|かな}</code> 標題會於建立時自動產生羅馬拼音加入搜尋索引。
              </p>
            </div>
          </div>
        </section>

        <!-- Error / Success Banners -->
        <div
          v-if="errorMessage"
          class="p-4 border rounded-[var(--radius-card)] text-sm"
          style="border-color: var(--danger); background: var(--danger-soft); color: var(--danger)"
        >
          {{ errorMessage }}
        </div>

        <div
          v-if="savedSong"
          class="p-4 border rounded-[var(--radius-card)] space-y-3"
          style="border-color: var(--accent); background: var(--accent-soft)"
        >
          <p class="text-sm font-medium" style="color: var(--accent)">
            {{ successMessage }}
          </p>
          <div class="flex flex-wrap items-center gap-2.5">
            <NuxtLink
              :to="`/upload/lyrics/new?songId=${savedSong.id}`"
              class="inline-flex items-center min-h-[36px] px-3.5 py-2 text-xs font-semibold border rounded-[var(--radius-control)] no-underline"
              style="
                background: var(--accent);
                color: var(--on-accent);
                border-color: var(--accent);
              "
            >
              前往編輯歌詞版本 →
            </NuxtLink>
            <NuxtLink
              :to="`/player/${savedSong.id}`"
              class="inline-flex items-center min-h-[36px] px-3.5 py-2 text-xs font-medium border rounded-[var(--radius-control)] no-underline"
              style="border-color: var(--accent); color: var(--accent); background: var(--bg-clean)"
            >
              進入雙語播放器 ↗
            </NuxtLink>
          </div>
        </div>

        <!-- Submit Row -->
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            :disabled="loading"
            class="btn-editorial-accent cursor-pointer disabled:opacity-50"
          >
            {{ loading ? '儲存中…' : isEditMode ? '儲存歌曲變更' : '建立歌曲並前往編輯歌詞' }}
          </button>
          <NuxtLink
            to="/upload"
            class="btn-editorial no-underline"
            style="color: var(--ink-secondary)"
          >
            返回管理台
          </NuxtLink>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  CoverAspect,
  CreateSongInput,
  SongListRecord,
  SongRecord,
} from '~/composables/useDatabase'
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
