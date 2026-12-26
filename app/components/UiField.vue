<template>
  <div v-bind="{ ...$attrs, class: cn('space-y-1.5', $attrs.class as ClassValue) }">
    <div v-if="label || $slots.label" class="flex items-baseline justify-between gap-3">
      <label :for="props.for" class="block text-label font-mono text-ink-muted">
        <slot name="label">{{ label }}</slot>
        <span v-if="required" class="ml-0.5 text-danger" aria-hidden="true">*</span>
      </label>
      <slot name="aside" />
    </div>
    <slot :described-by="describedBy" />
    <p v-if="error" :id="messageId" class="text-xs text-danger" role="alert">{{ error }}</p>
    <p v-else-if="hint" :id="messageId" class="text-xs text-ink-muted">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import type { ClassValue } from 'clsx'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  label?: string
  for?: string
  hint?: string
  error?: string
  required?: boolean
}>()

const messageId = computed(() => (props.for ? `${props.for}-message` : undefined))
// Slot prop: bind it to the control as aria-describedby so the hint/error is announced
const describedBy = computed(() => (props.error || props.hint ? messageId.value : undefined))
</script>
