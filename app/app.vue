<template>
  <div class="relative flex min-h-svh flex-col overflow-x-clip">
    <NuxtRouteAnnouncer />
    <AppHeader />
    <!-- Grows, so the footer sits at the bottom of the viewport on short pages -->
    <div class="relative z-[2] flex-1">
      <NuxtPage />
    </div>
    <AppFooter v-if="showFooter" />
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const { themeMode } = useTheme()

// The player fills the viewport and has no footer
const showFooter = computed(() => !route.path.startsWith('/player/'))

useHead({
  meta: [
    {
      name: 'color-scheme',
      content: computed(() => (themeMode.value === 'system' ? 'light dark' : themeMode.value)),
    },
  ],
})
</script>
