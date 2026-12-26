<template>
  <div class="relative min-h-screen overflow-x-clip">
    <div class="hero-glow-bg" aria-hidden="true" />
    <AppHeader />
    <main
      class="relative z-[2] max-w-[1320px] mx-auto px-4 sm:px-7 py-16 sm:py-24 flex justify-center"
    >
      <div class="error-card text-center space-y-4 p-8 max-w-md w-full">
        <p class="text-[13px] font-mono" style="color: var(--ink-muted)">
          {{ statusCode }} · {{ copy.eyebrow }}
        </p>
        <h1
          class="font-editorial text-2xl sm:text-3xl font-bold"
          style="color: var(--ink-primary); text-wrap: balance"
        >
          {{ copy.heading }}
        </h1>
        <p class="text-sm leading-relaxed" style="color: var(--ink-secondary)">
          {{ copy.body }}
        </p>
        <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            v-if="isNotFound"
            type="button"
            class="btn-editorial-primary"
            @click="leave(copy.primaryTo)"
          >
            {{ copy.primaryLabel }}
          </button>
          <button v-else type="button" class="btn-editorial-primary" @click="reload">
            重新整理
          </button>
          <button type="button" class="btn-editorial" @click="leave('/')">返回首頁</button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'
import type { PageErrorKind } from '~/utils/pageError'

const props = defineProps<{ error: NuxtError }>()

const statusCode = computed(() => props.error?.statusCode ?? 500)
const isNotFound = computed(() => statusCode.value === 404)
const kind = computed(
  () => (props.error?.data as { kind?: PageErrorKind } | undefined)?.kind ?? null
)

const copy = computed(() => {
  if (!isNotFound.value) {
    return {
      eyebrow: '系統錯誤',
      heading: '頁面暫時無法顯示',
      body: '伺服器出了點狀況，請稍後重新整理，或先回到首頁。',
      primaryLabel: '',
      primaryTo: '/',
    }
  }
  if (kind.value === 'song') {
    return {
      eyebrow: '找不到曲目檔案',
      heading: '這首曲目目前無法開啟',
      body: '該歌曲可能已被移除或網址有誤，請回到曲庫瀏覽其他雙語歌詞手帖。',
      primaryLabel: '瀏覽曲庫',
      primaryTo: '/songs',
    }
  }
  if (kind.value === 'concert') {
    return {
      eyebrow: '找不到演出紀錄',
      heading: '找不到這場演出紀錄',
      body: '該現場歌單可能已被刪除或編號無效，可以回到演出列表看看其他場次。',
      primaryLabel: '返回演出列表',
      primaryTo: '/concerts',
    }
  }
  return {
    eyebrow: '找不到頁面',
    heading: '這一頁不在手帖裡',
    body: '網址可能打錯了，或頁面已被移除。可以回到曲庫或首頁繼續瀏覽。',
    primaryLabel: '瀏覽曲庫',
    primaryTo: '/songs',
  }
})

const leave = (to: string) => clearError({ redirect: to })
const reload = () => {
  if (import.meta.client) window.location.reload()
}

// error.vue 取代 app.vue 渲染，主題 meta 需在這裡同步
const { themeMode } = useTheme()

useHead({
  title: () => `${copy.value.heading} - ${SITE_NAME}`,
  meta: [
    {
      name: 'color-scheme',
      content: computed(() => (themeMode.value === 'system' ? 'light dark' : themeMode.value)),
    },
    { name: 'robots', content: 'noindex' },
  ],
})
</script>

<style scoped>
.error-card {
  background: var(--bg-elevated);
  border: 1px solid var(--rule);
  border-radius: var(--radius-card);
}
</style>
