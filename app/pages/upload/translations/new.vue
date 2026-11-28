<template>
  <div class="min-h-screen bg-gray-50 py-12 px-4">
    <div class="max-w-4xl mx-auto">
      <!-- 標題區 -->
      <div class="mb-8">
        <NuxtLink
          to="/upload"
          class="inline-flex items-center text-red-500 hover:text-red-600 mb-4"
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
            <h1 class="text-3xl font-bold text-gray-900">歌曲別名與搜尋關鍵字管理</h1>
            <p class="mt-2 text-gray-600">
              管理歌曲別名、常用譯名與羅馬拼音，讓使用者更容易搜尋到歌曲
            </p>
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

      <!-- 內容卡片 -->
      <div class="bg-white rounded-xl shadow-sm overflow-hidden">
        <div class="p-8 space-y-6">
          <!-- 歌曲選擇 -->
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

          <!-- 歌曲資訊與別名管理 -->
          <div v-if="selectedSongDetail" class="space-y-6">
            <div class="border-b border-gray-200 pb-4">
              <h2 class="font-semibold text-gray-900 mb-2">歌曲資訊</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span class="text-gray-600">標題:</span>
                  <p class="font-medium text-gray-900">{{ selectedSongDetail.title }}</p>
                </div>
                <div>
                  <span class="text-gray-600">藝術家:</span>
                  <p class="font-medium text-gray-900">{{ selectedSongDetail.artist || '-' }}</p>
                </div>
              </div>
            </div>

            <!-- 新增別名 / 羅馬拼音 -->
            <form class="space-y-3" @submit.prevent="handleAddAliases">
              <label for="alias-input" class="block text-sm font-medium text-gray-700">
                新增別名 / 譯名 / 羅馬拼音
              </label>
              <div class="flex flex-col sm:flex-row gap-2">
                <input
                  id="alias-input"
                  v-model="aliasInput"
                  type="text"
                  placeholder="輸入單個或以逗號分隔多個關鍵字，例如：hoshikuzu venus, 星塵維納斯"
                  class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  :disabled="loading"
                />
                <button
                  type="submit"
                  :disabled="loading || !aliasInput.trim()"
                  class="px-5 py-2 bg-red-500 text-white font-medium rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  {{ loading ? '儲存中...' : '新增別名' }}
                </button>
              </div>
              <p class="text-xs text-gray-500">
                支援半形或全形逗號（<code>,</code> / <code>，</code>）一次新增多個別名或羅馬拼音。
              </p>
            </form>

            <!-- 目前別名列表 -->
            <div>
              <h3 class="font-semibold text-gray-900 mb-3">
                目前別名與搜尋關鍵字（{{ aliases.length }}）
              </h3>
              <div v-if="aliases.length > 0" class="flex flex-wrap gap-2">
                <span
                  v-for="alias in aliases"
                  :key="alias"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm bg-gray-100 text-gray-800 border border-gray-200"
                >
                  <span>{{ alias }}</span>
                  <button
                    type="button"
                    class="text-gray-400 hover:text-red-500 transition-colors leading-none"
                    :disabled="loading"
                    :aria-label="`刪除別名 ${alias}`"
                    @click="removeAlias(alias)"
                  >
                    ×
                  </button>
                </span>
              </div>
              <p v-else class="text-sm text-gray-500 italic">尚未設定任何別名或搜尋關鍵字</p>
            </div>

            <!-- 版本翻譯標題唯讀摘要 -->
            <div class="border-t border-gray-200 pt-6">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 class="font-semibold text-gray-900">各歌詞版本翻譯標題（唯讀摘要）</h3>
                <NuxtLink
                  :to="`/upload/lyrics/new?songId=${selectedSongId}`"
                  class="text-sm font-medium text-red-500 hover:text-red-600 hover:underline"
                >
                  前往歌詞版本管理編輯 →
                </NuxtLink>
              </div>

              <div v-if="versionTranslatedTitles.length > 0" class="space-y-2">
                <div
                  v-for="version in versionTranslatedTitles"
                  :key="version.id"
                  class="p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p class="text-xs font-medium text-gray-500">
                      {{ version.label || getLanguageName(version.language_code) }}
                      <span v-if="version.label">
                        ({{ getLanguageName(version.language_code) }})
                      </span>
                    </p>
                    <p class="text-sm font-medium text-gray-900 mt-0.5">
                      {{ version.translated_title }}
                    </p>
                  </div>
                  <span
                    v-if="version.is_default"
                    class="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-600 font-medium"
                  >
                    預設版本
                  </span>
                </div>
              </div>
              <p v-else class="text-sm text-gray-500">
                目前尚無版本翻譯標題，可至歌詞版本管理中為各版本設定「翻譯標題」。
              </p>
            </div>
          </div>

          <!-- 錯誤訊息 -->
          <div v-if="errorMessage" class="rounded-lg bg-red-50 p-4 border border-red-200">
            <p class="text-sm text-red-700">{{ errorMessage }}</p>
          </div>

          <!-- 成功訊息 -->
          <div v-if="successMessage" class="rounded-lg bg-green-50 p-4 border border-green-200">
            <p class="text-sm text-green-700">{{ successMessage }}</p>
          </div>

          <!-- 底部按鈕 -->
          <div v-if="selectedSongDetail" class="flex justify-end pt-4 border-t border-gray-200">
            <NuxtLink
              to="/upload"
              class="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              完成
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SongDetailRecord, SongListRecord } from '~/composables/useDatabase'
import { getLanguageName } from '~/utils/languages'

const route = useRoute()
const { getSongs, getSongById, updateSong } = useDatabase()

const songs = ref<SongListRecord[]>([])
const selectedSongId = ref('')
const selectedSongDetail = ref<SongDetailRecord | null>(null)
const aliasInput = ref('')

const loadingInitial = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const aliases = computed(() => selectedSongDetail.value?.aliases || [])

const versionTranslatedTitles = computed(() =>
  (selectedSongDetail.value?.lyric_versions || []).filter(
    v => v.translated_title !== null && v.translated_title.trim() !== ''
  )
)

const loadSongDetail = async () => {
  if (!selectedSongId.value) {
    selectedSongDetail.value = null
    return
  }

  try {
    selectedSongDetail.value = await getSongById(Number(selectedSongId.value))
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    errorMessage.value = '載入歌曲詳細資訊失敗: ' + (error.message || '未知錯誤')
  }
}

const onSongSelected = async () => {
  errorMessage.value = ''
  successMessage.value = ''
  aliasInput.value = ''
  await loadSongDetail()
}

const saveAliases = async (nextAliases: string[], message: string) => {
  if (!selectedSongId.value) return

  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const updated = await updateSong(Number(selectedSongId.value), { aliases: nextAliases })
    if (selectedSongDetail.value) {
      selectedSongDetail.value.aliases = updated.aliases ?? nextAliases
    }
    successMessage.value = message
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    errorMessage.value = '更新別名失敗: ' + (error.message || '未知錯誤')
  } finally {
    loading.value = false
  }
}

const handleAddAliases = async () => {
  const newEntries = aliasInput.value
    .split(/[,，]/)
    .map(s => s.trim())
    .filter(Boolean)

  if (newEntries.length === 0) {
    errorMessage.value = '請輸入至少一個別名或關鍵字'
    return
  }

  const merged = [...aliases.value]
  for (const entry of newEntries) {
    if (!merged.includes(entry)) {
      merged.push(entry)
    }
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
  const nextAliases = aliases.value.filter(item => item !== target)
  await saveAliases(nextAliases, `已移除別名「${target}」`)
}

onMounted(async () => {
  loadingInitial.value = true

  try {
    const result = await getSongs()
    songs.value = Array.isArray(result) ? result : result ? [result] : []

    const queryId = route.query.songId
    if (queryId) {
      selectedSongId.value = String(queryId)
      await loadSongDetail()
    }
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    errorMessage.value = '載入歌曲失敗: ' + (error.message || '未知錯誤')
  } finally {
    loadingInitial.value = false
  }
})

useHead({
  title: '歌曲別名與搜尋關鍵字管理 - YouTube Music',
})
</script>
