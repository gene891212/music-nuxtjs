<template>
  <UiSettingsMenu
    id="lyrics-view-settings"
    label="歌詞顯示設定"
    align="left"
    trigger-class="min-h-8 pl-3 pr-2.5 py-1 [@media(pointer:coarse)]:min-h-[38px]"
  >
    <div class="flex items-center justify-between gap-6">
      <span class="text-xs text-ink-muted">振假名</span>
      <UiSegmentedControl v-model="ruby" :options="SWITCH" label="振假名" />
    </div>
    <div class="flex items-center justify-between gap-6">
      <span class="text-xs text-ink-muted">字體</span>
      <UiSegmentedControl v-model="size" :options="SIZES" label="歌詞字體大小" />
    </div>
    <div class="flex items-center justify-between gap-6" title="播放時淡化其他句歌詞">
      <span class="text-xs text-ink-muted">聚焦</span>
      <UiSegmentedControl v-model="focus" :options="SWITCH" label="聚焦目前歌詞" />
    </div>
  </UiSettingsMenu>
</template>

<script setup lang="ts">
import type { LyricsDisplay } from '~/composables/useLyricsDisplay'

const ruby = defineModel<LyricsDisplay['ruby']>('ruby', { required: true })
const size = defineModel<LyricsDisplay['size']>('size', { required: true })
const focus = defineModel<LyricsDisplay['focus']>('focus', { required: true })

const SWITCH = [
  { value: 'on', label: '開' },
  { value: 'off', label: '關' },
] as const

const SIZES = [
  { value: 'md', label: '中' },
  { value: 'lg', label: '大' },
] as const
</script>
