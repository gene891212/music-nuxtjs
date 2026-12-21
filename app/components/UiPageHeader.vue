<template>
  <header
    class="pb-6 border-b border-rule flex flex-wrap items-end justify-between gap-x-6 gap-y-4"
  >
    <div class="min-w-0 space-y-2">
      <NuxtLink
        v-if="backTo"
        :to="backTo"
        class="inline-flex items-center gap-1.5 min-h-[24px] [@media(pointer:coarse)]:min-h-[44px] text-xs font-mono text-ink-secondary no-underline hover:text-ink hover:underline underline-offset-4"
      >
        <span aria-hidden="true">←</span>
        <span>{{ backLabel }}</span>
      </NuxtLink>
      <p v-if="eyebrow" class="text-label font-mono uppercase tracking-eyebrow text-ink-muted">
        {{ eyebrow }}
      </p>
      <h1
        :lang="titleLang"
        class="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-ink"
      >
        <slot name="title">{{ title }}</slot>
      </h1>
      <div v-if="$slots.default" class="max-w-2xl text-sm leading-relaxed text-ink-secondary">
        <slot />
      </div>
    </div>

    <div v-if="$slots.actions" :class="cn('flex flex-wrap items-center gap-2', actionsClass)">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
import type { ClassValue } from 'clsx'
import type { RouteLocationRaw } from 'vue-router'

withDefaults(
  defineProps<{
    eyebrow?: string
    title?: string
    backTo?: RouteLocationRaw
    backLabel?: string
    titleLang?: string
    /** Extra classes for the #actions wrapper, e.g. "w-full sm:w-auto" */
    actionsClass?: ClassValue
  }>(),
  { backLabel: '返回' }
)
</script>
