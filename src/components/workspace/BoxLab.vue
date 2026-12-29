<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { analyzeCss, getDeclaration, setDeclaration } from '@/core/engines/sandbox'

/**
 * Laboratorio de Caja y Flexbox. No guarda estado propio: cada control LEE su valor del
 * CSS real y ESCRIBE en él (setDeclaration), así editor y controles quedan sincronizados.
 */
const props = defineProps<{ css: string; defaultSelector?: string }>()
const emit = defineEmits<{ 'update:css': [css: string] }>()

const selectors = computed(() => [...new Set(analyzeCss(props.css).rules.filter((r) => r.media === null).map((r) => r.selector))])
const selector = ref(props.defaultSelector ?? '')
watch(
  selectors,
  (list) => {
    if (!list.includes(selector.value)) selector.value = list.includes(props.defaultSelector ?? '') ? props.defaultSelector! : (list[0] ?? '')
  },
  { immediate: true },
)

const read = (prop: string): string | null => (selector.value ? getDeclaration(props.css, selector.value, prop) : null)
const write = (prop: string, value: string): void => emit('update:css', setDeclaration(props.css, selector.value, prop, value))
/** Un solo valor en px (o 0). null si es otra cosa (p. ej. "10px 20px"). */
const singlePx = (v: string | null): number | null => {
  if (v === null) return 0
  const m = /^(-?\d+(?:\.\d+)?)(px)?$/.exec(v.trim())
  return m && (m[2] || m[1] === '0') ? Number(m[1]) : null
}

interface BoxSide {
  prop: 'margin' | 'border' | 'padding'
  label: string
  tone: string
}
const SIDES: BoxSide[] = [
  { prop: 'margin', label: 'margin', tone: 'text-warning' },
  { prop: 'border', label: 'border', tone: 'text-accent' },
  { prop: 'padding', label: 'padding', tone: 'text-success' },
]
const borderValue = computed(() => read('border'))
const box = computed(() => {
  const border = borderValue.value
  const borderPx = border === null ? 0 : ((m) => (m ? Number(m[1]) : null))(/(?:^|\s)(\d+(?:\.\d+)?)px(?:\s|$)/.exec(border))
  return { margin: singlePx(read('margin')), border: borderPx, padding: singlePx(read('padding')) }
})
const raw = (prop: BoxSide['prop']): string | null => (prop === 'border' ? borderValue.value : read(prop))

function setSide(prop: BoxSide['prop'], n: number): void {
  if (prop !== 'border') return write(prop, `${n}px`)
  const current = borderValue.value
  const next = current && /\d+(?:\.\d+)?px/.test(current) ? current.replace(/\d+(?:\.\d+)?px/, `${n}px`) : `${n}px solid gray`
  write('border', next)
}

const FLEX = {
  'flex-direction': ['row', 'column', 'row-reverse', 'column-reverse'],
  'justify-content': ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'],
  'align-items': ['stretch', 'flex-start', 'center', 'flex-end'],
} as const
type FlexProp = keyof typeof FLEX
const FLEX_LABELS: Record<FlexProp, string> = { 'flex-direction': 'Dirección', 'justify-content': 'Eje principal', 'align-items': 'Eje cruzado' }
const isFlex = computed(() => read('display') === 'flex')
const gap = computed(() => singlePx(read('gap')))
</script>

<template>
  <div class="h-full overflow-auto p-3 text-sm">
    <p v-if="!selectors.length" class="text-muted">Escribe una regla CSS (por ejemplo <code class="font-mono">.tarjeta { }</code>) para manejarla con estos controles.</p>
    <div v-else class="space-y-4">
      <label class="flex items-center gap-2">
        <span class="text-muted">Regla</span>
        <select v-model="selector" class="min-w-0 flex-1 rounded-md border border-border bg-surface-2 px-2 py-1 font-mono text-text">
          <option v-for="s in selectors" :key="s" :value="s">{{ s }}</option>
        </select>
      </label>

      <!-- Diagrama del modelo de caja con los valores actuales -->
      <div class="rounded-md border border-dashed border-warning/60 bg-warning/5 p-2 text-center font-mono text-[11px]" aria-hidden="true">
        <span class="text-warning">margin {{ box.margin ?? '…' }}</span>
        <div class="mt-1 rounded border-2 border-accent/70 bg-accent/5 p-2">
          <span class="text-accent">border {{ box.border ?? '…' }}</span>
          <div class="mt-1 rounded bg-success/10 p-2">
            <span class="text-success">padding {{ box.padding ?? '…' }}</span>
            <div class="mt-1 rounded bg-surface-2 px-2 py-1.5 text-muted">contenido</div>
          </div>
        </div>
      </div>

      <fieldset class="space-y-2">
        <legend class="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Modelo de caja</legend>
        <label v-for="s in SIDES" :key="s.prop" class="grid grid-cols-[6.5rem_minmax(0,1fr)_2.75rem] items-center gap-2">
          <span :class="s.tone">{{ s.label }}</span>
          <input type="range" min="0" max="40" :value="box[s.prop] ?? 0" class="accent-[var(--c-accent)]" @input="setSide(s.prop, Number(($event.target as HTMLInputElement).value))" />
          <span class="text-right font-mono text-xs" :title="raw(s.prop) ?? 'sin declarar'">{{ box[s.prop] === null ? raw(s.prop) : `${box[s.prop]}px` }}</span>
        </label>
        <p v-if="Object.values(box).includes(null)" class="text-xs text-muted">"…" = valor con varias partes: al mover el control se unifica.</p>
      </fieldset>

      <fieldset class="space-y-2">
        <legend class="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Flexbox</legend>
        <label class="flex items-center gap-2">
          <input type="checkbox" :checked="isFlex" class="accent-[var(--c-accent)]" @change="write('display', ($event.target as HTMLInputElement).checked ? 'flex' : 'block')" />
          <span class="font-mono">display: flex</span>
        </label>
        <label v-for="(options, prop) in FLEX" :key="prop" class="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2">
          <span class="text-muted">{{ FLEX_LABELS[prop] }}</span>
          <select
            :value="read(prop) ?? ''"
            :disabled="!isFlex"
            :title="isFlex ? prop : 'Activa display: flex primero'"
            class="w-full min-w-0 rounded-md border border-border bg-surface-2 px-1.5 py-1 font-mono text-xs text-text disabled:opacity-50"
            @change="write(prop, ($event.target as HTMLSelectElement).value)"
          >
            <option value="" disabled>(sin declarar)</option>
            <option v-for="o in options" :key="o" :value="o">{{ o }}</option>
          </select>
        </label>
        <label class="grid grid-cols-[6.5rem_minmax(0,1fr)_2.75rem] items-center gap-2">
          <span class="text-muted">gap</span>
          <input type="range" min="0" max="40" :value="gap ?? 0" :disabled="!isFlex" :title="isFlex ? 'gap' : 'Activa display: flex primero'" class="accent-[var(--c-accent)] disabled:opacity-50" @input="write('gap', `${($event.target as HTMLInputElement).value}px`)" />
          <span class="text-right font-mono text-xs">{{ gap === null ? read('gap') : `${gap}px` }}</span>
        </label>
      </fieldset>
    </div>
  </div>
</template>
