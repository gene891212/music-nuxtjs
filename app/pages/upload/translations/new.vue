<template>
  <div class="translations-page min-h-screen" style="color: var(--ink-primary)">
    <div class="max-w-4xl mx-auto px-4 sm:px-7 pt-8 pb-20 space-y-8">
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
            LYRIC VERSIONS & ALIASES
          </p>
          <h1
            class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight"
            style="color: var(--ink-primary)"
          >
            版本標題與授權速管
          </h1>
          <p class="text-sm" style="color: var(--ink-secondary)">
            快速管理歌曲各歌詞版本的譯名、標籤、授權狀態、譯者與預設版本；逐句歌詞內容可直連編輯器。
          </p>
        </div>

        <div v-if="selectedSongId" class="flex flex-wrap items-center gap-2 text-xs">
          <NuxtLink
            :to="`/upload/lyrics/new?songId=${selectedSongId}`"
            class="inline-flex items-center min-h-[36px] px-3.5 py-2 font-medium border rounded-[var(--radius-control)] no-underline"
            style="
              border-color: var(--accent);
              color: var(--accent);
              background: var(--accent-soft);
            "
          >
            前往逐句歌詞編輯器 →
          </NuxtLink>
          <NuxtLink :to="`/player/${selectedSongId}`" class="btn-editorial font-mono no-underline">
            播放頁 ↗
          </NuxtLink>
        </div>
      </header>

      <!-- Song Picker -->
      <section
        class="p-6 border rounded-[var(--radius-card)] space-y-3"
        style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
      >
        <label
          for="song-select"
          class="block text-xs font-mono tracking-wider uppercase"
          style="color: var(--accent)"
        >
          選擇歌曲 *
        </label>
        <div class="flex gap-2">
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
          <NuxtLink
            to="/upload/songs/new"
            class="px-4 py-2 text-xs font-medium border rounded-[var(--radius-control)] no-underline whitespace-nowrap inline-flex items-center"
            style="
              border-color: var(--accent);
              color: var(--accent);
              background: var(--accent-soft);
            "
          >
            + 新增歌曲
          </NuxtLink>
        </div>
      </section>

      <!-- Feedback -->
      <div
        v-if="errorMessage"
        class="p-4 border rounded-[var(--radius-card)] text-sm"
        style="border-color: var(--danger); background: var(--danger-soft); color: var(--danger)"
      >
        {{ errorMessage }}
      </div>
      <div
        v-if="successMessage"
        class="p-4 border rounded-[var(--radius-card)] text-sm"
        style="border-color: var(--accent); background: var(--accent-soft); color: var(--accent)"
      >
        {{ successMessage }}
      </div>

      <template v-if="selectedSongDetail">
        <!-- Lyric Versions Quick Manager -->
        <section
          class="p-6 border rounded-[var(--radius-card)] space-y-5"
          style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
        >
          <div
            class="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            style="border-color: var(--rule)"
          >
            <div>
              <h2
                class="text-xs font-mono tracking-[0.14em] uppercase"
                style="color: var(--accent)"
              >
                01 · 歌詞版本詮釋資料 ({{ versionForms.length }})
              </h2>
              <p class="text-xs mt-1" style="color: var(--ink-muted)">
                直接修改任一版本的譯名、標籤、授權狀態、譯者與預設狀態，或建立空版本佔位紀錄。
              </p>
            </div>
            <NuxtLink
              :to="`/upload/lyrics/new?songId=${selectedSongId}`"
              class="text-xs font-mono underline underline-offset-4"
              style="color: var(--accent)"
            >
              開啟逐句雙語編輯器 ↗
            </NuxtLink>
          </div>

          <div
            v-if="versionForms.length === 0"
            class="py-8 text-center border rounded-[var(--radius-card)] text-sm"
            style="border-color: var(--rule); color: var(--ink-muted)"
          >
            此歌曲尚無任何歌詞版本。可直接於下方快速建立版本，或前往逐句歌詞編輯器匯入內容。
          </div>

          <div v-else class="space-y-4">
            <div
              v-for="vf in versionForms"
              :key="vf.id"
              class="p-4 border rounded-[var(--radius-card)] space-y-4"
              style="background: var(--bg-clean); border-color: var(--rule)"
            >
              <div
                class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b"
                style="border-color: var(--rule)"
              >
                <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span style="color: var(--accent)">#{{ vf.id }}</span>
                  <span style="color: var(--ink-muted)">{{ vf.line_count }} 句歌詞</span>
                  <span
                    v-if="vf.is_default"
                    class="px-1.5 py-0.5 text-[11px] rounded-[var(--radius-control)]"
                    style="background: var(--accent); color: var(--on-accent)"
                  >
                    預設版本
                  </span>
                </div>

                <div class="flex items-center gap-2 text-xs">
                  <NuxtLink
                    :to="`/upload/lyrics/new?songId=${selectedSongId}&versionId=${vf.id}`"
                    class="px-2.5 py-1 border rounded-[var(--radius-control)] no-underline"
                    style="
                      border-color: var(--accent);
                      color: var(--accent);
                      background: var(--accent-soft);
                    "
                  >
                    編輯逐句歌詞 →
                  </NuxtLink>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    語言代碼
                  </label>
                  <select
                    v-model="vf.language_code"
                    class="editorial-input w-full"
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
                </div>

                <div>
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    版本標籤
                  </label>
                  <input
                    v-model="vf.label"
                    type="text"
                    placeholder="日文+官方中譯"
                    class="editorial-input w-full"
                    :disabled="savingId === vf.id"
                  />
                </div>

                <div>
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    翻譯標題
                  </label>
                  <input
                    v-model="vf.translated_title"
                    type="text"
                    placeholder="譯名"
                    class="editorial-input w-full"
                    :disabled="savingId === vf.id"
                  />
                </div>

                <div>
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    授權狀態
                  </label>
                  <select
                    v-model="vf.license_status"
                    class="editorial-input w-full"
                    :disabled="savingId === vf.id"
                  >
                    <option v-for="opt in LICENSE_OPTIONS" :key="opt.value" :value="opt.value">
                      {{ opt.label }}
                    </option>
                  </select>
                </div>

                <div>
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    譯者
                  </label>
                  <input
                    v-model="vf.translator"
                    type="text"
                    placeholder="譯者名稱"
                    class="editorial-input w-full"
                    :disabled="savingId === vf.id"
                  />
                </div>

                <div>
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    來源
                  </label>
                  <input
                    v-model="vf.source"
                    type="text"
                    placeholder="URL 或來源"
                    class="editorial-input w-full"
                    :disabled="savingId === vf.id"
                  />
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label class="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                  <input
                    v-model="vf.is_default"
                    type="checkbox"
                    class="h-4 w-4 accent-[var(--accent)]"
                    :disabled="savingId === vf.id"
                  />
                  <span style="color: var(--ink-primary)">設為此歌曲預設顯示版本</span>
                </label>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    :disabled="savingId === vf.id"
                    class="px-3.5 py-1.5 text-xs font-semibold border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-50"
                    style="
                      background: var(--accent);
                      color: var(--on-accent);
                      border-color: var(--accent);
                    "
                    @click="handleUpdateVersion(vf)"
                  >
                    {{ savingId === vf.id ? '儲存中…' : '儲存版本設定' }}
                  </button>
                  <button
                    type="button"
                    :disabled="savingId === vf.id"
                    class="px-3 py-1.5 text-xs border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-50"
                    style="
                      border-color: var(--rule-strong);
                      color: var(--danger);
                      background: transparent;
                    "
                    @click="handleDeleteVersion(vf.id)"
                  >
                    刪除
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Quick Create Version Metadata -->
          <form
            class="p-4 border rounded-[var(--radius-card)] space-y-4"
            style="border-color: var(--rule-strong); background: var(--band-b)"
            @submit.prevent="handleCreateVersion"
          >
            <h3 class="text-xs font-mono tracking-wider uppercase" style="color: var(--accent)">
              + 快速建立新歌詞版本紀錄
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                  語言代碼 *
                </label>
                <select
                  v-model="newVersion.language_code"
                  class="editorial-input w-full"
                  :disabled="creatingVersion"
                >
                  <option v-for="lang in ALL_LANGUAGES" :key="lang" :value="lang">
                    {{ getLanguageName(lang) }} ({{ lang }})
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                  版本標籤
                </label>
                <input
                  v-model="newVersion.label"
                  type="text"
                  placeholder="例如：繁體中譯 / Live 版"
                  class="editorial-input w-full"
                  :disabled="creatingVersion"
                />
              </div>
              <div>
                <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                  翻譯標題
                </label>
                <input
                  v-model="newVersion.translated_title"
                  type="text"
                  placeholder="譯名"
                  class="editorial-input w-full"
                  :disabled="creatingVersion"
                />
              </div>
              <div>
                <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                  授權狀態
                </label>
                <select
                  v-model="newVersion.license_status"
                  class="editorial-input w-full"
                  :disabled="creatingVersion"
                >
                  <option v-for="opt in LICENSE_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                  譯者
                </label>
                <input
                  v-model="newVersion.translator"
                  type="text"
                  placeholder="譯者"
                  class="editorial-input w-full"
                  :disabled="creatingVersion"
                />
              </div>
              <div>
                <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                  來源
                </label>
                <input
                  v-model="newVersion.source"
                  type="text"
                  placeholder="URL 或來源"
                  class="editorial-input w-full"
                  :disabled="creatingVersion"
                />
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3">
              <label class="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  v-model="newVersion.is_default"
                  type="checkbox"
                  class="h-4 w-4 accent-[var(--accent)]"
                  :disabled="creatingVersion"
                />
                <span style="color: var(--ink-primary)">建立後設為預設版本</span>
              </label>

              <button
                type="submit"
                :disabled="creatingVersion"
                class="btn-editorial-accent cursor-pointer disabled:opacity-50"
              >
                {{ creatingVersion ? '建立中…' : '+ 建立版本紀錄' }}
              </button>
            </div>
          </form>
        </section>

        <!-- Song Search Aliases Companion -->
        <section
          class="p-6 border rounded-[var(--radius-card)] space-y-4"
          style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
        >
          <div class="border-b pb-3" style="border-color: var(--rule)">
            <h2 class="text-xs font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
              02 · 搜尋別名與羅馬拼音 ({{ aliases.length }})
            </h2>
          </div>

          <form class="flex flex-col sm:flex-row gap-2" @submit.prevent="handleAddAliases">
            <input
              v-model="aliasInput"
              type="text"
              placeholder="輸入以逗號分隔的別名或羅馬拼音，例如：hoshikuzu venus, 星塵維納斯"
              class="editorial-input flex-1"
              :disabled="savingAliases"
            />
            <button
              type="submit"
              :disabled="savingAliases || !aliasInput.trim()"
              class="px-4 py-2 text-xs font-medium border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-45 whitespace-nowrap"
              style="
                border-color: var(--accent);
                color: var(--accent);
                background: var(--accent-soft);
              "
            >
              {{ savingAliases ? '儲存中…' : '+ 新增別名' }}
            </button>
          </form>

          <div v-if="aliases.length > 0" class="flex flex-wrap gap-2">
            <span
              v-for="alias in aliases"
              :key="alias"
              class="inline-flex items-center gap-2 px-3 py-1 text-xs border rounded-[var(--radius-control)]"
              style="
                border-color: var(--rule);
                background: var(--bg-clean);
                color: var(--ink-primary);
              "
            >
              <span>{{ alias }}</span>
              <button
                type="button"
                class="bg-transparent border-0 cursor-pointer leading-none"
                style="color: var(--ink-muted)"
                :disabled="savingAliases"
                :aria-label="`移除別名 ${alias}`"
                @click="removeAlias(alias)"
              >
                ×
              </button>
            </span>
          </div>
          <p v-else class="text-xs" style="color: var(--ink-muted)">尚未設定搜尋別名。</p>
        </section>
      </template>
    </div>
  </div>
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
