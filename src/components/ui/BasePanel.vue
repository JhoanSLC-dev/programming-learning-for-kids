<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ title?: string; icon?: Component }>()
</script>

<template>
  <section class="tc-card flex min-h-0 flex-col rounded-2xl border border-border bg-surface">
    <header v-if="title || $slots.actions" class="flex items-center gap-2 border-b border-border px-4 py-2.5">
      <component :is="icon" v-if="icon" class="size-4 text-accent" aria-hidden="true" />
      <h2 v-if="title" class="text-sm font-bold">{{ title }}</h2>
      <div class="ml-auto flex items-center gap-1"><slot name="actions" /></div>
    </header>
    <div class="min-h-0 flex-1 overflow-auto"><slot /></div>
  </section>
</template>
