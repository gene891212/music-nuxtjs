<template>
  <div class="relative min-h-screen overflow-x-clip">
    <NuxtRouteAnnouncer />
    <div class="hero-glow-bg" aria-hidden="true" />
    <div class="paper-grain" aria-hidden="true" />
    <AppHeader />
    <div class="relative z-[2]">
      <NuxtPage />
    </div>
  </div>
</template>

<script setup lang="ts">
useTheme()
</script>
