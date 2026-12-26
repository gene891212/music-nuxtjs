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

// The button's only definition. `class` from the caller is merged last through cn(), so a
// conflicting utility (e.g. `px-2`, `w-full`) replaces the default instead of fighting it.
const BASE =
  'inline-flex items-center justify-center gap-2 min-h-9 [@media(pointer:coarse)]:min-h-[44px] ' +
  'px-4 py-2 text-[0.8125rem] leading-tight font-medium tracking-normal whitespace-nowrap no-underline ' +
  'border border-rule-strong rounded-control bg-transparent text-ink cursor-pointer ' +
  'transition-[border-color,background-color,color,opacity,transform] duration-[160ms] ease-[var(--ease-out)]'

const VARIANTS: Record<ButtonVariant, string> = {
  default: '',
  primary: 'px-5 font-semibold tracking-[0.01em] border-ink bg-ink text-canvas',
  accent: 'font-semibold tracking-[0.01em] border-accent bg-accent text-on-accent',
  soft: 'border-accent bg-accent-soft text-accent',
  danger: 'text-danger',
  ghost: 'border-transparent text-ink-secondary',
}

// Only on enabled buttons; `hover:` already means "devices that can hover" (hoverOnlyWhenSupported)
const INTERACTIVE: Record<ButtonVariant, string> = {
  default: 'hover:border-ink hover:bg-band-b',
  primary: 'hover:opacity-[0.88]',
  accent: 'hover:opacity-90',
  soft: 'hover:bg-accent/[0.16]',
  danger: 'hover:border-danger hover:bg-danger-soft',
  ghost: 'hover:bg-hover-surface hover:text-ink',
}

const SIZES: Record<ButtonSize, string> = {
  md: '',
  sm: 'min-h-[30px] px-2.5 py-1 text-[0.75rem] leading-tight gap-1.5',
}

const isDisabled = computed(() => props.disabled || props.loading)

// A disabled link has no native `disabled`, so drop listeners (e.g. @click) to keep it inert
const attrs = useAttrs()
const inertAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => !/^on[A-Z]/.test(key)))
)

const classes = computed(() =>
  cn(
    BASE,
    VARIANTS[props.variant],
    SIZES[props.size],
    isDisabled.value
      ? 'opacity-50 cursor-not-allowed'
      : [INTERACTIVE[props.variant], 'active:scale-[0.98]'],
    props.loading && 'cursor-progress'
  )
)
</script>
