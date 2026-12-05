<template>
  <div class="upload-hub min-h-screen" style="color: var(--ink-primary)">
    <div class="max-w-[1320px] mx-auto px-4 sm:px-7 pt-8 pb-20 space-y-10">
      <!-- Header -->
      <header
        class="pb-6 border-b flex flex-wrap items-end justify-between gap-4"
        style="border-color: var(--rule)"
      >
        <div class="space-y-2">
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-1.5 text-xs font-mono tracking-wider hover:underline underline-offset-4"
            style="color: var(--ink-secondary)"
          >
            <span>←</span>
            <span>返回首頁</span>
          </NuxtLink>
          <p
            class="text-[11px] font-mono tracking-[0.14em] uppercase pt-1"
            style="color: var(--accent)"
          >
            STUDIO · ARCHIVE MANAGEMENT
          </p>
          <h1
            class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight"
            style="color: var(--ink-primary)"
          >
            音帖管理工作台
          </h1>
          <p class="text-sm" style="color: var(--ink-secondary)">
            管理曲庫作品、多版本雙語歌詞、現場歌單票券與管理員認證金鑰。
          </p>
        </div>

        <div class="flex items-center gap-2 text-xs font-mono" style="color: var(--ink-muted)">
          <span>{{ songs.length }} 首歌曲</span>
          <span>·</span>
          <span>{{ concerts.length }} 場演出</span>
        </div>
      </header>

      <!-- Admin Password Panel -->
      <section
        class="p-5 sm:p-6 border rounded-[var(--radius-card)] space-y-4"
        style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule-strong)"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2.5">
              <h2
                class="text-sm font-semibold tracking-wider uppercase"
                style="color: var(--ink-primary)"
              >
                管理員金鑰 (x-admin-password)
              </h2>
              <span
                class="px-2 py-0.5 text-[11px] font-mono border rounded-[var(--radius-control)]"
                :style="
                  adminPassword
                    ? 'border-color: var(--accent); background: var(--accent-soft); color: var(--accent);'
                    : 'border-color: var(--rule); background: var(--band-b); color: var(--ink-muted);'
                "
              >
                {{ adminPassword ? '✓ 已設定金鑰' : '尚未設定金鑰' }}
              </span>
            </div>
            <p class="text-xs mt-1" style="color: var(--ink-secondary)">
              若伺服器有設定 <code>NUXT_ADMIN_PASSWORD</code>，所有新增、編輯與刪除 API
              皆會自動帶入此金鑰。
            </p>
          </div>
        </div>

        <form class="flex flex-col sm:flex-row gap-2.5" @submit.prevent="handleSavePassword">
          <div class="relative flex-1">
            <input
              v-model="passwordDraft"
              :type="showPassword ? 'text' : 'password'"
              placeholder="輸入管理員密碼…"
              autocomplete="current-password"
              class="editorial-input w-full pr-16"
            />
            <button
              type="button"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-mono cursor-pointer bg-transparent border-0"
              style="color: var(--ink-muted)"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? '隱藏' : '顯示' }}
            </button>
          </div>
          <button type="submit" class="btn-editorial-accent cursor-pointer whitespace-nowrap">
            儲存金鑰
          </button>
          <button
            v-if="adminPassword"
            type="button"
            class="btn-editorial cursor-pointer whitespace-nowrap"
            style="color: var(--ink-secondary)"
            @click="handleClearPassword"
          >
            清除
          </button>
        </form>

        <p v-if="passwordNotice" class="text-xs font-mono" style="color: var(--accent)">
          {{ passwordNotice }}
        </p>
      </section>

      <!-- 4 Management Action Cards -->
      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <NuxtLink
          v-for="card in actionCards"
          :key="card.to"
          :to="card.to"
          class="action-card group p-5 border flex flex-col justify-between gap-5 no-underline"
        >
          <div class="space-y-2.5">
            <div
              class="flex items-center justify-between text-[11px] font-mono"
              style="color: var(--accent)"
            >
              <span>{{ card.code }}</span>
              <span>↗</span>
            </div>
            <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
              {{ card.title }}
            </h2>
            <p class="text-xs leading-relaxed" style="color: var(--ink-secondary)">
              {{ card.description }}
            </p>
          </div>

          <div
            class="pt-3 border-t text-xs font-mono"
            style="border-color: var(--rule); color: var(--ink-primary)"
          >
            {{ card.cta }} →
          </div>
        </NuxtLink>
      </section>

      <!-- Global Action Feedback -->
      <div
        v-if="feedbackMessage"
        class="p-3.5 border rounded-[var(--radius-card)] text-xs flex items-center justify-between gap-3"
        :style="
          feedbackIsError
            ? 'border-color: var(--danger); background: var(--danger-soft); color: var(--danger);'
            : 'border-color: var(--accent); background: var(--accent-soft); color: var(--accent);'
        "
      >
        <span>{{ feedbackMessage }}</span>
        <button
          type="button"
          class="bg-transparent border-0 text-xs cursor-pointer"
          style="color: inherit"
          @click="feedbackMessage = ''"
        >
          ✕
        </button>
      </div>

      <!-- Existing Songs List -->
      <section class="space-y-4">
        <div
          class="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b"
          style="border-color: var(--rule-strong)"
        >
          <div class="flex items-baseline gap-3">
            <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
              歌曲資料庫
            </h2>
            <span class="text-xs font-mono" style="color: var(--ink-muted)">
              {{ filteredSongs.length }} / {{ songs.length }}
            </span>
          </div>

          <div class="flex items-center gap-3">
            <input
              v-model="songSearch"
              type="search"
              placeholder="篩選歌名或歌手…"
              aria-label="篩選歌曲資料庫"
              class="editorial-input min-h-[38px] text-base sm:text-xs w-52 sm:w-64"
            />
            <NuxtLink
              to="/upload/songs/new"
              class="inline-flex items-center min-h-[36px] px-3 py-1.5 text-xs font-medium border rounded-[var(--radius-control)] no-underline whitespace-nowrap"
              style="
                border-color: var(--accent);
                color: var(--accent);
                background: var(--accent-soft);
              "
            >
              + 新增歌曲
            </NuxtLink>
          </div>
        </div>

        <div
          v-if="loadingLists"
          class="py-10 text-center text-xs font-mono"
          style="color: var(--ink-muted)"
        >
          載入歌曲清單中…
        </div>

        <div
          v-else-if="filteredSongs.length === 0"
          class="py-10 text-center border rounded-[var(--radius-card)] text-sm"
          style="border-color: var(--rule); color: var(--ink-muted)"
        >
          尚無符合條件的歌曲。
        </div>

        <div v-else class="divide-y border-t border-b" style="border-color: var(--rule)">
          <div
            v-for="song in filteredSongs"
            :key="song.id"
            class="hover-row py-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div class="flex items-center gap-3.5 min-w-0">
              <div
                class="art-frame flex-shrink-0 overflow-hidden"
                :class="song.cover_aspect === '1:1' ? 'w-10 aspect-square' : 'w-16 aspect-video'"
              >
                <img
                  v-if="song.youtube_video_id"
                  :src="getYouTubeThumbnail(song.youtube_video_id, 'mq')"
                  :alt="song.title"
                  loading="lazy"
                  class="w-full h-full object-cover block"
                />
                <div
                  v-else
                  class="w-full h-full flex items-center justify-center text-[11px] font-mono"
                  style="color: var(--ink-muted)"
                >
                  NO YT
                </div>
              </div>

              <div class="min-w-0">
                <div class="flex flex-wrap items-baseline gap-x-2">
                  <span
                    lang="ja"
                    class="font-medium text-sm truncate"
                    style="color: var(--ink-primary)"
                  >
                    {{ song.title }}
                  </span>
                  <span class="text-xs truncate" style="color: var(--ink-secondary)">
                    {{ song.artist || '未知藝人' }}
                  </span>
                </div>
                <div
                  class="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] font-mono"
                  style="color: var(--ink-muted)"
                >
                  <span>#{{ song.id }}</span>
                  <span>·</span>
                  <span>{{ song.cover_aspect }}</span>
                  <span>·</span>
                  <span :style="song.lyric_version_count > 0 ? 'color: var(--accent);' : ''">
                    {{ song.lyric_version_count }} 個歌詞版本
                  </span>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 flex-shrink-0 text-xs">
              <NuxtLink
                :to="`/player/${song.id}`"
                class="px-2.5 py-1 border rounded-[var(--radius-control)] no-underline"
                style="border-color: var(--rule); color: var(--ink-primary)"
              >
                播放
              </NuxtLink>
              <NuxtLink
                :to="`/upload/songs/new?id=${song.id}`"
                class="px-2.5 py-1 border rounded-[var(--radius-control)] no-underline"
                style="border-color: var(--rule); color: var(--ink-secondary)"
              >
                編輯
              </NuxtLink>
              <NuxtLink
                :to="`/upload/lyrics/new?songId=${song.id}`"
                class="px-2.5 py-1 border rounded-[var(--radius-control)] no-underline"
                style="
                  border-color: var(--accent);
                  color: var(--accent);
                  background: var(--accent-soft);
                "
              >
                歌詞
              </NuxtLink>
              <button
                type="button"
                :disabled="deletingSongId === song.id"
                class="px-2.5 py-1 border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-50"
                style="border-color: var(--rule); color: var(--danger); background: transparent"
                @click="handleDeleteSong(song)"
              >
                {{ deletingSongId === song.id ? '刪除中' : '刪除' }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Existing Concerts List -->
      <section class="space-y-4">
        <div
          class="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b"
          style="border-color: var(--rule-strong)"
        >
          <div class="flex items-baseline gap-3">
            <h2 class="font-editorial text-xl font-bold" style="color: var(--ink-primary)">
              現場歌單紀錄
            </h2>
            <span class="text-xs font-mono" style="color: var(--ink-muted)">
              {{ concerts.length }} 場
            </span>
          </div>

          <NuxtLink
            to="/upload/concerts/new"
            class="inline-flex items-center min-h-[36px] px-3 py-1.5 text-xs font-medium border rounded-[var(--radius-control)] no-underline whitespace-nowrap"
            style="
              border-color: var(--accent);
              color: var(--accent);
              background: var(--accent-soft);
            "
          >
            + 新增演出歌單
          </NuxtLink>
        </div>

        <div
          v-if="!loadingLists && concerts.length === 0"
          class="py-10 text-center border rounded-[var(--radius-card)] text-sm"
          style="border-color: var(--rule); color: var(--ink-muted)"
        >
          尚未建立任何現場歌單。
        </div>

        <div v-else class="divide-y border-t border-b" style="border-color: var(--rule)">
          <div
            v-for="concert in concerts"
            :key="concert.id"
            class="hover-row py-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div class="min-w-0 space-y-0.5">
              <div
                class="flex flex-wrap items-center gap-2 text-xs font-mono"
                style="color: var(--accent)"
              >
                <span>{{ concert.concert_date }}</span>
                <span v-if="concert.artist" style="color: var(--ink-secondary)"
                  >· {{ concert.artist }}</span
                >
                <span style="color: var(--ink-muted)">
                  · {{ concert.item_count ?? 0 }} 首 ({{ concert.linked_count ?? 0 }} 首可聽)
                </span>
              </div>
              <p
                lang="ja"
                class="font-editorial text-base font-bold truncate"
                style="color: var(--ink-primary)"
              >
                {{ concert.title }}
              </p>
              <p v-if="concert.venue" class="text-xs truncate" style="color: var(--ink-muted)">
                {{ concert.venue }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 flex-shrink-0 text-xs">
              <NuxtLink
                :to="`/concerts/${concert.id}`"
                class="px-2.5 py-1 border rounded-[var(--radius-control)] no-underline"
                style="border-color: var(--rule); color: var(--ink-primary)"
              >
                場刊
              </NuxtLink>
              <NuxtLink
                :to="`/upload/concerts/new?id=${concert.id}`"
                class="px-2.5 py-1 border rounded-[var(--radius-control)] no-underline"
                style="
                  border-color: var(--accent);
                  color: var(--accent);
                  background: var(--accent-soft);
                "
              >
                編輯
              </NuxtLink>
              <button
                type="button"
                :disabled="deletingConcertId === concert.id"
                class="px-2.5 py-1 border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-50"
                style="border-color: var(--rule); color: var(--danger); background: transparent"
                @click="handleDeleteConcert(concert)"
              >
                {{ deletingConcertId === concert.id ? '刪除中' : '刪除' }}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ConcertRecord, SongListRecord } from '~/composables/useDatabase'
import { getYouTubeThumbnail } from '~/utils/youtube'

const { adminPassword, setAdminPassword, clearAdminPassword } = useAdminPassword()
const { getSongs, deleteSong, getConcerts, deleteConcert } = useDatabase()

const passwordDraft = ref(adminPassword.value)
const showPassword = ref(false)
const passwordNotice = ref('')

const songs = ref<SongListRecord[]>([])
const concerts = ref<ConcertRecord[]>([])
const loadingLists = ref(false)
const songSearch = ref('')
const deletingSongId = ref<number | null>(null)
const deletingConcertId = ref<number | null>(null)
const feedbackMessage = ref('')
const feedbackIsError = ref(false)

const actionCards = [
  {
    code: '01 · CATALOG',
    title: '新增與管理歌曲',
    description: '自動偵測 YouTube 標題與 16:9 / 1:1 封面比例，設定創作人員與關聯原曲。',
    cta: '建立或編輯歌曲',
    to: '/upload/songs/new',
  },
  {
    code: '02 · LYRICS',
    title: '多版本歌詞編輯器',
    description: '管理多語系歌詞版本，支援快速匯入與逐句雙語細修、即時時間軸戳記。',
    cta: '開啟歌詞編輯器',
    to: '/upload/lyrics/new',
  },
  {
    code: '03 · SETLISTS',
    title: '現場歌單與演出票券',
    description: '編排演唱會 MAIN / ENCORE / MC 曲序，並串連已收錄曲目進入記憶牆。',
    cta: '編排演出歌單',
    to: '/upload/concerts/new',
  },
  {
    code: '04 · VERSIONS',
    title: '版本標題與授權速管',
    description: '快速維護各歌詞版本的譯名、授權狀態、譯者出處、預設顯示與搜尋別名。',
    cta: '前往速管面板',
    to: '/upload/translations/new',
  },
]

const filteredSongs = computed(() => {
  const q = songSearch.value.trim().toLowerCase()
  if (!q) return songs.value
  return songs.value.filter(s => {
    const text = [s.title, s.artist, s.album_title, ...(s.aliases || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return text.includes(q)
  })
})

const handleSavePassword = () => {
  setAdminPassword(passwordDraft.value.trim())
  passwordNotice.value = adminPassword.value ? '管理員金鑰已儲存至本機。' : '已清除管理員金鑰。'
}

const handleClearPassword = () => {
  passwordDraft.value = ''
  clearAdminPassword()
  passwordNotice.value = '已清除管理員金鑰。'
}

const loadAll = async () => {
  loadingLists.value = true
  try {
    const [songRows, concertRows] = await Promise.all([getSongs(), getConcerts()])
    songs.value = Array.isArray(songRows) ? songRows : []
    concerts.value = Array.isArray(concertRows) ? concertRows : []
  } catch (err) {
    feedbackIsError.value = true
    feedbackMessage.value = err instanceof Error ? err.message : '載入資料失敗'
  } finally {
    loadingLists.value = false
  }
}

const handleDeleteSong = async (song: SongListRecord) => {
  if (!confirm(`確定要刪除「${song.title}」嗎？此操作將一併移除相關歌詞版本。`)) return
  deletingSongId.value = song.id
  feedbackMessage.value = ''
  try {
    await deleteSong(song.id)
    songs.value = songs.value.filter(s => s.id !== song.id)
    feedbackIsError.value = false
    feedbackMessage.value = `已刪除歌曲「${song.title}」。`
  } catch (err) {
    feedbackIsError.value = true
    feedbackMessage.value =
      err instanceof Error ? `刪除歌曲失敗：${err.message}` : '刪除歌曲失敗（請確認管理員金鑰）'
  } finally {
    deletingSongId.value = null
  }
}

const handleDeleteConcert = async (concert: ConcertRecord) => {
  if (!confirm(`確定要刪除現場歌單「${concert.title}」嗎？`)) return
  deletingConcertId.value = concert.id
  feedbackMessage.value = ''
  try {
    await deleteConcert(concert.id)
    concerts.value = concerts.value.filter(c => c.id !== concert.id)
    feedbackIsError.value = false
    feedbackMessage.value = `已刪除現場歌單「${concert.title}」。`
  } catch (err) {
    feedbackIsError.value = true
    feedbackMessage.value =
      err instanceof Error ? `刪除歌單失敗：${err.message}` : '刪除歌單失敗（請確認管理員金鑰）'
  } finally {
    deletingConcertId.value = null
  }
}

onMounted(() => {
  passwordDraft.value = adminPassword.value
  loadAll()
})

useHead({
  title: '管理工作台 - 音帖',
})
</script>

<style scoped>
.action-card {
  background: var(--bg-elevated, var(--band-a));
  border-color: var(--rule);
  border-radius: var(--radius-card);
  transition:
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.action-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  background: var(--band-a);
}
</style>
