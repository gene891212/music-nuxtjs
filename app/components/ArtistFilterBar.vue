<template>
  <div
    v-if="sortedArtists.length > 0"
    class="flex flex-wrap items-center gap-2"
    role="group"
    :aria-label="label"
  >
    <button
      type="button"
      class="artist-chip"
      :class="chipClass(selectedArtist === 'ALL')"
      :aria-pressed="selectedArtist === 'ALL'"
      @click="selectArtist('ALL')"
    >
      <span>{{ allLabel }}</span>
      <span class="font-mono opacity-75">({{ totalCount }})</span>
    </button>

    <button
      v-for="(artist, index) in inlineArtists"
      :key="artist.name"
      type="button"
      class="artist-chip"
      :class="[
        chipClass(selectedArtist === artist.name),
        { 'max-sm:hidden': index >= mobileLimit, 'sm:hidden': index >= desktopLimit },
      ]"
      :aria-pressed="selectedArtist === artist.name"
      @click="selectArtist(artist.name)"
    >
      <span lang="ja">{{ artist.name }}</span>
      <span class="font-mono opacity-75">({{ artist.count }})</span>
    </button>

    <div
      v-if="sortedArtists.length > Math.min(mobileLimit, desktopLimit)"
      class="relative"
      :class="{
        'max-sm:hidden': sortedArtists.length <= mobileLimit,
        'sm:hidden': sortedArtists.length <= desktopLimit,
      }"
    >
      <button
        ref="triggerRef"
        type="button"
        class="artist-chip"
        :class="chipClass(selectedOverflowArtist !== null)"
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
        <span v-if="selectedOverflowArtist" class="font-mono opacity-75">
          ({{ selectedOverflowArtist.count }})
        </span>
        <template v-else>
          <span class="font-mono opacity-75 sm:hidden">
            ({{ sortedArtists.length - mobileLimit }})
          </span>
          <span class="font-mono opacity-75 max-sm:hidden">
            ({{ sortedArtists.length - desktopLimit }})
          </span>
        </template>
        <ChevronDown
          class="w-3.5 h-3.5 flex-shrink-0 motion-safe:transition-[transform,color] motion-safe:duration-150"
          :class="[
            { 'rotate-180': isMenuOpen },
            selectedOverflowArtist ? 'text-accent' : isMenuOpen ? 'text-ink' : 'text-ink-muted',
          ]"
          aria-hidden="true"
        />
      </button>

      <Teleport to="body">
        <div
          v-if="isMenuOpen"
          ref="menuRef"
          role="listbox"
          aria-label="更多歌手清單"
          class="artist-more-menu fixed z-popover flex flex-col gap-1 p-1 bg-elevated border border-rule-strong rounded-card"
          :style="menuStyle"
          @keydown.escape.prevent="closeMenu(true)"
        >
          <div
            v-if="overflowArtists.length > 6"
            class="search-line flex items-center gap-2 mx-1.5 mt-0.5 mb-1 border-b border-rule-strong transition-[border-color,box-shadow] duration-150"
          >
            <Search
              class="w-3.5 h-3.5 flex-shrink-0 pointer-events-none text-ink-muted"
              aria-hidden="true"
            />
            <input
              ref="searchInputRef"
              v-model="filterQuery"
              type="search"
              placeholder="快速篩選歌手…"
              class="artist-more-input w-full h-8 px-0 bg-transparent border-0 text-sm text-ink placeholder:text-ink-muted outline-none focus:ring-0 focus-visible:outline-none"
              aria-label="快速篩選更多歌手"
            />
            <button
              v-if="filterQuery"
              type="button"
              class="artist-more-clear inline-flex items-center justify-center flex-shrink-0 p-1 border-0 bg-transparent text-ink-muted cursor-pointer"
              aria-label="清除歌手篩選"
              @click="clearFilterQuery"
            >
              <X class="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div class="flex flex-col gap-0.5 max-h-60 overflow-y-auto overscroll-contain">
            <button
              v-for="artist in filteredOverflowArtists"
              :key="artist.name"
              type="button"
              role="option"
              class="artist-more-option w-full min-h-9 [@media(pointer:coarse)]:min-h-[44px] flex items-center justify-between gap-2.5 px-2.5 py-1.5 border-0 rounded-control text-sm leading-[1.35] text-left cursor-pointer"
              :class="
                selectedArtist === artist.name
                  ? 'is-selected bg-accent-soft text-accent font-semibold'
                  : 'bg-transparent text-ink font-normal'
              "
              :aria-selected="selectedArtist === artist.name"
              @click="selectArtist(artist.name)"
            >
              <span lang="ja" class="truncate">{{ artist.name }}</span>
              <span class="inline-flex items-center gap-1.5 flex-shrink-0">
                <span class="text-label font-mono opacity-70">{{ artist.count }}</span>
                <Check
                  v-if="selectedArtist === artist.name"
                  class="w-3.5 h-3.5 flex-shrink-0"
                  aria-hidden="true"
                />
              </span>
            </button>

            <p
              v-if="filteredOverflowArtists.length === 0"
              class="m-0 px-2.5 py-3 text-xs text-center text-ink-muted"
            >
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

// Rendered for both widths and hidden by CSS, so the row is right before hydration.
// isCompactViewport only decides what the menu lists.
const inlineArtists = computed(() =>
  sortedArtists.value.slice(0, Math.max(props.mobileLimit, props.desktopLimit))
)
const overflowArtists = computed(() => sortedArtists.value.slice(visibleLimit.value))

const selectedOverflowArtist = computed(
  () => overflowArtists.value.find(a => a.name === selectedArtist.value) ?? null
)

const filteredOverflowArtists = computed(() => {
  const q = filterQuery.value.trim().toLowerCase()
  if (!q) return overflowArtists.value
  return overflowArtists.value.filter(a => a.name.toLowerCase().includes(q))
})

// Same type as UiSegmentedControl so the filter rows read as one family
const CHIP_BASE =
  'inline-flex items-center justify-center gap-[5px] min-h-9 px-[11px] text-[13px] leading-tight ' +
  'whitespace-nowrap border rounded-control cursor-pointer ' +
  'transition-[border-color,background-color,color] duration-[160ms] ease-[var(--ease-out)]'

const chipClass = (active: boolean) =>
  active
    ? `${CHIP_BASE} font-semibold border-accent bg-accent-soft text-accent`
    : `${CHIP_BASE} font-medium border-rule-strong bg-transparent text-ink-secondary hover:border-ink hover:text-ink`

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
  } else if (isMenuOpen.value) {
    // The trigger moves once the compact/full layout re-renders
    nextTick(updateMenuPosition)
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

<!-- Scoped: Vue keeps the scope attribute on teleported nodes, so the menu rules cannot leak. -->
<style scoped>
.artist-more-menu {
  box-shadow: var(--cover-shadow);
}

.artist-more-input::-webkit-search-cancel-button,
.artist-more-input::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}

@media (prefers-reduced-motion: no-preference) {
  .artist-chip:active {
    transform: scale(0.97);
  }
}

@media (hover: hover) and (pointer: fine) {
  .artist-more-clear:hover {
    color: var(--ink-primary);
  }

  .artist-more-option:not(.is-selected):hover {
    background: var(--hover-surface);
  }
}

@media (pointer: coarse) {
  .artist-chip {
    min-block-size: 44px;
  }
}
</style>
