<template>
  <header
    class="sticky top-0 z-header border-b backdrop-blur-md transition-colors bg-bar"
    :class="isScrolled ? 'border-rule' : 'border-transparent'"
  >
    <div
      class="max-w-[1320px] mx-auto px-4 sm:px-7 h-14 flex items-center justify-between md:grid md:grid-cols-[180px_1fr_auto] gap-3 max-[359px]:gap-2 sm:gap-5"
      :class="{ 'max-md:invisible': mobileSearchOpen }"
    >
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-2 min-h-[36px] no-underline flex-shrink-0 text-ink"
      >
        <!-- The narrowest phones only have room for the name -->
        <span
          class="inline-flex max-[359px]:hidden h-4 w-4 overflow-hidden rounded-control"
          aria-hidden="true"
        >
          <span class="w-1/3 h-full bg-ink" style="opacity: 0.85" />
          <span class="w-1/3 h-full bg-accent" />
          <span class="w-1/3 h-full bg-ink-secondary" style="opacity: 0.45" />
        </span>
        <span class="font-editorial font-bold text-base tracking-[0.01em] whitespace-nowrap">
          {{ SITE_NAME }}
        </span>
      </NuxtLink>

      <!-- Desktop Center Editorial Search -->
      <form
        class="hidden md:block w-full max-w-[440px] justify-self-center"
        role="search"
        @submit.prevent="handleSearchSubmit"
      >
        <div
          class="search-line relative flex items-center border-b transition-colors border-rule-strong"
        >
          <Search
            class="w-4 h-4 mr-2 flex-shrink-0 pointer-events-none text-ink-muted"
            :stroke-width="1.5"
            aria-hidden="true"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="搜尋歌曲或歌手"
            class="header-search-input w-full h-9 bg-transparent text-sm outline-none border-0 focus:ring-0 px-0 text-ink"
            aria-label="搜尋歌曲或歌手"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="p-1 bg-transparent border-0 cursor-pointer flex items-center justify-center transition-opacity hover:opacity-75 text-ink-muted"
            aria-label="清除搜尋"
            @click="clearSearch"
          >
            <X class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
          </button>
        </div>
      </form>

      <nav
        class="flex items-center justify-end gap-3.5 max-[379px]:gap-2 sm:gap-5 text-sm flex-shrink-0"
        aria-label="主要導覽"
      >
        <NuxtLink
          to="/songs"
          class="inline-flex items-center h-14 px-1 no-underline whitespace-nowrap transition-colors"
          :class="navLinkClass(isSongsActive)"
        >
          曲庫
        </NuxtLink>

        <NuxtLink
          to="/concerts"
          class="inline-flex items-center h-14 px-1 no-underline whitespace-nowrap transition-colors"
          :class="navLinkClass(isConcertsActive)"
        >
          現場歌單
        </NuxtLink>

        <!-- On phones the last icon, not its touch area, lines up with the page edge -->
        <div
          class="flex items-center max-md:-ml-2 max-md:-mr-2.5 max-md:[@media(pointer:coarse)]:-mr-3.5"
        >
          <button
            ref="mobileSearchButtonRef"
            type="button"
            class="md:hidden inline-flex items-center justify-center w-9 h-9 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11 rounded-control border-0 bg-transparent cursor-pointer transition-opacity hover:opacity-75"
            :class="mobileSearchOpen || searchQuery ? 'text-accent' : 'text-ink'"
            aria-label="搜尋曲目"
            :aria-expanded="mobileSearchOpen"
            @click="openMobileSearch"
          >
            <Search class="w-4 h-4" :stroke-width="1.5" />
          </button>

          <button
            type="button"
            class="inline-flex items-center justify-center w-9 h-9 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11 rounded-control border-0 bg-transparent cursor-pointer transition-opacity hover:opacity-75 text-ink"
            title="切換亮暗主題"
            @click="toggleTheme"
          >
            <span class="theme-icon-moon">
              <Moon class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
              <span class="sr-only">切換為暗色模式</span>
            </span>
            <span class="theme-icon-sun">
              <Sun class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
              <span class="sr-only">切換為亮色模式</span>
            </span>
          </button>
        </div>
      </nav>
    </div>

    <!-- Mobile search takes over the header row, so the page below never moves -->
    <form
      v-if="mobileSearchOpen"
      class="md:hidden absolute inset-0 flex items-center gap-1 pl-4 sm:pl-7 pr-0.5 sm:pr-3.5"
      role="search"
      @submit.prevent="handleSearchSubmit"
      @keydown.escape="cancelMobileSearch"
    >
      <div class="search-line flex flex-1 min-w-0 items-center border-b border-rule-strong">
        <Search
          class="w-4 h-4 mr-2 flex-shrink-0 pointer-events-none text-ink-muted"
          :stroke-width="1.5"
          aria-hidden="true"
        />
        <input
          ref="mobileInputRef"
          v-model="searchQuery"
          type="search"
          enterkeyhint="search"
          placeholder="搜尋歌曲或歌手"
          class="header-search-input w-full h-10 bg-transparent text-base outline-none border-0 focus:ring-0 px-0 text-ink"
          aria-label="手機版搜尋歌曲或歌手"
        />
      </div>
      <button
        type="button"
        class="inline-flex items-center justify-center w-11 h-11 flex-shrink-0 rounded-control border-0 bg-transparent cursor-pointer transition-opacity hover:opacity-75 text-ink"
        aria-label="清除並關閉搜尋"
        @click="cancelMobileSearch"
      >
        <X class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
      </button>
    </form>
  </header>
</template>

<script setup lang="ts">
import { Moon, Search, Sun, X } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const { toggleTheme } = useTheme()
const { searchQuery, clearSearch } = useSongSearch()

const mobileSearchOpen = ref(false)
const mobileInputRef = ref<HTMLInputElement | null>(null)
const mobileSearchButtonRef = ref<HTMLButtonElement | null>(null)

// The bottom rule only shows once the page has scrolled under the header.
// The border itself is always there, so the header height never changes.
const isScrolled = ref(false)

const updateScrolled = () => {
  isScrolled.value = window.scrollY > 0
}

onMounted(() => {
  updateScrolled()
  window.addEventListener('scroll', updateScrolled, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScrolled)
})

const isSongsActive = computed(
  () => route.path.startsWith('/songs') || route.path.startsWith('/player')
)
const isConcertsActive = computed(() => route.path.startsWith('/concerts'))

// Colour only: the weight stays the same so neighbours never shift
const navLinkClass = (active: boolean) =>
  active ? 'text-accent' : 'text-ink-secondary hover:opacity-80'

const openMobileSearch = async () => {
  mobileSearchOpen.value = true
  await nextTick()
  mobileInputRef.value?.focus()
}

const cancelMobileSearch = async () => {
  clearSearch()
  mobileSearchOpen.value = false
  await nextTick()
  mobileSearchButtonRef.value?.focus()
}

// Opening a result or any other page puts the normal header back; search text only lives on /songs
watch(
  () => route.path,
  path => {
    mobileSearchOpen.value = false
    if (path !== '/songs') clearSearch()
  }
)

const handleSearchSubmit = () => {
  const trimmed = searchQuery.value.trim()
  mobileSearchOpen.value = false
  // /songs already filters while typing; everywhere else Enter opens the results there
  if (route.path !== '/songs') {
    router.push({
      path: '/songs',
      query: trimmed ? { q: trimmed } : undefined,
    })
  }
}
</script>

<style scoped>
/* Theme icon visibility synced with meta[name="color-scheme"] (zero hydration mismatch) */
.theme-icon-sun {
  display: none;
}

.theme-icon-moon {
  display: inline-flex;
}

@media (prefers-color-scheme: dark) {
  :root:not(:has(> head > meta[name='color-scheme'][content='light'])) .theme-icon-sun {
    display: inline-flex;
  }

  :root:not(:has(> head > meta[name='color-scheme'][content='light'])) .theme-icon-moon {
    display: none;
  }
}

:root:has(> head > meta[name='color-scheme'][content='dark']) .theme-icon-sun {
  display: inline-flex;
}

:root:has(> head > meta[name='color-scheme'][content='dark']) .theme-icon-moon {
  display: none;
}

.header-search-input::-webkit-search-cancel-button,
.header-search-input::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}
</style>
