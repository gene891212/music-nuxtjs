<template>
  <component
    :is="as"
    v-bind="{ ...$attrs, class: cn(BASE, WIDTHS[width], $attrs.class as ClassValue) }"
  >
    <slot />
  </component>
</template>

<script setup lang="ts">
import type { ClassValue } from 'clsx'

defineOptions({ inheritAttrs: false })

type PageWidth = 'wide' | 'form' | 'editor'

withDefaults(defineProps<{ width?: PageWidth; as?: string }>(), {
  width: 'wide',
  as: 'main',
})

const BASE = 'block w-full mx-auto px-4 sm:px-7 pt-8 sm:pt-10 pb-20'

const WIDTHS: Record<PageWidth, string> = {
  wide: 'max-w-[1320px]',
  form: 'max-w-4xl',
  editor: 'max-w-[1440px]',
}
</script>
