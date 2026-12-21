<template>
  <div class="relative min-h-screen overflow-x-clip">
    <NuxtRouteAnnouncer />
    <div class="page-veil" aria-hidden="true" />
    <AppHeader />
    <div class="relative z-[2]">
      <NuxtPage />
    </div>
  </div>
</template>

<script setup lang="ts">
const { themeMode } = useTheme()

useHead({
  meta: [
    {
      name: 'color-scheme',
      content: computed(() => (themeMode.value === 'system' ? 'light dark' : themeMode.value)),
    },
  ],
})
</script>
