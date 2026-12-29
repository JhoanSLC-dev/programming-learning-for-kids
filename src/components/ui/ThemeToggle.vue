<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useColorMode } from '@/composables/useColorMode'
import { usePreferencesStore } from '@/stores/preferences'

const store = usePreferencesStore()
const mode = useColorMode()
</script>

<template>
  <button
    class="rounded-lg p-2 text-muted transition hover:bg-surface-2 hover:text-text"
    :aria-label="mode === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
    :title="mode === 'dark' ? 'Modo claro' : 'Modo oscuro'"
    @click="store.toggleColorMode()"
  >
    <Sun v-if="mode === 'dark'" class="size-4" aria-hidden="true" />
    <Moon v-else class="size-4" aria-hidden="true" />
  </button>
</template>
