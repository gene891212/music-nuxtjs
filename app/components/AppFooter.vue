<template>
  <!-- A quiet tonal band, not a rule, sets the footer apart from the page -->
  <footer class="relative z-[2] bg-band-b">
    <p class="flex items-center justify-center gap-2 px-4 py-4">
      <span class="inline-flex h-3.5 w-3.5 overflow-hidden rounded-control" aria-hidden="true">
        <span class="w-1/3 h-full bg-ink" style="opacity: 0.85" />
        <span class="w-1/3 h-full bg-accent" />
        <span class="w-1/3 h-full bg-ink-secondary" style="opacity: 0.45" />
      </span>
      <span class="font-editorial font-bold text-sm tracking-[0.01em] text-ink">
        {{ SITE_NAME }}
      </span>
      <span class="font-mono text-xs text-ink-muted">by {{ SITE_AUTHOR }}</span>
    </p>
  </footer>
</template>
