<template>
  <div class="player-shell" @pointerup.passive="onShellPointerUp">
    <!-- Error / 404 State -->
    <main v-if="fetchError || !currentSongData" class="page-wrap justify-center items-center">
      <div class="error-card text-center space-y-4 p-8 max-w-md w-full">
        <p class="text-[13px] font-mono" style="color: var(--ink-muted)">找不到曲目檔案</p>
        <h1
          class="font-editorial text-2xl sm:text-3xl font-bold"
          style="color: var(--ink-primary); text-wrap: balance"
        >
          這首曲目目前無法開啟
        </h1>
        <p class="text-sm leading-relaxed" style="color: var(--ink-secondary)">
          該歌曲可能已被移除或網址有誤，請回到曲庫瀏覽其他雙語歌詞手帖。
        </p>
        <div class="flex items-center justify-center gap-3 pt-2">
          <NuxtLink to="/songs" class="btn-editorial-primary no-underline">瀏覽曲庫</NuxtLink>
          <NuxtLink to="/" class="btn-editorial no-underline">返回首頁</NuxtLink>
        </div>
      </div>
    </main>

    <!-- Main Player Layout (Desktop 1:1 Split / Mobile Tabbed Flow) -->
    <main v-else class="page-wrap">
      <div class="player-grid" data-enter>
        <!-- Block 1: Primary Media, Compact Deck, Centered Song Identity & Mobile Tabs -->
        <section class="media-primary" aria-label="影片與播放控制">
          <!-- Video Viewport (Always full-width 16:9 like v1) -->
          <div class="video-stage">
            <YouTubePlayer
              v-if="currentSongData.youtube_video_id"
              ref="youtubePlayerRef"
              :video-id="currentSongData.youtube_video_id"
              aspect-ratio="16:9"
              :autoplay="false"
              @ready="onPlayerReady"
              @state-change="onPlayerStateChange"
              @error="onPlayerError"
            />

            <div
              v-else
              class="w-full h-full flex flex-col items-center justify-center px-6 text-center"
              style="background: var(--band-b)"
            >
              <p
                lang="ja"
                class="font-editorial text-2xl sm:text-3xl font-bold opacity-35 mb-2"
                style="color: var(--ink-primary)"
              >
                {{ currentSongData.title }}
              </p>
              <p class="text-[13px] font-mono" style="color: var(--ink-muted)">
                尚未設定 YouTube 影片
              </p>
            </div>
          </div>

          <!-- Tactile 2-Row Player Deck (v2) -->
          <div ref="playerDeckRef" class="player-deck" aria-label="播放控制台">
            <!-- Row 1: Scrubber & Timecode -->
            <div class="scrubber-group">
              <div
                ref="scrubberTrackRef"
                class="scrubber-track"
                :class="{ 'is-dragging': isDraggingScrubber }"
                role="slider"
                tabindex="0"
                aria-label="播放進度條"
                :aria-valuemin="0"
                :aria-valuemax="effectiveDurationMs"
                :aria-valuenow="Math.round(displayTimeMs)"
                :aria-valuetext="`${formatShortMs(displayTimeMs)} / ${formatShortMs(effectiveDurationMs)}`"
                @pointerdown="onScrubberPointerDown"
                @pointermove="onScrubberPointerMove"
                @pointerup="onScrubberPointerUp"
                @pointercancel="onScrubberPointerUp"
                @keydown="onScrubberKeydown"
              >
                <div class="scrubber-rail">
                  <div
                    class="scrubber-fill"
                    :style="{ transform: `scaleX(${scrubberPercent / 100})` }"
                  />
                  <div class="scrubber-thumb" :style="{ left: `${scrubberPercent}%` }" />
                </div>
              </div>

              <div class="timecode-row font-mono">
                <span>{{ formatShortMs(displayTimeMs) }}</span>
                <span>{{ formatShortMs(effectiveDurationMs) }}</span>
              </div>
            </div>

            <!-- Row 2: Unified Transport & Audio/Sync Controls -->
            <div class="transport-row">
              <!-- Left: Repeat-1 & Playback Speed -->
              <div class="transport-side transport-side-left">
                <button
                  type="button"
                  class="transport-icon-btn transport-repeat-btn"
                  :aria-pressed="isRepeatCurrentLine"
                  :disabled="!hasTimedLines"
                  title="單句循環重複"
                  aria-label="單句循環重複"
                  @click="toggleRepeatCurrentLine"
                >
                  <Repeat1 class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  class="deck-pill-btn font-mono"
                  :class="{ 'is-active': playbackRate !== 1 }"
                  title="切換播放倍速"
                  :aria-label="`切換播放倍速，目前 ${formattedPlaybackRate}`"
                  @click="cyclePlaybackRate"
                >
                  {{ formattedPlaybackRate }}
                </button>
              </div>

              <!-- Center: Prev / Play-Pause / Next -->
              <div class="transport-center">
                <button
                  type="button"
                  class="transport-icon-btn"
                  :disabled="!hasTimedLines"
                  title="上一句歌詞"
                  aria-label="上一句歌詞"
                  @click="goToPreviousLine"
                >
                  <ChevronsLeft class="w-[18px] h-[18px]" :stroke-width="1.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  class="transport-play-btn"
                  :disabled="!currentSongData.youtube_video_id"
                  :aria-label="isPlaying ? '暫停播放' : '開始播放'"
                  @click="togglePlayPause"
                >
                  <Pause v-if="isPlaying" class="w-5 h-5" fill="currentColor" aria-hidden="true" />
                  <Play v-else class="w-5 h-5 ml-0.5" fill="currentColor" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  class="transport-icon-btn"
                  :disabled="!hasTimedLines"
                  title="下一句歌詞"
                  aria-label="下一句歌詞"
                  @click="goToNextLine"
                >
                  <ChevronsRight class="w-[18px] h-[18px]" :stroke-width="1.5" aria-hidden="true" />
                </button>
              </div>

              <!-- Right: Desktop Volume + On-Demand Sync Offset Trigger -->
              <div class="transport-side transport-side-right">
                <div class="vol-control-group">
                  <button
                    type="button"
                    class="vol-mute-btn"
                    aria-label="靜音切換"
                    title="靜音切換"
                    @click="toggleMute"
                  >
                    <VolumeX
                      v-if="effectiveVolume === 0"
                      class="w-4 h-4"
                      :stroke-width="1.5"
                      aria-hidden="true"
                    />
                    <Volume2 v-else class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    :value="effectiveVolume"
                    :style="{ '--vol-pct': `${effectiveVolume}%` }"
                    class="vol-slider"
                    aria-label="音量大小"
                    :aria-valuetext="`${effectiveVolume}%`"
                    @input="onVolumeInput"
                  />
                </div>

                <div class="sync-popover-anchor">
                  <button
                    ref="syncTriggerRef"
                    type="button"
                    class="deck-pill-btn font-mono"
                    :class="{ 'is-active': lyricOffsetMs !== 0 || isSyncPanelOpen }"
                    :aria-expanded="isSyncPanelOpen"
                    aria-label="調整歌詞時間軸偏移"
                    title="調整歌詞同步時間偏移"
                    @click="toggleSyncPanel"
                  >
                    <span>{{ lyricOffsetMs === 0 ? '對時' : formattedOffset }}</span>
                  </button>

                  <!-- Inline Anchored Sync Adjuster Panel -->
                  <div
                    v-if="isSyncPanelOpen"
                    ref="syncPanelRef"
                    role="group"
                    aria-label="歌詞時間軸偏移微調"
                    class="sync-panel"
                  >
                    <div class="sync-panel-head">
                      <span class="sync-panel-title">歌詞時間軸微調</span>
                      <span class="font-mono sync-panel-val">{{ formattedOffset }}</span>
                    </div>
                    <div class="sync-panel-actions font-mono">
                      <button
                        type="button"
                        class="sync-action-btn"
                        :disabled="isSavingOffset"
                        aria-label="歌詞時間軸提前 0.5 秒"
                        @click="adjustLyricOffset(-500)"
                      >
                        -0.5s
                      </button>
                      <button
                        type="button"
                        class="sync-action-btn is-reset"
                        :disabled="isSavingOffset || lyricOffsetMs === 0"
                        aria-label="歌詞時間軸歸零"
                        @click="resetLyricOffset"
                      >
                        歸零
                      </button>
                      <button
                        type="button"
                        class="sync-action-btn"
                        :disabled="isSavingOffset"
                        aria-label="歌詞時間軸延後 0.5 秒"
                        @click="adjustLyricOffset(500)"
                      >
                        +0.5s
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Centered Editorial Song Identity -->
          <header class="song-header">
            <h1 lang="ja" class="song-title font-editorial">
              <template
                v-for="(part, partIndex) in parseInlineRuby(
                  currentSongData.title_ruby || currentSongData.title
                )"
                :key="partIndex"
              >
                <ruby v-if="part.type === 'ruby'">
                  <rb>{{ part.content }}</rb>
                  <rt>{{ part.rt }}</rt>
                </ruby>
                <template v-else>{{ part.content }}</template>
              </template>
            </h1>

            <p v-if="currentTitleTranslation" class="song-translated-line">
              {{ currentTitleTranslation }}
            </p>

            <div v-if="currentSongData.artist || currentSongData.album_title" class="song-subline">
              <NuxtLink
                v-if="currentSongData.artist"
                lang="ja"
                :to="{ path: '/songs', query: { q: currentSongData.artist } }"
                class="song-artist no-underline"
              >
                {{ currentSongData.artist }}
              </NuxtLink>
              <template v-if="currentSongData.album_title">
                <span v-if="currentSongData.artist" class="song-meta-dot" aria-hidden="true"
                  >·</span
                >
                <span lang="ja" class="song-album"
                  ><span class="song-album-bracket" aria-hidden="true">《</span
                  ><span class="song-album-name">{{ currentSongData.album_title }}</span
                  ><span class="song-album-bracket" aria-hidden="true">》</span></span
                >
              </template>
            </div>

            <!-- Inline Credits (grouped with centered stage header above divider) -->
            <dl v-if="hasCredits" class="credits-inline">
              <div v-if="currentSongData.composer" class="credit-pair">
                <dt>作曲</dt>
                <dd lang="ja">{{ currentSongData.composer }}</dd>
              </div>
              <div v-if="currentSongData.lyricist" class="credit-pair">
                <dt>作詞</dt>
                <dd lang="ja">{{ currentSongData.lyricist }}</dd>
              </div>
              <div v-if="currentSongData.arranger" class="credit-pair">
                <dt>編曲</dt>
                <dd lang="ja">{{ currentSongData.arranger }}</dd>
              </div>
            </dl>
          </header>

          <!-- Mobile Segmented Switcher (v3 style, hidden on desktop) -->
          <div class="mobile-tabs" role="tablist" aria-label="播放頁檢視切換">
            <button
              type="button"
              role="tab"
              class="mobile-tab-btn"
              :class="{ 'is-active': mobileTab === 'lyrics' }"
              :aria-selected="mobileTab === 'lyrics'"
              @click="mobileTab = 'lyrics'"
            >
              <span>同步歌詞</span>
              <span v-if="activeLines.length > 0" class="mobile-tab-count font-mono">
                {{ activeLines.length }}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              class="mobile-tab-btn"
              :class="{ 'is-active': mobileTab === 'info' }"
              :aria-selected="mobileTab === 'info'"
              @click="mobileTab = 'info'"
            >
              <span>曲目檔案</span>
            </button>
          </div>
        </section>

        <!-- Block 2: Bilingual Lyrics Reading Room (v2 toolbar + v1 lyrics list) -->
        <section
          class="lyrics-room"
          :class="{ 'mobile-panel-hidden': mobileTab !== 'lyrics' }"
          aria-label="雙語同步歌詞"
        >
          <div
            ref="lyricsToolbarRef"
            class="lyrics-bar"
            role="toolbar"
            aria-label="歌詞閱讀設定"
            aria-controls="lyrics-scroll"
            v-bind="toolbarFocusgroupAttrs"
            @keydown="onToolbarKeydown"
            @focusin="onToolbarFocusIn"
          >
            <div class="lyrics-toggle-group" role="group" aria-label="歌詞顯示開關">
              <button
                type="button"
                class="lyric-toggle-chip"
                :aria-pressed="showRuby"
                @click="showRuby = !showRuby"
              >
                振假名
              </button>

              <button
                type="button"
                class="lyric-toggle-chip"
                :aria-pressed="fontSize === 'lg'"
                title="放大歌詞字級"
                @click="fontSize = fontSize === 'md' ? 'lg' : 'md'"
              >
                大字
              </button>

              <button
                type="button"
                class="lyric-toggle-chip"
                :aria-pressed="lyricsMode === 'focus'"
                title="沉浸聚焦模式（淡化非當前歌詞）"
                @click="lyricsMode = lyricsMode === 'reading' ? 'focus' : 'reading'"
              >
                聚焦
              </button>
            </div>

            <template v-if="availableVersions.length > 1 || hasAnyTranslation">
              <span class="lyric-toolbar-sep" role="separator" aria-orientation="vertical" />

              <div class="lyrics-version-picker">
                <button
                  ref="versionTriggerRef"
                  type="button"
                  class="lyric-ver-btn"
                  :class="{
                    'is-open': isVersionMenuOpen,
                    'is-muted': !showTranslation && hasAnyTranslation,
                  }"
                  aria-haspopup="listbox"
                  :aria-expanded="isVersionMenuOpen"
                  aria-label="選擇翻譯版本或關閉翻譯"
                  @click="toggleVersionMenu"
                  @keydown.down.prevent="openVersionMenuByKey"
                  @keydown.up.prevent="openVersionMenuByKey"
                >
                  <span class="lyric-ver-label">{{ versionTriggerLabel }}</span>
                  <ChevronDown class="lyric-ver-chevron" aria-hidden="true" />
                </button>

                <Teleport to="body">
                  <div
                    v-if="isVersionMenuOpen"
                    ref="versionMenuRef"
                    role="listbox"
                    aria-label="歌詞版本與翻譯設定"
                    class="lyric-ver-menu"
                    :style="versionMenuStyle"
                    @keydown="onVersionMenuKeydown"
                  >
                    <button
                      v-for="version in availableVersions"
                      :key="version.id"
                      type="button"
                      role="option"
                      class="lyric-ver-option"
                      :class="{
                        'is-selected':
                          (showTranslation || !hasAnyTranslation) &&
                          selectedVersion?.id === version.id,
                      }"
                      :aria-selected="
                        (showTranslation || !hasAnyTranslation) &&
                        selectedVersion?.id === version.id
                      "
                      @click="chooseVersion(version.id)"
                    >
                      <span class="truncate">{{ getVersionOptionLabel(version) }}</span>
                      <Check
                        v-if="
                          (showTranslation || !hasAnyTranslation) &&
                          selectedVersion?.id === version.id
                        "
                        class="w-3.5 h-3.5 flex-shrink-0"
                        aria-hidden="true"
                      />
                    </button>

                    <template v-if="hasAnyTranslation">
                      <div class="lyric-ver-sep" role="separator" />
                      <button
                        type="button"
                        role="option"
                        class="lyric-ver-option"
                        :class="{ 'is-selected': !showTranslation }"
                        :aria-selected="!showTranslation"
                        @click="chooseNoTranslation()"
                      >
                        <span class="truncate">無翻譯</span>
                        <Check
                          v-if="!showTranslation"
                          class="w-3.5 h-3.5 flex-shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    </template>
                  </div>
                </Teleport>
              </div>
            </template>
          </div>

          <div
            id="lyrics-scroll"
            ref="lyricsScrollRef"
            class="lyrics-scroll"
            @wheel.passive="markManualBrowse"
            @touchmove.passive="markManualBrowse"
            @scroll.passive="onLyricsScroll"
          >
            <div
              v-if="activeLines.length > 0"
              ref="lyricsListRef"
              class="lyrics-list"
              :class="[
                lyricsMode === 'focus' ? 'mode-focus' : 'mode-reading',
                fontSize === 'lg' ? 'size-lg' : 'size-md',
                {
                  'has-active': highlightedLineIndex !== -1,
                  'hide-ruby': !showRuby,
                  'hide-translation': !showTranslation,
                },
              ]"
            >
              <div
                v-for="(line, index) in activeLines"
                :key="`${selectedVersion?.id ?? 'none'}-${index}`"
                :data-line-index="index"
                class="lyric-line"
                :class="{
                  'is-active': highlightedLineIndex === index,
                  'is-untimed': line.start_ms == null,
                }"
                :tabindex="line.start_ms != null ? 0 : undefined"
                :role="line.start_ms != null ? 'button' : undefined"
                :aria-current="highlightedLineIndex === index ? 'true' : undefined"
                @click="seekToLine(index)"
                @keydown.enter.prevent="seekToLine(index)"
                @keydown.space.prevent="seekToLine(index)"
              >
                <div v-if="line.text" lang="ja" class="lyric-ja">
                  <template v-for="(subline, subIdx) in getSublines(line)" :key="subIdx">
                    <br v-if="subIdx > 0" />
                    <template v-for="(part, partIdx) in parseInlineRuby(subline)" :key="partIdx">
                      <ruby v-if="part.type === 'ruby'">
                        <rb>{{ part.content }}</rb>
                        <rt>{{ part.rt }}</rt>
                      </ruby>
                      <template v-else>{{ part.content }}</template>
                    </template>
                  </template>
                </div>

                <p v-if="line.translation && showTranslation" class="lyric-trans">
                  {{ line.translation }}
                </p>

                <p
                  v-if="line.note"
                  class="lyric-note text-xs mt-1.5 pl-2.5 border-l-2 whitespace-pre-line"
                  style="border-color: var(--rule-strong); color: var(--ink-muted)"
                >
                  {{ line.note }}
                </p>
              </div>
            </div>

            <div v-else class="py-16 px-6 text-center">
              <p class="text-sm" style="color: var(--ink-muted)">此曲目尚未收錄歌詞</p>
            </div>
          </div>

          <!-- Return to Active Lyric Floating Button when manually browsing -->
          <div
            v-if="manualBrowsePaused && highlightedLineIndex !== -1"
            class="return-to-active-wrap"
            :class="{ 'has-mini-bar': showMiniPlayer }"
          >
            <button
              type="button"
              class="btn-editorial-accent shadow-md cursor-pointer"
              @click="resumeAutoScroll"
            >
              回到當前句
            </button>
          </div>
        </section>

        <!-- Block 3: Editorial Liner Notes (Desktop Left Bottom / Mobile '曲目檔案' tab below title) -->
        <aside
          class="liner-notes"
          :class="{ 'mobile-panel-hidden': mobileTab !== 'info' }"
          aria-label="曲目創作與典藏資訊"
        >
          <!-- Lyrics Version Provenance (All Available Versions) -->
          <div v-if="availableVersions.length" class="notes-group">
            <div class="notes-group-head">
              <h2 class="notes-heading">歌詞版本</h2>
            </div>

            <div class="provenance-list">
              <div v-for="version in availableVersions" :key="version.id" class="provenance-row">
                <div class="provenance-head">
                  <div class="provenance-meta">
                    <span class="provenance-lang">
                      {{ getLanguageName(version.language_code) }}
                    </span>

                    <template v-if="hasDuplicateLanguage(version.language_code) && version.label">
                      <span class="provenance-sep" aria-hidden="true">·</span>
                      <span class="provenance-item">{{ version.label }}</span>
                    </template>

                    <template v-if="getLicenseBadgeLabel(version.license_status)">
                      <span class="provenance-sep" aria-hidden="true">·</span>
                      <span class="provenance-item">
                        {{ getLicenseBadgeLabel(version.license_status) }}
                      </span>
                    </template>

                    <template v-if="version.translator">
                      <span class="provenance-sep" aria-hidden="true">·</span>
                      <span class="provenance-item">{{ version.translator }}</span>
                    </template>

                    <template v-if="version.source">
                      <span class="provenance-sep" aria-hidden="true">·</span>
                      <span class="provenance-item">
                        <a
                          v-if="isHttpUrl(version.source)"
                          :href="version.source"
                          :title="version.source"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="source-link"
                        >
                          {{ formatSourceHost(version.source) }} ↗
                        </a>
                        <template v-else>{{ version.source }}</template>
                      </span>
                    </template>
                  </div>

                  <button
                    v-if="version.note"
                    type="button"
                    class="provenance-note-btn"
                    :aria-expanded="isNoteExpanded(version.id)"
                    :aria-controls="`provenance-note-${version.id}`"
                    @click="toggleProvenanceNote(version.id)"
                  >
                    <span>備註</span>
                    <ChevronDown
                      :size="14"
                      :stroke-width="1.5"
                      class="provenance-note-chevron"
                      :class="{ 'is-open': isNoteExpanded(version.id) }"
                    />
                  </button>
                </div>

                <p
                  v-if="version.note && isNoteExpanded(version.id)"
                  :id="`provenance-note-${version.id}`"
                  class="provenance-note"
                >
                  {{ version.note }}
                </p>
              </div>
            </div>
          </div>

          <!-- Related Versions (v3 wrapping pills, does not occupy full row) -->
          <div v-if="currentSongData.related_versions?.length" class="notes-group">
            <div class="notes-group-head">
              <h2 class="notes-heading">關聯版本</h2>
            </div>

            <div class="flex flex-wrap gap-1.5">
              <NuxtLink
                v-for="rel in currentSongData.related_versions"
                :key="rel.id"
                :to="`/player/${rel.id}`"
                :title="rel.title"
                class="ver-pill no-underline"
              >
                <span lang="ja" class="leading-snug">{{ rel.title }}</span>
                <span
                  v-if="rel.artist && rel.artist !== currentSongData.artist"
                  lang="ja"
                  class="opacity-70 flex-shrink-0"
                >
                  · {{ rel.artist }}
                </span>
                <span class="ver-pill-arrow" aria-hidden="true">↗</span>
              </NuxtLink>
            </div>
          </div>

          <!-- Live Archive Concert Stubs (v1 compact list style, without redundant artist prefix) -->
          <div v-if="currentSongData.concerts?.length" class="notes-group">
            <div class="notes-group-head">
              <h2 class="notes-heading">現場演出紀錄</h2>
            </div>

            <div class="concert-list">
              <NuxtLink
                v-for="concert in currentSongData.concerts"
                :key="`${concert.concert_id}-${concert.sort_order}`"
                :to="`/concerts/${concert.concert_id}`"
                :title="concert.title"
                class="mini-stub no-underline"
              >
                <div class="min-w-0 flex-1">
                  <p
                    lang="ja"
                    class="font-editorial text-sm font-semibold truncate"
                    style="color: var(--ink-primary)"
                  >
                    {{ formatConcertTitle(concert) }}
                  </p>
                  <p class="text-xs truncate mt-0.5" style="color: var(--ink-secondary)">
                    曲序 #{{ String(concert.sort_order).padStart(2, '0')
                    }}{{ concert.section ? ` · ${concert.section}` : ''
                    }}{{ concert.note ? ` · ${concert.note}` : '' }}
                  </p>
                </div>
                <div class="mini-stub-right text-xs font-mono">
                  <span style="color: var(--accent)">{{ concert.concert_date }}</span>
                  <span class="mini-stub-cta">
                    票券詳情 <span class="mini-stub-arrow" aria-hidden="true">↗</span>
                  </span>
                </div>
              </NuxtLink>
            </div>
          </div>
        </aside>
      </div>
    </main>

    <!-- Mobile Mini Player (v4 style: appears once the main deck scrolls out of view) -->
    <Transition name="mini-slide">
      <div
        v-if="currentSongData && !fetchError && showMiniPlayer"
        class="mini-player"
        role="region"
        aria-label="迷你播放列"
      >
        <div class="mini-progress" aria-hidden="true">
          <div
            class="mini-progress-fill"
            :style="{ transform: `scaleX(${scrubberPercent / 100})` }"
          />
        </div>
        <div class="mini-row">
          <button
            type="button"
            class="mini-title-btn"
            aria-label="回到頂部影片畫面"
            @click="scrollToTopMedia"
          >
            <span lang="ja" class="mini-title">{{ currentSongData.title }}</span>
          </button>

          <div class="mini-controls">
            <button
              type="button"
              class="mini-icon-btn"
              :class="{ 'is-on has-dot': isRepeatCurrentLine }"
              :aria-pressed="isRepeatCurrentLine"
              :disabled="!hasTimedLines"
              aria-label="單句循環重複"
              @click="toggleRepeatCurrentLine"
            >
              <Repeat1 class="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="mini-icon-btn"
              :disabled="!hasTimedLines"
              aria-label="上一句歌詞"
              @click="goToPreviousLine"
            >
              <ChevronsLeft class="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="mini-play-btn"
              :disabled="!currentSongData.youtube_video_id"
              :aria-label="isPlaying ? '暫停播放' : '開始播放'"
              @click="togglePlayPause"
            >
              <Pause v-if="isPlaying" class="w-5 h-5" fill="currentColor" aria-hidden="true" />
              <Play v-else class="w-5 h-5 ml-0.5" fill="currentColor" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="mini-icon-btn"
              :disabled="!hasTimedLines"
              aria-label="下一句歌詞"
              @click="goToNextLine"
            >
              <ChevronsRight class="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>

          <span class="mini-time font-mono">{{ formatShortMs(displayTimeMs) }}</span>
        </div>
      </div>
    </Transition>

    <!-- Non-blocking Toast -->
    <div
      v-if="toastMessage"
      role="status"
      aria-live="polite"
      class="toast-box"
      :class="{ 'above-mini-bar': showMiniPlayer }"
    >
      <div class="flex items-center justify-between gap-3">
        <span>{{ toastMessage }}</span>
        <button type="button" class="toast-close-btn" aria-label="關閉提示" @click="dismissToast">
          <X class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  Check,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Pause,
  Play,
  Repeat1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type {
  LicenseStatus,
  LyricVersionRecord,
  SongConcertRef,
  SongDetailRecord,
} from '~/composables/useDatabase'
import type { LyricsLine } from '~/types'
import { getLanguageName } from '~/utils/languages'
import { convertRubyOffsetsToInline, parseInlineRuby } from '~/utils/lyrics'

definePageMeta({
  layout: false,
})

const toolbarFocusgroupAttrs: Record<string, string> = {
  focusgroup: 'toolbar wrap',
}

const route = useRoute()
const { getSongById, updateSong } = useDatabase()
const { adminPassword } = useAdminPassword()

const songId = computed(() => Number(route.params.id))

const { data: fetchedSong, error: fetchError } = await useAsyncData(
  () => `song-${songId.value}`,
  () => getSongById(songId.value),
  { watch: [songId] }
)

const currentSongData = ref<SongDetailRecord | null>(null)
const selectedVersionId = ref<number | null>(null)

// Reading Preferences
const showRuby = ref(true)
const showTranslation = ref(true)
const fontSize = ref<'md' | 'lg'>('md')
const lyricsMode = ref<'reading' | 'focus'>('reading')

// Mobile Tab Switcher (v3 style)
const mobileTab = ref<'lyrics' | 'info'>('lyrics')
const expandedNoteIds = ref<Record<number, boolean>>({})

const isNoteExpanded = (versionId: number) => Boolean(expandedNoteIds.value[versionId])

const toggleProvenanceNote = (versionId: number) => {
  expandedNoteIds.value[versionId] = !expandedNoteIds.value[versionId]
}

// Player & Deck Refs
interface YouTubePlayerInstance {
  play: () => void
  pause: () => void
  seekTo: (seconds: number) => void
  setVolume: (volume: number) => void
  getVolume: () => number
  mute: () => void
  unMute: () => void
  getMuted: () => boolean
  setPlaybackRate: (rate: number) => void
  getPlaybackRate: () => number
  getCurrentTime: () => number
  getDuration: () => number
}
const youtubePlayerRef = ref<YouTubePlayerInstance | null>(null)
const playerDeckRef = ref<HTMLElement | null>(null)
const scrubberTrackRef = ref<HTMLElement | null>(null)
const lyricsToolbarRef = ref<HTMLElement | null>(null)
const lyricsScrollRef = ref<HTMLElement | null>(null)
const lyricsListRef = ref<HTMLElement | null>(null)

// Mobile Mini Player State (v4 style)
const MOBILE_QUERY = '(max-width: 1023px)'
const HEADER_HEIGHT = 58
const isMobile = ref(false)
const isDeckOutOfView = ref(false)
const showMiniPlayer = computed(() => isMobile.value && isDeckOutOfView.value)
let deckObserver: IntersectionObserver | null = null
let mobileMql: MediaQueryList | null = null

// Sync Offset Panel State
const isSyncPanelOpen = ref(false)
const syncTriggerRef = ref<HTMLButtonElement | null>(null)
const syncPanelRef = ref<HTMLElement | null>(null)

const manualBrowsePaused = ref(false)
let autoScrollUntil = 0

const isPlayerReady = ref(false)
const isPlaying = ref(false)
const currentTimeMs = ref(0)
const durationMs = ref(0)
const isDraggingScrubber = ref(false)
const scrubPreviewMs = ref(0)

const isRepeatCurrentLine = ref(false)
const repeatLineIndex = ref(-1)

const SPEED_OPTIONS = [1.0, 0.75, 1.25] as const
const playbackRate = ref<number>(1.0)
const volume = ref(80)
const isMuted = ref(false)
const isSavingOffset = ref(false)

// Toast
const toastMessage = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

const showToast = (msg: string) => {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
  }, 3200)
}

const dismissToast = () => {
  toastMessage.value = ''
  if (toastTimer) {
    clearTimeout(toastTimer)
    toastTimer = null
  }
}

// Sync Song Data
const applySongData = (song: SongDetailRecord | null | undefined) => {
  if (!song) {
    currentSongData.value = null
    selectedVersionId.value = null
    return
  }

  currentSongData.value = {
    ...song,
    lyric_versions: song.lyric_versions || [],
    related_versions: song.related_versions || [],
    concerts: song.concerts || [],
  }

  const versions = currentSongData.value.lyric_versions
  const defaultVersion = versions.find(v => v.is_default) ?? versions[0] ?? null
  selectedVersionId.value = defaultVersion?.id ?? null
  expandedNoteIds.value = {}
}

watch(
  fetchedSong,
  song => {
    applySongData(song)
  },
  { immediate: true }
)

usePageSeo({
  title: () =>
    currentSongData.value
      ? `${currentSongData.value.title}${currentSongData.value.artist ? ` · ${currentSongData.value.artist}` : ''} — 音帖`
      : '音帖 — 雙語歌詞播放器',
  description: () => {
    const song = currentSongData.value
    if (!song) return null
    const versions = (song.lyric_versions ?? []).filter(v => v.line_count > 0)
    const zhVersion = versions.find(v => v.language_code.startsWith('zh'))
    const zhTitle = zhVersion?.translated_title?.trim()
    const name = `${song.artist ? `${song.artist}` : ''}「${song.title}」${zhTitle && zhTitle !== song.title ? `（${zhTitle}）` : ''}`
    const credits = [
      song.lyricist ? `作詞：${song.lyricist}` : '',
      song.composer ? `作曲：${song.composer}` : '',
    ]
      .filter(Boolean)
      .join('／')
    return `${name}的歌詞${zhVersion ? '與中文翻譯' : ''}，可搭配 YouTube 影片逐句同步閱讀。${credits ? `${credits}。` : ''}`
  },
  image: () =>
    currentSongData.value?.youtube_video_id
      ? `https://i.ytimg.com/vi/${currentSongData.value.youtube_video_id}/hqdefault.jpg`
      : null,
  type: 'music.song',
})

// Computed Versions & Lines
const availableVersions = computed<LyricVersionRecord[]>(() => {
  const all = currentSongData.value?.lyric_versions || []
  const withLines = all.filter(v => v.lines && v.lines.length > 0)
  return withLines.length > 0 ? withLines : all
})

const selectedVersion = computed<LyricVersionRecord | null>(() => {
  if (!availableVersions.value.length) return null
  return (
    availableVersions.value.find(v => v.id === selectedVersionId.value) ??
    availableVersions.value[0] ??
    null
  )
})

const activeLines = computed<LyricsLine[]>(() => selectedVersion.value?.lines ?? [])

const hasTimedLines = computed(() =>
  activeLines.value.some(line => line.start_ms !== undefined && line.start_ms !== null)
)

const hasAnyTranslation = computed(() =>
  activeLines.value.some(line => Boolean(line.translation && line.translation.trim()))
)

const currentTitleTranslation = computed(() => {
  if (selectedVersion.value?.translated_title) {
    return selectedVersion.value.translated_title
  }
  const versions = currentSongData.value?.lyric_versions || []
  return (
    versions.find(v => v.is_default && v.translated_title)?.translated_title ||
    versions.find(v => v.translated_title)?.translated_title ||
    ''
  )
})

const hasCredits = computed(() =>
  Boolean(
    currentSongData.value?.composer ||
      currentSongData.value?.lyricist ||
      currentSongData.value?.arranger
  )
)

// Version, License, Concert & Source Formatting
const getLicenseBadgeLabel = (status?: LicenseStatus | null): string => {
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
      return ''
  }
}

const languageCodeCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const v of availableVersions.value) {
    counts.set(v.language_code, (counts.get(v.language_code) ?? 0) + 1)
  }
  return counts
})

const hasDuplicateLanguage = (languageCode: string): boolean => {
  return (languageCodeCounts.value.get(languageCode) ?? 0) > 1
}

const getVersionOptionLabel = (v: LyricVersionRecord): string => {
  const lang = getLanguageName(v.language_code)
  if (!hasDuplicateLanguage(v.language_code)) return lang
  const extra = v.label || v.translator || getLicenseBadgeLabel(v.license_status)
  return extra ? `${lang} · ${extra}` : lang
}

const formatConcertTitle = (concert: SongConcertRef): string => {
  const title = concert.title.trim()
  const artist = (concert.artist || currentSongData.value?.artist || '').trim()
  if (!artist) return title
  const escaped = artist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const stripped = title.replace(new RegExp(`^${escaped}[\\s·・\\-–—:/]+`, 'i'), '').trim()
  return stripped || title
}

const isHttpUrl = (value: string | null | undefined) => {
  return Boolean(value && /^https?:\/\//i.test(value))
}

const formatSourceHost = (urlStr: string): string => {
  try {
    const parsed = new URL(urlStr)
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase()
    if (host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com') {
      return 'YouTube'
    }
    if (host.includes('utaten.com')) return 'UtaTen'
    if (host.includes('uta-net.com')) return 'Uta-Net'
    if (host.includes('kkbox.com')) return 'KKBOX'
    return '來源'
  } catch {
    return '來源'
  }
}

// Multi-line text splitting preserving legacy ruby character offsets
const getSublines = (line: LyricsLine): string[] => {
  if (!line.text) return []
  const normalized =
    line.ruby && line.ruby.length > 0 && !/\{[^{}|]+\|[^{}|]+\}/.test(line.text)
      ? convertRubyOffsetsToInline(line.text, line.ruby)
      : line.text
  return normalized.split('\n')
}

// Time & Formatting Helpers
const formatShortMs = (ms: number): string => {
  const clamped = Math.max(0, ms)
  const mins = Math.floor(clamped / 60000)
  const secs = Math.floor((clamped % 60000) / 1000)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

const effectiveDurationMs = computed(() => {
  if (durationMs.value > 0) return durationMs.value
  let maxMs = 0
  for (const line of activeLines.value) {
    if (line.end_ms != null && line.end_ms > maxMs) maxMs = line.end_ms
    else if (line.start_ms != null && line.start_ms > maxMs) maxMs = line.start_ms
  }
  return maxMs > 0 ? maxMs + 5000 : 0
})

const displayTimeMs = computed(() =>
  isDraggingScrubber.value ? scrubPreviewMs.value : currentTimeMs.value
)

const scrubberPercent = computed(() => {
  if (effectiveDurationMs.value <= 0) return 0
  return Math.min(100, Math.max(0, (displayTimeMs.value / effectiveDurationMs.value) * 100))
})

const lyricOffsetMs = computed(() => currentSongData.value?.lyric_offset_ms || 0)

const formattedOffset = computed(() => {
  const offsetSec = lyricOffsetMs.value / 1000
  const prefix = offsetSec >= 0 ? '+' : ''
  return `${prefix}${offsetSec.toFixed(1)}s`
})

const formattedPlaybackRate = computed(() => {
  const rate = playbackRate.value
  return rate === 1 ? '1.0×' : `${rate}×`
})

const effectiveVolume = computed(() => (isMuted.value ? 0 : volume.value))

// Highlighted Lyric Line Calculation
const highlightedLineIndex = computed(() => {
  const lines = activeLines.value
  if (!lines.length || !hasTimedLines.value) return -1

  const effectiveTime = displayTimeMs.value - lyricOffsetMs.value
  let index = -1
  for (let i = 0; i < lines.length; i++) {
    const startMs = lines[i]?.start_ms
    if (startMs === undefined || startMs === null) continue
    if (effectiveTime >= startMs) {
      index = i
    } else {
      break
    }
  }

  if (index >= 0) {
    const currentLine = lines[index]
    if (currentLine?.end_ms != null && effectiveTime >= currentLine.end_ms) {
      return -1
    }
  }

  return index
})

// Roving Tabindex Fallback for role="toolbar" when native focusgroup is unavailable
const getToolbarControls = (): HTMLButtonElement[] => {
  if (!lyricsToolbarRef.value) return []
  return Array.from(lyricsToolbarRef.value.querySelectorAll<HTMLButtonElement>('button'))
}

const syncToolbarTabStops = (activeBtn?: HTMLButtonElement | null) => {
  if (!import.meta.client || 'focusGroup' in HTMLElement.prototype) return
  const items = getToolbarControls()
  if (!items.length) return
  const target = activeBtn && items.includes(activeBtn) ? activeBtn : items[0]
  for (const btn of items) {
    btn.tabIndex = btn === target ? 0 : -1
  }
}

const onToolbarFocusIn = (event: FocusEvent) => {
  if ('focusGroup' in HTMLElement.prototype) return
  const target = event.target as HTMLButtonElement | null
  if (target && target.tagName === 'BUTTON') {
    syncToolbarTabStops(target)
  }
}

const onToolbarKeydown = (event: KeyboardEvent) => {
  if ('focusGroup' in HTMLElement.prototype) return
  const items = getToolbarControls()
  if (!items.length) return
  const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement)
  if (currentIdx === -1) return

  let nextIdx = -1
  if (event.key === 'ArrowRight') {
    nextIdx = (currentIdx + 1) % items.length
  } else if (event.key === 'ArrowLeft') {
    nextIdx = (currentIdx - 1 + items.length) % items.length
  } else if (event.key === 'Home') {
    nextIdx = 0
  } else if (event.key === 'End') {
    nextIdx = items.length - 1
  }

  if (nextIdx !== -1) {
    event.preventDefault()
    const nextBtn = items[nextIdx]
    if (nextBtn) {
      syncToolbarTabStops(nextBtn)
      nextBtn.focus()
    }
  }
}

// Auto-Scroll Helper (NEVER uses scrollIntoView)
const scrollToActiveLine = (lineIndex: number) => {
  if (!import.meta.client || lineIndex < 0) return
  if (isMobile.value && mobileTab.value !== 'lyrics') return
  const targetEl = lyricsListRef.value?.querySelector<HTMLElement>(
    `[data-line-index="${lineIndex}"]`
  )
  if (!targetEl) return

  autoScrollUntil = performance.now() + 750

  if (isMobile.value) {
    const rect = targetEl.getBoundingClientRect()
    const toolbarH = lyricsToolbarRef.value?.offsetHeight ?? 0
    const topInset = HEADER_HEIGHT + toolbarH
    const bottomInset = document.querySelector<HTMLElement>('.mini-player')?.offsetHeight ?? 72
    const usableHeight = Math.max(160, window.innerHeight - topInset - bottomInset)
    const desiredTop = window.scrollY + rect.top - (topInset + usableHeight * 0.34)
    window.scrollTo({ top: Math.max(0, desiredTop), behavior: 'smooth' })
    return
  }

  const scroller = lyricsScrollRef.value
  if (!scroller) return
  const scrollerRect = scroller.getBoundingClientRect()
  const elRect = targetEl.getBoundingClientRect()
  const top =
    scroller.scrollTop +
    (elRect.top - scrollerRect.top) -
    scroller.clientHeight / 2 +
    targetEl.clientHeight / 2
  scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
}

const scrollToTopMedia = () => {
  if (!import.meta.client) return
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const onShellPointerUp = (event: PointerEvent) => {
  if (event.pointerType !== 'touch') return
  const target = (event.target as Element | null)?.closest<HTMLElement>(
    'button, [role="button"], [role="tab"]'
  )
  if (!target) return
  requestAnimationFrame(() => {
    if (document.activeElement === target) {
      target.blur()
    }
  })
}

const clearManualBrowsePause = () => {
  manualBrowsePaused.value = false
}

const markManualBrowse = () => {
  if (!isPlaying.value && highlightedLineIndex.value === -1) return
  manualBrowsePaused.value = true
}

const onLyricsScroll = () => {
  if (performance.now() < autoScrollUntil) return
  markManualBrowse()
}

const resumeAutoScroll = () => {
  clearManualBrowsePause()
  if (highlightedLineIndex.value !== -1) {
    scrollToActiveLine(highlightedLineIndex.value)
  }
}

const onWindowMobileBrowse = (event: Event) => {
  if (!isMobile.value || mobileTab.value !== 'lyrics') return
  const target = event.target as Element | null
  if (
    target?.closest('.player-deck') ||
    target?.closest('.mini-player') ||
    target?.closest('.lyrics-bar') ||
    target?.closest('.lyric-ver-menu') ||
    target?.closest('.mobile-tabs') ||
    target?.closest('.liner-notes')
  ) {
    return
  }
  markManualBrowse()
}

const onWindowScroll = () => {
  if (performance.now() < autoScrollUntil) return
  if (isMobile.value) {
    if (mobileTab.value !== 'lyrics') return
    markManualBrowse()
  } else if (window.innerHeight <= 680) {
    markManualBrowse()
  }
}

const onMobileQueryChange = () => {
  isMobile.value = Boolean(mobileMql?.matches)
}

const setupDeckObserver = () => {
  if (!import.meta.client) return
  deckObserver?.disconnect()
  deckObserver = null
  const deck = playerDeckRef.value
  if (!deck || typeof IntersectionObserver === 'undefined') {
    isDeckOutOfView.value = false
    return
  }
  deckObserver = new IntersectionObserver(
    entries => {
      const entry = entries[0]
      if (!entry) return
      isDeckOutOfView.value = !entry.isIntersecting && entry.boundingClientRect.top < HEADER_HEIGHT
    },
    {
      rootMargin: `-${HEADER_HEIGHT}px 0px 0px 0px`,
      threshold: 0,
    }
  )
  deckObserver.observe(deck)
}

watch(playerDeckRef, () => {
  if (import.meta.client) setupDeckObserver()
})

onMounted(() => {
  window.addEventListener('wheel', onWindowMobileBrowse, { passive: true })
  window.addEventListener('touchmove', onWindowMobileBrowse, { passive: true })
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  mobileMql = window.matchMedia(MOBILE_QUERY)
  onMobileQueryChange()
  mobileMql.addEventListener('change', onMobileQueryChange)
  syncToolbarTabStops()
  setupDeckObserver()
})

watch(
  () => [currentSongData.value?.id, hasAnyTranslation.value, availableVersions.value.length],
  async () => {
    await nextTick()
    syncToolbarTabStops()
    setupDeckObserver()
  }
)

watch(highlightedLineIndex, newIdx => {
  if (newIdx === -1 || !isPlaying.value || isDraggingScrubber.value || manualBrowsePaused.value) {
    return
  }
  scrollToActiveLine(newIdx)
})

// Animation Frame Tracking & Single-Line Repeat
let animationFrameId: number | null = null
let lastSeekTimestamp = 0

const stopTimeTracking = () => {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
}

const getLineRepeatEndMs = (lineIndex: number): number | null => {
  const lines = activeLines.value
  const line = lines[lineIndex]
  if (!line || line.start_ms == null) return null
  if (line.end_ms != null) return line.end_ms
  const nextTimed = lines.slice(lineIndex + 1).find(l => l.start_ms != null)
  if (nextTimed?.start_ms != null) return nextTimed.start_ms
  return effectiveDurationMs.value > line.start_ms ? effectiveDurationMs.value : null
}

const startTimeTracking = () => {
  if (animationFrameId !== null) return

  const updateFrame = () => {
    if (!isPlaying.value) {
      animationFrameId = null
      return
    }

    const player = youtubePlayerRef.value
    if (player) {
      const sec = player.getCurrentTime()
      if (Number.isFinite(sec)) {
        currentTimeMs.value = Math.max(0, sec * 1000)
      }
      const dur = player.getDuration()
      if (dur > 0) {
        durationMs.value = dur * 1000
      }

      if (
        isRepeatCurrentLine.value &&
        repeatLineIndex.value >= 0 &&
        !isDraggingScrubber.value &&
        performance.now() - lastSeekTimestamp > 350
      ) {
        const line = activeLines.value[repeatLineIndex.value]
        const endBoundary = getLineRepeatEndMs(repeatLineIndex.value)
        const effTime = currentTimeMs.value - lyricOffsetMs.value
        if (line?.start_ms != null && endBoundary != null && effTime >= endBoundary - 60) {
          const targetMs = Math.max(0, line.start_ms + lyricOffsetMs.value)
          lastSeekTimestamp = performance.now()
          currentTimeMs.value = targetMs
          player.seekTo(targetMs / 1000)
        }
      }
    }

    animationFrameId = requestAnimationFrame(updateFrame)
  }

  animationFrameId = requestAnimationFrame(updateFrame)
}

// Playback Actions
const togglePlayPause = () => {
  const player = youtubePlayerRef.value
  if (!player) return
  if (isPlaying.value) {
    player.pause()
    isPlaying.value = false
    stopTimeTracking()
  } else {
    player.play()
    isPlaying.value = true
    startTimeTracking()
  }
}

const seekToLine = (lineIndex: number) => {
  const line = activeLines.value[lineIndex]
  if (!line || line.start_ms == null) return
  const player = youtubePlayerRef.value
  if (!player) return

  const targetMs = Math.max(0, line.start_ms + lyricOffsetMs.value)
  lastSeekTimestamp = performance.now()
  clearManualBrowsePause()
  currentTimeMs.value = targetMs
  if (isRepeatCurrentLine.value) {
    repeatLineIndex.value = lineIndex
  }
  player.seekTo(targetMs / 1000)
  player.play()
  isPlaying.value = true
  startTimeTracking()
}

const findFirstTimedIndex = () =>
  activeLines.value.findIndex(line => line.start_ms !== undefined && line.start_ms !== null)

const goToPreviousLine = () => {
  const lines = activeLines.value
  if (!lines.length || !hasTimedLines.value) return

  const cur = highlightedLineIndex.value
  if (cur > 0) {
    for (let i = cur - 1; i >= 0; i--) {
      if (lines[i]?.start_ms != null) {
        seekToLine(i)
        return
      }
    }
  } else if (cur === 0) {
    seekToLine(0)
    return
  }

  const eff = displayTimeMs.value - lyricOffsetMs.value
  for (let i = lines.length - 1; i >= 0; i--) {
    const start = lines[i]?.start_ms
    if (start != null && start < eff - 150) {
      seekToLine(i)
      return
    }
  }
  const firstIdx = findFirstTimedIndex()
  if (firstIdx !== -1) seekToLine(firstIdx)
}

const goToNextLine = () => {
  const lines = activeLines.value
  if (!lines.length || !hasTimedLines.value) return

  const cur = highlightedLineIndex.value
  if (cur >= 0) {
    for (let i = cur + 1; i < lines.length; i++) {
      if (lines[i]?.start_ms != null) {
        seekToLine(i)
        return
      }
    }
    return
  }

  const eff = displayTimeMs.value - lyricOffsetMs.value
  const nextIdx = lines.findIndex(line => line.start_ms != null && line.start_ms > eff + 150)
  if (nextIdx !== -1) {
    seekToLine(nextIdx)
  }
}

const toggleRepeatCurrentLine = () => {
  if (!hasTimedLines.value) return
  isRepeatCurrentLine.value = !isRepeatCurrentLine.value
  if (isRepeatCurrentLine.value) {
    const fallbackIdx = findFirstTimedIndex()
    repeatLineIndex.value =
      highlightedLineIndex.value >= 0 ? highlightedLineIndex.value : fallbackIdx
  } else {
    repeatLineIndex.value = -1
  }
}

const cyclePlaybackRate = () => {
  const idx = SPEED_OPTIONS.indexOf(playbackRate.value as (typeof SPEED_OPTIONS)[number])
  const nextRate = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length] ?? 1.0
  playbackRate.value = nextRate
  youtubePlayerRef.value?.setPlaybackRate(nextRate)
}

const toggleMute = () => {
  const player = youtubePlayerRef.value
  if (isMuted.value) {
    isMuted.value = false
    if (volume.value === 0) {
      volume.value = 80
      player?.setVolume(80)
    }
    player?.unMute()
  } else {
    isMuted.value = true
    player?.mute()
  }
}

const onVolumeInput = (event: Event) => {
  const val = Number((event.target as HTMLInputElement).value)
  volume.value = val
  const player = youtubePlayerRef.value
  if (val === 0) {
    isMuted.value = true
    player?.mute()
  } else {
    if (isMuted.value) {
      isMuted.value = false
      player?.unMute()
    }
    player?.setVolume(val)
  }
}

// Scrubber Pointer & Keyboard Dragging
const computeScrubMsFromClientX = (clientX: number): number => {
  const track = scrubberTrackRef.value
  if (!track || effectiveDurationMs.value <= 0) return 0
  const rect = track.getBoundingClientRect()
  if (!rect.width) return 0
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  return Math.round(effectiveDurationMs.value * ratio)
}

const onScrubberPointerDown = (event: PointerEvent) => {
  if (effectiveDurationMs.value <= 0) return
  isDraggingScrubber.value = true
  scrubberTrackRef.value?.setPointerCapture?.(event.pointerId)
  scrubPreviewMs.value = computeScrubMsFromClientX(event.clientX)
}

const onScrubberPointerMove = (event: PointerEvent) => {
  if (!isDraggingScrubber.value) return
  scrubPreviewMs.value = computeScrubMsFromClientX(event.clientX)
}

const onScrubberPointerUp = () => {
  if (!isDraggingScrubber.value) return
  isDraggingScrubber.value = false
  const targetMs = scrubPreviewMs.value
  clearManualBrowsePause()
  currentTimeMs.value = targetMs
  lastSeekTimestamp = performance.now()
  youtubePlayerRef.value?.seekTo(targetMs / 1000)
}

const onScrubberKeydown = (event: KeyboardEvent) => {
  if (effectiveDurationMs.value <= 0) return
  let nextMs: number | null = null
  if (event.key === 'ArrowRight')
    nextMs = Math.min(effectiveDurationMs.value, currentTimeMs.value + 5000)
  else if (event.key === 'ArrowLeft') nextMs = Math.max(0, currentTimeMs.value - 5000)
  else if (event.key === 'Home') nextMs = 0
  else if (event.key === 'End') nextMs = effectiveDurationMs.value

  if (nextMs !== null) {
    event.preventDefault()
    clearManualBrowsePause()
    currentTimeMs.value = nextMs
    lastSeekTimestamp = performance.now()
    youtubePlayerRef.value?.seekTo(nextMs / 1000)
  }
}

// Sync Panel Popover Dismissal
const toggleSyncPanel = () => {
  isSyncPanelOpen.value = !isSyncPanelOpen.value
}

const onSyncOutsidePointerDown = (event: PointerEvent) => {
  const target = event.target as Node | null
  if (!target) return
  if (syncTriggerRef.value?.contains(target) || syncPanelRef.value?.contains(target)) return
  isSyncPanelOpen.value = false
}

const onSyncEscapeKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isSyncPanelOpen.value) {
    isSyncPanelOpen.value = false
    syncTriggerRef.value?.focus()
  }
}

watch(isSyncPanelOpen, open => {
  if (!import.meta.client) return
  if (open) {
    window.addEventListener('pointerdown', onSyncOutsidePointerDown, true)
    window.addEventListener('keydown', onSyncEscapeKey)
  } else {
    window.removeEventListener('pointerdown', onSyncOutsidePointerDown, true)
    window.removeEventListener('keydown', onSyncEscapeKey)
  }
})

const versionTriggerLabel = computed(() => {
  if (!showTranslation.value && hasAnyTranslation.value) return '無翻譯'
  return selectedVersion.value ? getVersionOptionLabel(selectedVersion.value) : ''
})

// Version Switching & Translation Mode
const selectVersion = (versionId: number) => {
  selectedVersionId.value = versionId
  if (isRepeatCurrentLine.value) {
    isRepeatCurrentLine.value = false
    repeatLineIndex.value = -1
  }
}

const isVersionMenuOpen = ref(false)
const versionTriggerRef = ref<HTMLButtonElement | null>(null)
const versionMenuRef = ref<HTMLElement | null>(null)
const versionMenuStyle = ref<{ top: string; left: string; minWidth: string }>({
  top: '0px',
  left: '0px',
  minWidth: '176px',
})

const updateVersionMenuPosition = () => {
  const trigger = versionTriggerRef.value
  if (!trigger || !import.meta.client) return
  const rect = trigger.getBoundingClientRect()
  const menuEl = versionMenuRef.value
  const optionCount = availableVersions.value.length + (hasAnyTranslation.value ? 1 : 0)
  const menuWidth = Math.max(menuEl?.offsetWidth ?? 188, rect.width, 176)
  const menuHeight = menuEl?.offsetHeight ?? optionCount * 38 + 14
  const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8))
  const openAbove = rect.bottom + menuHeight + 12 > window.innerHeight && rect.top > menuHeight + 12
  const top = openAbove ? rect.top - menuHeight - 4 : rect.bottom + 4
  versionMenuStyle.value = {
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
    minWidth: `${Math.round(Math.max(rect.width, 176))}px`,
  }
}

const closeVersionMenu = (restoreFocus = false) => {
  if (!isVersionMenuOpen.value) return
  isVersionMenuOpen.value = false
  if (restoreFocus) {
    versionTriggerRef.value?.focus()
  }
}

const toggleVersionMenu = async () => {
  if (isVersionMenuOpen.value) {
    closeVersionMenu(false)
    return
  }
  isVersionMenuOpen.value = true
  updateVersionMenuPosition()
  await nextTick()
  updateVersionMenuPosition()
}

const openVersionMenuByKey = async () => {
  if (!isVersionMenuOpen.value) {
    isVersionMenuOpen.value = true
    updateVersionMenuPosition()
    await nextTick()
    updateVersionMenuPosition()
  }
  const items = versionMenuRef.value?.querySelectorAll<HTMLButtonElement>('[role="option"]')
  if (!items?.length) return
  const activeIdx =
    !showTranslation.value && hasAnyTranslation.value
      ? items.length - 1
      : Math.max(
          0,
          availableVersions.value.findIndex(v => v.id === selectedVersion.value?.id)
        )
  items[activeIdx]?.focus()
}

const chooseVersion = (versionId: number, restoreFocus = false) => {
  showTranslation.value = true
  selectVersion(versionId)
  closeVersionMenu(restoreFocus)
}

const chooseNoTranslation = (restoreFocus = false) => {
  showTranslation.value = false
  closeVersionMenu(restoreFocus)
}

const onVersionMenuKeydown = (event: KeyboardEvent) => {
  const items = Array.from(
    versionMenuRef.value?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []
  )
  if (!items.length) return
  const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement)

  if (event.key === 'Escape') {
    event.preventDefault()
    closeVersionMenu(true)
    return
  }
  if (event.key === 'Tab') {
    closeVersionMenu(false)
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    const next = currentIdx < items.length - 1 ? currentIdx + 1 : 0
    items[next]?.focus()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    const prev = currentIdx > 0 ? currentIdx - 1 : items.length - 1
    items[prev]?.focus()
  } else if (event.key === 'Home') {
    event.preventDefault()
    items[0]?.focus()
  } else if (event.key === 'End') {
    event.preventDefault()
    items[items.length - 1]?.focus()
  } else if ((event.key === 'Enter' || event.key === ' ') && currentIdx >= 0) {
    event.preventDefault()
    const chosen = availableVersions.value[currentIdx]
    if (chosen) {
      chooseVersion(chosen.id, true)
    } else {
      chooseNoTranslation(true)
    }
  }
}

const onVersionOutsidePointerDown = (event: PointerEvent) => {
  const target = event.target as Node | null
  if (!target) return
  if (versionTriggerRef.value?.contains(target) || versionMenuRef.value?.contains(target)) return
  closeVersionMenu(false)
}

const onVersionScrollOrResize = (event: Event) => {
  if (event.type === 'scroll' && versionMenuRef.value?.contains(event.target as Node)) return
  closeVersionMenu(false)
}

watch(isVersionMenuOpen, open => {
  if (!import.meta.client) return
  if (open) {
    window.addEventListener('pointerdown', onVersionOutsidePointerDown, true)
    window.addEventListener('scroll', onVersionScrollOrResize, true)
    window.addEventListener('resize', onVersionScrollOrResize)
  } else {
    window.removeEventListener('pointerdown', onVersionOutsidePointerDown, true)
    window.removeEventListener('scroll', onVersionScrollOrResize, true)
    window.removeEventListener('resize', onVersionScrollOrResize)
  }
})

// Lyric Offset Persistence (persists silently only when admin is signed in; otherwise session-local)
const persistLyricOffset = async (nextOffset: number) => {
  if (!currentSongData.value || isSavingOffset.value) return
  currentSongData.value.lyric_offset_ms = nextOffset
  if (!adminPassword.value) return

  isSavingOffset.value = true

  try {
    const updated = await updateSong(songId.value, { lyric_offset_ms: nextOffset })
    if (currentSongData.value) {
      currentSongData.value.lyric_offset_ms = updated.lyric_offset_ms
    }
  } catch (error: unknown) {
    const err = error as { statusCode?: number; status?: number; response?: { status?: number } }
    const status = err?.statusCode ?? err?.status ?? err?.response?.status
    if (status !== 401 && status !== 403) {
      console.error('更新歌詞偏移失敗:', error)
    }
  } finally {
    isSavingOffset.value = false
  }
}

const adjustLyricOffset = (deltaMs: number) => {
  const nextOffset = (currentSongData.value?.lyric_offset_ms || 0) + deltaMs
  void persistLyricOffset(nextOffset)
}

const resetLyricOffset = () => {
  if ((currentSongData.value?.lyric_offset_ms || 0) === 0) return
  void persistLyricOffset(0)
}

// YouTube Player Events
const onPlayerReady = () => {
  isPlayerReady.value = true
  const player = youtubePlayerRef.value
  if (!player) return
  const dur = player.getDuration()
  if (dur > 0) durationMs.value = dur * 1000
  const initialVol = player.getVolume()
  if (Number.isFinite(initialVol) && initialVol > 0) {
    volume.value = initialVol
  } else {
    player.setVolume(volume.value)
  }
  isMuted.value = player.getMuted()
}

const onPlayerStateChange = (state: number) => {
  if (state === 1) {
    isPlaying.value = true
    const dur = youtubePlayerRef.value?.getDuration() ?? 0
    if (dur > 0) durationMs.value = dur * 1000
    startTimeTracking()
  } else if (state === 2 || state === 0) {
    isPlaying.value = false
    const sec = youtubePlayerRef.value?.getCurrentTime() ?? 0
    if (Number.isFinite(sec)) currentTimeMs.value = Math.max(0, sec * 1000)
    stopTimeTracking()
  }
}

const onPlayerError = () => {
  isPlaying.value = false
  stopTimeTracking()
  showToast('YouTube 影片載入受限或發生錯誤')
}

// Reset playback timers when switching between songs
watch(songId, () => {
  if (!import.meta.client) return
  stopTimeTracking()
  clearManualBrowsePause()
  closeVersionMenu(false)
  isSyncPanelOpen.value = false
  mobileTab.value = 'lyrics'
  isPlaying.value = false
  isPlayerReady.value = false
  isRepeatCurrentLine.value = false
  repeatLineIndex.value = -1
  currentTimeMs.value = 0
  durationMs.value = 0
})

onBeforeUnmount(() => {
  stopTimeTracking()
  clearManualBrowsePause()
  deckObserver?.disconnect()
  deckObserver = null
  if (import.meta.client) {
    mobileMql?.removeEventListener('change', onMobileQueryChange)
    window.removeEventListener('wheel', onWindowMobileBrowse)
    window.removeEventListener('touchmove', onWindowMobileBrowse)
    window.removeEventListener('scroll', onWindowScroll)
    window.removeEventListener('pointerdown', onVersionOutsidePointerDown, true)
    window.removeEventListener('scroll', onVersionScrollOrResize, true)
    window.removeEventListener('resize', onVersionScrollOrResize)
    window.removeEventListener('pointerdown', onSyncOutsidePointerDown, true)
    window.removeEventListener('keydown', onSyncEscapeKey)
  }
  if (toastTimer) {
    clearTimeout(toastTimer)
    toastTimer = null
  }
})
</script>

<style scoped>
.player-shell {
  position: relative;
  width: 100%;
  height: calc(100dvh - 56px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--ink-primary);
}

.player-shell :is(button, a, [role='button'], [role='tab']) {
  -webkit-tap-highlight-color: transparent;
}

.page-wrap {
  position: relative;
  z-index: 2;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 20px 28px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.error-card {
  background: var(--bg-elevated);
  border: 1px solid var(--rule);
  border-radius: var(--radius-card);
}

/* Desktop 1:1 Split Grid (Media pinned top-left, Liner Notes scroll below, Lyrics right) */
.player-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
  column-gap: clamp(28px, 3vw, 36px);
  row-gap: 16px;
  align-items: stretch;
  overflow: hidden;
}

.media-primary {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.liner-notes {
  grid-column: 1;
  grid-row: 2;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-top: 16px;
  padding-right: 4px;
  padding-bottom: 16px;
  border-top: 1px solid var(--rule);
}

/* Video Stage (Always full-width 16:9 like v1) */
.video-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  flex-shrink: 0;
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--band-b);
  box-shadow: var(--cover-shadow);
}

.video-stage::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--cover-edge);
  pointer-events: none;
  z-index: 5;
}

/* Compact 2-Row Player Deck (v2) */
.player-deck {
  background: transparent;
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-card);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.scrubber-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.scrubber-track {
  position: relative;
  height: 24px;
  margin-block: -4px;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
}

.scrubber-track:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--radius-control);
}

.scrubber-rail {
  position: relative;
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: var(--band-c);
  overflow: visible;
  transform-origin: center;
}

.scrubber-track.is-dragging .scrubber-rail {
  transform: scaleY(1.25);
}

.scrubber-fill {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
  transform-origin: left;
  transform: scaleX(0);
}

.scrubber-thumb {
  position: absolute;
  top: 50%;
  z-index: 2;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  background: var(--accent);
  border: 2px solid var(--bg-clean);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
  transform: translate(-50%, -50%) scale(0.9);
  pointer-events: none;
}

.scrubber-track.is-dragging .scrubber-thumb {
  transform: translate(-50%, -50%) scale(1.15);
}

.timecode-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  line-height: 1.3;
  color: var(--ink-muted);
}

/* Unified Transport Row */
.transport-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}

.transport-side {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.transport-side-left {
  justify-content: flex-start;
}

.transport-side-right {
  justify-content: flex-end;
}

.transport-center {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.transport-icon-btn {
  position: relative;
  min-inline-size: 36px;
  min-block-size: 36px;
  border-radius: var(--radius-control);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
  flex-shrink: 0;
}

.transport-icon-btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.transport-icon-btn[aria-pressed='true'] {
  color: var(--accent);
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent) 32%, transparent);
}

.transport-repeat-btn {
  min-inline-size: 32px;
  min-block-size: 32px;
}

.transport-play-btn {
  inline-size: 38px;
  block-size: 38px;
  border-radius: var(--radius-control);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
  flex-shrink: 0;
}

.transport-play-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.deck-pill-btn {
  min-block-size: 32px;
  min-inline-size: 42px;
  padding: 0 8px;
  font-size: 13px;
  line-height: 1.2;
  border-radius: var(--radius-control);
  border: 1px solid var(--rule-strong);
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  flex-shrink: 0;
}

.deck-pill-btn.is-active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.vol-control-group {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.vol-mute-btn {
  min-inline-size: 30px;
  min-block-size: 30px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.vol-slider {
  -webkit-appearance: none;
  appearance: none;
  width: clamp(48px, 5vw, 64px);
  min-width: 0;
  height: 18px;
  padding: 0;
  margin: 0;
  background: transparent;
  cursor: pointer;
}

.vol-slider::-webkit-slider-runnable-track {
  height: 3.5px;
  border-radius: 999px;
  border: 0;
  background: linear-gradient(
    to right,
    var(--accent) 0%,
    var(--accent) var(--vol-pct, 80%),
    var(--band-c) var(--vol-pct, 80%),
    var(--band-c) 100%
  );
}

.vol-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 11px;
  height: 11px;
  margin-top: -3.75px;
  border-radius: 999px;
  background: var(--accent);
  border: 2px solid var(--bg-clean);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
  transition: transform 0.15s ease;
}

.vol-slider::-moz-range-track {
  height: 3.5px;
  border-radius: 999px;
  border: 0;
  background: var(--band-c);
}

.vol-slider::-moz-range-progress {
  height: 3.5px;
  border-radius: 999px;
  background: var(--accent);
}

.vol-slider::-moz-range-thumb {
  width: 11px;
  height: 11px;
  border-radius: 999px;
  background: var(--accent);
  border: 2px solid var(--bg-clean);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
  box-sizing: border-box;
  transition: transform 0.15s ease;
}

.vol-slider:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--radius-control);
}

/* On-demand Sync Offset Popover */
.sync-popover-anchor {
  position: relative;
  flex-shrink: 0;
}

.sync-panel {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  z-index: 45;
  width: 220px;
  padding: 10px 12px;
  background: var(--bg-elevated);
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-card);
  box-shadow: var(--elevated-shadow);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sync-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
}

.sync-panel-title {
  color: var(--ink-secondary);
  font-weight: 500;
}

.sync-panel-val {
  color: var(--accent);
  font-weight: 600;
}

.sync-panel-actions {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 6px;
}

.sync-action-btn {
  min-block-size: 36px;
  padding: 0 6px;
  font-size: 13px;
  border-radius: var(--radius-control);
  border: 1px solid var(--rule-strong);
  background: var(--band-a);
  color: var(--ink-primary);
  cursor: pointer;
}

.sync-action-btn.is-reset {
  color: var(--ink-secondary);
}

.sync-action-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Centered Editorial Song Identity (symmetric stage above left-aligned archive notes) */
.song-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
  padding-top: 2px;
}

.song-title {
  font-size: clamp(1.375rem, 1.8vw, 1.75rem);
  font-weight: 700;
  line-height: 1.35;
  color: var(--ink-primary);
  text-wrap: balance;
  margin: 0;
}

.song-title rt {
  font-size: 0.5em;
}

.song-subline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px 6px;
  font-size: 13px;
  line-height: 1.45;
}

.song-translated-line {
  margin: 0;
  font-size: 13px;
  line-height: 1.4;
  color: var(--ink-secondary);
}

.song-meta-dot {
  color: var(--ink-muted);
  opacity: 0.7;
  user-select: none;
}

.song-artist {
  font-size: 13px;
  font-weight: 500;
  color: var(--accent);
  text-underline-offset: 4px;
}

.song-album {
  display: inline-flex;
  align-items: baseline;
  color: var(--ink-secondary);
  font-size: 13px;
}

.song-album-bracket {
  font-feature-settings: 'palt' 1;
}

.song-album-name {
  padding-inline: 2px;
}

/* Mobile Segmented Switcher (v3 style, hidden on desktop) */
.mobile-tabs {
  display: none;
}

/* Liner Notes */
.credits-inline {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 16px;
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.5;
}

.credit-pair {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
}

.credit-pair dt {
  color: var(--ink-muted);
  font-weight: 400;
}

.credit-pair dd {
  margin: 0;
  color: var(--ink-primary);
  font-weight: 500;
}

.notes-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.notes-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.notes-heading {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--ink-muted);
}

.provenance-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: transparent;
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-card);
}

.provenance-row {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.provenance-row + .provenance-row {
  border-top: 1px solid var(--rule);
}

.provenance-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.provenance-meta {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 6px;
  font-size: 13px;
  line-height: 1.45;
}

.provenance-lang {
  color: var(--ink-primary);
  font-weight: 400;
}

.provenance-sep {
  color: var(--ink-muted);
  opacity: 0.65;
  user-select: none;
}

.provenance-item {
  color: var(--ink-secondary);
}

.source-link {
  color: var(--accent);
  text-decoration: none;
  font-weight: 500;
}

.provenance-note-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 0;
  border: 0;
  background: transparent;
  color: var(--ink-muted);
  font-size: 12px;
  line-height: 1.3;
  cursor: pointer;
}

.provenance-note-chevron {
  transition: transform 0.16s ease;
}

.provenance-note-chevron.is-open {
  transform: rotate(180deg);
}

.provenance-note {
  margin: 0;
  padding-top: 6px;
  border-top: 1px dashed var(--rule);
  font-size: 12px;
  line-height: 1.5;
  color: var(--ink-muted);
  white-space: pre-line;
}

/* Related Versions Pill (v3 style: wraps inline, never forces full row) */
.ver-pill {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-height: 36px;
  max-width: 100%;
  padding: 6px 10px;
  font-size: 12px;
  border-radius: var(--radius-control);
  border: 1px solid var(--rule-strong);
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
}

.ver-pill-arrow {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--ink-muted);
}

/* Live Archive Mini Concert Stub (v1 compact list style) */
.concert-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.mini-stub {
  position: relative;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  background: transparent;
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-card);
  cursor: pointer;
  text-align: left;
  width: 100%;
  min-width: 0;
}

.mini-stub::before {
  content: '';
  position: absolute;
  left: -1px;
  top: -1px;
  bottom: -1px;
  width: 2px;
  border-radius: var(--radius-card) 0 0 var(--radius-card);
  background: var(--accent);
  opacity: 0;
  pointer-events: none;
}

.mini-stub-right {
  padding-left: 12px;
  border-left: 1px dashed var(--rule-strong);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-end;
  flex-shrink: 0;
}

.mini-stub-cta {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: var(--ink-muted);
}

.mini-stub-arrow {
  display: inline-block;
}

/* ───────────── Right Column: Lyrics Reading Room (v2 toolbar + v1 lyrics list) ───────────── */
.lyrics-room {
  grid-column: 2;
  grid-row: 1 / span 2;
  position: relative;
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* v2 Lyrics Toolbar (Tactile Multi-Select Chips + Separate Version Picker) */
.lyrics-bar {
  flex-shrink: 0;
  background: transparent;
  border-bottom: 1px solid var(--rule);
  padding: 0 0 10px;
  min-block-size: 42px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
}

.lyrics-toggle-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.lyric-toggle-chip {
  min-block-size: 32px;
  min-inline-size: 44px;
  padding: 0 11px;
  border-radius: var(--radius-control);
  border: 1px solid var(--rule-strong);
  background: transparent;
  font-size: 13px;
  line-height: 1.25;
  font-weight: 500;
  color: var(--ink-secondary);
  white-space: nowrap;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.lyric-toggle-chip[aria-pressed='true'] {
  background-color: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 600;
}

.lyric-toolbar-sep {
  display: none;
}

.lyrics-version-picker {
  margin-left: auto;
  min-width: 0;
}

.lyric-ver-btn {
  min-block-size: 32px;
  padding: 0 10px;
  border-radius: var(--radius-control);
  border: 1px solid var(--rule-strong);
  background: transparent;
  font-size: 13px;
  line-height: 1.25;
  font-weight: 500;
  color: var(--ink-primary);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 210px;
  white-space: nowrap;
}

.lyric-ver-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lyric-ver-chevron {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: var(--ink-muted);
}

.lyric-ver-btn.is-open .lyric-ver-chevron {
  transform: rotate(180deg);
  color: var(--ink-primary);
}

.lyric-ver-menu {
  position: fixed;
  z-index: 60;
  max-width: min(300px, calc(100vw - 16px));
  padding: 4px;
  background: var(--bg-elevated);
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-card);
  box-shadow: var(--elevated-shadow);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.lyric-ver-option {
  width: 100%;
  min-block-size: 36px;
  padding: 7px 10px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--ink-primary);
  font-size: 13px;
  line-height: 1.35;
  font-weight: 400;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.lyric-ver-btn.is-muted {
  color: var(--ink-secondary);
}

.lyric-ver-sep {
  height: 1px;
  margin: 3px 6px;
  background: var(--rule);
}

.lyric-ver-option.is-selected {
  color: var(--accent);
  background: var(--accent-soft);
  font-weight: 600;
}

.lyrics-scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding-bottom: 48px;
}

.lyrics-scroll::-webkit-scrollbar,
.liner-notes::-webkit-scrollbar {
  width: 6px;
}

.lyrics-scroll::-webkit-scrollbar-track,
.liner-notes::-webkit-scrollbar-track {
  background: transparent;
}

.lyrics-scroll::-webkit-scrollbar-thumb,
.liner-notes::-webkit-scrollbar-thumb {
  background: var(--rule-strong);
  border-radius: 999px;
}

@supports not selector(::-webkit-scrollbar) {
  .lyrics-scroll,
  .liner-notes {
    scrollbar-width: thin;
    scrollbar-color: var(--rule-strong) transparent;
  }
}

.return-to-active-wrap {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 16px;
  display: flex;
  justify-content: center;
  pointer-events: none;
  z-index: 25;
}

.return-to-active-wrap > button {
  pointer-events: auto;
}

.lyric-line {
  position: relative;
  padding: 16px 16px;
  border-left: 2px solid transparent;
  border-bottom: 1px solid var(--rule);
  cursor: pointer;
  transition:
    background-color 0.16s var(--ease-out),
    border-color 0.2s var(--ease-out),
    opacity 0.24s var(--ease-out);
}

.lyric-line.is-untimed {
  cursor: default;
}

.lyric-line:focus-visible {
  outline-offset: -2px;
}

.lyric-line.is-active {
  border-left-color: var(--accent);
  background-color: var(--accent-soft);
  opacity: 1 !important;
}

/* Focus mode dims inactive lines while keeping next-line readability */
.lyrics-list.mode-focus.has-active .lyric-line:not(.is-active) {
  opacity: 0.5;
}

.lyrics-list.mode-focus.has-active .lyric-line:not(.is-active):focus-visible {
  opacity: 0.86;
}

.lyric-ja,
.lyric-trans {
  max-width: 36em;
}

.lyric-ja {
  line-height: 1.56;
  color: var(--ink-primary);
  font-weight: 500;
  letter-spacing: 0.015em;
}

.lyric-line.is-active .lyric-ja {
  font-weight: 600;
  color: var(--ink-primary);
}

.lyric-line.is-active .lyric-ja rt {
  opacity: 0.85;
}

.lyric-trans {
  margin-top: 6px;
  color: var(--ink-secondary);
  line-height: 1.6;
  white-space: pre-line;
}

.lyric-line.is-active .lyric-trans {
  color: var(--ink-primary);
  font-weight: 400;
}

/* Size variations (v1) */
.lyrics-list.size-md .lyric-ja {
  font-size: 1.125rem;
}

.lyrics-list.size-md .lyric-trans {
  font-size: 1rem;
}

.lyrics-list.size-lg .lyric-ja {
  font-size: 1.3125rem;
}

.lyrics-list.size-lg .lyric-trans {
  font-size: 1.125rem;
}

.hide-ruby rt {
  display: none;
}

.hide-translation .lyric-trans {
  display: none;
}

/* ───────────── Mobile Mini Player (v4 style) ───────────── */
.mini-player {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 45;
  padding: 6px 12px calc(6px + env(safe-area-inset-bottom, 0px));
  background: color-mix(in srgb, var(--bg-elevated) 92%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid var(--rule-strong);
  box-shadow: 0 -6px 18px -10px rgba(0, 0, 0, 0.45);
}

.mini-progress {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--band-c);
  overflow: hidden;
}

.mini-progress-fill {
  width: 100%;
  height: 100%;
  background: var(--accent);
  transform-origin: left;
  transform: scaleX(0);
  transition: transform 0.08s linear;
}

.mini-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mini-title-btn {
  flex: 1;
  min-width: 0;
  border: 0;
  padding: 6px 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
}

.mini-title {
  display: block;
  min-width: 0;
  font-family: var(--font-serif-ja, var(--font-serif));
  font-size: 15px;
  line-height: 1.3;
  font-weight: 600;
  color: var(--ink-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mini-controls {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.mini-time {
  flex-shrink: 0;
  font-size: 13px;
  line-height: 1.3;
  color: var(--ink-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mini-icon-btn {
  position: relative;
  width: 38px;
  height: 40px;
  border-radius: var(--radius-control);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
  transition:
    background-color 0.16s var(--ease-out),
    color 0.16s var(--ease-out),
    transform 0.14s var(--ease-out);
}

.mini-icon-btn:active:not(:disabled) {
  transform: scale(0.93);
}

.mini-icon-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.mini-icon-btn.is-on {
  color: var(--accent);
  background: var(--accent-soft);
}

.mini-icon-btn.has-dot::after {
  content: '';
  position: absolute;
  bottom: 4px;
  left: 50%;
  width: 3.5px;
  height: 3.5px;
  border-radius: 9999px;
  background: var(--accent);
  transform: translateX(-50%);
}

.mini-play-btn {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-control);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
  transition:
    background-color 0.16s var(--ease-out),
    color 0.16s var(--ease-out),
    transform 0.14s var(--ease-out);
}

.mini-play-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.mini-play-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.mini-slide-enter-active,
.mini-slide-leave-active {
  transition:
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
}

.mini-slide-leave-active {
  transition-duration: 0.16s;
}

.mini-slide-enter-from,
.mini-slide-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

/* Toast Notification */
.toast-box {
  position: fixed;
  bottom: 16px;
  right: 16px;
  z-index: 55;
  max-width: min(24rem, calc(100vw - 32px));
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-card);
  background: var(--bg-elevated);
  color: var(--ink-primary);
  padding: 12px 16px;
  font-size: 13px;
  box-shadow: var(--elevated-shadow);
}

.toast-close-btn {
  background: transparent;
  border: 0;
  color: var(--ink-muted);
  cursor: pointer;
  padding: 2px 4px;
}

/* Pointer Hover Micro-Interactions (desktop fine pointer only, prevents sticky touch hover) */
@media (hover: hover) and (pointer: fine) {
  .scrubber-track:hover .scrubber-rail {
    transform: scaleY(1.25);
  }

  .scrubber-track:hover .scrubber-thumb {
    transform: translate(-50%, -50%) scale(1.15);
  }

  .vol-slider:hover::-webkit-slider-thumb,
  .vol-slider:hover::-moz-range-thumb {
    transform: scale(1.15);
  }

  .lyric-line:not(.is-untimed):hover {
    background-color: var(--hover-surface);
  }

  .lyrics-list.mode-focus.has-active .lyric-line:not(.is-active):hover {
    opacity: 0.88;
  }

  .transport-icon-btn:hover:not(:disabled):not([aria-pressed='true']) {
    background: var(--hover-surface);
    color: var(--ink-primary);
  }

  .transport-play-btn:hover:not(:disabled) {
    background: var(--hover-surface);
    color: var(--ink-primary);
  }

  .deck-pill-btn:hover:not(.is-active),
  .lyric-toggle-chip:hover:not([aria-pressed='true']),
  .lyric-ver-btn:hover {
    border-color: var(--ink-primary);
    color: var(--ink-primary);
  }

  .song-artist:hover {
    text-decoration: underline;
  }

  .source-link:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .provenance-note-btn:hover {
    color: var(--ink-primary);
  }

  .ver-pill:hover {
    border-color: var(--ink-primary);
    color: var(--ink-primary);
  }

  .ver-pill:hover .ver-pill-arrow {
    transform: translate(1px, -1px);
    color: var(--accent);
  }

  .mini-stub:hover::before {
    opacity: 1;
  }

  .mini-stub:hover .mini-stub-cta {
    color: var(--accent);
  }

  .mini-stub:hover .mini-stub-arrow {
    transform: translate(1.5px, -1.5px);
  }

  .lyric-ver-option:not(.is-selected):hover {
    background: var(--hover-surface);
  }
}

/* Motion Layer */
@media (prefers-reduced-motion: no-preference) {
  .scrubber-rail {
    transition: transform 0.16s var(--ease-out);
  }

  .scrubber-fill {
    transition: transform 0.08s linear;
  }

  .scrubber-track.is-dragging .scrubber-fill {
    transition: none;
  }

  .scrubber-thumb {
    transition: transform 0.15s ease;
  }

  .transport-icon-btn,
  .deck-pill-btn,
  .lyric-toggle-chip,
  .lyric-ver-btn {
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease,
      color 0.15s ease,
      transform 0.12s ease;
  }

  .transport-play-btn {
    transition:
      background-color 0.15s ease,
      color 0.15s ease,
      transform 0.12s ease,
      opacity 0.15s ease;
  }

  .transport-icon-btn:active:not(:disabled),
  .deck-pill-btn:active,
  .lyric-toggle-chip:active {
    transform: scale(0.96);
  }

  .transport-play-btn:active:not(:disabled) {
    transform: scale(0.95);
  }

  .ver-pill {
    transition:
      border-color 0.15s ease,
      color 0.15s ease,
      background-color 0.15s ease;
  }

  .ver-pill-arrow {
    transition:
      transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      color 0.18s ease;
  }

  .mini-stub::before {
    transition: opacity 0.18s ease;
  }

  .mini-stub-cta {
    transition: color 0.16s ease;
  }

  .mini-stub-arrow {
    transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .lyric-ver-chevron {
    transition:
      transform 0.18s ease,
      color 0.15s ease;
  }

  [data-enter] {
    animation: riseIn 0.48s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }
}

@keyframes riseIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* Coarse Pointer Touch Sizing (WCAG 2.5.5) */
@media (pointer: coarse) {
  .lyric-toggle-chip,
  .lyric-ver-btn,
  .deck-pill-btn {
    min-block-size: 38px;
  }

  .transport-icon-btn {
    min-inline-size: 40px;
    min-block-size: 40px;
  }

  .transport-repeat-btn {
    min-inline-size: 38px;
    min-block-size: 38px;
  }

  .transport-play-btn {
    inline-size: 44px;
    block-size: 44px;
  }

  .sync-action-btn,
  .lyric-ver-option {
    min-block-size: 42px;
  }
}

/* Short Desktop Windows (e.g. split screen laptops < 680px tall): allow natural page scroll */
@media (min-width: 1024px) and (max-height: 680px) {
  .player-shell {
    height: auto;
    min-height: calc(100dvh - 56px);
    overflow: visible;
  }

  .page-wrap,
  .player-grid {
    overflow: visible;
    height: auto;
  }

  .liner-notes,
  .lyrics-room {
    overflow: visible;
  }

  .return-to-active-wrap {
    position: sticky;
    left: auto;
    right: auto;
    bottom: 16px;
    margin-top: -48px;
  }
}

/* Tablet & Mobile (< 1024px, aligns with Tailwind lg): Tabbed Info/Lyrics Below Title + v4 Mini Player */
@media (max-width: 1023px) {
  .player-shell {
    height: auto;
    min-height: calc(100dvh - 56px);
    overflow: visible;
  }

  .page-wrap {
    display: block;
    overflow: visible;
    height: auto;
    padding: 14px 16px calc(96px + env(safe-area-inset-bottom, 0px));
  }

  .player-grid {
    display: flex;
    flex-direction: column;
    gap: 10px;
    overflow: visible;
    height: auto;
  }

  .media-primary {
    gap: 12px;
  }

  .vol-control-group {
    display: none;
  }

  .player-deck {
    padding: 10px 12px;
    gap: 8px;
  }

  .scrubber-track {
    height: 36px;
    margin-block: -8px;
  }

  .song-title {
    font-size: 1.4375rem;
  }

  /* Editorial Underline Mobile Tab Switcher */
  .mobile-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border-bottom: 1px solid var(--rule-strong);
  }

  .mobile-tab-btn {
    position: relative;
    min-height: 40px;
    border: 0;
    background: transparent;
    color: var(--ink-muted);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    transition: color 0.15s ease;
  }

  .mobile-tab-btn.is-active {
    color: var(--accent);
    font-weight: 600;
  }

  .mobile-tab-btn.is-active::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    background: var(--accent);
  }

  .mobile-tab-count {
    font-size: 11px;
    opacity: 0.72;
  }

  .mobile-panel-hidden {
    display: none !important;
  }

  /* v2 Mobile Sticky Lyrics Toolbar + v1 Lyrics List */
  .lyrics-room {
    height: auto;
    overflow: visible;
    flex: none;
  }

  .lyrics-bar {
    position: sticky;
    top: 56px;
    z-index: 20;
    padding: 8px 0;
    border-bottom: 1px solid var(--rule);
    background-color: var(--bg-bar);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  .lyric-ver-btn {
    max-width: 160px;
  }

  .lyrics-scroll {
    overflow: visible;
    height: auto;
    flex: none;
    padding-bottom: 12px;
  }

  .lyric-line {
    padding: 16px 4px 14px 8px;
  }

  .lyrics-list.size-md .lyric-ja {
    font-size: 1.0625rem;
  }

  .lyrics-list.size-md .lyric-trans {
    font-size: 0.9375rem;
  }

  .lyrics-list.size-lg .lyric-ja {
    font-size: 1.25rem;
  }

  .lyrics-list.size-lg .lyric-trans {
    font-size: 1.0625rem;
  }

  .lyric-ja {
    line-height: 1.5;
  }

  /* Liner Notes displayed directly below title tabs when '曲目檔案' tab is selected */
  .liner-notes {
    overflow: visible;
    padding-top: 4px;
    padding-right: 0;
    padding-bottom: 12px;
    border-top: 0;
    gap: 18px;
  }

  .return-to-active-wrap {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 16px;
    margin-top: 0;
  }

  .return-to-active-wrap.has-mini-bar {
    bottom: calc(76px + env(safe-area-inset-bottom, 0px));
  }

  .toast-box {
    right: 12px;
    left: 12px;
    max-width: none;
  }

  .toast-box.above-mini-bar {
    bottom: calc(76px + env(safe-area-inset-bottom, 0px));
  }
}

/* Ultra-narrow screens (<= 360px): ensure zero horizontal overflow */
@media (max-width: 360px) {
  .page-wrap {
    padding-inline: 12px;
  }

  .lyric-toggle-chip {
    padding-inline: 8px;
    min-inline-size: 38px;
  }

  .lyrics-version-picker {
    margin-left: 0;
    width: 100%;
  }

  .lyric-ver-btn {
    max-width: 100%;
    width: 100%;
    justify-content: space-between;
  }

  .transport-row {
    gap: 4px;
  }

  .transport-center {
    gap: 4px;
  }

  .transport-side {
    gap: 4px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
