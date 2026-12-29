<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { BookOpenText, Code, FlaskConical, PanelLeftOpen } from 'lucide-vue-next'
import BaseTabs, { type TabItem } from '@/components/ui/BaseTabs.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'

/**
 * Práctica: Lección | Editor + Resultado. El Resultado nunca queda fuera de la pantalla:
 * - Escritorio alto: Lección (~42%) | Editor arriba y Resultado abajo.
 * - Escritorio bajo (portátiles pequeños): Editor y Resultado en pestañas; con la Lección
 *   contraída, lado a lado.
 * - Tablet: pestañas Lección | Código y Resultado (apilados).
 * - Celular o tablet baja: pestañas Lección | Código | Resultado.
 * Todo queda montado (v-show) para no perder el estado del editor.
 * `focus`: qué panel conviene mirar ahora (cambia al ejecutar); `focusKey` lo vuelve a pedir.
 */
export type Pane = 'lesson' | 'editor' | 'result'
/** 'ready': deja el Código a mano sin sacar de la Lección a quien la está leyendo. */
export type Focus = Pane | 'ready'
const props = withDefaults(defineProps<{ focus?: Focus | null; focusKey?: number }>(), { focus: null, focusKey: 0 })
const isDesktop = useMediaQuery('(min-width: 1100px)')
const isShort = useMediaQuery('(max-height: 799px)')
const isPhone = useMediaQuery('(max-width: 767px)')
const lessonOpen = ref(true)
/** Editor y Resultado no caben juntos: se alternan. */
const single = computed(() => (isDesktop.value ? isShort.value && lessonOpen.value : isPhone.value || isShort.value))
const sideBySide = computed(() => isDesktop.value && isShort.value && !lessonOpen.value)

const pane = ref<Pane>('lesson')
const work = ref<'editor' | 'result'>('editor')
function open(p: Pane): void {
  pane.value = p
  if (p !== 'lesson') work.value = p
}
watch(
  () => [props.focus, props.focusKey] as const,
  ([p]) => {
    if (p === 'ready') work.value = 'editor'
    else if (p) open(p)
  },
  { immediate: true },
)

const LESSON: TabItem<Pane> = { id: 'lesson', label: 'Lección', icon: BookOpenText }
const EDITOR: TabItem<Pane> = { id: 'editor', label: 'Código', icon: Code }
const RESULT: TabItem<Pane> = { id: 'result', label: 'Resultado', icon: FlaskConical }
const tabs = computed(() => (single.value ? [LESSON, EDITOR, RESULT] : [LESSON, { ...EDITOR, label: 'Código y Resultado' }]))
const activeTab = computed<Pane>({ get: () => (!single.value && pane.value === 'result' ? 'editor' : pane.value), set: open })
const activeWork = computed<Pane>({ get: () => work.value, set: open })

const gridStyle = computed(() => (isDesktop.value ? { gridTemplateColumns: lessonOpen.value ? 'minmax(380px, 42%) minmax(0, 1fr)' : '3rem minmax(0, 1fr)' } : {}))
const showLesson = computed(() => isDesktop.value || pane.value === 'lesson')
const showWork = computed(() => isDesktop.value || pane.value !== 'lesson')
const showPart = (p: 'editor' | 'result'): boolean => !single.value || work.value === p
</script>

<template>
  <div class="flex h-full min-h-0 flex-col gap-2 p-2">
    <BaseTabs v-if="!isDesktop" v-model="activeTab" :tabs="tabs" label="Paneles del taller" class="shrink-0" />

    <div class="grid min-h-0 flex-1 gap-2" :class="isDesktop ? '' : 'grid-cols-1'" :style="gridStyle">
      <div v-show="showLesson" class="min-h-0 min-w-0">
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

      <div v-show="showWork" class="flex min-h-0 min-w-0 gap-2" :class="sideBySide ? 'flex-row' : 'flex-col'">
        <BaseTabs v-if="isDesktop && single" v-model="activeWork" :tabs="[EDITOR, RESULT]" label="Código o resultado" class="shrink-0" />
        <div v-show="showPart('editor')" class="min-h-0 min-w-0 flex-[55]"><slot name="editor" /></div>
        <div v-show="showPart('result')" class="flex min-h-0 min-w-0 flex-[45] flex-col gap-2">
          <slot v-if="single" name="summary" :back="() => open(isDesktop ? 'editor' : 'lesson')" :back-label="isDesktop ? 'Volver al código' : 'Ir a la Lección'" />
          <div class="min-h-0 flex-1"><slot name="result" /></div>
        </div>
      </div>
    </div>
  </div>
</template>
