<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowRightLeft, Bot, Box, Database, Eye, FlaskConical, HardDrive, Network, PanelRightClose, SquareTerminal, Variable, Workflow } from 'lucide-vue-next'
import type { Component } from 'vue'
import BasePanel from '@/components/ui/BasePanel.vue'
import BaseTabs, { type TabItem } from '@/components/ui/BaseTabs.vue'
import LabConsole from './LabConsole.vue'
import VariableInspector from './VariableInspector.vue'
import RobotStage from './RobotStage.vue'
import JsBridge from './JsBridge.vue'
import WebPreview, { type PreviewJs } from './WebPreview.vue'
import JsLab, { type PageServerLab } from './JsLab.vue'
import ServerLab from './ServerLab.vue'
import SqlLab from './SqlLab.vue'
import DomTree from './DomTree.vue'
import BoxLab from './BoxLab.vue'
import type { ErrorRule, LabTab, RobotConfigData } from '@/core/curriculum/schema'
import type { TreeNode } from '@/core/engines/sandbox'
import type { ExecView, ServerView } from '@/stores/workspace'
import type { HttpRequest } from '@/core/engines/http-sim'
import type { SqlInspection, SqlTable } from '@/core/engines/sql'

export interface WebLab {
  doc: string
  css: string
  file: 'html' | 'css' | 'js'
  boxSelector?: string
  /** La página ejecuta JavaScript: el laboratorio pasa a Vista previa + Consola/Memoria/localStorage. */
  js: PreviewJs | null
  rules: ErrorRule[]
  storageScope: 'project' | 'lesson'
  /** Etapa 7: la página habla con un servidor (pestañas Red y Base de datos). */
  server?: PageServerLab | null
}
const props = defineProps<{
  tabs: LabTab[]
  exec: ExecView | null
  code: string
  robot: RobotConfigData | null
  web: WebLab | null
  /** Motivo por el que la vista previa aún no se muestra (predicción PRIMM pendiente). */
  previewBlocked: string | null
  /** Línea del editor bajo el puntero: resalta su elemento en la vista previa. */
  editorLine: number | null
  collapsible?: boolean
  /** La lección ya se logró: la consola ofrece volver a ver la salida. */
  lessonDone?: boolean
  /** Primeros bloques de la Etapa 1: la consola ofrece Vista burbujas (por defecto). */
  bubbles?: boolean
  /** Etapa 1: Cajas de memoria solo cuando el programa usa variables (ver showsMemory). */
  showMemory?: boolean
  /** Recién llegado de Adivina: resalta el resultado real. */
  highlight?: boolean
  /** Lección de servidor: el laboratorio es la Red HTTP (peticiones y respuestas). */
  server?: { view: ServerView; demo: HttpRequest; rules: ErrorRule[]; db?: SqlTable[] | null } | null
  /** Lección de SQL: el laboratorio son tus Tablas (resultados y cambios). */
  sql?: { base: SqlTable[] | null; run: SqlInspection | null; rules: ErrorRule[] } | null
}>()
const emit = defineEmits<{ collapse: []; hoverLine: [line: number | null]; submit: [text: string]; updateCss: [css: string]; rerun: []; storage: [storage: Record<string, string>]; send: [req: HttpRequest]; restart: []; resetDb: [] }>()

/** Consola + Variables: se muestran juntas (cajas arriba, consola abajo), nunca escondidas en pestañas. */
const split = computed(() => props.tabs.includes('console') && props.tabs.includes('variables'))
const visibleTabs = computed(() => (split.value ? props.tabs.filter((t) => t !== 'variables') : props.tabs))

const tree = ref<TreeNode[]>([])
const treeHover = ref<number | null>(null)
const highlight = computed(() =>
  treeHover.value !== null ? { node: treeHover.value } : props.web?.file === 'html' && props.editorLine ? { line: props.editorLine } : null,
)
function onTreeHover(node: TreeNode | null): void {
  treeHover.value = node?.i ?? null
  emit('hoverLine', node?.start ?? null)
}

/** Herramientas del laboratorio; las que aún no existen muestran en qué fase llegan. */
const CATALOG: Record<LabTab, { label: string; icon: Component; phase: number | null; blurb: string }> = {
  console: { label: 'Consola', icon: SquareTerminal, phase: null, blurb: '' },
  variables: { label: 'Variables', icon: Variable, phase: null, blurb: '' },
  escenario: { label: 'Escenario', icon: Bot, phase: null, blurb: '' },
  puente: { label: 'Puente a JS', icon: ArrowRightLeft, phase: null, blurb: '' },
  preview: { label: 'Vista previa', icon: Eye, phase: null, blurb: '' },
  dom: { label: 'Rayos X', icon: Workflow, phase: null, blurb: '' },
  box: { label: 'Caja CSS', icon: Box, phase: null, blurb: '' },
  storage: { label: 'localStorage', icon: HardDrive, phase: null, blurb: '' },
  network: { label: 'Red HTTP', icon: Network, phase: null, blurb: '' },
  sql: { label: 'Tablas', icon: Database, phase: null, blurb: '' },
}

const items = computed<TabItem<LabTab>[]>(() =>
  visibleTabs.value.map((id) => ({ id, label: split.value && id === 'console' ? 'Memoria y consola' : CATALOG[id].label, icon: CATALOG[id].icon })),
)
const active = ref<LabTab>(props.tabs.includes('escenario') ? 'escenario' : (props.tabs[0] ?? 'console'))
watch(
  () => props.tabs,
  (tabs) => {
    if (tabs.includes('escenario')) active.value = 'escenario'
    else if (!tabs.includes(active.value)) active.value = tabs[0] ?? 'console'
  },
)
// Cuando el programa pide un dato, la consola pasa al frente.
watch(
  () => props.exec?.inputRequest,
  (req) => {
    if (req && props.tabs.includes('console')) active.value = 'console'
  },
)
const current = computed(() => CATALOG[active.value])
const bubbleView = ref(true)
const showBubbles = computed(() => props.bubbles === true && bubbleView.value)
const VIEWS = [
  { id: true, label: 'Vista burbujas' },
  { id: false, label: 'Consola' },
] as const
</script>

<template>
  <BasePanel title="Resultado" :icon="FlaskConical" class="h-full transition-shadow" :class="highlight ? 'ring-4 ring-stage/40' : ''">
    <template v-if="collapsible" #actions>
      <button class="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-text" aria-label="Ocultar laboratorio" @click="emit('collapse')">
        <PanelRightClose class="size-4" aria-hidden="true" />
      </button>
    </template>
    <ServerLab
      v-if="server"
      :view="server.view"
      :demo="server.demo"
      :blocked="previewBlocked"
      :rules="server.rules"
      :db="server.db"
      @send="emit('send', $event)"
      @restart="emit('restart')"
      @reset-db="emit('resetDb')"
    />
    <SqlLab v-else-if="sql" :base="sql.base" :run="sql.run" :blocked="previewBlocked" :rules="sql.rules" />
    <JsLab
      v-else-if="web?.js"
      :doc="web.doc"
      :js="web.js"
      :blocked="previewBlocked"
      :rules="web.rules"
      :storage-scope="web.storageScope"
      :server="web.server"
      @restart="emit('restart')"
      @reset-db="emit('resetDb')"
      @storage="emit('storage', $event)"
      @hover-line="emit('hoverLine', $event)"
    />
    <div v-else class="flex h-full flex-col">
      <BaseTabs v-if="items.length > 1" v-model="active" :tabs="items" label="Herramientas del laboratorio" class="border-b border-border px-2 py-1.5" />
      <div role="tabpanel" :aria-label="current.label" class="min-h-0 flex-1">
        <div v-if="active === 'console' && split" class="flex h-full" :class="showMemory ? 'flex-col sm:flex-row' : 'flex-col'">
          <section v-if="showMemory" class="tc-pop flex min-h-0 flex-col border-border max-sm:flex-[2] max-sm:border-b sm:w-[40%] sm:border-r" aria-label="Cajas de memoria">
            <h3 class="px-3 pt-2.5 text-xs font-semibold uppercase tracking-wide text-variable">Cajas de memoria (variables)</h3>
            <VariableInspector class="min-h-0 flex-1" :frames="exec?.frames ?? null" />
          </section>
          <section class="flex min-h-0 flex-[3] flex-col sm:flex-1" aria-label="Consola">
            <div class="flex items-center gap-2 px-3 pt-2">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-muted">{{ showBubbles ? 'Conversación' : 'Consola' }}</h3>
              <div v-if="bubbles" role="radiogroup" aria-label="Cómo ver la salida" class="ml-auto flex rounded-xl border border-border bg-surface-2 p-0.5 text-xs font-bold">
                <button
                  v-for="v in VIEWS"
                  :key="v.label"
                  role="radio"
                  :aria-checked="bubbleView === v.id"
                  class="rounded-lg px-2.5 py-0.5"
                  :class="bubbleView === v.id ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text'"
                  @click="bubbleView = v.id"
                >
                  {{ v.label }}
                </button>
              </div>
            </div>
            <LabConsole class="min-h-0 flex-1" :bubbles="showBubbles" :exec="exec" :lesson-done="lessonDone" @hover-line="emit('hoverLine', $event)" @submit="emit('submit', $event)" @rerun="emit('rerun')" />
          </section>
        </div>
        <LabConsole v-else-if="active === 'console'" :exec="exec" :lesson-done="lessonDone" @hover-line="emit('hoverLine', $event)" @submit="emit('submit', $event)" @rerun="emit('rerun')" />
        <VariableInspector v-else-if="active === 'variables'" :frames="exec?.frames ?? null" />
        <div v-else-if="active === 'escenario' && robot" class="flex h-full flex-col">
          <RobotStage class="min-h-0 flex-[3]" :config="robot" :stage="exec?.stage ?? null" />
          <section v-if="split && showMemory" class="min-h-0 flex-[2] border-t border-border" aria-label="Cajas de memoria">
            <VariableInspector compact :frames="exec?.frames ?? null" />
          </section>
        </div>
        <JsBridge v-else-if="active === 'puente'" :code="code" />
        <WebPreview
          v-else-if="active === 'preview' && web"
          :doc="web.doc"
          :blocked="previewBlocked"
          :highlight="highlight"
          xray-toggle
          @hover="(line) => emit('hoverLine', line)"
        />
        <div v-else-if="active === 'dom' && web" class="flex h-full flex-col">
          <WebPreview class="min-h-0 flex-[3]" :doc="web.doc" :blocked="previewBlocked" :highlight="highlight" xray @tree="tree = $event" @hover="(line, node) => ((treeHover = node), emit('hoverLine', line))" />
          <div class="min-h-0 flex-[2] border-t border-border">
            <DomTree :tree="previewBlocked ? [] : tree" :active="treeHover" @hover="onTreeHover" />
          </div>
        </div>
        <div v-else-if="active === 'box' && web" class="flex h-full flex-col">
          <BoxLab v-if="web.file === 'css'" class="min-h-0 flex-[3]" :css="web.css" :default-selector="web.boxSelector" @update:css="emit('updateCss', $event)" />
          <p v-else class="p-3 text-sm text-muted">El Laboratorio de Caja maneja reglas de CSS: se activa en las lecciones donde editas estilos.</p>
          <WebPreview class="min-h-0 flex-[2] border-t border-border" :doc="web.doc" :blocked="previewBlocked" />
        </div>
        <div v-else class="grid h-full place-items-center p-6 text-center">
          <div class="max-w-xs space-y-2">
            <component :is="current.icon" class="mx-auto size-8 text-muted" aria-hidden="true" />
            <p class="font-medium">{{ current.label }}</p>
            <p class="text-sm text-muted">{{ current.blurb }}</p>
            <p class="text-xs text-muted">Se activa en la Fase {{ current.phase }}.</p>
          </div>
        </div>
      </div>
    </div>
  </BasePanel>
</template>
