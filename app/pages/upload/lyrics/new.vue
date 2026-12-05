<template>
  <div class="lyrics-editor-page min-h-screen" style="color: var(--ink-primary)">
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 pb-16 space-y-6">
      <!-- Top Bar -->
      <header
        class="pb-4 border-b flex flex-wrap items-end justify-between gap-4"
        style="border-color: var(--rule)"
      >
        <div class="space-y-1">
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
            MULTI-VERSION LYRIC EDITOR
          </p>
          <h1
            class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight"
            style="color: var(--ink-primary)"
          >
            多版本雙語歌詞編輯器
          </h1>
        </div>

        <div v-if="selectedSongId" class="flex flex-wrap items-center gap-2 text-xs">
          <NuxtLink
            :to="`/upload/songs/new?id=${selectedSongId}`"
            class="inline-flex items-center min-h-[34px] px-3 py-1.5 border rounded-[var(--radius-control)] no-underline"
            style="border-color: var(--rule); color: var(--ink-secondary)"
          >
            編輯歌曲資料
          </NuxtLink>
          <NuxtLink
            :to="`/upload/translations/new?songId=${selectedSongId}`"
            class="inline-flex items-center min-h-[34px] px-3 py-1.5 border rounded-[var(--radius-control)] no-underline"
            style="border-color: var(--rule); color: var(--ink-secondary)"
          >
            版本標題速管
          </NuxtLink>
          <NuxtLink
            :to="`/player/${selectedSongId}`"
            class="inline-flex items-center min-h-[34px] px-3.5 py-1.5 font-mono border rounded-[var(--radius-control)] no-underline"
            style="
              border-color: var(--accent);
              color: var(--accent);
              background: var(--accent-soft);
            "
          >
            前往播放頁 ↗
          </NuxtLink>
        </div>
      </header>

      <!-- Two-Column Workspace -->
      <div
        class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] gap-6 items-start"
      >
        <!-- Left Panel: Song, Versions, Metadata & Line Editor -->
        <div class="space-y-6">
          <!-- Song Selector -->
          <section
            class="p-5 border rounded-[var(--radius-card)] space-y-3"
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
                @change="onSongSelected()"
              >
                <option value="">-- 請選擇曲庫中的歌曲 --</option>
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

          <template v-if="selectedSong">
            <!-- Existing Versions List -->
            <section
              class="p-5 border rounded-[var(--radius-card)] space-y-3"
              style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h2
                  class="text-xs font-mono tracking-[0.14em] uppercase"
                  style="color: var(--accent)"
                >
                  現有歌詞版本 ({{ existingVersions.length }})
                </h2>
                <button
                  type="button"
                  class="px-3 py-1.5 text-xs font-medium border rounded-[var(--radius-control)] cursor-pointer"
                  :style="
                    editingVersionId === null
                      ? 'border-color: var(--accent); background: var(--accent); color: var(--on-accent);'
                      : 'border-color: var(--accent); background: var(--accent-soft); color: var(--accent);'
                  "
                  :aria-pressed="editingVersionId === null"
                  @click="startNewVersion()"
                >
                  + 新增版本
                </button>
              </div>

              <div
                v-if="existingVersions.length > 0"
                class="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                <button
                  v-for="version in existingVersions"
                  :key="version.id"
                  type="button"
                  class="text-left p-3 border rounded-[var(--radius-card)] transition-colors cursor-pointer space-y-1.5"
                  :style="
                    editingVersionId === version.id
                      ? 'border-color: var(--accent); background: var(--accent-soft);'
                      : 'border-color: var(--rule); background: var(--bg-clean);'
                  "
                  :aria-pressed="editingVersionId === version.id"
                  @click="selectVersionForEdit(version)"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span
                        class="px-1.5 py-0.5 text-[11px] font-mono border rounded-[var(--radius-control)]"
                        style="border-color: var(--rule-strong); color: var(--ink-primary)"
                      >
                        {{ version.language_code }}
                      </span>
                      <span
                        v-if="version.is_default"
                        class="px-1.5 py-0.5 text-[11px] font-mono rounded-[var(--radius-control)]"
                        style="background: var(--accent); color: var(--on-accent)"
                      >
                        預設
                      </span>
                      <span
                        v-if="version.license_status"
                        class="px-1.5 py-0.5 text-[11px] font-mono border rounded-[var(--radius-control)]"
                        style="border-color: var(--rule); color: var(--ink-secondary)"
                      >
                        {{ getLicenseLabel(version.license_status) }}
                      </span>
                    </div>
                    <span class="text-[11px] font-mono" style="color: var(--ink-muted)">
                      {{ version.line_count }} 句
                    </span>
                  </div>

                  <p class="text-sm font-semibold truncate" style="color: var(--ink-primary)">
                    {{ version.label || getLanguageName(version.language_code) }}
                  </p>
                  <p
                    v-if="version.translated_title"
                    class="text-xs truncate"
                    style="color: var(--ink-secondary)"
                  >
                    譯題：{{ version.translated_title }}
                  </p>
                </button>
              </div>

              <!-- Copy Draft Helper when creating a new version -->
              <div
                v-if="editingVersionId === null && existingVersions.length > 0"
                class="p-3 border rounded-[var(--radius-card)] space-y-2"
                style="border-color: var(--rule-strong); background: var(--band-b)"
              >
                <p class="text-xs font-medium" style="color: var(--ink-secondary)">
                  複製現有版本原文與時間軸作為底稿
                </p>
                <div class="flex flex-col sm:flex-row gap-2">
                  <select
                    v-model="copySourceVersionId"
                    class="editorial-input flex-1 text-xs"
                    :disabled="loading"
                  >
                    <option v-for="v in existingVersions" :key="v.id" :value="String(v.id)">
                      {{ v.label || getLanguageName(v.language_code) }} ({{ v.line_count }} 句)
                    </option>
                  </select>
                  <button
                    type="button"
                    class="px-3 py-1.5 text-xs font-medium border rounded-[var(--radius-control)] cursor-pointer whitespace-nowrap"
                    style="
                      border-color: var(--accent);
                      color: var(--accent);
                      background: var(--bg-clean);
                    "
                    :disabled="loading || !copySourceVersionId"
                    @click="copyDraftFromVersion"
                  >
                    帶入原文與時間軸
                  </button>
                </div>
              </div>
            </section>

            <!-- Version Metadata -->
            <section
              class="p-5 border rounded-[var(--radius-card)] space-y-4"
              style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
            >
              <div
                class="flex items-center justify-between border-b pb-2.5"
                style="border-color: var(--rule)"
              >
                <h2
                  class="text-xs font-mono tracking-[0.14em] uppercase"
                  style="color: var(--accent)"
                >
                  {{ editingVersionId === null ? '新增版本設定' : `編輯版本 #${editingVersionId}` }}
                </h2>
                <label class="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                  <input
                    v-model="form.is_default"
                    type="checkbox"
                    class="h-4 w-4 accent-[var(--accent)]"
                    :disabled="loading"
                  />
                  <span style="color: var(--ink-primary)">設為預設版本</span>
                </label>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label
                    for="version-lang"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    語言代碼 *
                  </label>
                  <select
                    id="version-lang"
                    v-model="form.language_code"
                    class="editorial-input w-full"
                    :disabled="loading"
                  >
                    <option v-for="lang in languageOptions" :key="lang" :value="lang">
                      {{ getLanguageName(lang) }} ({{ lang }})
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    for="version-label"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    版本標籤
                  </label>
                  <input
                    id="version-label"
                    v-model="form.label"
                    type="text"
                    placeholder="日文+官方中譯 / Live 版 / AI 初譯"
                    class="editorial-input w-full"
                    :disabled="loading"
                  />
                </div>

                <div>
                  <label
                    for="version-license"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    授權狀態
                  </label>
                  <select
                    id="version-license"
                    v-model="form.license_status"
                    class="editorial-input w-full"
                    :disabled="loading"
                  >
                    <option v-for="opt in LICENSE_OPTIONS" :key="opt.value" :value="opt.value">
                      {{ opt.label }}
                    </option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div class="sm:col-span-2">
                  <label
                    for="translated-title"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    版本譯名（選填）
                  </label>
                  <input
                    id="translated-title"
                    v-model="form.translated_title"
                    type="text"
                    placeholder="此版本對應的歌曲譯名"
                    class="editorial-input w-full"
                    :disabled="loading"
                  />
                </div>

                <div>
                  <label
                    for="version-translator"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    譯者
                  </label>
                  <input
                    id="version-translator"
                    v-model="form.translator"
                    type="text"
                    placeholder="譯者名稱"
                    class="editorial-input w-full"
                    :disabled="loading"
                  />
                </div>

                <div>
                  <label
                    for="version-sort"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    排序權重
                  </label>
                  <input
                    id="version-sort"
                    v-model.number="form.sort_order"
                    type="number"
                    class="editorial-input w-full font-mono"
                    :disabled="loading"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    for="version-source"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    來源 / 連結
                  </label>
                  <input
                    id="version-source"
                    v-model="form.source"
                    type="text"
                    placeholder="URL 或來源說明"
                    class="editorial-input w-full"
                    :disabled="loading"
                  />
                </div>
                <div>
                  <label
                    for="version-note"
                    class="block text-xs font-medium mb-1"
                    style="color: var(--ink-secondary)"
                  >
                    版本備註
                  </label>
                  <input
                    id="version-note"
                    v-model="form.note"
                    type="text"
                    placeholder="授權備註、字幕校對說明"
                    class="editorial-input w-full"
                    :disabled="loading"
                  />
                </div>
              </div>
            </section>

            <!-- Bilingual Line Editor (Quick Import / Line-by-Line Table) -->
            <section
              class="p-5 border rounded-[var(--radius-card)] space-y-4"
              style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
            >
              <div
                class="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
                style="border-color: var(--rule)"
              >
                <div
                  class="inline-flex border rounded-[var(--radius-control)] p-0.5"
                  style="border-color: var(--rule-strong); background: var(--bg-clean)"
                  role="group"
                  aria-label="歌詞編輯模式"
                >
                  <button
                    type="button"
                    class="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-control)] cursor-pointer transition-colors"
                    :style="
                      editorMode === 'quick'
                        ? 'background: var(--accent); color: var(--on-accent);'
                        : 'background: transparent; color: var(--ink-secondary);'
                    "
                    :aria-pressed="editorMode === 'quick'"
                    @click="switchEditorMode('quick')"
                  >
                    快速文字匯入模式
                  </button>
                  <button
                    type="button"
                    class="px-3 py-1.5 text-xs font-medium rounded-[var(--radius-control)] cursor-pointer transition-colors"
                    :style="
                      editorMode === 'table'
                        ? 'background: var(--accent); color: var(--on-accent);'
                        : 'background: transparent; color: var(--ink-secondary);'
                    "
                    :aria-pressed="editorMode === 'table'"
                    @click="switchEditorMode('table')"
                  >
                    逐句雙語細修表 ({{ editorLines.length }})
                  </button>
                </div>

                <div
                  class="flex items-center gap-2 text-xs font-mono"
                  style="color: var(--ink-muted)"
                >
                  <span>共 {{ editorLines.length }} 句</span>
                  <button
                    v-if="editorMode === 'quick'"
                    type="button"
                    class="px-2.5 py-1 border rounded-[var(--radius-control)] cursor-pointer"
                    style="border-color: var(--rule); color: var(--ink-secondary)"
                    :aria-pressed="showExportPreview"
                    @click="showExportPreview = !showExportPreview"
                  >
                    {{ showExportPreview ? '隱藏匯出預覽' : 'LRC / JSON 匯出' }}
                  </button>
                </div>
              </div>

              <!-- Mode A: Quick Text Import -->
              <div v-if="editorMode === 'quick'" class="space-y-4">
                <div>
                  <div class="flex items-center justify-between mb-1.5">
                    <label
                      for="original-textarea"
                      class="text-xs font-medium"
                      style="color: var(--ink-secondary)"
                    >
                      原文歌詞（支援 LRC / SRT / 純文字、{漢字|かな}）
                    </label>
                    <span class="text-[11px] font-mono" style="color: var(--ink-muted)">
                      parseAuto 即時解析
                    </span>
                  </div>
                  <textarea
                    id="original-textarea"
                    v-model="originalContent"
                    rows="8"
                    placeholder="[00:12.34] {星屑|ほしくず}の夜..."
                    class="editorial-input w-full font-mono text-xs sm:text-sm min-h-[180px]"
                    :disabled="loading"
                    @input="syncQuickTextToLines"
                  />
                </div>

                <div>
                  <label
                    for="translation-textarea"
                    class="block text-xs font-medium mb-1.5"
                    style="color: var(--ink-secondary)"
                  >
                    貼上對應翻譯（選填：支援 LRC / SRT 時間軸、逐行對應或空行分段）
                  </label>
                  <textarea
                    id="translation-textarea"
                    v-model="translationContent"
                    rows="6"
                    placeholder="留空即為純原文版本；貼入逐行翻譯會自動對應填入 line.translation"
                    class="editorial-input w-full font-mono text-xs sm:text-sm min-h-[140px]"
                    :disabled="loading"
                    @input="syncQuickTextToLines"
                  />
                </div>

                <!-- LRC / JSON Export Preview -->
                <div
                  v-if="showExportPreview"
                  class="p-3.5 border rounded-[var(--radius-card)] space-y-2.5"
                  style="border-color: var(--rule-strong); background: var(--bg-clean)"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div
                      class="inline-flex border rounded-[var(--radius-control)] p-0.5 text-xs"
                      style="border-color: var(--rule)"
                    >
                      <button
                        type="button"
                        class="px-2.5 py-1 rounded-[var(--radius-control)] cursor-pointer"
                        :style="
                          exportFormat === 'lrc'
                            ? 'background: var(--accent-soft); color: var(--accent);'
                            : 'color: var(--ink-muted);'
                        "
                        :aria-pressed="exportFormat === 'lrc'"
                        @click="exportFormat = 'lrc'"
                      >
                        LRC
                      </button>
                      <button
                        type="button"
                        class="px-2.5 py-1 rounded-[var(--radius-control)] cursor-pointer"
                        :style="
                          exportFormat === 'json'
                            ? 'background: var(--accent-soft); color: var(--accent);'
                            : 'color: var(--ink-muted);'
                        "
                        :aria-pressed="exportFormat === 'json'"
                        @click="exportFormat = 'json'"
                      >
                        JSON
                      </button>
                    </div>
                    <button
                      type="button"
                      class="px-2.5 py-1 text-xs font-mono border rounded-[var(--radius-control)] cursor-pointer"
                      style="border-color: var(--rule); color: var(--ink-primary)"
                      @click="copyExportText"
                    >
                      {{ copiedExport ? '✓ 已複製' : '複製內容' }}
                    </button>
                  </div>
                  <pre
                    class="max-h-48 overflow-auto text-[11px] font-mono p-2.5 border rounded-[var(--radius-control)] whitespace-pre-wrap"
                    style="
                      border-color: var(--rule);
                      background: var(--band-b);
                      color: var(--ink-secondary);
                    "
                    >{{ exportedText }}</pre
                  >
                </div>
              </div>

              <!-- Mode B: Line-by-Line Bilingual Table -->
              <div v-else class="space-y-3">
                <div
                  v-if="editorLines.length === 0"
                  class="py-8 text-center border rounded-[var(--radius-card)] text-sm space-y-3"
                  style="border-color: var(--rule); color: var(--ink-muted)"
                >
                  <p>目前尚無歌詞句。</p>
                  <button
                    type="button"
                    class="px-3.5 py-1.5 text-xs font-medium border rounded-[var(--radius-control)] cursor-pointer"
                    style="
                      border-color: var(--accent);
                      color: var(--accent);
                      background: var(--accent-soft);
                    "
                    @click="insertLineAt(0)"
                  >
                    + 新增第一句
                  </button>
                </div>

                <div
                  v-for="(line, index) in editorLines"
                  :key="index"
                  class="p-3 border rounded-[var(--radius-card)] space-y-2.5"
                  :style="{
                    background:
                      highlightedLineIndex === index ? 'var(--accent-soft)' : 'var(--bg-clean)',
                    borderColor: highlightedLineIndex === index ? 'var(--accent)' : 'var(--rule)',
                  }"
                >
                  <!-- Line Header Bar -->
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        class="font-mono text-xs font-semibold px-2 py-0.5 border rounded-[var(--radius-control)] cursor-pointer"
                        style="border-color: var(--rule); color: var(--accent)"
                        :title="line.start_ms != null ? '點擊跳轉至此句時間' : '尚未設定時間'"
                        @click="seekToLine(index)"
                      >
                        #{{ String(index + 1).padStart(2, '0') }}
                        <span v-if="line.start_ms != null">▶</span>
                      </button>

                      <div class="flex items-center gap-1.5 text-xs font-mono">
                        <label class="text-[11px]" style="color: var(--ink-muted)">開始</label>
                        <input
                          :value="formatEditableMs(line.start_ms)"
                          type="text"
                          placeholder="00:00.00"
                          class="editorial-input w-24 py-1 px-2 text-xs font-mono"
                          @change="
                            onTimeFieldChange(
                              index,
                              'start_ms',
                              ($event.target as HTMLInputElement).value
                            )
                          "
                        />
                        <label class="text-[11px] pl-1" style="color: var(--ink-muted)">結束</label>
                        <input
                          :value="formatEditableMs(line.end_ms)"
                          type="text"
                          placeholder="選填"
                          class="editorial-input w-24 py-1 px-2 text-xs font-mono"
                          @change="
                            onTimeFieldChange(
                              index,
                              'end_ms',
                              ($event.target as HTMLInputElement).value
                            )
                          "
                        />
                      </div>

                      <button
                        v-if="youtubePlayerRef"
                        type="button"
                        class="px-2 py-1 text-[11px] font-mono border rounded-[var(--radius-control)] cursor-pointer"
                        style="
                          border-color: var(--accent);
                          color: var(--accent);
                          background: var(--accent-soft);
                        "
                        @click="stampCurrentTime(index)"
                      >
                        套用目前播放時間 ({{ formatTime(currentTime) }})
                      </button>
                    </div>

                    <div class="flex items-center gap-1 text-[11px]">
                      <button
                        type="button"
                        class="px-2 py-1 border rounded-[var(--radius-control)] cursor-pointer"
                        style="border-color: var(--rule); color: var(--ink-secondary)"
                        title="上方插入"
                        @click="insertLineAt(index)"
                      >
                        ↑+
                      </button>
                      <button
                        type="button"
                        class="px-2 py-1 border rounded-[var(--radius-control)] cursor-pointer"
                        style="border-color: var(--rule); color: var(--ink-secondary)"
                        title="下方插入"
                        @click="insertLineAt(index + 1)"
                      >
                        ↓+
                      </button>
                      <button
                        type="button"
                        class="px-2 py-1 border rounded-[var(--radius-control)] cursor-pointer"
                        style="border-color: var(--rule); color: var(--danger)"
                        title="刪除此句"
                        @click="removeLineAt(index)"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <!-- Bilingual Inputs -->
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        class="block text-[11px] font-mono mb-1"
                        style="color: var(--ink-muted)"
                      >
                        原文 (支援 {漢字|かな})
                      </label>
                      <textarea
                        v-model="line.text"
                        rows="2"
                        placeholder="原文歌詞…"
                        class="editorial-input w-full text-sm"
                      />
                    </div>
                    <div>
                      <label
                        class="block text-[11px] font-mono mb-1"
                        style="color: var(--ink-muted)"
                      >
                        翻譯（選填，純原文可留空）
                      </label>
                      <textarea
                        :value="line.translation ?? ''"
                        rows="2"
                        placeholder="對應翻譯…"
                        class="editorial-input w-full text-sm"
                        @input="
                          setLineOptionalField(
                            index,
                            'translation',
                            ($event.target as HTMLTextAreaElement).value
                          )
                        "
                      />
                    </div>
                  </div>

                  <div>
                    <input
                      :value="line.note ?? ''"
                      type="text"
                      placeholder="單句譯註 / 備註（選填）"
                      class="editorial-input w-full py-1 text-xs"
                      @input="
                        setLineOptionalField(
                          index,
                          'note',
                          ($event.target as HTMLInputElement).value
                        )
                      "
                    />
                  </div>
                </div>

                <div class="pt-1">
                  <button
                    type="button"
                    class="w-full py-2 text-xs font-medium border border-dashed rounded-[var(--radius-control)] cursor-pointer"
                    style="border-color: var(--rule-strong); color: var(--accent)"
                    @click="insertLineAt(editorLines.length)"
                  >
                    + 新增空白句
                  </button>
                </div>
              </div>
            </section>

            <!-- Messages -->
            <div
              v-if="errorMessage"
              class="p-3.5 border rounded-[var(--radius-card)] text-sm"
              style="
                border-color: var(--danger);
                background: var(--danger-soft);
                color: var(--danger);
              "
            >
              {{ errorMessage }}
            </div>

            <div
              v-if="successMessage"
              class="p-3.5 border rounded-[var(--radius-card)] text-sm flex flex-wrap items-center justify-between gap-2"
              style="
                border-color: var(--accent);
                background: var(--accent-soft);
                color: var(--accent);
              "
            >
              <span>{{ successMessage }}</span>
              <NuxtLink :to="`/player/${selectedSongId}`" class="font-mono text-xs underline">
                立即前往播放頁查看 ↗
              </NuxtLink>
            </div>

            <!-- Save / Delete Actions -->
            <div class="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                :disabled="loading || editorLines.length === 0"
                class="btn-editorial-accent flex-1 min-w-[200px] cursor-pointer disabled:opacity-45"
                @click="handleSubmit"
              >
                {{
                  loading
                    ? '儲存中…'
                    : editingVersionId === null
                      ? '新增此歌詞版本'
                      : '儲存版本變更'
                }}
              </button>

              <button
                v-if="editingVersionId !== null"
                type="button"
                :disabled="loading"
                class="px-4 py-2 text-xs font-medium border rounded-[var(--radius-control)] min-h-[36px] inline-flex items-center cursor-pointer disabled:opacity-45"
                style="
                  border-color: var(--rule-strong);
                  color: var(--danger);
                  background: transparent;
                "
                @click="handleDeleteVersion"
              >
                刪除此版本
              </button>
            </div>
          </template>
        </div>

        <!-- Right Panel: Sticky YouTube Reference Player & Live Synced Preview -->
        <aside class="lg:sticky lg:top-6 space-y-4">
          <div
            v-if="selectedSong"
            class="border rounded-[var(--radius-card)] overflow-hidden"
            style="background: var(--bg-elevated, var(--band-a)); border-color: var(--rule)"
          >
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
                class="w-full h-full flex items-center justify-center text-xs font-mono"
                style="background: var(--band-b); color: var(--ink-muted)"
              >
                此歌曲尚未設定 YouTube 影片
              </div>
            </div>

            <!-- Playback Status Bar -->
            <div
              class="px-4 py-2.5 border-t border-b flex items-center justify-between text-xs font-mono"
              style="
                border-color: var(--rule);
                background: var(--band-b);
                color: var(--ink-secondary);
              "
            >
              <span lang="ja">{{ selectedSong.title }}</span>
              <span style="color: var(--accent)">
                {{ youtubePlayerRef ? `⏱ ${formatTime(currentTime)}` : 'PLAYER STANDBY' }}
              </span>
            </div>

            <!-- Synced Preview List -->
            <div class="p-4 max-h-[54vh] overflow-y-auto space-y-2">
              <div
                class="flex items-center justify-between text-xs font-mono pb-1"
                style="color: var(--ink-muted)"
              >
                <span>即時雙語預覽（點擊句行跳轉）</span>
                <span>{{ editorLines.length }} 句</span>
              </div>

              <div
                v-if="editorLines.length === 0"
                class="py-10 text-center text-xs"
                style="color: var(--ink-muted)"
              >
                輸入或匯入歌詞後可在此預覽與點擊對時
              </div>

              <button
                v-for="(cue, index) in editorLines"
                :key="index"
                type="button"
                class="w-full text-left p-2.5 border rounded-[var(--radius-control)] flex gap-3 items-start cursor-pointer transition-colors"
                :style="{
                  borderColor: highlightedLineIndex === index ? 'var(--accent)' : 'var(--rule)',
                  background:
                    highlightedLineIndex === index ? 'var(--accent-soft)' : 'var(--bg-clean)',
                }"
                @click="seekToLine(index)"
              >
                <span
                  class="flex-shrink-0 w-14 text-[11px] font-mono pt-0.5"
                  :style="{
                    color: highlightedLineIndex === index ? 'var(--accent)' : 'var(--ink-muted)',
                  }"
                >
                  {{ cue.start_ms != null ? formatTime(cue.start_ms) : `#${index + 1}` }}
                </span>

                <div class="flex-1 min-w-0 space-y-0.5">
                  <div
                    v-if="cue.text"
                    lang="ja"
                    class="text-sm font-medium whitespace-pre-line"
                    style="color: var(--ink-primary)"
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
                  <div
                    v-if="cue.translation"
                    class="text-xs whitespace-pre-line"
                    style="color: var(--ink-secondary)"
                  >
                    {{ cue.translation }}
                  </div>
                  <div v-if="cue.note" class="text-[11px] italic" style="color: var(--ink-muted)">
                    註：{{ cue.note }}
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div
            v-else
            class="p-10 border rounded-[var(--radius-card)] text-center text-sm"
            style="background: var(--band-a); border-color: var(--rule); color: var(--ink-muted)"
          >
            請先於左側選擇一首歌曲，即可啟用 YouTube 對時播放器與版本管理。
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LicenseStatus, LyricVersionRecord, SongListRecord } from '~/composables/useDatabase'
import type { LyricsLine } from '~/types'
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
const originalContent = ref('')
const translationContent = ref('')
const editorLines = ref<LyricsLine[]>([])
const showExportPreview = ref(false)
const exportFormat = ref<'lrc' | 'json'>('lrc')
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
