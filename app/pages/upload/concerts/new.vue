<template>
  <div class="concert-editor-page min-h-screen" style="color: var(--ink-primary)">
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
          <h1
            class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight pt-1"
            style="color: var(--ink-primary)"
          >
            {{ isEditMode ? '編輯現場演出歌單' : '新增現場演出歌單' }}
          </h1>
        </div>

        <div class="flex items-center gap-2">
          <NuxtLink
            v-if="isEditMode && editingId"
            :to="`/concerts/${editingId}`"
            class="btn-editorial font-mono no-underline"
          >
            檢視場刊 ↗
          </NuxtLink>
          <NuxtLink
            to="/concerts"
            class="btn-editorial font-mono no-underline"
            style="color: var(--ink-secondary)"
          >
            所有演出
          </NuxtLink>
        </div>
      </header>

      <div
        v-if="loadingInitial"
        class="py-16 text-center text-sm font-mono"
        style="color: var(--ink-muted)"
      >
        載入演出資料與曲庫清單中…
      </div>

      <form v-else class="space-y-8" @submit.prevent="handleSubmit">
        <!-- Concert Metadata -->
        <section
          class="p-6 border rounded-[var(--radius-card)] space-y-5"
          style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
        >
          <div
            class="flex items-center justify-between border-b pb-3"
            style="border-color: var(--rule)"
          >
            <h2 class="text-xs font-mono tracking-[0.14em] uppercase" style="color: var(--accent)">
              01 · 演出基本資訊
            </h2>
            <span class="text-[11px]" style="color: var(--ink-muted)">標有 * 為必填</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2">
              <label
                for="concert-title"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                巡演 / 專場標題 *
              </label>
              <input
                id="concert-title"
                v-model="form.title"
                type="text"
                required
                placeholder="例如：Aimer 3 nuits tour 2024"
                class="editorial-input w-full"
                :disabled="saving"
              />
            </div>

            <div>
              <label
                for="concert-artist"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                演出藝人
              </label>
              <input
                id="concert-artist"
                v-model="form.artist"
                type="text"
                placeholder="例如：Aimer"
                class="editorial-input w-full"
                :disabled="saving"
              />
            </div>

            <div>
              <label
                for="concert-date"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                演出日期 *
              </label>
              <input
                id="concert-date"
                v-model="form.concert_date"
                type="text"
                required
                placeholder="例如：2024-06-22 或 2024.06.22"
                class="editorial-input w-full font-mono"
                :disabled="saving"
              />
            </div>

            <div class="sm:col-span-2">
              <label
                for="concert-venue"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                演出場館
              </label>
              <input
                id="concert-venue"
                v-model="form.venue"
                type="text"
                placeholder="例如：林口體育館 NTSU Arena · Taipei"
                class="editorial-input w-full"
                :disabled="saving"
              />
            </div>

            <div class="sm:col-span-2">
              <label
                for="concert-cover"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                封面圖片網址（選填）
              </label>
              <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  id="concert-cover"
                  v-model="form.cover_image_url"
                  type="text"
                  placeholder="例如：https://... 或 /images/concerts/poster.jpg"
                  class="editorial-input flex-1 min-w-0 font-mono text-xs"
                  :disabled="saving"
                />
                <input
                  ref="coverFileInputRef"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  class="hidden"
                  @change="handleCoverFileChange"
                />
                <button
                  type="button"
                  class="px-3 min-h-[38px] text-xs font-medium border border-[var(--rule-strong)] text-[var(--ink-primary)] bg-[var(--bg-clean)] rounded-[var(--radius-control)] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors hover:border-[var(--accent)]"
                  :disabled="saving || uploadingCover"
                  @click="triggerCoverFilePicker"
                >
                  {{ uploadingCover ? '上傳中…' : '上傳圖片' }}
                </button>
              </div>
              <p v-if="coverUploadError" class="text-[11px] mt-1.5" style="color: var(--danger)">
                {{ coverUploadError }}
              </p>
              <p class="text-[11px] mt-1.5" style="color: var(--ink-muted)">
                可上傳 JPG / PNG / WebP 圖片（將自動縮放並轉為
                WebP），或直接貼上外部圖片網址；若留空，票券與場刊將自動使用歌單中第一首已串連歌曲的封面作為備援。
              </p>

              <div v-if="form.cover_image_url.trim()" class="mt-2.5 flex items-start gap-3">
                <div
                  class="h-24 w-40 border rounded-[var(--radius-media)] overflow-hidden flex-shrink-0 flex items-center justify-center"
                  style="border-color: var(--rule-strong); background: var(--band-b)"
                >
                  <img
                    v-if="!coverPreviewError"
                    :src="form.cover_image_url.trim()"
                    alt="演出封面預覽"
                    class="w-full h-full object-cover block"
                    @error="coverPreviewError = true"
                  />
                  <span
                    v-else
                    class="px-2 text-center text-[11px] leading-snug"
                    style="color: var(--danger)"
                  >
                    圖片無法載入，請確認網址是否正確
                  </span>
                </div>

                <button
                  type="button"
                  class="px-2.5 py-1 text-xs border rounded-[var(--radius-control)] cursor-pointer"
                  style="
                    border-color: var(--rule-strong);
                    color: var(--ink-secondary);
                    background: var(--bg-clean);
                  "
                  :disabled="saving"
                  @click="form.cover_image_url = ''"
                >
                  清除
                </button>
              </div>
            </div>

            <div class="sm:col-span-2">
              <label
                for="concert-note"
                class="block text-xs font-medium mb-1.5"
                style="color: var(--ink-secondary)"
              >
                演出場記 / 備註
              </label>
              <textarea
                id="concert-note"
                v-model="form.note"
                rows="3"
                placeholder="記錄當晚編制、特別橋段或巡演脈絡…"
                class="editorial-input w-full"
                :disabled="saving"
              />
            </div>
          </div>
        </section>

        <!-- Dynamic Setlist Builder -->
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
                02 · 曲序編排器 ({{ items.length }} 首)
              </h2>
              <p class="text-xs mt-1" style="color: var(--ink-muted)">
                可串連曲庫中的歌曲（選擇曲庫後若曲名為空將自動填入），未串連的曲目會保留為純文字典藏紀錄。
              </p>
            </div>
            <button
              type="button"
              class="px-3 py-1.5 text-xs font-medium border rounded-[var(--radius-control)] cursor-pointer"
              style="
                border-color: var(--accent);
                color: var(--accent);
                background: var(--accent-soft);
              "
              :disabled="saving"
              @click="addRow()"
            >
              + 新增曲目列
            </button>
          </div>

          <div
            v-if="items.length === 0"
            class="py-8 text-center border rounded-[var(--radius-card)] text-sm"
            style="border-color: var(--rule); color: var(--ink-muted)"
          >
            尚未加入任何曲目，點擊上方「+ 新增曲目列」開始編排。
          </div>

          <div v-else class="space-y-3">
            <div
              v-for="(row, index) in items"
              :key="row._uid"
              class="p-3.5 border rounded-[var(--radius-card)] space-y-3"
              style="background: var(--bg-clean); border-color: var(--rule)"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="font-mono text-xs font-semibold" style="color: var(--accent)">
                    #{{ String(index + 1).padStart(2, '0') }}
                  </span>
                  <select
                    v-model="row.section"
                    class="editorial-input h-8 py-1 text-xs font-mono"
                    :disabled="saving"
                    aria-label="演出段落"
                  >
                    <option value="MAIN">MAIN</option>
                    <option value="ENCORE">ENCORE</option>
                    <option value="MC">MC</option>
                    <option
                      v-if="row.section && !['MAIN', 'ENCORE', 'MC'].includes(row.section)"
                      :value="row.section"
                    >
                      {{ row.section }}
                    </option>
                  </select>
                </div>

                <div class="flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    :disabled="saving || index === 0"
                    class="px-2 py-1 border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-35"
                    style="border-color: var(--rule); color: var(--ink-secondary)"
                    title="上移"
                    @click="moveRow(index, -1)"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    :disabled="saving || index === items.length - 1"
                    class="px-2 py-1 border rounded-[var(--radius-control)] cursor-pointer disabled:opacity-35"
                    style="border-color: var(--rule); color: var(--ink-secondary)"
                    title="下移"
                    @click="moveRow(index, 1)"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    :disabled="saving"
                    class="px-2 py-1 border rounded-[var(--radius-control)] cursor-pointer"
                    style="border-color: var(--rule); color: var(--ink-secondary)"
                    title="在此列下方插入"
                    @click="addRow(index + 1, row.section)"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    :disabled="saving"
                    class="px-2 py-1 border rounded-[var(--radius-control)] cursor-pointer"
                    style="border-color: var(--rule); color: var(--danger)"
                    title="移除此列"
                    @click="removeRow(index)"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div class="md:col-span-5">
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    曲名 *
                  </label>
                  <input
                    v-model="row.display_title"
                    type="text"
                    placeholder="現場顯示曲名"
                    class="editorial-input w-full"
                    :disabled="saving"
                  />
                </div>

                <div class="md:col-span-4">
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    串連曲庫（選填）
                  </label>
                  <select
                    v-model="row.song_id"
                    class="editorial-input w-full"
                    :disabled="saving"
                    @change="onSongLinkChange(row)"
                  >
                    <option value="">— 純曲目紀錄 —</option>
                    <option v-for="song in songs" :key="song.id" :value="String(song.id)">
                      {{ song.title }}{{ song.artist ? ` (${song.artist})` : '' }}
                    </option>
                  </select>
                </div>

                <div class="md:col-span-3">
                  <label class="block text-[11px] font-mono mb-1" style="color: var(--ink-muted)">
                    單曲備註
                  </label>
                  <input
                    v-model="row.note"
                    type="text"
                    placeholder="Acoustic / 大合唱"
                    class="editorial-input w-full"
                    :disabled="saving"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Error / Success Messages -->
        <div
          v-if="errorMessage"
          class="p-4 border rounded-[var(--radius-card)] text-sm"
          style="border-color: var(--danger); background: var(--danger-soft); color: var(--danger)"
        >
          {{ errorMessage }}
        </div>

        <!-- Submit & Delete Actions -->
        <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div class="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              :disabled="saving"
              class="btn-editorial-accent cursor-pointer disabled:opacity-50"
            >
              {{ saving ? '儲存中…' : isEditMode ? '儲存歌單變更' : '建立演出歌單' }}
            </button>
            <NuxtLink
              :to="isEditMode && editingId ? `/concerts/${editingId}` : '/concerts'"
              class="btn-editorial no-underline"
              style="color: var(--ink-secondary)"
            >
              取消
            </NuxtLink>
          </div>

          <button
            v-if="isEditMode && editingId"
            type="button"
            :disabled="saving"
            class="px-4 py-2 text-xs font-medium border rounded-[var(--radius-control)] min-h-[36px] inline-flex items-center cursor-pointer disabled:opacity-50"
            style="border-color: var(--rule-strong); color: var(--danger); background: transparent"
            @click="handleDelete"
          >
            刪除此演出歌單
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SongListRecord } from '~/composables/useDatabase'

interface EditableSetlistRow {
  _uid: number
  section: string
  display_title: string
  song_id: string
  note: string
  _autoTitle?: string
}

const route = useRoute()
const router = useRouter()
const {
  getSongs,
  getConcertById,
  createConcert,
  updateConcert,
  deleteConcert,
  uploadConcertCover,
} = useDatabase()

const editingId = computed(() => {
  const raw = Number(route.query.id)
  return Number.isInteger(raw) && raw > 0 ? raw : null
})
const isEditMode = computed(() => editingId.value !== null)

const songs = ref<SongListRecord[]>([])
const loadingInitial = ref(true)
const saving = ref(false)
const errorMessage = ref('')

let rowUidCounter = 1
const makeRow = (partial?: Partial<Omit<EditableSetlistRow, '_uid'>>): EditableSetlistRow => ({
  _uid: rowUidCounter++,
  section: partial?.section ?? 'MAIN',
  display_title: partial?.display_title ?? '',
  song_id: partial?.song_id ?? '',
  note: partial?.note ?? '',
  _autoTitle: partial?._autoTitle,
})

const form = reactive({
  title: '',
  artist: '',
  concert_date: '',
  venue: '',
  cover_image_url: '',
  note: '',
})

const coverPreviewError = ref(false)
const coverFileInputRef = ref<HTMLInputElement | null>(null)
const uploadingCover = ref(false)
const coverUploadError = ref('')
watch(
  () => form.cover_image_url,
  () => {
    coverPreviewError.value = false
  }
)

const ALLOWED_COVER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_RAW_COVER_BYTES = 20 * 1024 * 1024

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> =>
  new Promise(resolve => {
    canvas.toBlob(resolve, mimeType, quality)
  })

const compressImageToWebp = async (
  file: File,
  maxDimension = 1600,
  quality = 0.86
): Promise<{ blob: Blob; filename: string }> => {
  if (!ALLOWED_COVER_TYPES.has(file.type)) {
    throw new Error('不支援的圖片格式，請上傳 JPG、PNG 或 WebP 圖片（不支援 SVG）。')
  }
  if (file.size > MAX_RAW_COVER_BYTES) {
    throw new Error('圖片檔案過大，請選擇 20 MB 以內的圖片。')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('無法讀取圖片內容，請確認檔案是否損毀。'))
      image.src = objectUrl
    })

    const sourceWidth = img.naturalWidth || img.width
    const sourceHeight = img.naturalHeight || img.height
    if (!sourceWidth || !sourceHeight) {
      throw new Error('無法取得圖片尺寸，請更換其他圖片。')
    }

    const longestSide = Math.max(sourceWidth, sourceHeight)
    const scale = longestSide > maxDimension ? maxDimension / longestSide : 1
    const targetWidth = Math.max(1, Math.round(sourceWidth * scale))
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('瀏覽器無法建立畫布進行圖片壓縮。')
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    let blob = await canvasToBlob(canvas, 'image/webp', quality)
    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality)
    }
    if (!blob) {
      throw new Error('圖片轉換失敗，請稍後再試。')
    }

    return {
      blob,
      filename: blob.type === 'image/webp' ? 'cover.webp' : 'cover.jpg',
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

const triggerCoverFilePicker = () => {
  coverUploadError.value = ''
  coverFileInputRef.value?.click()
}

const handleCoverFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  coverUploadError.value = ''
  uploadingCover.value = true
  try {
    const { blob, filename } = await compressImageToWebp(file)
    const result = await uploadConcertCover(blob, filename)
    form.cover_image_url = result.url
    coverUploadError.value = ''
    coverPreviewError.value = false
  } catch (err) {
    coverUploadError.value =
      err instanceof Error ? err.message : '圖片上傳失敗，請確認格式與管理員金鑰後再試。'
  } finally {
    uploadingCover.value = false
    input.value = ''
  }
}

const items = ref<EditableSetlistRow[]>([makeRow()])

const addRow = (insertIndex?: number, section = 'MAIN') => {
  const newRow = makeRow({ section })
  if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= items.value.length) {
    items.value.splice(insertIndex, 0, newRow)
  } else {
    items.value.push(newRow)
  }
}

const removeRow = (index: number) => {
  items.value.splice(index, 1)
}

const moveRow = (index: number, delta: -1 | 1) => {
  const target = index + delta
  if (target < 0 || target >= items.value.length) return
  const [moved] = items.value.splice(index, 1)
  if (moved) {
    items.value.splice(target, 0, moved)
  }
}

const onSongLinkChange = (row: EditableSetlistRow) => {
  if (!row.song_id) return
  const matched = songs.value.find(s => s.id === Number(row.song_id))
  if (!matched) return
  if (!row.display_title.trim() || row.display_title === row._autoTitle) {
    row.display_title = matched.title
    row._autoTitle = matched.title
  }
}

const loadData = async () => {
  loadingInitial.value = true
  errorMessage.value = ''
  try {
    const songList = await getSongs()
    songs.value = Array.isArray(songList) ? songList : []

    if (editingId.value) {
      const concert = await getConcertById(editingId.value)
      form.title = concert.title
      form.artist = concert.artist ?? ''
      form.concert_date = concert.concert_date
      form.venue = concert.venue ?? ''
      form.cover_image_url = concert.cover_image_url ?? ''
      form.note = concert.note ?? ''

      const loadedItems = [...(concert.items ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map(it =>
          makeRow({
            section: it.section || 'MAIN',
            display_title: it.display_title,
            song_id: it.song_id ? String(it.song_id) : '',
            note: it.note ?? '',
          })
        )
      items.value = loadedItems.length > 0 ? loadedItems : [makeRow()]
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '載入資料失敗'
  } finally {
    loadingInitial.value = false
  }
}

const handleSubmit = async () => {
  errorMessage.value = ''
  if (!form.title.trim()) {
    errorMessage.value = '請輸入巡演 / 專場標題'
    return
  }
  if (!form.concert_date.trim()) {
    errorMessage.value = '請輸入演出日期'
    return
  }

  const normalizedItems = items.value
    .map(row => ({
      section: row.section.trim() || 'MAIN',
      display_title: row.display_title.trim(),
      song_id: row.song_id ? Number(row.song_id) : null,
      note: row.note.trim() || null,
    }))
    .filter(row => row.display_title.length > 0)
    .map((row, idx) => ({
      sort_order: idx + 1,
      ...row,
    }))

  saving.value = true
  try {
    const payload = {
      title: form.title.trim(),
      artist: form.artist.trim() || null,
      concert_date: form.concert_date.trim(),
      venue: form.venue.trim() || null,
      cover_image_url: form.cover_image_url.trim() || null,
      note: form.note.trim() || null,
      items: normalizedItems,
    }

    const saved =
      isEditMode.value && editingId.value
        ? await updateConcert(editingId.value, payload)
        : await createConcert(payload)

    await router.push(`/concerts/${saved.id}`)
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : '儲存演出歌單失敗（請確認管理員金鑰是否正確）'
  } finally {
    saving.value = false
  }
}

const handleDelete = async () => {
  if (!editingId.value) return
  if (!confirm(`確定要刪除「${form.title}」這場演出歌單嗎？此操作無法復原。`)) return

  saving.value = true
  errorMessage.value = ''
  try {
    await deleteConcert(editingId.value)
    await router.push('/concerts')
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : '刪除失敗'
  } finally {
    saving.value = false
  }
}

onMounted(loadData)

useHead({
  title: computed(() =>
    isEditMode.value ? `編輯現場歌單 - ${SITE_NAME}` : `新增現場歌單 - ${SITE_NAME}`
  ),
})
</script>
