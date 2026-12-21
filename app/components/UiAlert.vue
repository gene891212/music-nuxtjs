<template>
  <div
    :role="tone === 'danger' ? 'alert' : 'status'"
    v-bind="{
      ...$attrs,
      class: cn(
        'px-3.5 py-3 border rounded-card text-xs leading-relaxed flex items-start justify-between gap-3',
        TONES[tone],
        $attrs.class as ClassValue
      ),
    }"
  >
    <div class="min-w-0 space-y-0.5">
      <p v-if="title" class="font-semibold">{{ title }}</p>
      <div><slot /></div>
    </div>
    <slot name="actions" />
  </div>
</template>

<script setup lang="ts">
import type { ClassValue } from 'clsx'

defineOptions({ inheritAttrs: false })

type AlertTone = 'danger' | 'accent' | 'neutral'

withDefaults(defineProps<{ tone?: AlertTone; title?: string }>(), { tone: 'neutral' })

const TONES: Record<AlertTone, string> = {
  danger: 'border-danger bg-danger-soft text-danger',
  accent: 'border-accent bg-accent-soft text-accent',
  neutral: 'border-rule-strong bg-band-b text-ink-secondary',
}
</script>
