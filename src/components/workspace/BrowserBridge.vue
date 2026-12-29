<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Globe, Lock, Server, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import WebPreview, { type PreviewJs } from './WebPreview.vue'

/**
 * Pantalla puente al terminar la Etapa 4: el mismo proyecto en "tu navegador" (con tu
 * localStorage) y en "otro navegador" simulado (memoria vacía). Muestra por qué hace falta
 * un servidor para compartir datos.
 */
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ doc: string; js: PreviewJs; projectName: string; items: string }>()

const dialog = ref<HTMLDialogElement>()
watch(open, (v) => (v ? dialog.value?.showModal() : dialog.value?.close()))
onMounted(() => open.value && dialog.value?.showModal())
/** El otro navegador arranca sin nada guardado; tu navegador, con tu memoria de ahora. */
const mine = computed<PreviewJs>(() => ({ ...props.js, storage: { ...props.js.storage } }))
const other = computed<PreviewJs>(() => ({ ...props.js, storage: {} }))
const saved = computed(() => Object.keys(props.js.storage).length > 0)
const address = computed(() => `${props.projectName.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mi-proyecto'}.html`)
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto max-h-[calc(100%-2rem)] w-[min(64rem,calc(100%-2rem))] overflow-auto rounded-[var(--radius-panel)] border border-border bg-surface p-0 text-text backdrop:bg-black/60"
    aria-labelledby="puente-titulo"
    @close="open = false"
  >
    <header class="flex items-center border-b border-border px-5 py-3">
      <h2 id="puente-titulo" class="font-semibold">¿Y si abres tu proyecto en otro navegador?</h2>
      <button class="ml-auto rounded-md p-1 text-muted hover:text-text" aria-label="Cerrar" @click="open = false">
        <X class="size-4" aria-hidden="true" />
      </button>
    </header>
    <div v-if="open" class="space-y-4 px-5 py-4">
      <p class="text-sm">
        Tu catálogo funciona: agregas, borras y al recargar todo sigue ahí. Ahora imagina que una amiga abre tu página en su computadora…
      </p>
      <div class="grid gap-4 md:grid-cols-2">
        <figure v-for="side in (['mine', 'other'] as const)" :key="side" class="overflow-hidden rounded-lg border border-border">
          <figcaption class="flex items-center gap-2 border-b border-border bg-surface-2 px-3 py-1.5 text-xs">
            <span class="flex gap-1" aria-hidden="true">
              <span class="size-2.5 rounded-full bg-danger/60" /><span class="size-2.5 rounded-full bg-warning/60" /><span class="size-2.5 rounded-full bg-success/60" />
            </span>
            <span class="flex min-w-0 flex-1 items-center gap-1 rounded bg-surface px-2 py-0.5 font-mono text-muted">
              <Lock class="size-3 shrink-0" aria-hidden="true" /><span class="truncate">{{ address }}</span>
            </span>
            <span class="shrink-0 font-semibold" :class="side === 'mine' ? 'text-success' : 'text-rescue'">{{ side === 'mine' ? 'Tu navegador' : 'Otro navegador (simulado)' }}</span>
          </figcaption>
          <div class="h-64">
            <WebPreview :doc="doc" :js="side === 'mine' ? mine : other" :blocked="null" />
          </div>
          <p class="border-t border-border px-3 py-2 text-xs text-muted">
            <template v-if="side === 'other'">Mismo index.html, mismo app.js… pero su localStorage está vacío: no ve nada de lo que tú guardaste.</template>
            <template v-else-if="saved">Aquí están tus {{ items }}: tu localStorage los recuerda.</template>
            <template v-else>Tu localStorage todavía está vacío: agrega {{ items }} en la vista previa del laboratorio y vuelve a abrir esta ventana.</template>
          </p>
        </figure>
      </div>
      <div class="flex items-start gap-3 rounded-lg border border-info/40 bg-info/10 p-3 text-sm">
        <Globe class="mt-0.5 size-5 shrink-0 text-info" aria-hidden="true" />
        <p>
          <strong>localStorage vive dentro de cada navegador.</strong> Nadie más puede ver tus datos: ni tu amiga, ni tu otra computadora. Para que todas las personas vean
          el mismo catálogo, los datos tienen que guardarse en un lugar compartido: un <strong>servidor</strong>.
        </p>
      </div>
      <div class="flex items-start gap-3 rounded-lg border border-border bg-surface-2 p-3 text-sm">
        <Server class="mt-0.5 size-5 shrink-0 text-action" aria-hidden="true" />
        <p>En la Etapa 5 vas a crear tu propio servidor y conectar tu página con él. Tu catálogo dejará de ser solo tuyo.</p>
      </div>
    </div>
    <footer class="flex justify-end gap-2 border-t border-border px-5 py-3">
      <BaseButton variant="primary" @click="open = false">Entendido</BaseButton>
    </footer>
  </dialog>
</template>
