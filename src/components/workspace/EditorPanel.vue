<script setup lang="ts">
import { computed, ref } from 'vue'
import { Code, FileCode2, Lock } from 'lucide-vue-next'
import BasePanel from '@/components/ui/BasePanel.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import CodeEditor, { type EditorLanguage, type LineMark } from './CodeEditor.vue'
import ErrorLens from './ErrorLens.vue'
import EditorOptions from './EditorOptions.vue'
import AssistPalette from './AssistPalette.vue'
import RunControls from './RunControls.vue'
import type { ScaffoldingLevel, Snippet } from '@/core/curriculum/schema'
import type { HumanError } from '@/core/errors/translate'
import type { ExecView } from '@/stores/workspace'
import { usePreferencesStore } from '@/stores/preferences'

const props = defineProps<{
  marks: LineMark[]
  levels: ScaffoldingLevel[]
  snippets: Snippet[]
  completions: string[]
  exec: ExecView | null
  runBlockedReason: string | null
  error: HumanError | null
  showHint: boolean
  isBoss: boolean
  language: EditorLanguage
  checking: boolean
  canReset: boolean
  /** Lecciones de ciclos: la velocidad queda a la vista junto a Ejecutar. */
  speedVisible: boolean
  /** Lecciones web: pestañas de archivos (index.html, styles.css, app.js). */
  files?: { id: 'html' | 'css' | 'js'; name: string; editable: boolean }[]
  /** Lección de servidor: Ejecutar enciende el servidor y lo revisa. */
  server?: boolean
}>()
const code = defineModel<string>({ required: true })
const level = defineModel<ScaffoldingLevel>('level', { required: true })
const activeFile = defineModel<'html' | 'css' | 'js'>('file', { default: 'html' })
const current = computed(() => props.files?.find((f) => f.id === activeFile.value) ?? null)
/** Solo el archivo principal lleva resaltados, errores y asistente (son de ese archivo). */
const isMain = computed(() => !props.files?.length || props.files.find((f) => f.id === activeFile.value)?.id === props.language)
const editorLanguage = computed<EditorLanguage>(() => (props.files?.length ? activeFile.value : props.language))
const emit = defineEmits<{ play: []; pause: []; step: []; restart: []; reset: []; requestHint: []; pointerLine: [line: number | null] }>()

const store = usePreferencesStore()
const editor = ref<InstanceType<typeof CodeEditor>>()
const confirmReset = ref(false)
</script>

<template>
  <BasePanel title="Editor" :icon="Code" class="h-full">
    <div class="flex h-full flex-col">
      <div class="flex items-start gap-1 border-b border-border px-2 py-2 sm:gap-2 sm:px-3">
        <RunControls
          class="min-w-0 flex-1"
          :exec="exec"
          :mode="server ? 'server' : language === 'sql' ? 'sql' : language === 'pseint' ? 'step' : 'check'"
          :checking="checking"
          :blocked-reason="runBlockedReason"
          :speed-visible="speedVisible"
          @play="emit('play')"
          @pause="emit('pause')"
          @step="emit('step')"
          @restart="emit('restart')"
        />
        <EditorOptions v-model:level="level" :levels="levels" :show-speed="language === 'pseint' && !speedVisible" :can-reset="canReset" @reset="confirmReset = true" />
      </div>
      <p v-if="runBlockedReason" class="border-b border-border bg-stage-soft px-3 py-2 text-sm font-medium text-stage">{{ runBlockedReason }}</p>
      <div v-if="files && files.length > 1" class="flex items-center gap-1 border-b border-border px-2 pt-1.5" role="tablist" aria-label="Archivos">
        <button
          v-for="f in files"
          :key="f.id"
          role="tab"
          class="inline-flex items-center gap-1.5 rounded-t-md border border-b-0 px-2.5 py-1 font-mono text-xs transition"
          :class="activeFile === f.id ? 'border-border bg-surface text-text' : 'border-transparent text-muted hover:text-text'"
          :aria-selected="activeFile === f.id"
          :title="f.editable ? `Editar ${f.name}` : `${f.name} es parte de la lección: puedes leerlo, no cambiarlo`"
          @click="activeFile = f.id"
        >
          <FileCode2 class="size-3.5" aria-hidden="true" />{{ f.name }}
          <Lock v-if="!f.editable" class="size-3" aria-hidden="true" />
        </button>
      </div>
      <p v-if="current && !current.editable" class="border-b border-border bg-surface-2 px-3 py-1.5 text-xs text-muted">
        Solo lectura: {{ current.name }} viene con la lección. Mira sus id y clases para usarlos desde tu código.
      </p>
      <slot />
      <AssistPalette v-if="store.prefs.workMode === 'asistido' && isMain" :snippets="snippets" @insert="(c, sel) => editor?.insertSnippet(c, sel)" />
      <CodeEditor
        ref="editor"
        v-model="code"
        :marks="isMain ? marks : []"
        :completions="completions"
        :autocomplete="store.prefs.workMode === 'libre'"
        :readonly="current ? !current.editable : false"
        :language="editorLanguage"
        :font-size="store.prefs.editorFontSize"
        label="Editor de código"
        class="min-h-0 flex-1"
        @pointer-line="emit('pointerLine', $event)"
      />
      <ErrorLens v-if="isMain" :error="error" :has-run="exec !== null && exec.status === 'done'" :show-hint="showHint" :is-boss="isBoss" @request-hint="emit('requestHint')" />
    </div>

    <BaseModal v-model="confirmReset" title="¿Volver al código inicial?">
      <p class="text-sm text-muted">Tu código de este nivel se reemplazará por el original. Tu progreso y los objetivos logrados se conservan.</p>
      <template #footer>
        <BaseButton variant="ghost" @click="confirmReset = false">Cancelar</BaseButton>
        <BaseButton variant="primary" @click="(emit('reset'), (confirmReset = false))">Volver al inicial</BaseButton>
      </template>
    </BaseModal>
  </BasePanel>
</template>
