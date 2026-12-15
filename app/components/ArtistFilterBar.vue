<template>
  <div v-if="sortedArtists.length > 0" class="artist-filter-bar" role="group" :aria-label="label">
    <button
      type="button"
      class="chip-editorial artist-chip"
      :class="{ 'is-active': selectedArtist === 'ALL' }"
      :aria-pressed="selectedArtist === 'ALL'"
      @click="selectArtist('ALL')"
    >
      <span>{{ allLabel }}</span>
      <span class="ml-1 font-mono opacity-75">({{ totalCount }})</span>
    </button>

    <button
      v-for="artist in visibleArtists"
      :key="artist.name"
      type="button"
      class="chip-editorial artist-chip"
      :class="{ 'is-active': selectedArtist === artist.name }"
      :aria-pressed="selectedArtist === artist.name"
      @click="selectArtist(artist.name)"
    >
      <span lang="ja">{{ artist.name }}</span>
      <span class="ml-1 font-mono opacity-75">({{ artist.count }})</span>
    </button>

    <div v-if="overflowArtists.length > 0" class="artist-more-wrap">
      <button
        ref="triggerRef"
        type="button"
        class="chip-editorial artist-chip artist-more-trigger"
        :class="{
          'is-active': selectedOverflowArtist !== null,
          'is-open': isMenuOpen,
        }"
        aria-haspopup="listbox"
        :aria-expanded="isMenuOpen"
        aria-label="展開更多歌手篩選"
        @click="toggleMenu"
        @keydown.down.prevent="openMenu"
        @keydown.escape="closeMenu(true)"
      >
        <span v-if="selectedOverflowArtist" lang="ja" class="truncate max-w-[140px]">
          {{ selectedOverflowArtist.name }}
        </span>
        <span v-else>更多歌手</span>
        <span class="font-mono opacity-75">
          ({{ selectedOverflowArtist ? selectedOverflowArtist.count : overflowArtists.length }})
        </span>
        <ChevronDown class="artist-more-chevron" aria-hidden="true" />
      </button>

      <Teleport to="body">
        <div
          v-if="isMenuOpen"
          ref="menuRef"
          role="listbox"
          aria-label="更多歌手清單"
          class="artist-more-menu"
          :style="menuStyle"
          @keydown.escape.prevent="closeMenu(true)"
        >
          <div v-if="overflowArtists.length > 6" class="artist-more-search search-line">
            <Search
              class="w-3.5 h-3.5 flex-shrink-0 pointer-events-none"
              style="color: var(--ink-muted)"
              aria-hidden="true"
            />
            <input
              ref="searchInputRef"
              v-model="filterQuery"
              type="search"
              placeholder="快速篩選歌手…"
              class="artist-more-input w-full h-8 bg-transparent outline-none border-0 focus:ring-0 px-0"
              aria-label="快速篩選更多歌手"
            />
            <button
              v-if="filterQuery"
              type="button"
              class="artist-more-clear"
              aria-label="清除歌手篩選"
              @click="clearFilterQuery"
            >
              <X class="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div class="artist-more-list">
            <button
              v-for="artist in filteredOverflowArtists"
              :key="artist.name"
              type="button"
              role="option"
              class="artist-more-option"
              :class="{ 'is-selected': selectedArtist === artist.name }"
              :aria-selected="selectedArtist === artist.name"
              @click="selectArtist(artist.name)"
            >
              <span lang="ja" class="truncate">{{ artist.name }}</span>
              <span class="artist-more-option-meta">
                <span class="text-[11px] font-mono opacity-70">{{ artist.count }}</span>
                <Check
                  v-if="selectedArtist === artist.name"
                  class="w-3.5 h-3.5 flex-shrink-0"
                  aria-hidden="true"
                />
              </span>
            </button>

            <p v-if="filteredOverflowArtists.length === 0" class="artist-more-empty">
              找不到符合的歌手
            </p>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Check, ChevronDown, Search, X } from 'lucide-vue-next'

export interface ArtistFilterOption {
  name: string
  count: number
}

const selectedArtist = defineModel<string>({ required: true })

const props = withDefaults(
  defineProps<{
    artists: readonly ArtistFilterOption[]
    totalCount: number
    desktopLimit?: number
    mobileLimit?: number
    allLabel?: string
    label?: string
  }>(),
  {
    desktopLimit: 6,
    mobileLimit: 3,
    allLabel: '全部歌手',
    label: '歌手篩選',
  }
)

const isCompactViewport = ref(false)
const isMenuOpen = ref(false)
const filterQuery = ref('')
const triggerRef = ref<HTMLButtonElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const menuStyle = ref<Record<string, string>>({})

const sortedArtists = computed(() =>
  [...props.artists].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'))
)

const visibleLimit = computed(() =>
  isCompactViewport.value ? props.mobileLimit : props.desktopLimit
)

const visibleArtists = computed(() => sortedArtists.value.slice(0, visibleLimit.value))
const overflowArtists = computed(() => sortedArtists.value.slice(visibleLimit.value))

const selectedOverflowArtist = computed(
  () => overflowArtists.value.find(a => a.name === selectedArtist.value) ?? null
)

const filteredOverflowArtists = computed(() => {
  const q = filterQuery.value.trim().toLowerCase()
  if (!q) return overflowArtists.value
  return overflowArtists.value.filter(a => a.name.toLowerCase().includes(q))
})

const updateMenuPosition = () => {
  if (!triggerRef.value || typeof window === 'undefined') return
  const rect = triggerRef.value.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const menuWidth = Math.min(248, viewportWidth - 16)
  const left = Math.max(8, Math.min(rect.left, viewportWidth - menuWidth - 8))
  const estimatedHeight = Math.min(300, overflowArtists.value.length * 38 + 56)
  const openUpward =
    viewportHeight - rect.bottom < estimatedHeight + 12 && rect.top > estimatedHeight + 12

  if (openUpward) {
    menuStyle.value = {
      left: `${left}px`,
      bottom: `${viewportHeight - rect.top + 6}px`,
      width: `${menuWidth}px`,
    }
  } else {
    menuStyle.value = {
      left: `${left}px`,
      top: `${rect.bottom + 6}px`,
      width: `${menuWidth}px`,
    }
  }
}

const openMenu = async () => {
  if (overflowArtists.value.length === 0) return
  filterQuery.value = ''
  isMenuOpen.value = true
  await nextTick()
  updateMenuPosition()
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: fine)').matches &&
    searchInputRef.value
  ) {
    searchInputRef.value.focus()
  }
}

const closeMenu = (restoreFocus = false) => {
  if (!isMenuOpen.value) return
  isMenuOpen.value = false
  if (restoreFocus) {
    nextTick(() => triggerRef.value?.focus())
  }
}

const toggleMenu = () => {
  if (isMenuOpen.value) {
    closeMenu()
  } else {
    openMenu()
  }
}

const selectArtist = (name: string) => {
  selectedArtist.value = name
  closeMenu()
}

const clearFilterQuery = () => {
  filterQuery.value = ''
  searchInputRef.value?.focus()
}

const handleOutsidePointerDown = (event: PointerEvent) => {
  if (!isMenuOpen.value) return
  const target = event.target as Node | null
  if (!target) return
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) return
  closeMenu()
}

const handleViewportChange = () => {
  if (isMenuOpen.value) {
    updateMenuPosition()
  }
}

let mqCompact: MediaQueryList | null = null

const syncCompactViewport = () => {
  if (typeof window === 'undefined') return
  isCompactViewport.value = window.matchMedia('(max-width: 639px)').matches
  if (isMenuOpen.value && overflowArtists.value.length === 0) {
    closeMenu()
  }
}

onMounted(() => {
  syncCompactViewport()
  mqCompact = window.matchMedia('(max-width: 639px)')
  mqCompact.addEventListener('change', syncCompactViewport)
  window.addEventListener('pointerdown', handleOutsidePointerDown)
  window.addEventListener('resize', handleViewportChange, { passive: true })
  window.addEventListener('scroll', handleViewportChange, { passive: true })
})

onBeforeUnmount(() => {
  mqCompact?.removeEventListener('change', syncCompactViewport)
  window.removeEventListener('pointerdown', handleOutsidePointerDown)
  window.removeEventListener('resize', handleViewportChange)
  window.removeEventListener('scroll', handleViewportChange)
})
</script>

<style scoped>
.artist-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.artist-more-wrap {
  position: relative;
}

.artist-more-trigger {
  gap: 4px;
}

.artist-more-chevron {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: var(--ink-muted);
}

.artist-more-trigger.is-open .artist-more-chevron {
  transform: rotate(180deg);
  color: var(--ink-primary);
}

.artist-more-trigger.is-active .artist-more-chevron {
  color: var(--accent);
}

@media (prefers-reduced-motion: no-preference) {
  .artist-more-chevron {
    transition:
      transform 0.16s ease,
      color 0.15s ease;
  }

  .artist-chip:active {
    transform: scale(0.97);
  }
}

@media (pointer: coarse) {
  .artist-chip {
    min-block-size: 40px;
  }
}
</style>

<style>
.artist-more-menu {
  position: fixed;
  z-index: 60;
  padding: 4px;
  background: var(--bg-elevated);
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-card);
  box-shadow: var(--cover-shadow);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.artist-more-search {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 2px 6px 4px;
  border-bottom: 1px solid var(--rule-strong);
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}

.artist-more-input {
  font-size: 13px;
  color: var(--ink-primary);
  outline: none;
  box-shadow: none;
}

.artist-more-input:focus,
.artist-more-input:focus-visible {
  outline: none;
  box-shadow: none;
}

.artist-more-input::-webkit-search-cancel-button,
.artist-more-input::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}

.artist-more-input::placeholder {
  color: var(--ink-muted);
}

.artist-more-clear {
  padding: 4px;
  border: 0;
  background: transparent;
  color: var(--ink-muted);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.artist-more-clear:hover {
  color: var(--ink-primary);
}

.artist-more-list {
  max-height: 240px;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.artist-more-option {
  width: 100%;
  min-block-size: 36px;
  padding: 6px 10px;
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

.artist-more-option.is-selected {
  color: var(--accent);
  background: var(--accent-soft);
  font-weight: 600;
}

.artist-more-option-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.artist-more-empty {
  margin: 0;
  padding: 12px 10px;
  font-size: 12px;
  text-align: center;
  color: var(--ink-muted);
}

@media (hover: hover) and (pointer: fine) {
  .artist-more-option:not(.is-selected):hover {
    background: var(--hover-surface);
  }
}

@media (pointer: coarse) {
  .artist-more-option {
    min-block-size: 42px;
  }
}
</style>
