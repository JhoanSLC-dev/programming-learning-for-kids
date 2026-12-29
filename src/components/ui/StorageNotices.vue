<script setup lang="ts">
import { computed } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import BaseButton from './BaseButton.vue'
import { DAMAGED_PREFIX, flushPersistence, getKV, recovered, saveFailed } from '@/stores/persistence'
import { downloadJson } from '@/app/download'

/** Avisos de guardado: datos rescatados al abrir y fallos al guardar. */
const NAMES: Record<string, string> = { progress: 'tu progreso', preferences: 'tus ajustes', workspace: 'tus códigos', project: 'tu proyecto', creations: 'tus creaciones' }
const what = computed(() => recovered.value.map((r) => NAMES[r.key] ?? r.key).join(', '))
async function downloadCopies(): Promise<void> {
  const copies = await Promise.all(recovered.value.map(async (r) => [r.key, await getKV().get(DAMAGED_PREFIX + r.key)] as const))
  downloadJson(Object.fromEntries(copies), 'taller-datos-originales.json')
}
</script>

<template>
  <div>
  <div v-if="saveFailed" role="alert" class="flex flex-wrap items-center gap-2 border-b border-danger/40 bg-danger/10 px-4 py-2 text-sm">
    <TriangleAlert class="size-4 shrink-0 text-danger" aria-hidden="true" />
    <p class="min-w-0 flex-1">No pudimos guardar tus últimos cambios. No cierres esta página: descarga un respaldo en Ajustes.</p>
    <BaseButton size="sm" @click="flushPersistence()">Intentar otra vez</BaseButton>
  </div>
  <div v-if="recovered.length" role="status" class="flex flex-wrap items-center gap-2 border-b border-warning/40 bg-warning/10 px-4 py-2 text-sm">
    <TriangleAlert class="size-4 shrink-0 text-warning" aria-hidden="true" />
    <p class="min-w-0 flex-1">Una parte de {{ what }} estaba dañada. Rescatamos todo lo que se pudo y guardamos una copia del original.</p>
    <BaseButton size="sm" @click="downloadCopies">Descargar la copia</BaseButton>
    <BaseButton size="sm" variant="ghost" @click="recovered = []">Entendido</BaseButton>
  </div>
  </div>
</template>
