<template>
  <header
    class="sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
    style="background-color: var(--bg-bar); border-color: var(--rule)"
  >
    <div
      class="max-w-[1320px] mx-auto px-4 sm:px-7 h-14 flex items-center justify-between md:grid md:grid-cols-[180px_1fr_auto] gap-3 sm:gap-5"
    >
      <NuxtLink
        to="/"
        class="inline-flex items-center gap-2 min-h-[36px] no-underline flex-shrink-0"
        style="color: var(--ink-primary)"
      >
        <span
          class="inline-flex h-4 w-4 overflow-hidden rounded-[var(--radius-control)]"
          aria-hidden="true"
        >
          <span class="w-1/3 h-full" style="background-color: var(--ink-primary); opacity: 0.85" />
          <span class="w-1/3 h-full" style="background-color: var(--accent)" />
          <span
            class="w-1/3 h-full"
            style="background-color: var(--ink-secondary); opacity: 0.45"
          />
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
          class="search-line relative flex items-center border-b transition-colors"
          style="border-color: var(--rule-strong)"
        >
          <Search
            class="w-4 h-4 mr-2 flex-shrink-0 pointer-events-none"
            :stroke-width="1.5"
            style="color: var(--ink-muted)"
            aria-hidden="true"
          />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="搜尋歌曲或歌手"
            class="header-search-input w-full h-9 bg-transparent text-sm outline-none border-0 focus:ring-0 px-0"
            style="color: var(--ink-primary)"
            aria-label="搜尋歌曲或歌手"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="p-1 bg-transparent border-0 cursor-pointer flex items-center justify-center transition-opacity hover:opacity-75"
            style="color: var(--ink-muted)"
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
          class="inline-flex items-center min-h-[36px] px-1 no-underline whitespace-nowrap transition-colors"
          :class="isSongsActive ? 'font-semibold' : 'hover:opacity-80'"
          :style="{
            color: isSongsActive ? 'var(--accent)' : 'var(--ink-secondary)',
          }"
        >
          曲庫
        </NuxtLink>

        <NuxtLink
          to="/concerts"
          class="inline-flex items-center min-h-[36px] px-1 no-underline whitespace-nowrap transition-colors"
          :class="isConcertsActive ? 'font-semibold' : 'hover:opacity-80'"
          :style="{
            color: isConcertsActive ? 'var(--accent)' : 'var(--ink-secondary)',
          }"
        >
          現場歌單
        </NuxtLink>

        <NuxtLink
          to="/upload"
          class="inline-flex items-center min-h-[36px] px-3 border rounded-[var(--radius-control)] no-underline whitespace-nowrap transition-colors text-xs"
          :class="isUploadActive ? 'font-semibold' : 'hover:opacity-85'"
          :style="{
            borderColor: isUploadActive ? 'var(--accent)' : 'var(--rule-strong)',
            backgroundColor: isUploadActive ? 'var(--accent-soft)' : 'transparent',
            color: isUploadActive ? 'var(--accent)' : 'var(--ink-primary)',
          }"
        >
          管理
        </NuxtLink>

        <button
          type="button"
          class="md:hidden inline-flex items-center justify-center min-w-[36px] min-h-[36px] w-9 h-9 rounded-[var(--radius-control)] border-0 bg-transparent cursor-pointer transition-opacity hover:opacity-75"
          :style="{
            color: mobileSearchOpen || searchQuery ? 'var(--accent)' : 'var(--ink-primary)',
          }"
          aria-label="搜尋曲目"
          :aria-expanded="mobileSearchOpen"
          @click="toggleMobileSearch"
        >
          <Search class="w-4 h-4" :stroke-width="1.5" />
        </button>

        <button
          type="button"
          class="inline-flex items-center justify-center min-w-[36px] min-h-[36px] w-9 h-9 rounded-[var(--radius-control)] border-0 bg-transparent cursor-pointer transition-opacity hover:opacity-75"
          style="color: var(--ink-primary)"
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
      class="md:hidden px-4 pb-2.5 pt-1 border-t"
      style="border-color: var(--rule)"
      role="search"
      @submit.prevent="handleSearchSubmit"
    >
      <div
        class="search-line relative flex items-center border-b"
        style="border-color: var(--rule-strong)"
      >
        <Search
          class="w-4 h-4 mr-2 flex-shrink-0 pointer-events-none"
          :stroke-width="1.5"
          style="color: var(--ink-muted)"
          aria-hidden="true"
        />
        <input
          ref="mobileInputRef"
          v-model="searchQuery"
          type="search"
          placeholder="搜尋歌曲或歌手"
          class="header-search-input w-full h-10 bg-transparent text-base outline-none border-0 focus:ring-0 px-0"
          style="color: var(--ink-primary)"
          aria-label="手機版搜尋歌曲或歌手"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="p-1.5 bg-transparent border-0 cursor-pointer flex items-center justify-center"
          style="color: var(--ink-muted)"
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
const isUploadActive = computed(() => route.path.startsWith('/upload'))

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
.header-search-input::-webkit-search-cancel-button,
.header-search-input::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}
</style>
