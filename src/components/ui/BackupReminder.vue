<script setup lang="ts">
import { computed } from 'vue'
import { Save } from 'lucide-vue-next'
import BaseButton from './BaseButton.vue'
import { useBackup } from '@/composables/useBackup'
import { usePreferencesStore } from '@/stores/preferences'

/** Cada 10 lecciones logradas: los datos viven solo en este navegador, conviene llevarse una copia. */
const EVERY = 10
const prefs = usePreferencesStore()
const backup = useBackup()
const since = computed(() => backup.doneCount() - prefs.prefs.backupMark)
</script>

<template>
  <section v-if="since >= EVERY" class="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-info/40 bg-info/10 p-4" aria-label="Recordatorio de respaldo">
    <Save class="size-5 shrink-0 text-info" aria-hidden="true" />
    <p class="min-w-0 flex-1 text-sm"><strong>Lograste {{ since }} lecciones desde tu último respaldo.</strong> Todo vive solo en este navegador: guarda una copia por si se borra.</p>
    <BaseButton size="sm" variant="primary" @click="backup.exportBackup()">Guardar una copia</BaseButton>
    <BaseButton size="sm" variant="ghost" @click="backup.mark()">Ahora no</BaseButton>
  </section>
</template>
