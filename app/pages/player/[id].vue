<template>
  <div class="player-shell">
    <!-- Error / 404 State -->
    <main v-if="fetchError || !currentSongData" class="page-wrap justify-center items-center">
      <div class="error-card text-center space-y-4 p-8 max-w-md w-full">
        <p
          class="text-[11px] font-mono tracking-[0.18em] uppercase"
          style="color: var(--p-ink-muted)"
        >
          ARCHIVE NOT FOUND
        </p>
        <h1 class="font-editorial text-2xl font-bold" style="color: var(--p-ink-primary)">
          找不到這首曲目
        </h1>
        <p class="text-sm leading-relaxed" style="color: var(--p-ink-secondary)">
          該歌曲可能已被移除或網址有誤，請回到曲庫瀏覽其他雙語歌詞手帖。
        </p>
        <div class="flex items-center justify-center gap-3 pt-2">
          <NuxtLink to="/songs" class="ctrl-tap action-pill-primary px-4 text-xs font-medium">
            瀏覽曲庫
          </NuxtLink>
          <NuxtLink to="/" class="ctrl-tap action-pill px-4 text-xs font-medium">
            返回首頁
          </NuxtLink>
        </div>
      </div>
    </main>

    <!-- Main 1:1 Split Player -->
    <main v-else class="page-wrap">
      <div class="player-grid" data-enter>
        <!-- Left Sticky Media & Metadata Deck -->
        <aside class="media-deck">
          <!-- Video Viewport -->
          <div class="video-sticky-wrap">
            <div class="video-stage">
              <YouTubePlayer
                v-if="currentSongData.youtube_video_id"
                ref="youtubePlayerRef"
                :video-id="currentSongData.youtube_video_id"
                :aspect-ratio="currentSongData.cover_aspect"
                :autoplay="false"
                @ready="onPlayerReady"
                @state-change="onPlayerStateChange"
                @error="onPlayerError"
              />

              <!-- Fallback when no YouTube video ID -->
              <div
                v-else
                class="w-full h-full flex flex-col items-center justify-center px-6 text-center"
                style="background: var(--p-band-b)"
              >
                <p
                  class="font-editorial text-2xl sm:text-3xl font-bold opacity-35 mb-2"
                  style="color: var(--p-ink-primary)"
                >
                  {{ currentSongData.title }}
                </p>
                <p class="text-xs font-mono tracking-wider" style="color: var(--p-ink-muted)">
                  尚未設定 YouTube 影片
                </p>
              </div>
            </div>
          </div>

          <!-- Tactile 3-Row Player Deck -->
          <div class="player-deck" aria-label="播放控制台">
            <!-- Row 1: Draggable Custom Scrubber & Timecode -->
            <div>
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
                :aria-valuetext="`${formatMs(displayTimeMs)} / ${formatMs(effectiveDurationMs)}`"
                @pointerdown="onScrubberPointerDown"
                @pointermove="onScrubberPointerMove"
                @pointerup="onScrubberPointerUp"
                @pointercancel="onScrubberPointerUp"
                @keydown="onScrubberKeydown"
              >
                <div class="scrubber-rail">
                  <div class="scrubber-cues" aria-hidden="true">
                    <span
                      v-for="(cuePct, idx) in scrubberCuePositions"
                      :key="idx"
                      class="scrubber-cue"
                      :style="{ left: `${cuePct}%` }"
                    />
                  </div>
                  <div class="scrubber-fill" :style="{ width: `${scrubberPercent}%` }" />
                  <div class="scrubber-thumb" :style="{ left: `${scrubberPercent}%` }" />
                </div>
              </div>

              <div
                class="flex items-center justify-between text-[10.5px] font-mono mt-0.5"
                style="color: var(--p-ink-muted)"
              >
                <span>{{ formatMs(displayTimeMs) }}</span>
                <span class="truncate px-2" style="color: var(--p-ink-secondary)">
                  {{ deckStatusText }}
                </span>
                <span>{{ formatMs(effectiveDurationMs) }}</span>
              </div>
            </div>

            <!-- Row 2: Transport Controls (Repeat1 | Prev Play Next | Speed) -->
            <div class="transport-row">
              <div class="flex items-center justify-start">
                <button
                  type="button"
                  class="transport-icon-btn"
                  :class="{ 'is-on has-dot': isRepeatCurrentLine }"
                  :aria-pressed="isRepeatCurrentLine"
                  :disabled="!hasTimedLines"
                  title="單句循環重複"
                  aria-label="單句循環重複"
                  @click="toggleRepeatCurrentLine"
                >
                  <Repeat1 class="w-4 h-4" />
                </button>
              </div>

              <div class="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  class="transport-icon-btn"
                  :disabled="!hasTimedLines"
                  title="上一句歌詞"
                  aria-label="上一句歌詞"
                  @click="goToPreviousLine"
                >
                  <SkipBack class="w-5 h-5" />
                </button>

                <button
                  type="button"
                  class="transport-play-btn"
                  :disabled="!currentSongData.youtube_video_id"
                  :aria-label="isPlaying ? '暫停播放' : '開始播放'"
                  @click="togglePlayPause"
                >
                  <Pause v-if="isPlaying" class="w-5 h-5" />
                  <Play v-else class="w-5 h-5 ml-0.5" />
                </button>

                <button
                  type="button"
                  class="transport-icon-btn"
                  :disabled="!hasTimedLines"
                  title="下一句歌詞"
                  aria-label="下一句歌詞"
                  @click="goToNextLine"
                >
                  <SkipForward class="w-5 h-5" />
                </button>
              </div>

              <div class="flex items-center justify-end">
                <button
                  type="button"
                  class="ctrl-tap speed-btn px-2 py-0.5 text-[11px] font-mono border rounded-sm bg-transparent cursor-pointer"
                  :class="{ 'is-modified': playbackRate !== 1 }"
                  title="切換播放倍速"
                  @click="cyclePlaybackRate"
                >
                  {{ formattedPlaybackRate }}
                </button>
              </div>
            </div>

            <!-- Row 3: Volume & Lyric Sync Offset Utility Row -->
            <div class="deck-utility-row">
              <div class="vol-control-group flex items-center gap-2">
                <button
                  type="button"
                  class="p-0.5 bg-transparent border-0 cursor-pointer flex items-center"
                  style="color: var(--p-ink-secondary)"
                  aria-label="靜音切換"
                  title="靜音切換"
                  @click="toggleMute"
                >
                  <VolumeX v-if="effectiveVolume === 0" class="w-3.5 h-3.5" />
                  <Volume2 v-else class="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  :value="effectiveVolume"
                  class="vol-slider"
                  aria-label="音量大小"
                  :aria-valuetext="`${effectiveVolume}%`"
                  @input="onVolumeInput"
                />
                <span class="text-[10px] font-mono w-7" style="color: var(--p-ink-muted)">
                  {{ effectiveVolume }}%
                </span>
              </div>

              <div class="flex items-center gap-1.5 text-[10.5px] font-mono">
                <span class="text-[10px] tracking-wider" style="color: var(--p-ink-muted)">
                  SYNC
                </span>
                <div
                  class="inline-flex items-center border rounded-sm"
                  style="border-color: var(--p-rule); background: var(--p-band-b)"
                >
                  <button
                    type="button"
                    class="px-1.5 py-0.5 bg-transparent border-0 cursor-pointer hover:opacity-75 disabled:opacity-45"
                    style="color: var(--p-ink-secondary)"
                    :disabled="isSavingOffset"
                    title="歌詞提前 0.5 秒"
                    @click="adjustLyricOffset(-500)"
                  >
                    -0.5s
                  </button>
                  <button
                    type="button"
                    class="px-1.5 py-0.5 border-x bg-transparent border-y-0 cursor-pointer disabled:opacity-45"
                    style="border-color: var(--p-rule); color: var(--p-ink-primary)"
                    :disabled="isSavingOffset"
                    title="點擊時間軸歸零"
                    @click="resetLyricOffset"
                  >
                    {{ formattedOffset }}
                  </button>
                  <button
                    type="button"
                    class="px-1.5 py-0.5 bg-transparent border-0 cursor-pointer hover:opacity-75 disabled:opacity-45"
                    style="color: var(--p-ink-secondary)"
                    :disabled="isSavingOffset"
                    title="歌詞延後 0.5 秒"
                    @click="adjustLyricOffset(500)"
                  >
                    +0.5s
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Centered Editorial Song Info & Metadata -->
          <div class="space-y-3">
            <div class="text-center">
              <h1
                class="font-editorial text-2xl sm:text-3xl font-bold leading-snug"
                style="color: var(--p-ink-primary)"
              >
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

              <p
                v-if="currentTitleTranslation"
                class="text-sm mt-0.5"
                style="color: var(--p-ink-secondary)"
              >
                {{ currentTitleTranslation }}
              </p>

              <p
                v-if="currentSongData.artist"
                class="text-xs font-mono tracking-wider uppercase mt-1.5"
                style="color: var(--p-accent)"
              >
                {{ currentSongData.artist }}
              </p>
            </div>

            <!-- Credits -->
            <div
              v-if="hasCredits"
              class="grid grid-cols-1 gap-1 pt-2 border-t text-xs"
              style="border-color: var(--p-rule); color: var(--p-ink-secondary)"
            >
              <div v-if="currentSongData.composer">
                作曲：<strong class="font-medium" style="color: var(--p-ink-primary)">{{
                  currentSongData.composer
                }}</strong>
              </div>
              <div v-if="currentSongData.lyricist">
                作詞：<strong class="font-medium" style="color: var(--p-ink-primary)">{{
                  currentSongData.lyricist
                }}</strong>
              </div>
              <div v-if="currentSongData.arranger">
                編曲：<strong class="font-medium" style="color: var(--p-ink-primary)">{{
                  currentSongData.arranger
                }}</strong>
              </div>
            </div>

            <!-- Multi-Version LYRICS INFO -->
            <div
              v-if="showLyricsInfoBox"
              class="pt-2.5 border-t space-y-1.5"
              style="border-color: var(--p-rule)"
            >
              <div class="flex items-center justify-between gap-2">
                <p
                  class="text-[10px] font-mono tracking-[0.16em]"
                  style="color: var(--p-ink-muted)"
                >
                  LYRICS INFO · 歌詞與翻譯資訊
                </p>
                <span
                  v-if="availableVersions.length > 1"
                  class="text-[10px] font-mono"
                  style="color: var(--p-ink-muted)"
                >
                  共 {{ availableVersions.length }} 個版本
                </span>
              </div>

              <!-- Clickable Version Switcher Pills -->
              <div v-if="availableVersions.length > 1" class="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  v-for="version in availableVersions"
                  :key="version.id"
                  type="button"
                  class="ver-pill"
                  :class="{ 'is-active': selectedVersion?.id === version.id }"
                  @click="selectVersion(version.id)"
                >
                  <span>{{ getVersionShortLabel(version) }}</span>
                  <span v-if="getLicenseTag(version.license_status)" class="ver-pill-tag">
                    {{ getLicenseTag(version.license_status) }}
                  </span>
                </button>
              </div>

              <!-- Active Version Provenance -->
              <div v-if="selectedVersion" class="space-y-1 text-xs leading-relaxed">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span class="font-mono text-[11px]" style="color: var(--p-ink-primary)">
                    {{ getLanguageName(selectedVersion.language_code) }}
                  </span>
                  <span
                    v-if="getLicenseBadgeLabel(selectedVersion.license_status)"
                    class="ai-badge"
                  >
                    {{ getLicenseBadgeLabel(selectedVersion.license_status) }}
                  </span>
                  <span v-if="selectedVersion.translator" style="color: var(--p-ink-secondary)">
                    {{ selectedVersion.license_status === 'ai_draft' ? '模型' : '譯者' }}：<strong
                      class="font-medium"
                      style="color: var(--p-ink-primary)"
                      >{{ selectedVersion.translator }}</strong
                    >
                  </span>
                  <template v-if="selectedVersion.source">
                    <span
                      v-if="selectedVersion.translator"
                      style="color: var(--p-ink-muted)"
                      aria-hidden="true"
                      >·</span
                    >
                    <span style="color: var(--p-ink-secondary)">
                      來源：<a
                        v-if="isHttpUrl(selectedVersion.source)"
                        :href="selectedVersion.source"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="underline-offset-2 hover:underline break-all"
                        style="color: var(--p-accent)"
                        >{{ selectedVersion.source }} ↗</a
                      >
                      <template v-else>{{ selectedVersion.source }}</template>
                    </span>
                  </template>
                </div>

                <p
                  v-if="selectedVersion.note"
                  class="text-[11px] whitespace-pre-line"
                  style="color: var(--p-ink-muted)"
                >
                  {{ selectedVersion.note }}
                </p>
              </div>
            </div>

            <!-- Optional Related Versions -->
            <div
              v-if="currentSongData.related_versions?.length"
              class="pt-2.5 border-t space-y-1.5"
              style="border-color: var(--p-rule)"
            >
              <p class="text-[10px] font-mono tracking-[0.16em]" style="color: var(--p-ink-muted)">
                RELATED VERSIONS · 關聯版本
              </p>
              <div class="flex flex-wrap gap-1.5">
                <NuxtLink
                  v-for="rel in currentSongData.related_versions"
                  :key="rel.id"
                  :to="`/player/${rel.id}`"
                  class="ver-pill no-underline"
                >
                  <span class="truncate max-w-[180px]">{{ rel.title }}</span>
                  <span v-if="rel.artist" class="opacity-70">· {{ rel.artist }}</span>
                </NuxtLink>
              </div>
            </div>

            <!-- Linked Concert Stubs (Desktop Left; Mobile moves below lyrics) -->
            <div
              v-if="currentSongData.concerts?.length"
              class="desktop-only-live space-y-1.5 pt-2 border-t"
              style="border-color: var(--p-rule)"
            >
              <p class="text-[10px] font-mono tracking-[0.16em]" style="color: var(--p-ink-muted)">
                LIVE ARCHIVE · 曾於現場演出
              </p>
              <NuxtLink
                v-for="concert in currentSongData.concerts"
                :key="`${concert.concert_id}-${concert.sort_order}`"
                :to="`/concerts/${concert.concert_id}`"
                class="mini-stub no-underline"
              >
                <div class="min-w-0">
                  <p
                    class="font-editorial text-sm font-bold truncate"
                    style="color: var(--p-ink-primary)"
                  >
                    {{ concert.title }}
                  </p>
                  <p class="text-[11px] truncate mt-0.5" style="color: var(--p-ink-secondary)">
                    曲序 #{{ String(concert.sort_order).padStart(2, '0')
                    }}{{ concert.section ? ` · ${concert.section}` : ''
                    }}{{ concert.note ? ` · ${concert.note}` : '' }}
                  </p>
                </div>
                <div class="mini-stub-right text-[11px] font-mono">
                  <span style="color: var(--p-accent)">{{ concert.concert_date }}</span>
                  <span style="color: var(--p-ink-muted)">票券詳情 ↗</span>
                </div>
              </NuxtLink>
            </div>
          </div>
        </aside>

        <!-- Right Bilingual Lyrics Reading Room -->
        <section class="lyrics-room" aria-label="雙語同步歌詞">
          <div class="lyrics-bar">
            <div class="flex items-center gap-2 flex-wrap text-xs">
              <button
                type="button"
                class="ctrl-tap px-2.5 py-1 border rounded-sm cursor-pointer"
                :style="
                  showRuby
                    ? {
                        borderColor: 'var(--p-accent)',
                        color: 'var(--p-accent)',
                        background: 'var(--p-accent-soft)',
                      }
                    : {
                        borderColor: 'var(--p-rule)',
                        color: 'var(--p-ink-muted)',
                        background: 'transparent',
                      }
                "
                :aria-pressed="showRuby"
                @click="showRuby = !showRuby"
              >
                振假名 Ruby
              </button>

              <button
                v-if="hasAnyTranslation"
                type="button"
                class="ctrl-tap px-2.5 py-1 border rounded-sm cursor-pointer"
                :style="
                  showTranslation
                    ? {
                        borderColor: 'var(--p-accent)',
                        color: 'var(--p-accent)',
                        background: 'var(--p-accent-soft)',
                      }
                    : {
                        borderColor: 'var(--p-rule)',
                        color: 'var(--p-ink-muted)',
                        background: 'transparent',
                      }
                "
                :aria-pressed="showTranslation"
                @click="showTranslation = !showTranslation"
              >
                {{ showTranslation ? '顯示翻譯' : '隱藏翻譯' }}
              </button>

              <div v-if="availableVersions.length > 0" class="inline-flex items-center gap-1.5">
                <div class="trans-select-wrap">
                  <select
                    :value="selectedVersion?.id ?? ''"
                    class="trans-select is-active"
                    aria-label="選擇歌詞版本"
                    @change="onVersionSelectChange"
                  >
                    <option
                      v-for="version in availableVersions"
                      :key="version.id"
                      :value="version.id"
                    >
                      {{ getVersionOptionLabel(version) }}
                    </option>
                  </select>
                  <ChevronDown class="trans-select-chevron" aria-hidden="true" />
                </div>

                <span
                  v-if="getLicenseBadgeLabel(selectedVersion?.license_status)"
                  class="ai-badge"
                  :title="
                    selectedVersion?.translator
                      ? `譯者 / 模型：${selectedVersion.translator}`
                      : undefined
                  "
                >
                  {{ getLicenseBadgeLabel(selectedVersion?.license_status) }}
                </span>
              </div>

              <button
                type="button"
                class="ctrl-tap px-2.5 py-1 border rounded-sm cursor-pointer"
                style="
                  border-color: var(--p-rule);
                  color: var(--p-ink-secondary);
                  background: transparent;
                "
                @click="fontSize = fontSize === 'md' ? 'lg' : 'md'"
              >
                {{ fontSize === 'lg' ? '字級：大' : '字級：標準' }}
              </button>

              <button
                type="button"
                class="ctrl-tap px-2.5 py-1 border rounded-sm cursor-pointer"
                :style="
                  lyricsMode === 'focus'
                    ? {
                        borderColor: 'var(--p-accent)',
                        color: 'var(--p-accent)',
                        background: 'var(--p-accent-soft)',
                      }
                    : {
                        borderColor: 'var(--p-rule)',
                        color: 'var(--p-ink-secondary)',
                        background: 'transparent',
                      }
                "
                :aria-pressed="lyricsMode === 'focus'"
                @click="lyricsMode = lyricsMode === 'reading' ? 'focus' : 'reading'"
              >
                {{ lyricsMode === 'focus' ? '沉浸聚焦' : '閱讀手帖' }}
              </button>
            </div>

            <div class="flex items-center gap-2 text-[11px] font-mono">
              <span
                class="px-2 py-0.5 border rounded-sm"
                :style="{
                  borderColor: 'var(--p-rule)',
                  color: highlightedLineIndex !== -1 ? 'var(--p-accent)' : 'var(--p-ink-muted)',
                }"
              >
                {{ syncStatusPillText }}
              </span>
              <NuxtLink
                :to="`/upload/lyrics/new?songId=${currentSongData.id}`"
                class="ctrl-tap px-2 py-0.5 text-[11px] font-sans no-underline hover:underline underline-offset-2"
                style="color: var(--p-ink-muted); min-height: 28px"
              >
                編輯歌詞
              </NuxtLink>
            </div>
          </div>

          <div id="lyrics-scroll" ref="lyricsScrollRef" class="lyrics-scroll">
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
                @click="seekToLine(index)"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div v-if="line.text" class="lyric-ja">
                      <template v-for="(subline, subIdx) in getSublines(line)" :key="subIdx">
                        <br v-if="subIdx > 0" />
                        <template
                          v-for="(part, partIdx) in parseInlineRuby(subline)"
                          :key="partIdx"
                        >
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
                      class="lyric-note text-[11px] mt-1.5 pl-2.5 border-l-2 whitespace-pre-line"
                      style="border-color: var(--p-rule-strong); color: var(--p-ink-muted)"
                    >
                      {{ line.note }}
                    </p>
                  </div>

                  <span
                    v-if="line.start_ms != null"
                    class="text-[10px] font-mono pt-1.5 flex-shrink-0"
                    style="color: var(--p-ink-muted)"
                  >
                    {{ formatMs(line.start_ms).slice(0, 5) }}
                  </span>
                </div>
              </div>
            </div>

            <div v-else class="py-16 px-6 text-center space-y-3">
              <p class="text-sm" style="color: var(--p-ink-muted)">此曲目尚未收錄歌詞</p>
              <NuxtLink
                :to="`/upload/lyrics/new?songId=${currentSongData.id}`"
                class="ctrl-tap action-pill px-4 text-xs font-medium no-underline"
              >
                前往新增歌詞
              </NuxtLink>
            </div>
          </div>

          <!-- Mobile Footer Live Archive Stubs -->
          <div v-if="currentSongData.concerts?.length" class="mobile-footer-info space-y-1.5">
            <p class="text-[10px] font-mono tracking-[0.16em]" style="color: var(--p-ink-muted)">
              LIVE ARCHIVE · 曾於現場演出
            </p>
            <NuxtLink
              v-for="concert in currentSongData.concerts"
              :key="`mobile-${concert.concert_id}-${concert.sort_order}`"
              :to="`/concerts/${concert.concert_id}`"
              class="mini-stub no-underline"
            >
              <div class="min-w-0">
                <p
                  class="font-editorial text-sm font-bold truncate"
                  style="color: var(--p-ink-primary)"
                >
                  {{ concert.title }}
                </p>
                <p class="text-[11px] truncate mt-0.5" style="color: var(--p-ink-secondary)">
                  曲序 #{{ String(concert.sort_order).padStart(2, '0')
                  }}{{ concert.section ? ` · ${concert.section}` : ''
                  }}{{ concert.note ? ` · ${concert.note}` : '' }}
                </p>
              </div>
              <div class="mini-stub-right text-[11px] font-mono">
                <span style="color: var(--p-accent)">{{ concert.concert_date }}</span>
                <span style="color: var(--p-ink-muted)">票券詳情 ↗</span>
              </div>
            </NuxtLink>
          </div>
        </section>
      </div>
    </main>

    <!-- Non-blocking Toast -->
    <div
      v-if="toastMessage"
      role="status"
      aria-live="polite"
      class="fixed bottom-4 right-4 z-50 max-w-sm border px-4 py-3 text-xs shadow-lg"
      style="
        background: var(--p-band-a);
        border-color: var(--p-rule-strong);
        color: var(--p-ink-primary);
      "
    >
      <div class="flex items-center justify-between gap-3">
        <span>{{ toastMessage }}</span>
        <button
          type="button"
          class="bg-transparent border-0 cursor-pointer"
          style="color: var(--p-ink-muted)"
          aria-label="關閉提示"
          @click="dismissToast"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ChevronDown,
  Pause,
  Play,
  Repeat1,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type YouTubePlayer from '~/components/YouTubePlayer.vue'
import type { LicenseStatus, LyricVersionRecord, SongDetailRecord } from '~/composables/useDatabase'
import type { LyricsLine } from '~/types'
import { getLanguageName } from '~/utils/languages'
import { convertRubyOffsetsToInline, parseInlineRuby } from '~/utils/lyrics'

definePageMeta({
  layout: false,
})

const route = useRoute()
const { getSongById, updateSong } = useDatabase()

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

// Player & Deck State
type YouTubePlayerInstance = InstanceType<typeof YouTubePlayer>
const youtubePlayerRef = ref<YouTubePlayerInstance | null>(null)
const scrubberTrackRef = ref<HTMLElement | null>(null)
const lyricsScrollRef = ref<HTMLElement | null>(null)
const lyricsListRef = ref<HTMLElement | null>(null)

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
}

watch(
  fetchedSong,
  song => {
    applySongData(song)
  },
  { immediate: true }
)

useHead(() => ({
  title: currentSongData.value
    ? `${currentSongData.value.title}${currentSongData.value.artist ? ` · ${currentSongData.value.artist}` : ''} — 音帖`
    : '音帖 — 雙語歌詞播放器',
}))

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

const showLyricsInfoBox = computed(() => {
  if (availableVersions.value.length > 1) return true
  const v = selectedVersion.value
  if (!v) return false
  return Boolean(
    v.translator || v.source || v.note || (v.license_status && v.license_status !== 'unknown')
  )
})

// Version & License Labels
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

const getLicenseTag = (status?: LicenseStatus | null): string => {
  switch (status) {
    case 'official':
      return '官方'
    case 'authorized':
      return '授權'
    case 'self':
      return '自譯'
    case 'ai_draft':
      return 'AI'
    default:
      return ''
  }
}

const getVersionOptionLabel = (v: LyricVersionRecord): string => {
  const lang = getLanguageName(v.language_code)
  const label = v.label ? ` · ${v.label}` : ''
  const def = v.is_default ? ' (預設)' : ''
  const ai = v.license_status === 'ai_draft' ? ' [AI]' : ''
  return `${lang}${label}${def}${ai}`
}

const getVersionShortLabel = (v: LyricVersionRecord): string => {
  const lang = getLanguageName(v.language_code)
  return v.label ? `${lang} · ${v.label}` : lang
}

const isHttpUrl = (value: string | null | undefined) => {
  return Boolean(value && /^https?:\/\//i.test(value))
}

// Multi-line text splitting that preserves legacy ruby character offsets
const getSublines = (line: LyricsLine): string[] => {
  if (!line.text) return []
  const normalized =
    line.ruby && line.ruby.length > 0 && !/\{[^{}|]+\|[^{}|]+\}/.test(line.text)
      ? convertRubyOffsetsToInline(line.text, line.ruby)
      : line.text
  return normalized.split('\n')
}

// Time & Formatting Helpers
const formatMs = (ms: number): string => {
  const clamped = Math.max(0, ms)
  const mins = Math.floor(clamped / 60000)
  const secs = Math.floor((clamped % 60000) / 1000)
  const tenths = Math.floor((clamped % 1000) / 100)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`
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

const scrubberCuePositions = computed<number[]>(() => {
  if (effectiveDurationMs.value <= 0) return []
  const positions: number[] = []
  for (const line of activeLines.value) {
    if (line.start_ms != null) {
      positions.push(
        Number(
          Math.min(100, Math.max(0, (line.start_ms / effectiveDurationMs.value) * 100)).toFixed(2)
        )
      )
    }
  }
  return positions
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

// Highlighted Lyric Line Calculation (currentTimeMs - lyricOffsetMs)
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

const deckStatusText = computed(() => {
  if (currentSongData.value?.youtube_video_id && !isPlayerReady.value) {
    return '載入播放器中...'
  }
  if (!hasTimedLines.value) {
    return isPlaying.value ? '播放中 · 無時間軸' : '就緒 · 點按播放'
  }
  if (highlightedLineIndex.value !== -1) {
    const num = String(highlightedLineIndex.value + 1).padStart(2, '0')
    return isPlaying.value ? `同步播放中 · #${num}` : `已停駐 · #${num}`
  }
  if (isPlaying.value) return '間奏留白'
  return displayTimeMs.value > 0 ? '間奏區間' : '就緒 · 點按播放'
})

const syncStatusPillText = computed(() => {
  if (!activeLines.value.length) return 'NO LYRICS'
  if (!hasTimedLines.value) return 'STATIC · 純文字歌詞'
  if (highlightedLineIndex.value === -1) return 'INTERLUDE · 間奏留白'
  const current = String(highlightedLineIndex.value + 1).padStart(2, '0')
  const total = String(activeLines.value.length).padStart(2, '0')
  return `LINE ${current} / ${total}`
})

// Scroll Helper (NEVER uses scrollIntoView)
const scrollToActiveLine = (lineIndex: number) => {
  if (!import.meta.client || lineIndex < 0) return
  const targetEl = lyricsListRef.value?.querySelector<HTMLElement>(
    `[data-line-index="${lineIndex}"]`
  )
  if (!targetEl) return

  if (window.innerWidth <= 900) {
    const rect = targetEl.getBoundingClientRect()
    const desiredTop = window.scrollY + rect.top - window.innerHeight * 0.4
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

watch(highlightedLineIndex, newIdx => {
  if (newIdx === -1 || !isPlaying.value || isDraggingScrubber.value) return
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
    currentTimeMs.value = nextMs
    lastSeekTimestamp = performance.now()
    youtubePlayerRef.value?.seekTo(nextMs / 1000)
  }
}

// Version Switching
const selectVersion = (versionId: number) => {
  selectedVersionId.value = versionId
  if (isRepeatCurrentLine.value) {
    isRepeatCurrentLine.value = false
    repeatLineIndex.value = -1
  }
}

const onVersionSelectChange = (event: Event) => {
  const id = Number((event.target as HTMLSelectElement).value)
  if (!Number.isNaN(id)) {
    selectVersion(id)
  }
}

// Lyric Offset Persistence (with graceful 401 toast)
const persistLyricOffset = async (nextOffset: number) => {
  if (!currentSongData.value || isSavingOffset.value) return
  currentSongData.value.lyric_offset_ms = nextOffset
  isSavingOffset.value = true

  try {
    const updated = await updateSong(songId.value, { lyric_offset_ms: nextOffset })
    if (currentSongData.value) {
      currentSongData.value.lyric_offset_ms = updated.lyric_offset_ms
    }
  } catch (error: unknown) {
    const err = error as { statusCode?: number; status?: number; response?: { status?: number } }
    const status = err?.statusCode ?? err?.status ?? err?.response?.status
    if (status === 401 || status === 403) {
      showToast('已套用本次偏移（未輸入管理員密碼，重新整理後不保留）')
    } else {
      console.error('更新歌詞偏移失敗:', error)
      showToast('暫無法寫入伺服器，偏移僅於本次播放生效')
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

// Reset playback timers when switching between songs (e.g. related versions)
watch(songId, () => {
  if (!import.meta.client) return
  stopTimeTracking()
  isPlaying.value = false
  isPlayerReady.value = false
  isRepeatCurrentLine.value = false
  repeatLineIndex.value = -1
  currentTimeMs.value = 0
  durationMs.value = 0
})

onBeforeUnmount(() => {
  stopTimeTracking()
  if (toastTimer) {
    clearTimeout(toastTimer)
    toastTimer = null
  }
})
</script>

<style scoped>
/* Editorial Player Tokens with safe fallbacks to match approved preview-player.html */
.player-shell {
  --p-bg-clean: var(--bg-clean, light-dark(#f7f7f5, #0e0f12));
  --p-band-a: var(--band-a, light-dark(#f7f7f4, #0e1013));
  --p-band-b: var(--band-b, light-dark(#f1f1ec, #13161b));
  --p-band-c: var(--band-c, light-dark(#eaeae4, #171b21));
  --p-band-tint: var(--band-tint, rgba(31, 78, 140, 0.06));
  --p-bg-bar: var(--bg-bar, light-dark(rgba(247, 247, 245, 0.9), rgba(14, 15, 18, 0.9)));
  --p-ink-primary: var(--ink-primary, light-dark(#141518, #f2f3f5));
  --p-ink-secondary: var(--ink-secondary, light-dark(#565b65, #a4acb8));
  --p-ink-muted: var(--ink-muted, light-dark(#888e98, #6d7480));
  --p-rule: var(--rule, light-dark(rgba(20, 21, 24, 0.11), rgba(242, 243, 245, 0.13)));
  --p-rule-strong: var(
    --rule-strong,
    light-dark(rgba(20, 21, 24, 0.25), rgba(242, 243, 245, 0.28))
  );
  --p-cover-edge: var(--cover-edge, light-dark(rgba(20, 21, 24, 0.06), rgba(255, 255, 255, 0.09)));
  --p-cover-shadow: var(
    --cover-shadow,
    0 4px 18px -6px light-dark(rgba(20, 21, 24, 0.14), rgba(0, 0, 0, 0.48))
  );
  --p-accent: var(--accent, light-dark(#1f4e8c, #6fa8eb));
  --p-accent-soft: var(
    --accent-soft,
    light-dark(rgba(31, 78, 140, 0.075), rgba(111, 168, 235, 0.12))
  );
  --p-card-surface: light-dark(#ffffff, #14171d);

  position: relative;
  width: 100%;
  height: calc(100dvh - 57px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--p-bg-clean);
  color: var(--p-ink-primary);
}

.font-editorial {
  font-family: 'Noto Serif TC', 'Hiragino Mincho ProN', 'Yu Mincho', Georgia, serif;
}

.hero-glow-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 480px;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(ellipse 64% 72% at 22% 30%, var(--p-band-tint), transparent 72%),
    linear-gradient(
      90deg,
      transparent 0%,
      transparent 14%,
      var(--p-band-b) 14%,
      var(--p-band-b) 38%,
      transparent 38%,
      transparent 62%,
      var(--p-band-b) 62%,
      var(--p-band-b) 86%,
      transparent 86%
    );
  -webkit-mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.85) 55%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.85) 55%, transparent 100%);
}

.paper-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  opacity: 0.028;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");
}

.page-wrap {
  position: relative;
  z-index: 2;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 18px 28px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.error-card {
  background: var(--p-card-surface);
  border: 1px solid var(--p-rule);
  border-radius: 4px;
}

.action-pill,
.action-pill-primary {
  border-radius: 2px;
  border: 1px solid var(--p-rule-strong);
  text-decoration: none;
}

.action-pill {
  color: var(--p-ink-primary);
  background: transparent;
}

.action-pill-primary {
  background: var(--p-ink-primary);
  border-color: var(--p-ink-primary);
  color: var(--p-bg-clean);
}

/* Desktop 1:1 Split Player Shell (Zero Outer Scroll) */
.player-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 36px;
  align-items: stretch;
  overflow: hidden;
}

.media-deck {
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  scrollbar-color: var(--p-rule-strong) transparent;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-right: 4px;
}

.mobile-footer-info {
  display: none;
}

/* Video Screen (anti-bleed soft hairline) */
.video-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 3px;
  overflow: hidden;
  background: var(--p-band-b);
  box-shadow: var(--p-cover-shadow);
}

.video-stage::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px var(--p-cover-edge);
  pointer-events: none;
  z-index: 5;
}

/* Tactile 3-Row Player Deck */
.player-deck {
  background: var(--p-card-surface);
  border: 1px solid var(--p-rule);
  border-radius: 4px;
  padding: 10px 14px 9px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.scrubber-track {
  position: relative;
  height: 15px;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
}

.scrubber-track:focus-visible {
  outline: 2px solid var(--p-accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.scrubber-rail {
  position: relative;
  width: 100%;
  height: 3.5px;
  border-radius: 999px;
  background: var(--p-band-c);
  overflow: visible;
  transition: height 0.15s ease;
}

.scrubber-track:hover .scrubber-rail,
.scrubber-track.is-dragging .scrubber-rail {
  height: 5px;
}

.scrubber-cues {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.scrubber-cue {
  position: absolute;
  top: 50%;
  width: 2px;
  height: 5px;
  background: light-dark(rgba(20, 21, 24, 0.2), rgba(255, 255, 255, 0.22));
  transform: translate(-50%, -50%);
  border-radius: 1px;
}

.scrubber-fill {
  position: relative;
  z-index: 1;
  height: 100%;
  border-radius: 999px;
  background: var(--p-accent);
  width: 0%;
  transition: width 0.08s linear;
}

.scrubber-track.is-dragging .scrubber-fill {
  transition: none;
}

.scrubber-thumb {
  position: absolute;
  top: 50%;
  z-index: 2;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  background: var(--p-accent);
  border: 2px solid var(--p-card-surface);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
  transform: translate(-50%, -50%) scale(0.88);
  transition: transform 0.15s ease;
  pointer-events: none;
}

.scrubber-track:hover .scrubber-thumb,
.scrubber-track.is-dragging .scrubber-thumb {
  transform: translate(-50%, -50%) scale(1.15);
}

.transport-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
}

.transport-icon-btn {
  position: relative;
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: var(--p-ink-secondary);
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    transform 0.12s ease;
}

.transport-icon-btn:hover:not(:disabled) {
  background: var(--p-band-b);
  color: var(--p-ink-primary);
}

.transport-icon-btn:active:not(:disabled) {
  transform: scale(0.93);
}

.transport-icon-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.transport-icon-btn.is-on {
  color: var(--p-accent);
  background: var(--p-accent-soft);
}

.transport-icon-btn.has-dot::after {
  content: '';
  position: absolute;
  bottom: 2px;
  left: 50%;
  width: 3.5px;
  height: 3.5px;
  border-radius: 9999px;
  background: var(--p-accent);
  transform: translateX(-50%);
}

.transport-play-btn {
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: var(--p-ink-primary);
  color: var(--p-bg-clean);
  cursor: pointer;
  box-shadow: 0 4px 12px -4px light-dark(rgba(20, 21, 24, 0.35), rgba(0, 0, 0, 0.55));
  transition:
    transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.15s ease;
}

.transport-play-btn:hover:not(:disabled) {
  transform: scale(1.05);
}

.transport-play-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.transport-play-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.speed-btn {
  border-color: var(--p-rule);
  color: var(--p-ink-secondary);
  min-height: 24px;
}

.speed-btn.is-modified {
  border-color: var(--p-accent);
  color: var(--p-accent);
}

.deck-utility-row {
  border-top: 1px solid var(--p-rule);
  padding-top: 7px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.vol-slider {
  width: 72px;
  height: 3.5px;
  accent-color: var(--p-accent);
  cursor: pointer;
}

.vol-slider:focus-visible {
  outline: 2px solid var(--p-accent);
  outline-offset: 3px;
}

/* Mini Commemorative Concert Stub */
.mini-stub {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: var(--p-card-surface);
  border: 1px solid var(--p-rule);
  border-radius: 3px;
  transition:
    transform 0.22s ease,
    border-color 0.2s ease;
  cursor: pointer;
  text-align: left;
  width: 100%;
}

.mini-stub:hover {
  transform: translateY(-1px);
  border-color: var(--p-rule-strong);
}

.mini-stub-right {
  padding-left: 12px;
  border-left: 1px dashed var(--p-rule-strong);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-end;
  flex-shrink: 0;
}

/* Right Column: Locked Lyrics Reading Room with Internal Scroll */
.lyrics-room {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-top: 1px solid var(--p-rule-strong);
}

.lyrics-bar {
  flex-shrink: 0;
  background: var(--p-bg-bar);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--p-rule);
  padding: 9px 4px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.lyrics-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-color: var(--p-rule-strong) transparent;
  padding-bottom: 36px;
}

.lyrics-scroll::-webkit-scrollbar,
.media-deck::-webkit-scrollbar {
  width: 6px;
}

.lyrics-scroll::-webkit-scrollbar-thumb,
.media-deck::-webkit-scrollbar-thumb {
  background: var(--p-rule-strong);
  border-radius: 999px;
}

.lyric-line {
  position: relative;
  padding: 13px 16px 13px 18px;
  border-left: 2px solid transparent;
  border-bottom: 1px solid var(--p-rule);
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.22s ease,
    opacity 0.28s ease;
}

.lyric-line.is-untimed {
  cursor: default;
}

.lyric-line:hover {
  background-color: rgba(128, 128, 128, 0.045);
}

.lyric-line.is-active {
  border-left-color: var(--p-accent);
  background-color: var(--p-accent-soft);
  opacity: 1 !important;
}

/* Focus mode dims inactive lines like a reading spotlight */
.lyrics-list.mode-focus.has-active .lyric-line:not(.is-active) {
  opacity: 0.34;
}

.lyrics-list.mode-focus.has-active .lyric-line:not(.is-active):hover {
  opacity: 0.86;
}

.lyric-ja {
  line-height: 2.05;
  color: var(--p-ink-primary);
  font-weight: 500;
  letter-spacing: 0.015em;
}

.lyric-line.is-active .lyric-ja {
  font-weight: 700;
  color: var(--p-ink-primary);
}

.lyric-trans {
  margin-top: 3px;
  color: var(--p-ink-secondary);
  line-height: 1.55;
  white-space: pre-line;
}

.lyric-line.is-active .lyric-trans {
  color: var(--p-accent);
  font-weight: 500;
}

/* Size variations */
.lyrics-list.size-md .lyric-ja {
  font-size: 1.06rem;
}

.lyrics-list.size-md .lyric-trans {
  font-size: 0.875rem;
}

.lyrics-list.size-lg .lyric-ja {
  font-size: 1.24rem;
}

.lyrics-list.size-lg .lyric-trans {
  font-size: 0.95rem;
}

ruby {
  ruby-position: over;
  ruby-align: center;
}

rt {
  font-size: 0.52em;
  line-height: 1.1;
  color: var(--p-ink-secondary);
  font-weight: 400;
  user-select: none;
}

.hide-ruby rt {
  display: none;
}

.hide-ruby .lyric-ja {
  line-height: 1.65;
}

.hide-translation .lyric-trans {
  display: none;
}

.trans-select-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.trans-select {
  appearance: none;
  -webkit-appearance: none;
  min-height: 36px;
  padding: 0 26px 0 10px;
  border-radius: 2px;
  border: 1px solid var(--p-rule);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  background: transparent;
  color: var(--p-ink-muted);
  max-width: 220px;
  text-overflow: ellipsis;
  transition:
    border-color 0.15s ease,
    color 0.15s ease,
    background-color 0.15s ease;
}

.trans-select.is-active {
  border-color: var(--p-accent);
  background: var(--p-accent-soft);
  color: var(--p-accent);
}

.trans-select option {
  background: var(--p-band-a);
  color: var(--p-ink-primary);
}

.trans-select-chevron {
  position: absolute;
  right: 8px;
  pointer-events: none;
  width: 12px;
  height: 12px;
  color: currentColor;
  opacity: 0.75;
}

.ai-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  letter-spacing: 0.05em;
  padding: 2px 6px;
  border-radius: 2px;
  border: 1px solid var(--p-rule-strong);
  background: var(--p-band-b);
  color: var(--p-ink-secondary);
  white-space: nowrap;
}

.ver-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  font-size: 11px;
  border-radius: 2px;
  border: 1px solid var(--p-rule);
  background: transparent;
  color: var(--p-ink-secondary);
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    color 0.15s ease,
    background-color 0.15s ease;
}

.ver-pill:hover {
  border-color: var(--p-rule-strong);
  color: var(--p-ink-primary);
}

.ver-pill.is-active {
  border-color: var(--p-accent);
  background: var(--p-accent-soft);
  color: var(--p-accent);
  font-weight: 500;
}

.ver-pill-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9px;
  padding: 0 3px;
  border-radius: 2px;
  border: 1px solid currentColor;
  opacity: 0.78;
}

.ctrl-tap {
  min-height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.ctrl-tap:active {
  transform: scale(0.97);
}

@keyframes riseIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

[data-enter] {
  animation: riseIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}

/* Mobile (<= 900px): Placed at end of stylesheet so cascade overrides desktop cleanly */
@media (max-width: 900px) {
  .player-shell {
    height: auto;
    min-height: calc(100dvh - 57px);
    overflow: visible;
  }

  .page-wrap {
    display: block;
    overflow: visible;
    height: auto;
    padding: 12px 14px 40px;
  }

  .player-grid {
    display: flex;
    flex-direction: column;
    gap: 12px;
    overflow: visible;
    height: auto;
    flex: none;
  }

  .media-deck {
    display: flex;
    flex-direction: column;
    gap: 10px;
    height: auto;
    overflow: visible;
    padding-right: 0;
    flex-shrink: 0;
  }

  .desktop-only-live {
    display: none;
  }

  .vol-control-group {
    display: none;
  }

  .deck-utility-row {
    justify-content: flex-end;
  }

  .player-deck {
    padding: 9px 11px;
    gap: 6px;
  }

  .transport-play-btn {
    width: 36px;
    height: 36px;
  }

  .transport-icon-btn {
    width: 34px;
    height: 34px;
  }

  .lyrics-room {
    height: auto;
    overflow: visible;
    flex: none;
  }

  .lyrics-bar {
    position: static;
  }

  .lyrics-scroll {
    overflow: visible;
    height: auto;
    flex: none;
    padding-bottom: 8px;
  }

  .mobile-footer-info {
    display: block;
    padding-top: 18px;
    border-top: 1px solid var(--p-rule-strong);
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
