<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { usePreferencesStore } from '@/stores/preferences'

const store = usePreferencesStore()
</script>

<template>
  <button
    class="rounded-lg p-2 text-muted transition hover:bg-surface-2 hover:text-text"
    :aria-label="store.prefs.colorMode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
    :title="store.prefs.colorMode === 'dark' ? 'Modo claro' : 'Modo oscuro'"
    @click="store.toggleColorMode()"
  >
    <Sun v-if="store.prefs.colorMode === 'dark'" class="size-4" aria-hidden="true" />
    <Moon v-else class="size-4" aria-hidden="true" />
  </button>
</template>
