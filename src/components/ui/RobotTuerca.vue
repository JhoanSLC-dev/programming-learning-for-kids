<script setup lang="ts">
import { computed } from 'vue'
import { usePreferencesStore } from '@/stores/preferences'

/**
 * Tuerca, el robot del taller. Toma el color de la etapa donde aparece y lleva el accesorio
 * elegido en la Tienda. Es decorativo: lo que «dice» siempre va como texto al lado.
 */
const props = withDefaults(defineProps<{ mood?: 'feliz' | 'pensando' | 'fiesta' | 'animo'; accessory?: string }>(), { mood: 'feliz', accessory: undefined })
const prefs = usePreferencesStore()
const wears = computed(() => props.accessory ?? prefs.prefs.accessory)
</script>

<template>
  <svg viewBox="0 0 120 130" aria-hidden="true" class="tuerca" :data-mood="mood">
    <!-- Antena: una tuerca -->
    <path d="M60 28V16" stroke="var(--c-muted)" stroke-width="4" />
    <path d="M60 2l7 4v8l-7 4-7-4V6z" fill="var(--c-warning)" />
    <circle cx="60" cy="10" r="2.8" fill="var(--c-surface)" />
    <!-- Brazos -->
    <g fill="none" stroke="var(--c-muted)" stroke-width="7" stroke-linecap="round">
      <path :d="mood === 'fiesta' ? 'M36 98L20 78' : 'M36 96L22 108'" />
      <path :d="mood === 'fiesta' ? 'M84 98L100 78' : mood === 'pensando' ? 'M84 98L98 92L86 80' : 'M84 96L98 108'" />
    </g>
    <!-- Cuerpo y cabeza -->
    <rect x="34" y="84" width="52" height="36" rx="12" fill="var(--stage)" />
    <circle cx="60" cy="102" r="7" fill="var(--stage-on)" opacity=".9" />
    <path d="M60 97.5v9M55.5 102h9" stroke="var(--stage)" stroke-width="2.5" stroke-linecap="round" />
    <rect x="20" y="28" width="80" height="58" rx="20" fill="var(--stage)" />
    <rect x="13" y="48" width="9" height="18" rx="4.5" fill="var(--c-muted)" />
    <rect x="98" y="48" width="9" height="18" rx="4.5" fill="var(--c-muted)" />
    <rect x="29" y="37" width="62" height="40" rx="13" fill="var(--c-surface)" />
    <!-- Cara -->
    <g fill="var(--c-text)">
      <template v-if="mood === 'fiesta'">
        <path d="M39 55q5-8 10 0M71 55q5-8 10 0" fill="none" stroke="var(--c-text)" stroke-width="4" stroke-linecap="round" />
        <path d="M50 62h20a10 9 0 0 1-20 0z" />
      </template>
      <template v-else>
        <g class="ojos"><circle :cx="mood === 'pensando' ? 47 : 45" :cy="mood === 'pensando' ? 49 : 53" r="5" /><circle :cx="mood === 'pensando' ? 78 : 75" :cy="mood === 'pensando' ? 49 : 53" r="5" /></g>
        <path v-if="mood === 'pensando'" d="M54 67h11" stroke="var(--c-text)" stroke-width="4" stroke-linecap="round" />
        <path v-else d="M50 64q10 9 20 0" fill="none" stroke="var(--c-text)" stroke-width="4" stroke-linecap="round" />
      </template>
    </g>
    <g fill="var(--stage)" opacity=".35"><circle cx="37" cy="64" r="4" /><circle cx="83" cy="64" r="4" /></g>
    <!-- Accesorios -->
    <g v-if="wears === 'gorra'">
      <path d="M28 34a32 22 0 0 1 64 0z" fill="var(--c-danger)" />
      <path d="M78 34h30a8 8 0 0 0-8-7H80z" fill="var(--c-danger)" />
      <circle cx="60" cy="13" r="3.5" fill="var(--c-surface)" />
    </g>
    <g v-else-if="wears === 'mono'" fill="var(--c-danger)">
      <path d="M60 88l-16-8v16zM60 88l16-8v16z" /><circle cx="60" cy="88" r="4.5" />
    </g>
    <g v-else-if="wears === 'gafas'" fill="none" stroke="var(--c-text)" stroke-width="3.5">
      <circle cx="45" cy="53" r="11" /><circle cx="75" cy="53" r="11" /><path d="M56 53h8M34 51l-6-3M86 51l6-3" />
    </g>
    <g v-else-if="wears === 'audifonos'">
      <path d="M17 50C17 12 103 12 103 50" fill="none" stroke="var(--c-text)" stroke-width="5" />
      <rect x="9" y="44" width="15" height="26" rx="7" fill="var(--c-info)" /><rect x="96" y="44" width="15" height="26" rx="7" fill="var(--c-info)" />
    </g>
    <g v-else-if="wears === 'bufanda'" fill="var(--c-success)">
      <rect x="28" y="80" width="64" height="11" rx="5.5" /><path d="M72 88h13v26l-6.5-5-6.5 5z" />
    </g>
    <path v-else-if="wears === 'corona'" d="M36 32l-5-24 15 11L60 3l14 16L89 8l-5 24z" fill="var(--c-warning)" />
    <!-- Fiesta -->
    <g v-if="mood === 'fiesta'">
      <circle cx="10" cy="60" r="3" fill="var(--c-warning)" /><circle cx="112" cy="62" r="3" fill="var(--c-info)" />
      <rect x="6" y="36" width="6" height="6" fill="var(--c-success)" /><rect x="108" y="34" width="6" height="6" fill="var(--c-danger)" />
    </g>
  </svg>
</template>

<style scoped>
.ojos {
  transform-origin: 60px 53px;
  animation: parpadeo 5s infinite;
}
@keyframes parpadeo {
  0%, 95%, 100% { transform: scaleY(1); }
  97% { transform: scaleY(0.1); }
}
@media (prefers-reduced-motion: reduce) {
  .ojos { animation: none; }
}
</style>
