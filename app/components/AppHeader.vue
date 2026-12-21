<template>
  <header
    class="sticky top-0 z-header border-b backdrop-blur-md transition-colors bg-bar border-rule"
  >
    <div
      class="max-w-[1320px] mx-auto px-4 sm:px-7 h-14 flex items-center justify-between md:grid md:grid-cols-[180px_1fr_auto] gap-3 sm:gap-5"
    >
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-2 min-h-[36px] no-underline flex-shrink-0 text-ink"
      >
        <span class="inline-flex h-4 w-4 overflow-hidden rounded-control" aria-hidden="true">
          <span class="w-1/3 h-full bg-ink" style="opacity: 0.85" />
          <span class="w-1/3 h-full bg-accent" />
          <span class="w-1/3 h-full bg-ink-secondary" style="opacity: 0.45" />
        </span>
        <span class="font-editorial font-bold text-base tracking-[0.04em]">音帖</span>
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
        class="flex items-center justify-end gap-2 sm:gap-5 text-sm flex-shrink-0"
        aria-label="主要導覽"
      >
        <NuxtLink
          to="/songs"
          class="inline-flex items-center min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-1 no-underline whitespace-nowrap transition-colors"
          :class="
            isSongsActive ? 'font-semibold text-accent' : 'text-ink-secondary hover:opacity-80'
          "
        >
          曲庫
        </NuxtLink>

        <NuxtLink
          to="/concerts"
          class="inline-flex items-center min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-1 no-underline whitespace-nowrap transition-colors"
          :class="
            isConcertsActive ? 'font-semibold text-accent' : 'text-ink-secondary hover:opacity-80'
          "
        >
          現場歌單
        </NuxtLink>

        <button
          type="button"
          class="md:hidden inline-flex items-center justify-center w-9 h-9 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11 rounded-control border-0 bg-transparent cursor-pointer transition-opacity hover:opacity-75"
          :class="mobileSearchOpen || searchQuery ? 'text-accent' : 'text-ink'"
          aria-label="搜尋曲目"
          :aria-expanded="mobileSearchOpen"
          @click="toggleMobileSearch"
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
      </nav>
    </div>

    <!-- Mobile Collapsible Search Bar -->
    <form
      v-if="mobileSearchOpen"
      class="md:hidden px-4 pb-2.5 pt-1 border-t border-rule"
      role="search"
      @submit.prevent="handleSearchSubmit"
    >
      <div class="search-line relative flex items-center border-b border-rule-strong">
        <Search
          class="w-4 h-4 mr-2 flex-shrink-0 pointer-events-none text-ink-muted"
          :stroke-width="1.5"
          aria-hidden="true"
        />
        <input
          ref="mobileInputRef"
          v-model="searchQuery"
          type="search"
          placeholder="搜尋歌曲或歌手"
          class="header-search-input w-full h-10 bg-transparent text-base outline-none border-0 focus:ring-0 px-0 text-ink"
          aria-label="手機版搜尋歌曲或歌手"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="min-w-[44px] min-h-[40px] -mr-2 bg-transparent border-0 cursor-pointer flex items-center justify-center text-ink-muted"
          aria-label="清除搜尋"
          @click="clearSearch"
        >
          <X class="w-4 h-4" :stroke-width="1.5" aria-hidden="true" />
        </button>
      </div>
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

const isSongsActive = computed(
  () => route.path.startsWith('/songs') || route.path.startsWith('/player')
)
const isConcertsActive = computed(() => route.path.startsWith('/concerts'))

const toggleMobileSearch = async () => {
  mobileSearchOpen.value = !mobileSearchOpen.value
  if (mobileSearchOpen.value) {
    await nextTick()
    mobileInputRef.value?.focus()
  }
}

const handleSearchSubmit = () => {
  const trimmed = searchQuery.value.trim()
  if (route.path !== '/' && route.path !== '/songs') {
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
