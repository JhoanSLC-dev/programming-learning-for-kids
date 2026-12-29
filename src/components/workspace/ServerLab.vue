<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowDown, DatabaseBackup, OctagonX, RotateCw, Send, Server } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import TablesView from './TablesView.vue'
import type { SqlTable } from '@/core/engines/sql'
import type { ErrorRule } from '@/core/curriculum/schema'
import type { JsValue } from '@/core/engines/sandbox'
import { HTTP_METHODS, serverError, type HttpExchange, type HttpMethod, type HttpRequest, type ServerErrorInfo } from '@/core/engines/http-sim'
import { translateError } from '@/core/errors/translate'
import type { ServerView } from '@/stores/workspace'

/**
 * Laboratorio del servidor: tú eres el cliente. Armas una petición (método + ruta + cuerpo),
 * la envías y ves viajar la respuesta (código de estado + datos) y lo que el servidor escribió.
 * `client: 'page'` (Etapa 7): quien pide es tu página con fetch; no hay formulario.
 * `db`: tablas iniciales de la base del servidor (sin `db`, el servidor no tiene base).
 */
const props = withDefaults(defineProps<{ view: ServerView; demo?: HttpRequest; blocked: string | null; rules: ErrorRule[]; client?: 'form' | 'page'; db?: SqlTable[] | null }>(), {
  demo: () => ({ method: 'GET', path: '/' }),
  client: 'form',
  db: undefined,
})
const emit = defineEmits<{ send: [req: HttpRequest]; restart: []; resetDb: [] }>()
const who = computed(() => (props.client === 'page' ? 'tu página' : 'tú'))
const hasDb = computed(() => props.db !== undefined)
const pane = ref<'log' | 'tablas'>('log')
const PANES = [
  { id: 'log', label: 'Peticiones' },
  { id: 'tablas', label: 'Base de datos' },
] as const

const method = ref<HttpMethod>(props.demo.method)
const path = ref(props.demo.path)
const bodyText = ref(props.demo.body === undefined ? '{\n  \n}' : JSON.stringify(props.demo.body, null, 2))
watch(
  () => props.demo,
  (d) => {
    method.value = d.method
    path.value = d.path
    bodyText.value = d.body === undefined ? '{\n  \n}' : JSON.stringify(d.body, null, 2)
  },
)
const hasBody = computed(() => method.value === 'POST' || method.value === 'PUT')
const bodyError = computed(() => {
  if (!hasBody.value) return null
  try {
    JSON.parse(bodyText.value)
    return null
  } catch {
    return 'Ese cuerpo no es JSON válido: los textos van entre comillas dobles y cada dato se separa con coma.'
  }
})
const pathError = computed(() => (path.value.startsWith('/') && !/\s/.test(path.value) ? null : 'La ruta empieza con / y no lleva espacios, como /tareas/1'))
const canSend = computed(() => !props.blocked && !bodyError.value && !pathError.value && props.view.status !== 'starting')

function send(): void {
  if (!canSend.value) return
  const req: HttpRequest = { method: method.value, path: path.value }
  if (hasBody.value) req.body = JSON.parse(bodyText.value) as JsValue
  emit('send', req)
}
/** Atajo: una ruta del servidor rellena el formulario (los :parámetros se cambian por 1). */
function useRoute(r: { method: HttpMethod; path: string }): void {
  method.value = r.method
  path.value = r.path.replace(/:\w+/g, '1')
}

const STATUS: Record<string, { label: string; dot: string }> = {
  off: { label: 'Servidor apagado', dot: 'bg-muted' },
  starting: { label: 'Encendiendo…', dot: 'bg-warning' },
  on: { label: 'Encendido', dot: 'bg-success' },
  error: { label: 'Detenido por un error', dot: 'bg-danger' },
}
const status = computed(() => STATUS[props.view.status]!)
const port = computed(() => props.view.info?.port ?? 3000)

const MEANING: Record<number, string> = {
  200: 'OK: todo salió bien',
  201: 'Creado: se guardó algo nuevo',
  204: 'Listo, sin datos que mostrar',
  400: 'Petición incorrecta: faltan datos o están mal',
  401: 'Falta identificarse',
  403: 'Prohibido',
  404: 'No encontrado',
  500: 'Error del servidor',
}
const meaning = (s: number): string => MEANING[s] ?? (s < 300 ? 'Salió bien' : s < 500 ? 'Problema con la petición' : 'Problema en el servidor')
const tone = (s: number): string => (s < 300 ? 'bg-success/15 text-success' : s < 500 ? 'bg-warning/20 text-warning' : 'bg-danger/15 text-danger')
const showBody = (ex: HttpExchange): string => {
  const r = ex.response
  if (!r || r.kind === 'empty') return ''
  return typeof r.body === 'string' && r.kind === 'text' ? r.body : JSON.stringify(r.body, null, 2)
}
const human = (e: ServerErrorInfo) => translateError(serverError(e), props.rules)
const startError = computed(() => props.view.info?.error ?? null)

const box = ref<HTMLDivElement>()
watch(
  () => props.view.log.length,
  () => void nextTick(() => box.value?.scrollTo({ top: box.value.scrollHeight })),
)
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- Estado del servidor -->
    <div class="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2 text-sm">
      <Server class="size-4 text-stage" aria-hidden="true" />
      <span class="inline-flex items-center gap-1.5 font-bold" role="status">
        <span class="size-2.5 rounded-full" :class="status.dot" aria-hidden="true" />{{ status.label }}
      </span>
      <span v-if="view.status === 'on'" class="font-mono text-xs text-muted">localhost:{{ port }}</span>
      <span v-else-if="view.status === 'off'" class="text-xs text-muted">{{ client === 'page' ? 'Se enciende solo cuando tu página hace fetch.' : 'Pulsa Ejecutar para encenderlo.' }}</span>
      <div v-if="hasDb" role="radiogroup" aria-label="Qué ver del servidor" class="flex rounded-xl border border-border bg-surface-2 p-0.5 text-xs font-bold">
        <button
          v-for="p in PANES"
          :key="p.id"
          role="radio"
          :aria-checked="pane === p.id"
          class="rounded-lg px-2.5 py-0.5"
          :class="pane === p.id ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text'"
          @click="pane = p.id"
        >
          {{ p.label }}
        </button>
      </div>
      <BaseButton
        class="ml-auto"
        size="sm"
        :icon="RotateCw"
        :disabled="view.status === 'off' || view.status === 'starting' || !!blocked"
        :title="view.status === 'off' ? (client === 'page' ? 'El servidor se enciende cuando tu página le pide algo' : 'Primero enciende el servidor con Ejecutar') : hasDb ? 'Apaga y enciende el servidor: la memoria se borra, la base de datos no' : 'Apaga y enciende el servidor: olvida todo lo que tenía en memoria'"
        @click="emit('restart')"
      >
        Reiniciar servidor
      </BaseButton>
    </div>

    <!-- Base de datos del servidor -->
    <div v-if="hasDb && pane === 'tablas'" class="min-h-28 flex-1 overflow-auto p-3">
      <p v-if="blocked" class="text-sm text-muted">{{ blocked }}</p>
      <TablesView v-else :base="db ?? null" :now="view.tables" :title="view.tables ? 'Así está la base del servidor' : 'Datos iniciales de la base'">
        <div class="flex flex-wrap items-center gap-2">
          <p class="min-w-0 flex-1 text-sm text-muted">{{ view.tables ? 'Cada petición puede cambiarla. Reiniciar el servidor no la borra.' : 'Cuando el servidor se encienda verás aquí cómo cambia.' }}</p>
          <BaseButton size="sm" :icon="DatabaseBackup" :disabled="view.status === 'off' || view.status === 'starting'" :title="view.status === 'off' ? 'El servidor está apagado' : 'Enciende un servidor nuevo con los datos iniciales de la lección'" @click="emit('resetDb')">
            Volver a los datos iniciales
          </BaseButton>
        </div>
      </TablesView>
    </div>

    <!-- Registro de peticiones -->
    <div v-else ref="box" class="min-h-28 flex-1 space-y-2 overflow-auto p-3" role="log" aria-label="Peticiones y respuestas">
      <p v-if="blocked" class="text-sm text-muted">{{ blocked }}</p>
      <p v-else-if="!view.log.length" class="text-sm text-muted">{{ client === 'page' ? 'Aquí verás cada petición que tu página le hace al servidor y lo que responde.' : 'Aquí verás cada petición que llega a tu servidor y lo que responde.' }}</p>
      <div v-if="view.info?.console.length" class="rounded-xl border border-border bg-surface-2 px-3 py-2 font-mono text-xs">
        <p class="mb-1 font-sans font-bold text-muted">Mensajes al encender</p>
        <p v-for="(l, i) in view.info.console" :key="i" class="whitespace-pre-wrap break-words">› {{ l.text }}</p>
      </div>
      <div v-if="startError" class="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2" role="alert">
        <p class="flex items-center gap-1.5 font-bold text-danger"><OctagonX class="size-4 shrink-0" aria-hidden="true" />{{ human(startError).title }}</p>
        <p class="mt-0.5 text-sm">{{ human(startError).explanation }}</p>
        <p class="mt-0.5 text-sm text-muted">Pista: {{ human(startError).hint }}</p>
      </div>
      <template v-for="(entry, i) in view.log" :key="i">
        <p v-if="entry.kind === 'event'" class="text-center text-xs font-semibold text-muted">— {{ entry.text }} —</p>
        <article v-else class="tc-pop rounded-xl border border-border bg-surface">
          <header class="flex flex-wrap items-center gap-2 px-3 pt-2">
            <span class="rounded-md bg-stage-soft px-1.5 py-0.5 font-mono text-xs font-bold text-stage">{{ entry.exchange.request.method }}</span>
            <span class="font-mono text-sm">{{ entry.exchange.request.path }}</span>
            <span class="text-xs text-muted">{{ who }} → servidor</span>
          </header>
          <pre v-if="entry.exchange.request.body !== undefined" class="mx-3 mt-1 overflow-auto rounded-lg bg-surface-2 px-2 py-1 font-mono text-xs">{{ JSON.stringify(entry.exchange.request.body) }}</pre>
          <div v-for="(l, j) in entry.exchange.console" :key="j" class="mx-3 mt-1 font-mono text-xs text-muted">› {{ l.text }}<span v-if="l.line"> (línea {{ l.line }})</span></div>
          <div class="flex items-center gap-2 px-3 pt-1.5 text-xs text-muted"><ArrowDown class="size-3.5" aria-hidden="true" />servidor → {{ who }}</div>
          <div v-if="entry.exchange.response" class="px-3 pb-2 pt-1">
            <p class="flex flex-wrap items-center gap-2">
              <span class="rounded-md px-1.5 py-0.5 font-mono text-sm font-bold" :class="tone(entry.exchange.response.status)">{{ entry.exchange.response.status }}</span>
              <span class="text-sm font-semibold">{{ meaning(entry.exchange.response.status) }}</span>
              <span v-if="entry.exchange.response.kind === 'json'" class="text-xs text-muted">datos JSON</span>
            </p>
            <pre v-if="showBody(entry.exchange)" class="mt-1 max-h-48 overflow-auto rounded-lg bg-surface-2 px-2 py-1 font-mono text-sm">{{ showBody(entry.exchange) }}</pre>
          </div>
          <p v-else class="px-3 pb-2 pt-1 text-sm text-muted">Sin respuesta.</p>
          <div v-if="entry.exchange.error" class="mx-3 mb-2 rounded-lg border border-danger/40 bg-danger/10 px-2 py-1.5" role="alert">
            <p class="flex items-center gap-1.5 text-sm font-bold text-danger"><OctagonX class="size-4 shrink-0" aria-hidden="true" />{{ human(entry.exchange.error).title }}</p>
            <p class="mt-0.5 text-sm">{{ human(entry.exchange.error).explanation }}</p>
            <p class="mt-0.5 text-sm text-muted">Pista: {{ human(entry.exchange.error).hint }}</p>
          </div>
        </article>
      </template>
    </div>

    <!-- Nueva petición -->
    <form v-if="client === 'form'" class="space-y-2 border-t border-border bg-surface-2/50 px-3 py-2" aria-label="Enviar una petición" @submit.prevent="send">
      <div v-if="view.info?.routes.length" class="flex items-center gap-1.5 text-xs max-sm:overflow-x-auto sm:flex-wrap">
        <span class="shrink-0 text-muted">Rutas de tu servidor:</span>
        <button
          v-for="r in view.info.routes"
          :key="`${r.method} ${r.path}`"
          type="button"
          class="shrink-0 rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono hover:border-stage"
          :title="`Usar ${r.method} ${r.path}`"
          @click="useRoute(r)"
        >
          {{ r.method }} {{ r.path }}
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <label class="sr-only" for="srv-method">Método</label>
        <select id="srv-method" v-model="method" class="h-9 rounded-lg border border-border bg-surface px-2 font-mono text-sm font-bold">
          <option v-for="m in HTTP_METHODS" :key="m" :value="m">{{ m }}</option>
        </select>
        <div class="flex h-9 min-w-40 flex-1 items-center rounded-lg border border-border bg-surface font-mono text-sm pointer-coarse:h-11">
          <span class="pl-2 text-muted" aria-hidden="true">localhost:{{ port }}</span>
          <label class="sr-only" for="srv-path">Ruta</label>
          <input id="srv-path" v-model="path" class="h-full min-w-0 flex-1 bg-transparent px-1 outline-none" spellcheck="false" autocomplete="off" />
        </div>
        <BaseButton type="submit" variant="stage" size="sm" :icon="Send" :disabled="!canSend" :title="blocked ?? 'Enviar la petición a tu servidor'">Enviar</BaseButton>
      </div>
      <div v-if="hasBody">
        <label for="srv-body" class="text-xs font-semibold text-muted">Cuerpo (datos JSON que viajan con la petición)</label>
        <textarea id="srv-body" v-model="bodyText" rows="2" class="mt-0.5 w-full rounded-lg border border-border bg-surface px-2 py-1 font-mono text-sm" spellcheck="false" />
      </div>
      <p v-if="pathError || bodyError" class="text-xs font-semibold text-danger" role="alert">{{ pathError ?? bodyError }}</p>
    </form>
  </div>
</template>
