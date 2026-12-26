<template>
  <UiSettingsMenu id="song-view-settings" label="曲庫顯示設定">
    <div class="flex items-center justify-between gap-4">
      <span class="text-xs text-ink-muted">版型</span>
      <UiSegmentedControl v-model="layout" :options="layoutOptions" label="曲庫版型" />
    </div>
    <div class="flex items-center justify-between gap-4">
      <span class="text-xs text-ink-muted">排序</span>
      <UiSegmentedControl v-model="sort" :options="sortOptions" label="曲庫排序方式" />
    </div>
  </UiSettingsMenu>
</template>

<script setup lang="ts" generic="L extends string, S extends string">
import type { SegmentedOption } from '~/components/UiSegmentedControl.vue'

const layout = defineModel<L>('layout', { required: true })
const sort = defineModel<S>('sort', { required: true })

defineProps<{
  layoutOptions: readonly SegmentedOption<L>[]
  sortOptions: readonly SegmentedOption<S>[]
}>()
</script>
