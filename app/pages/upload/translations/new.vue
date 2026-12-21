<template>
  <UiPage width="form" class="space-y-8">
    <UiPageHeader back-to="/upload" back-label="返回管理工作台" title="版本標題與授權速管">
      <p>
        快速管理歌曲各歌詞版本的譯名、標籤、授權狀態、譯者與預設版本；逐句歌詞內容可直連編輯器。
      </p>
      <template v-if="selectedSongId" #actions>
        <UiButton :to="`/upload/lyrics/new?songId=${selectedSongId}`" variant="soft">
          前往逐句歌詞編輯器 →
        </UiButton>
        <UiButton :to="`/player/${selectedSongId}`" class="font-mono">播放頁 ↗</UiButton>
      </template>
    </UiPageHeader>

    <!-- Song Picker -->
    <UiSectionCard>
      <UiField label="選擇歌曲" for="song-select" required>
        <div class="flex flex-col sm:flex-row gap-2">
          <select
            id="song-select"
            v-model="selectedSongId"
            class="editorial-input flex-1"
            :disabled="loadingInitial"
            @change="onSongSelected"
          >
            <option value="">-- 選擇曲庫中的歌曲 --</option>
            <option v-for="song in songs" :key="song.id" :value="String(song.id)">
              {{ song.title }}{{ song.artist ? ` (${song.artist})` : '' }}
            </option>
          </select>
          <UiButton to="/upload/songs/new" variant="soft">+ 新增歌曲</UiButton>
        </div>
      </UiField>
    </UiSectionCard>

    <!-- Feedback -->
    <UiAlert v-if="errorMessage" tone="danger" class="text-sm">{{ errorMessage }}</UiAlert>
    <UiAlert v-if="successMessage" tone="accent" class="text-sm">{{ successMessage }}</UiAlert>

    <template v-if="selectedSongDetail">
      <!-- Lyric Versions Quick Manager -->
      <UiSectionCard eyebrow="01" :title="`歌詞版本詮釋資料 (${versionForms.length})`">
        <template #actions>
          <NuxtLink
            :to="`/upload/lyrics/new?songId=${selectedSongId}`"
            class="inline-flex items-center [@media(pointer:coarse)]:min-h-[44px] text-xs font-mono underline underline-offset-4 text-accent"
          >
            開啟逐句雙語編輯器 ↗
          </NuxtLink>
        </template>

        <p class="text-xs text-ink-muted">
          直接修改任一版本的譯名、標籤、授權狀態、譯者與預設狀態，或建立空版本佔位紀錄。
        </p>

        <UiAsyncState
          v-if="versionForms.length === 0"
          state="empty"
          message="此歌曲尚無任何歌詞版本。可直接於下方快速建立版本，或前往逐句歌詞編輯器匯入內容。"
        />

        <div v-else class="space-y-4">
          <div
            v-for="vf in versionForms"
            :key="vf.id"
            class="p-4 border rounded-card space-y-4 bg-canvas"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b">
              <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span class="text-accent">#{{ vf.id }}</span>
                <span class="text-ink-muted">{{ vf.line_count }} 句歌詞</span>
                <span
                  v-if="vf.is_default"
                  class="px-1.5 py-0.5 text-label rounded-control bg-accent text-on-accent"
                >
                  預設版本
                </span>
              </div>

              <UiButton
                size="sm"
                variant="soft"
                :to="`/upload/lyrics/new?songId=${selectedSongId}&versionId=${vf.id}`"
              >
                編輯逐句歌詞 →
              </UiButton>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <UiField label="語言代碼" :for="`vf-${vf.id}-lang`">
                <select
                  :id="`vf-${vf.id}-lang`"
                  v-model="vf.language_code"
                  class="editorial-input"
                  :disabled="savingId === vf.id"
                >
                  <option
                    v-for="lang in getLangOptions(vf.language_code)"
                    :key="lang"
                    :value="lang"
                  >
                    {{ getLanguageName(lang) }} ({{ lang }})
                  </option>
                </select>
              </UiField>

              <UiField label="版本標籤" :for="`vf-${vf.id}-label`">
                <input
                  :id="`vf-${vf.id}-label`"
                  v-model="vf.label"
                  type="text"
                  placeholder="日文+官方中譯"
                  class="editorial-input"
                  :disabled="savingId === vf.id"
                />
              </UiField>

              <UiField label="翻譯標題" :for="`vf-${vf.id}-title`">
                <input
                  :id="`vf-${vf.id}-title`"
                  v-model="vf.translated_title"
                  type="text"
                  placeholder="譯名"
                  class="editorial-input"
                  :disabled="savingId === vf.id"
                />
              </UiField>

              <UiField label="授權狀態" :for="`vf-${vf.id}-license`">
                <select
                  :id="`vf-${vf.id}-license`"
                  v-model="vf.license_status"
                  class="editorial-input"
                  :disabled="savingId === vf.id"
                >
                  <option v-for="opt in LICENSE_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
              </UiField>

              <UiField label="譯者" :for="`vf-${vf.id}-translator`">
                <input
                  :id="`vf-${vf.id}-translator`"
                  v-model="vf.translator"
                  type="text"
                  placeholder="譯者名稱"
                  class="editorial-input"
                  :disabled="savingId === vf.id"
                />
              </UiField>

              <UiField label="來源" :for="`vf-${vf.id}-source`">
                <input
                  :id="`vf-${vf.id}-source`"
                  v-model="vf.source"
                  type="text"
                  placeholder="URL 或來源"
                  class="editorial-input"
                  :disabled="savingId === vf.id"
                />
              </UiField>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label
                class="inline-flex items-center gap-2 min-h-[30px] [@media(pointer:coarse)]:min-h-[44px] text-xs cursor-pointer select-none"
              >
                <input
                  v-model="vf.is_default"
                  type="checkbox"
                  class="h-4 w-4"
                  :disabled="savingId === vf.id"
                />
                <span class="text-ink">設為此歌曲預設顯示版本</span>
              </label>

              <div class="flex items-center gap-2">
                <UiButton
                  size="sm"
                  variant="accent"
                  :loading="savingId === vf.id"
                  @click="handleUpdateVersion(vf)"
                >
                  {{ savingId === vf.id ? '儲存中…' : '儲存版本設定' }}
                </UiButton>
                <UiButton
                  size="sm"
                  variant="danger"
                  :disabled="savingId === vf.id"
                  @click="handleDeleteVersion(vf.id)"
                >
                  刪除
                </UiButton>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Create Version Metadata -->
        <form
          class="p-4 border rounded-card space-y-4 border-rule-strong bg-band-b"
          @submit.prevent="handleCreateVersion"
        >
          <h3 class="text-label font-mono uppercase tracking-eyebrow text-accent">
            + 快速建立新歌詞版本紀錄
          </h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <UiField label="語言代碼" for="new-version-lang" required>
              <select
                id="new-version-lang"
                v-model="newVersion.language_code"
                class="editorial-input"
                :disabled="creatingVersion"
              >
                <option v-for="lang in ALL_LANGUAGES" :key="lang" :value="lang">
                  {{ getLanguageName(lang) }} ({{ lang }})
                </option>
              </select>
            </UiField>

            <UiField label="版本標籤" for="new-version-label">
              <input
                id="new-version-label"
                v-model="newVersion.label"
                type="text"
                placeholder="例如：繁體中譯 / Live 版"
                class="editorial-input"
                :disabled="creatingVersion"
              />
            </UiField>

            <UiField label="翻譯標題" for="new-version-title">
              <input
                id="new-version-title"
                v-model="newVersion.translated_title"
                type="text"
                placeholder="譯名"
                class="editorial-input"
                :disabled="creatingVersion"
              />
            </UiField>

            <UiField label="授權狀態" for="new-version-license">
              <select
                id="new-version-license"
                v-model="newVersion.license_status"
                class="editorial-input"
                :disabled="creatingVersion"
              >
                <option v-for="opt in LICENSE_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </UiField>

            <UiField label="譯者" for="new-version-translator">
              <input
                id="new-version-translator"
                v-model="newVersion.translator"
                type="text"
                placeholder="譯者"
                class="editorial-input"
                :disabled="creatingVersion"
              />
            </UiField>

            <UiField label="來源" for="new-version-source">
              <input
                id="new-version-source"
                v-model="newVersion.source"
                type="text"
                placeholder="URL 或來源"
                class="editorial-input"
                :disabled="creatingVersion"
              />
            </UiField>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <label
              class="inline-flex items-center gap-2 min-h-[30px] [@media(pointer:coarse)]:min-h-[44px] text-xs cursor-pointer select-none"
            >
              <input
                v-model="newVersion.is_default"
                type="checkbox"
                class="h-4 w-4"
                :disabled="creatingVersion"
              />
              <span class="text-ink">建立後設為預設版本</span>
            </label>

            <UiButton type="submit" variant="accent" :loading="creatingVersion">
              {{ creatingVersion ? '建立中…' : '+ 建立版本紀錄' }}
            </UiButton>
          </div>
        </form>
      </UiSectionCard>

      <!-- Song Search Aliases Companion -->
      <UiSectionCard eyebrow="02" :title="`搜尋別名與羅馬拼音 (${aliases.length})`">
        <form class="flex flex-col sm:flex-row gap-2" @submit.prevent="handleAddAliases">
          <input
            v-model="aliasInput"
            type="text"
            placeholder="輸入以逗號分隔的別名或羅馬拼音，例如：hoshikuzu venus, 星塵維納斯"
            aria-label="新增搜尋別名"
            class="editorial-input flex-1"
            :disabled="savingAliases"
          />
          <UiButton
            type="submit"
            variant="soft"
            :disabled="!aliasInput.trim()"
            :loading="savingAliases"
          >
            {{ savingAliases ? '儲存中…' : '+ 新增別名' }}
          </UiButton>
        </form>

        <div v-if="aliases.length > 0" class="flex flex-wrap gap-2">
          <span
            v-for="alias in aliases"
            :key="alias"
            class="inline-flex items-center gap-1 pl-3 pr-1 py-0.5 text-xs border rounded-control bg-canvas text-ink"
          >
            <span>{{ alias }}</span>
            <button
              type="button"
              class="inline-flex items-center justify-center w-6 h-6 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:-my-2.5 bg-transparent border-0 cursor-pointer leading-none text-ink-muted hover:text-danger disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="savingAliases"
              :aria-label="`移除別名 ${alias}`"
              @click="removeAlias(alias)"
            >
              ×
            </button>
          </span>
        </div>
        <p v-else class="text-xs text-ink-muted">尚未設定搜尋別名。</p>
      </UiSectionCard>
    </template>
  </UiPage>
</template>

<script setup lang="ts">
import type { LicenseStatus, SongDetailRecord, SongListRecord } from '~/composables/useDatabase'
import { ALL_LANGUAGES, getLanguageName } from '~/utils/languages'

interface EditableVersionForm {
  id: number
  language_code: string
  label: string
  translated_title: string
  license_status: LicenseStatus
  translator: string
  source: string
  is_default: boolean
  line_count: number
}

const LICENSE_OPTIONS: Array<{ value: LicenseStatus; label: string }> = [
  { value: 'official', label: '官方歌詞 (official)' },
  { value: 'authorized', label: '授權翻譯 (authorized)' },
  { value: 'self', label: '個人自譯 (self)' },
  { value: 'ai_draft', label: 'AI 初譯 (ai_draft)' },
  { value: 'unknown', label: '未標示 (unknown)' },
]

const route = useRoute()
const { getSongs, getSongById, createLyrics, updateLyrics, deleteLyrics, updateSong } =
  useDatabase()

const songs = ref<SongListRecord[]>([])
const selectedSongId = ref('')
const selectedSongDetail = ref<SongDetailRecord | null>(null)
const versionForms = ref<EditableVersionForm[]>([])

const newVersion = reactive({
  language_code: 'zh-TW',
  label: '',
  translated_title: '',
  license_status: 'self' as LicenseStatus,
  translator: '',
  source: '',
  is_default: false,
})

const aliasInput = ref('')
const loadingInitial = ref(false)
const savingId = ref<number | null>(null)
const creatingVersion = ref(false)
const savingAliases = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const aliases = computed(() => selectedSongDetail.value?.aliases || [])

const getLangOptions = (current: string) => {
  const list = [...ALL_LANGUAGES] as string[]
  if (current && !list.includes(current)) list.push(current)
  return list
}

const syncVersionForms = (detail: SongDetailRecord) => {
  versionForms.value = (detail.lyric_versions || []).map(v => ({
    id: v.id,
    language_code: v.language_code,
    label: v.label || '',
    translated_title: v.translated_title || '',
    license_status: v.license_status || 'unknown',
    translator: v.translator || '',
    source: v.source || '',
    is_default: Boolean(v.is_default),
    line_count: v.line_count ?? v.lines?.length ?? 0,
  }))
}

const loadSongDetail = async () => {
  if (!selectedSongId.value) {
    selectedSongDetail.value = null
    versionForms.value = []
    return
  }
  const detail = await getSongById(Number(selectedSongId.value))
  selectedSongDetail.value = detail
  syncVersionForms(detail)
}

const onSongSelected = async () => {
  errorMessage.value = ''
  successMessage.value = ''
  aliasInput.value = ''
  try {
    await loadSongDetail()
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '載入歌曲詳情失敗'
  }
}

const handleUpdateVersion = async (vf: EditableVersionForm) => {
  savingId.value = vf.id
  errorMessage.value = ''
  successMessage.value = ''
  try {
    await updateLyrics(vf.id, {
      language_code: vf.language_code,
      label: vf.label.trim() || null,
      translated_title: vf.translated_title.trim() || null,
      license_status: vf.license_status,
      translator: vf.translator.trim() || null,
      source: vf.source.trim() || null,
      is_default: vf.is_default,
    })
    await loadSongDetail()
    successMessage.value = `已更新版本 #${vf.id} 的設定。`
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '更新版本失敗'
  } finally {
    savingId.value = null
  }
}

const handleDeleteVersion = async (versionId: number) => {
  if (!confirm(`確定要刪除版本 #${versionId} 嗎？此操作無法復原。`)) return
  savingId.value = versionId
  errorMessage.value = ''
  successMessage.value = ''
  try {
    await deleteLyrics(versionId)
    await loadSongDetail()
    successMessage.value = `已刪除版本 #${versionId}。`
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '刪除版本失敗'
  } finally {
    savingId.value = null
  }
}

const handleCreateVersion = async () => {
  if (!selectedSongId.value) return
  creatingVersion.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const created = await createLyrics({
      song_id: Number(selectedSongId.value),
      language_code: newVersion.language_code,
      label: newVersion.label.trim() || null,
      translated_title: newVersion.translated_title.trim() || null,
      license_status: newVersion.license_status,
      translator: newVersion.translator.trim() || null,
      source: newVersion.source.trim() || null,
      is_default: newVersion.is_default,
      lines: [],
    })
    newVersion.label = ''
    newVersion.translated_title = ''
    newVersion.translator = ''
    newVersion.source = ''
    newVersion.is_default = false
    await loadSongDetail()
    successMessage.value = `已建立版本 #${created.id}，可點擊「編輯逐句歌詞 →」填入歌詞內容。`
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '建立版本失敗'
  } finally {
    creatingVersion.value = false
  }
}

const saveAliases = async (nextAliases: string[], msg: string) => {
  if (!selectedSongId.value) return
  savingAliases.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const updated = await updateSong(Number(selectedSongId.value), { aliases: nextAliases })
    if (selectedSongDetail.value) {
      selectedSongDetail.value.aliases = updated.aliases ?? nextAliases
    }
    successMessage.value = msg
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '更新別名失敗'
  } finally {
    savingAliases.value = false
  }
}

const handleAddAliases = async () => {
  const entries = aliasInput.value
    .split(/[,，]/)
    .map(s => s.trim())
    .filter(Boolean)
  if (entries.length === 0) return

  const merged = [...aliases.value]
  for (const entry of entries) {
    if (!merged.includes(entry)) merged.push(entry)
  }
  if (merged.length === aliases.value.length) {
    errorMessage.value = '輸入的別名皆已存在'
    return
  }

  await saveAliases(merged, '別名已新增！')
  if (!errorMessage.value) {
    aliasInput.value = ''
  }
}

const removeAlias = async (target: string) => {
  await saveAliases(
    aliases.value.filter(a => a !== target),
    `已移除別名「${target}」。`
  )
}

onMounted(async () => {
  loadingInitial.value = true
  try {
    const list = await getSongs()
    songs.value = Array.isArray(list) ? list : []

    if (route.query.songId) {
      selectedSongId.value = String(route.query.songId)
      await loadSongDetail()
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '載入歌曲列表失敗'
  } finally {
    loadingInitial.value = false
  }
})

useHead({
  title: '版本標題與授權速管 - 音帖',
})
</script>
