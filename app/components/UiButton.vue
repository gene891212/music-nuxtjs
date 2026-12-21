<template>
  <NuxtLink
    v-if="to !== undefined && !isDisabled"
    v-bind="{ ...$attrs, class: cn(classes, $attrs.class as ClassValue) }"
    :to="to"
    :aria-busy="loading || undefined"
  >
    <slot />
  </NuxtLink>
  <a
    v-else-if="(to !== undefined || href !== undefined) && isDisabled"
    v-bind="{ ...inertAttrs, class: cn(classes, $attrs.class as ClassValue) }"
    role="link"
    aria-disabled="true"
    :aria-busy="loading || undefined"
  >
    <slot />
  </a>
  <a
    v-else-if="href !== undefined"
    v-bind="{ ...$attrs, class: cn(classes, $attrs.class as ClassValue) }"
    :href="href"
    :aria-busy="loading || undefined"
  >
    <slot />
  </a>
  <button
    v-else
    v-bind="{ ...$attrs, class: cn(classes, $attrs.class as ClassValue) }"
    :type="type"
    :disabled="isDisabled"
    :aria-busy="loading || undefined"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
import type { ClassValue } from 'clsx'
import type { RouteLocationRaw } from 'vue-router'

defineOptions({ inheritAttrs: false })

type ButtonVariant = 'default' | 'primary' | 'accent' | 'soft' | 'danger' | 'ghost'
type ButtonSize = 'md' | 'sm'

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant
    size?: ButtonSize
    to?: RouteLocationRaw
    href?: string
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
  }>(),
  { variant: 'default', size: 'md', type: 'button', to: undefined, href: undefined }
)

// Styles live in main.css (@layer components, .btn-editorial*), the single source of truth,
// so utilities passed through `class` still win over them.
const VARIANTS: Record<ButtonVariant, string> = {
  default: 'btn-editorial',
  primary: 'btn-editorial-primary',
  accent: 'btn-editorial-accent',
  soft: 'btn-editorial-soft',
  danger: 'btn-editorial-danger',
  ghost: 'btn-editorial-ghost',
}

const isDisabled = computed(() => props.disabled || props.loading)

// A disabled link has no native `disabled`, so drop listeners (e.g. @click) to keep it inert
const attrs = useAttrs()
const inertAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => !/^on[A-Z]/.test(key)))
)

const classes = computed(() =>
  cn(VARIANTS[props.variant], props.size === 'sm' && 'btn-editorial-sm')
)
</script>
