<script setup lang="ts">
import { computed, ref } from 'vue'
import { BookOpenText, Code, PanelLeftOpen } from 'lucide-vue-next'
import BaseTabs, { type TabItem } from '@/components/ui/BaseTabs.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'

/**
 * Práctica en 2 columnas: Lección (~42%, mín. 380px) | Taller (código arriba ~55%, resultado abajo ~45%).
 * ≥1100px: la Lección se puede contraer ("Ampliar editor").
 * <1100px (tablet/móvil): pestañas Lección | Código y Resultado. Todo queda montado (v-show)
 * para no perder el estado del editor al cambiar de pestaña.
 * Pantallas bajas o angostas (móvil): Código y Resultado se apilan con alto mínimo propio y la
 * columna se desplaza, para que el editor nunca quede de dos líneas.
 */
type Pane = 'lesson' | 'work'
const isDesktop = useMediaQuery('(min-width: 1100px)')
const pane = ref<Pane>('lesson')
const paneTabs: TabItem<Pane>[] = [
  { id: 'lesson', label: 'Lección', icon: BookOpenText },
  { id: 'work', label: 'Código y Resultado', icon: Code },
]
const lessonOpen = ref(true)
const gridStyle = computed(() =>
  isDesktop.value ? { gridTemplateColumns: lessonOpen.value ? 'minmax(380px, 42%) minmax(0, 1fr)' : '3rem minmax(0, 1fr)' } : {},
)
const show = (p: Pane): boolean => isDesktop.value || pane.value === p
</script>

<template>
  <div class="flex h-full min-h-0 flex-col gap-2 p-2">
    <BaseTabs v-if="!isDesktop" v-model="pane" :tabs="paneTabs" label="Paneles del taller" class="shrink-0" />

    <div class="grid min-h-0 flex-1 gap-2" :class="isDesktop ? '' : 'grid-cols-1'" :style="gridStyle">
      <div v-show="show('lesson')" class="min-h-0 min-w-0">
        <slot v-if="lessonOpen || !isDesktop" name="lesson" :collapsible="isDesktop" :collapse="() => (lessonOpen = false)" />
        <button
          v-else
          class="tc-card flex h-full w-12 flex-col items-center gap-2 rounded-2xl border border-border bg-surface pt-3 text-xs font-bold text-stage hover:bg-stage-soft"
          aria-label="Mostrar la lección"
          title="Mostrar la lección"
          @click="lessonOpen = true"
        >
          <PanelLeftOpen class="size-5" aria-hidden="true" />
          <span class="[writing-mode:vertical-rl]">Lección</span>
        </button>
      </div>

      <div v-show="show('work')" class="flex min-h-0 min-w-0 flex-col gap-2 overflow-y-auto">
        <div class="min-h-[min(34rem,85dvh)] flex-[55] [@media(min-width:768px)_and_(min-height:800px)]:min-h-0"><slot name="editor" /></div>
        <div class="min-h-[min(32rem,85dvh)] flex-[45] [@media(min-width:768px)_and_(min-height:800px)]:min-h-0"><slot name="result" /></div>
      </div>
    </div>
  </div>
</template>
