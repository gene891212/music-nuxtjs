<template>
  <div ref="rootRef" class="relative" @keydown.escape="close(true)">
    <UiButton :aria-expanded="open" aria-controls="song-view-settings" @click="open = !open">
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
      id="song-view-settings"
      role="group"
      aria-label="曲庫顯示設定"
      class="absolute right-0 top-full mt-2 z-popover w-max p-3 space-y-3 bg-elevated border border-rule-strong rounded-card shadow-[var(--cover-shadow)]"
    >
      <div class="flex items-center justify-between gap-4">
        <span class="text-xs text-ink-muted">版型</span>
        <UiSegmentedControl v-model="layout" :options="layoutOptions" label="曲庫版型" />
      </div>
      <div class="flex items-center justify-between gap-4">
        <span class="text-xs text-ink-muted">排序</span>
        <UiSegmentedControl v-model="sort" :options="sortOptions" label="曲庫排序方式" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="L extends string, S extends string">
import { ChevronDown, SlidersHorizontal } from 'lucide-vue-next'
import type { SegmentedOption } from '~/components/UiSegmentedControl.vue'

const layout = defineModel<L>('layout', { required: true })
const sort = defineModel<S>('sort', { required: true })

defineProps<{
  layoutOptions: readonly SegmentedOption<L>[]
  sortOptions: readonly SegmentedOption<S>[]
}>()

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const close = (restoreFocus = false) => {
  if (!open.value) return
  open.value = false
  if (restoreFocus) nextTick(() => rootRef.value?.querySelector('button')?.focus())
}

onClickOutside(rootRef, () => close())
</script>
