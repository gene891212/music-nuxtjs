<template>
  <div ref="rootRef" class="relative" @keydown.escape="close(true)">
    <UiButton :class="triggerClass" :aria-expanded="open" :aria-controls="id" @click="open = !open">
      <SlidersHorizontal class="w-4 h-4 flex-shrink-0" :stroke-width="1.75" aria-hidden="true" />
      <span>顯示設定</span>
      <ChevronDown
        class="w-3.5 h-3.5 flex-shrink-0 text-ink-muted motion-safe:transition-transform motion-safe:duration-150"
        :class="{ 'rotate-180': open }"
        aria-hidden="true"
      />
    </UiButton>

    <div
      v-if="open"
      :id="id"
      ref="menuRef"
      role="group"
      :aria-label="label"
      class="absolute top-full mt-2 scroll-mb-4 z-popover w-max p-3 space-y-3 bg-elevated border border-rule-strong rounded-card shadow-[var(--cover-shadow)]"
      :class="align === 'left' ? 'left-0' : 'right-0'"
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronDown, SlidersHorizontal } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    id: string
    label: string
    align?: 'left' | 'right'
    triggerClass?: string
  }>(),
  { align: 'right', triggerClass: undefined }
)

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)

// Near the bottom edge the menu would open out of sight; does nothing when it already fits
watch(menuRef, menu => menu?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))

const close = (restoreFocus = false) => {
  if (!open.value) return
  open.value = false
  if (restoreFocus) nextTick(() => rootRef.value?.querySelector('button')?.focus())
}

onClickOutside(rootRef, () => close())
</script>
