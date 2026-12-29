<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'

export interface TabItem<V extends string> {
  id: V
  label: string
  icon?: Component
}
const props = defineProps<{ tabs: TabItem<T>[]; label: string }>()
const active = defineModel<T>({ required: true })

/** Patrón ARIA tabs: flechas izquierda/derecha mueven la selección. */
function onKey(e: KeyboardEvent): void {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
  const i = props.tabs.findIndex((t) => t.id === active.value)
  const n = props.tabs.length
  const next = props.tabs[(i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n]
  if (!next) return
  active.value = next.id
  const el = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-tab="${next.id}"]`)
  el?.focus()
}
</script>

<template>
  <div role="tablist" :aria-label="label" class="flex gap-1 overflow-x-auto" @keydown="onKey">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      role="tab"
      :data-tab="tab.id"
      :aria-selected="tab.id === active"
      :tabindex="tab.id === active ? 0 : -1"
      class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition"
      :class="tab.id === active ? 'bg-surface-2 text-text' : 'text-muted hover:text-text'"
      @click="active = tab.id"
    >
      <component :is="tab.icon" v-if="tab.icon" class="size-4" aria-hidden="true" />
      {{ tab.label }}
    </button>
  </div>
</template>
