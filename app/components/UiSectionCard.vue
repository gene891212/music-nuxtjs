<template>
  <section
    v-bind="{
      ...$attrs,
      class: cn(
        'bg-elevated border border-rule rounded-card p-5 sm:p-6 space-y-5',
        $attrs.class as ClassValue
      ),
    }"
  >
    <div
      v-if="eyebrow || title || $slots.actions"
      class="pb-3 border-b flex flex-wrap items-end justify-between gap-3"
    >
      <div class="min-w-0 space-y-1">
        <p v-if="eyebrow" class="text-label font-mono uppercase tracking-eyebrow text-ink-muted">
          {{ eyebrow }}
        </p>
        <h2 v-if="title" class="text-sm font-semibold text-ink">{{ title }}</h2>
      </div>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
import type { ClassValue } from 'clsx'

defineOptions({ inheritAttrs: false })

defineProps<{ eyebrow?: string; title?: string }>()
</script>
