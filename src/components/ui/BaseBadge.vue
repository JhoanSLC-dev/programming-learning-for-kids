<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'action' | 'rescue' }>(), {
  tone: 'neutral',
})
const tones = {
  neutral: 'text-muted border-border',
  accent: 'text-accent border-accent/40 bg-accent/10',
  success: 'text-success border-success/40 bg-success/10',
  warning: 'text-warning border-warning/40 bg-warning/10',
  danger: 'text-danger border-danger/40 bg-danger/10',
  info: 'text-info border-info/40 bg-info/10',
  action: 'text-action border-action/40 bg-action/10',
  rescue: 'text-rescue border-rescue/40 bg-rescue/10',
} as const
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium" :class="tones[tone]">
    <slot />
  </span>
</template>
