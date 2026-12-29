<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Box, Code2, GitBranch, Keyboard, MessageSquare, Plus, Puzzle, Repeat, Wand2, X } from 'lucide-vue-next'
import type { Component } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import type { Snippet } from '@/core/curriculum/schema'
import { fillSnippet } from '@/data/stages/pseint-snippets'

/**
 * Modo Asistido: cada bloque escribe código real en el mismo buffer del editor.
 * Los bloques con `guide` abren un asistente: campos rellenables, la línea armada en vivo
 * y qué significa cada pieza antes de insertarla.
 */
const props = defineProps<{ snippets: Snippet[] }>()
const emit = defineEmits<{ insert: [code: string, select?: string] }>()

const openLabel = ref<string | null>(null)
const values = reactive<Record<string, string>>({})
const current = computed(() => props.snippets.find((s) => s.label === openLabel.value && s.guide) ?? null)
const preview = computed(() => (current.value ? fillSnippet(current.value, values) : ''))

/**
 * Piezas de colores por categoría (PSeInt): Salida verde, Variables violeta, Lectura azul,
 * Decisiones ámbar, Repeticiones coral, Mini-máquinas en el color de la etapa.
 * Los bloques web (HTML/CSS/JS) usan el color de su etapa.
 */
interface Category {
  name: string
  icon: Component
  /** Clases del bloque: fondo tintado, texto y borde inferior (relieve). */
  cls: string
}
const CATEGORIES: [RegExp, Category][] = [
  [/^(Escribir|Comentario)/, { name: 'Salida', icon: MessageSquare, cls: 'bg-success/10 text-success border-success/50 [--press:var(--c-success)]' }],
  [/^(Definir|Guardar)/, { name: 'Variables', icon: Box, cls: 'bg-action/10 text-action border-action/50 [--press:var(--c-action)]' }],
  [/^Leer/, { name: 'Lectura', icon: Keyboard, cls: 'bg-info/10 text-info border-info/50 [--press:var(--c-info)]' }],
  [/^Si\b/, { name: 'Decisiones', icon: GitBranch, cls: 'bg-warning/10 text-warning border-warning/50 [--press:var(--c-warning)]' }],
  [/^(Mientras|Para|Avanzar|Girar)/, { name: 'Repeticiones', icon: Repeat, cls: 'bg-rescue/10 text-rescue border-rescue/50 [--press:var(--c-rescue)]' }],
  [/^(SubProceso|Algoritmo)/, { name: 'Mini-máquinas', icon: Puzzle, cls: 'bg-stage-soft text-stage border-stage/50 [--press:var(--stage)]' }],
]
const WEB: Category = { name: 'Bloque', icon: Code2, cls: 'bg-stage-soft text-stage border-stage/50 [--press:var(--stage)]' }
const categoryOf = (s: Snippet): Category => CATEGORIES.find(([re]) => re.test(s.label))?.[1] ?? WEB
function pick(s: Snippet): void {
  if (!s.guide) return void emit('insert', s.code, s.select)
  if (openLabel.value === s.label) return void (openLabel.value = null)
  for (const k of Object.keys(values)) delete values[k]
  for (const f of s.guide.fields) values[f.key] = f.default
  openLabel.value = s.label
}
function insert(): void {
  if (!current.value) return
  emit('insert', preview.value)
  openLabel.value = null
}
</script>

<template>
  <div v-if="snippets.length" class="border-b border-border bg-surface-2/50">
    <!-- Móvil: una sola fila que se desliza con el dedo, para no quitarle alto al editor. -->
    <div class="flex items-center gap-1.5 px-3 py-2 max-sm:overflow-x-auto sm:flex-wrap" role="toolbar" aria-label="Bloques para insertar">
      <span class="mr-1 shrink-0 text-xs font-bold text-muted">Bloques:</span>
      <button
        v-for="s in snippets"
        :key="s.label"
        class="tc-press inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono text-xs font-semibold"
        :class="[categoryOf(s).cls, openLabel === s.label ? 'ring-2 ring-current' : '']"
        :title="`${categoryOf(s).name} · ${s.guide ? 'armar paso a paso' : 'insertar'}: ${s.label}`"
        :aria-label="`${s.label} (${categoryOf(s).name})`"
        :aria-expanded="s.guide ? openLabel === s.label : undefined"
        @click="pick(s)"
      >
        <component :is="categoryOf(s).icon" class="size-3.5" aria-hidden="true" />{{ s.label }}
        <component :is="s.guide ? Wand2 : Plus" class="size-3 opacity-70" aria-hidden="true" />
      </button>
    </div>
    <form v-if="current?.guide" class="space-y-3 border-t-2 bg-surface px-3 py-3 text-sm" :class="categoryOf(current).cls.split(' ').filter((c) => c.startsWith('border-')).join(' ')" :aria-label="`Asistente: ${current.label}`" @submit.prevent="insert">
      <div class="flex items-center gap-2">
        <component :is="categoryOf(current).icon" class="size-4" :class="categoryOf(current).cls.split(' ').find((c) => c.startsWith('text-'))" aria-hidden="true" />
        <p class="font-bold">Arma tu bloque {{ current.label }}</p>
        <span class="text-xs text-muted">· {{ categoryOf(current).name }}</span>
        <button type="button" class="ml-auto rounded-md p-1 text-muted hover:bg-surface-2 hover:text-text" aria-label="Cerrar asistente" title="Cerrar" @click="openLabel = null">
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>
      <div class="grid gap-2 sm:grid-cols-2">
        <label v-for="f in current.guide.fields" :key="f.key" class="space-y-1">
          <span class="block text-xs text-muted">{{ f.label }}</span>
          <select v-if="f.options" v-model="values[f.key]" class="w-full rounded-xl border border-border bg-surface-2 px-2 py-1.5 font-mono">
            <option v-for="o in f.options" :key="o" :value="o">{{ o }}</option>
          </select>
          <input v-else v-model="values[f.key]" autocomplete="off" class="w-full rounded-xl border border-border bg-surface-2 px-2 py-1.5 font-mono focus:border-accent" />
        </label>
      </div>
      <div>
        <p class="mb-1 text-xs text-muted">Así quedará:</p>
        <pre class="overflow-x-auto rounded-xl border border-border bg-surface-2 px-3 py-2 font-mono text-sm">{{ preview }}</pre>
      </div>
      <ul class="space-y-1">
        <li v-for="part in current.guide.parts" :key="part.code" class="flex gap-2">
          <code class="shrink-0 font-mono font-semibold text-action">{{ part.code }}</code>
          <span class="text-muted">{{ part.meaning }}</span>
        </li>
      </ul>
      <div class="flex justify-end gap-2">
        <BaseButton size="sm" variant="ghost" @click="openLabel = null">Cancelar</BaseButton>
        <BaseButton type="submit" size="sm" variant="primary" :icon="Plus">Insertar en mi código</BaseButton>
      </div>
    </form>
  </div>
</template>
