<script setup lang="ts">
import type { Component } from 'vue'

withDefaults(
  defineProps<{
    variant?: 'primary' | 'stage' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'lg'
    icon?: Component
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'secondary', size: 'md', type: 'button', disabled: false, icon: undefined },
)

/** Botones táctiles: relieve inferior que baja al presionar (tc-press), salvo ghost. */
const variants = {
  primary: 'tc-press [--press:color-mix(in_srgb,var(--c-accent)_70%,black)] bg-accent text-accent-fg hover:brightness-110',
  stage: 'tc-press [--press:color-mix(in_srgb,var(--stage)_70%,black)] bg-stage text-stage-on hover:brightness-110',
  secondary: 'tc-press bg-surface text-text border border-border hover:border-accent',
  ghost: 'text-muted hover:text-text hover:bg-surface-2',
  danger: 'tc-press bg-surface text-danger border border-border hover:border-danger',
} as const
const sizes = { sm: 'h-8 px-3 text-sm gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-base gap-2' } as const
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="inline-flex shrink-0 items-center justify-center rounded-xl font-bold disabled:cursor-not-allowed disabled:opacity-50"
    :class="[variants[variant], sizes[size]]"
  >
    <component :is="icon" v-if="icon" class="size-4" aria-hidden="true" />
    <slot />
  </button>
</template>
