<template>
  <div class="ui-seg" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="ui-seg-btn"
      :aria-pressed="modelValue === option.value"
      @click="modelValue = option.value"
    >
      <component
        :is="option.icon"
        v-if="option.icon"
        class="w-3.5 h-3.5 flex-shrink-0"
        aria-hidden="true"
      />
      <span>{{ option.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'

export interface SegmentedOption<T extends string = string> {
  value: T
  label: string
  icon?: Component
}

const modelValue = defineModel<T>({ required: true })

defineProps<{
  options: readonly SegmentedOption<T>[]
  label: string
}>()
</script>

<style scoped>
.ui-seg {
  display: inline-flex;
  align-items: stretch;
  border-radius: var(--radius-control);
}

.ui-seg-btn {
  position: relative;
  min-block-size: 32px;
  padding: 0 11px;
  border: 1px solid var(--rule-strong);
  background: transparent;
  font-size: 13px;
  line-height: 1.25;
  font-weight: 500;
  color: var(--ink-secondary);
  white-space: nowrap;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.ui-seg-btn:first-child {
  border-radius: var(--radius-control) 0 0 var(--radius-control);
}

.ui-seg-btn:last-child {
  border-radius: 0 var(--radius-control) var(--radius-control) 0;
}

.ui-seg-btn + .ui-seg-btn {
  margin-inline-start: -1px;
}

.ui-seg-btn[aria-pressed='true'] {
  z-index: 1;
  background-color: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 600;
}

.ui-seg-btn:focus-visible {
  z-index: 3;
}

@media (hover: hover) and (pointer: fine) {
  .ui-seg-btn:hover:not([aria-pressed='true']) {
    z-index: 2;
    border-color: var(--ink-primary);
    color: var(--ink-primary);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .ui-seg-btn {
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease,
      color 0.15s ease,
      transform 0.12s ease;
  }

  .ui-seg-btn:active {
    transform: scale(0.96);
  }
}

@media (pointer: coarse) {
  .ui-seg-btn {
    min-block-size: 44px;
  }
}
</style>
