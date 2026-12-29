<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { X } from 'lucide-vue-next'

const open = defineModel<boolean>({ required: true })
/** wide: tarjeta central ancha (guía "Aprende primero"). */
withDefaults(defineProps<{ title: string; wide?: boolean }>(), { wide: false })

const dialog = ref<HTMLDialogElement>()
watch(open, (v) => (v ? dialog.value?.showModal() : dialog.value?.close()))
// Puede nacer abierto (la guía "Aprende primero" al entrar a una lección nueva).
onMounted(() => {
  if (open.value) dialog.value?.showModal()
})
</script>

<template>
  <!-- <dialog> nativo: atrapa el foco, Escape cierra y es accesible sin librerías. -->
  <dialog
    ref="dialog"
    class="tc-card m-auto max-h-[calc(100%-2rem)] rounded-2xl border border-border bg-surface p-0 text-text backdrop:bg-black/55 backdrop:backdrop-blur-[2px]"
    :class="wide ? 'w-[min(46rem,calc(100%-2rem))]' : 'w-[min(32rem,calc(100%-2rem))]'"
    @close="open = false"
  >
    <header class="flex items-center border-b border-border px-5 py-3">
      <h2 class="font-bold">{{ title }}</h2>
      <button class="ml-auto rounded-lg p-1 text-muted hover:text-text" aria-label="Cerrar" @click="open = false">
        <X class="size-4" aria-hidden="true" />
      </button>
    </header>
    <div class="px-5 py-4"><slot /></div>
    <footer v-if="$slots.footer" class="flex justify-end gap-2 border-t border-border px-5 py-3"><slot name="footer" /></footer>
  </dialog>
</template>
