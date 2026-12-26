<template>
  <div
    :role="state === 'error' ? 'alert' : state === 'loading' ? 'status' : undefined"
    :aria-busy="state === 'loading' || undefined"
    v-bind="{
      ...$attrs,
      class: cn(
        'text-center',
        size === 'page' ? 'py-20' : 'py-10',
        state !== 'loading' && 'px-6 border rounded-card',
        state === 'error' && 'bg-elevated border-rule-strong',
        state === 'empty' && 'border-rule',
        $attrs.class as ClassValue
      ),
    }"
  >
    <p v-if="state === 'loading'" class="text-xs font-mono text-ink-muted">
      {{ title || message || '載入中…' }}
    </p>
    <div v-else class="space-y-3">
      <h2
        v-if="title"
        :class="
          size === 'page'
            ? 'font-editorial text-xl font-bold text-ink'
            : 'text-sm font-semibold text-ink'
        "
      >
        {{ title }}
      </h2>
      <p
        v-if="message || $slots.default"
        class="text-sm max-w-md mx-auto"
        :class="state === 'error' && !title ? 'text-danger' : 'text-ink-secondary'"
      >
        <slot>{{ message }}</slot>
      </p>
      <div
        v-if="$slots.actions || canRetry"
        class="pt-1 flex flex-wrap items-center justify-center gap-2"
      >
        <UiButton v-if="canRetry" @click="emit('retry')">重新載入</UiButton>
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ClassValue } from 'clsx'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    state: 'loading' | 'error' | 'empty'
    title?: string
    message?: string
    size?: 'page' | 'section'
    // Declared so Vue exposes whether a @retry listener is attached
    onRetry?: () => void
  }>(),
  { size: 'section', title: undefined, message: undefined, onRetry: undefined }
)

const emit = defineEmits<{ retry: [] }>()

const canRetry = computed(() => props.state === 'error' && !!props.onRetry)
</script>
