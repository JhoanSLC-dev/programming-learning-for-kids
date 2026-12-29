<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Info, ScanEye, X } from 'lucide-vue-next'
import { SandboxHost, type ConsoleLine, type JsErrorInfo, type JsValue, type TreeNode } from '@/core/engines/sandbox'
import type { HttpRequest, HttpResponse } from '@/core/engines/http-sim'

/**
 * Con JavaScript: app.js, las cajas a vigilar y la memoria (localStorage) con la que arranca cada carga.
 * `fetcher` (Etapa 7): responde los fetch de la página con el servidor del laboratorio.
 */
export interface PreviewJs {
  code: string
  watch: string[]
  storage: Record<string, string>
  fetcher?: (request: HttpRequest) => Promise<HttpResponse | null>
}

/**
 * Vista previa en vivo.
 * - Sin JS: el iframe sandbox se crea una sola vez y cada cambio se pinta dentro del mismo
 *   documento (sin recargar), así no hay parpadeo al escribir.
 * - Con JS: cada cambio (tras una pausa) recarga la página para ejecutar app.js desde cero,
 *   como hace un navegador real. La memoria (localStorage) se lee al recargar, no en cada cambio.
 */
const props = withDefaults(
  defineProps<{ doc: string; blocked: string | null; xray?: boolean; xrayToggle?: boolean; highlight?: { line: number } | { node: number } | null; js?: PreviewJs | null }>(),
  { xray: false, xrayToggle: false, highlight: null, js: null },
)
const emit = defineEmits<{
  tree: [tree: TreeNode[]]
  hover: [line: number | null, node: number | null]
  reload: []
  console: [line: ConsoleLine]
  jsError: [error: JsErrorInfo]
  state: [state: Record<string, JsValue>]
  storage: [storage: Record<string, string>]
}>()

const host = ref<HTMLDivElement>()
const xrayOn = ref(props.xray)
const notice = ref<{ kind: 'link' | 'form'; text: string } | null>(null)
let sandbox: SandboxHost | null = null
let timer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  sandbox = new SandboxHost(host.value!, {
    onTree: (t) => emit('tree', t),
    onHover: (line, node) => emit('hover', line, node),
    onNotice: (kind, text) => (notice.value = { kind, text }),
    onConsole: (l) => emit('console', l),
    onJsError: (e) => emit('jsError', e),
    onState: (s) => emit('state', s),
    onStorage: (s) => emit('storage', s),
    onFetch: (r) => props.js?.fetcher?.(r) ?? Promise.resolve(null),
  })
  sandbox.frame.className = 'size-full border-0 bg-transparent'
  if (!props.blocked) paint()
  sandbox.setXray(xrayOn.value)
})

function paint(): void {
  if (!sandbox) return
  const js = props.js
  if (!js) return sandbox.render(props.doc)
  notice.value = null
  emit('reload')
  // Una carga que no responde (página muy pesada) no debe romper la vista previa.
  sandbox.load(props.doc, { js: js.code, watch: js.watch, storage: { ...js.storage } }).catch(() => undefined)
}
/** Recarga la página (con la memoria actual): lo que haría F5 en un navegador. */
function reload(): void {
  clearTimeout(timer)
  if (!props.blocked) paint()
}
defineExpose({ reload })
onBeforeUnmount(() => {
  clearTimeout(timer)
  sandbox?.destroy()
})

// Pintado con una pausa corta: mientras escribes no se repinta en cada tecla.
watch(
  () => [props.doc, props.blocked, props.js?.code] as const,
  ([, blocked]) => {
    clearTimeout(timer)
    if (!blocked) timer = setTimeout(paint, props.js ? 500 : 180)
  },
)
watch(
  () => props.highlight,
  (h) => sandbox?.highlight(h),
)
watch(
  () => props.xray,
  (on) => (xrayOn.value = on),
)
watch(xrayOn, (on) => {
  sandbox?.setXray(on)
  if (!on) emit('hover', null, null)
})
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div v-if="xrayToggle" class="flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs">
      <button
        class="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 transition"
        :class="xrayOn ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted hover:text-text'"
        :aria-pressed="xrayOn"
        title="Pasa el cursor por tu página para ver cada etiqueta"
        @click="xrayOn = !xrayOn"
      >
        <ScanEye class="size-3.5" aria-hidden="true" />Rayos X
      </button>
      <span class="text-muted">{{ xrayOn ? 'Pasa el cursor sobre tu página.' : 'Actívalo para ver las etiquetas.' }}</span>
    </div>
    <div class="relative min-h-0 flex-1">
      <div ref="host" class="absolute inset-0" :class="{ invisible: blocked }" />
      <div v-if="blocked" class="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">{{ blocked }}</div>
    </div>
    <div v-if="notice" class="flex items-start gap-2 border-t border-border bg-info/10 px-3 py-2 text-xs" role="status">
      <Info class="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden="true" />
      <p class="min-w-0 flex-1 break-words">
        <template v-if="notice.kind === 'link'">Este enlace llevaría a <span class="font-mono">{{ notice.text || '(vacío)' }}</span>. En la vista previa los enlaces no se abren.</template>
        <template v-else>Tu formulario enviaría: <span class="font-mono">{{ notice.text || '(ningún dato: ¿tus campos tienen name?)' }}</span></template>
      </p>
      <button class="rounded p-0.5 text-muted hover:text-text" aria-label="Cerrar aviso" @click="notice = null"><X class="size-3.5" aria-hidden="true" /></button>
    </div>
  </div>
</template>
