<script setup lang="ts">
import { computed } from 'vue'
import { OctagonX, Table2 } from 'lucide-vue-next'
import SqlGrid from './SqlGrid.vue'
import TablesView from './TablesView.vue'
import type { ErrorRule } from '@/core/curriculum/schema'
import { MAX_ROWS, sqlError, type SqlInspection, type SqlStatement, type SqlTable } from '@/core/engines/sql'
import { translateError } from '@/core/errors/translate'

/**
 * Laboratorio «Tablas»: lo que devolvió cada consulta y cómo quedaron tus tablas
 * (filas nuevas en verde, cambiadas en amarillo, borradas tachadas).
 */
const props = defineProps<{ base: SqlTable[] | null; run: SqlInspection | null; blocked: string | null; rules: ErrorRule[] }>()

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`
function summary(s: SqlStatement): string {
  const verb = /^\s*(\w+)/.exec(s.sql)?.[1]?.toUpperCase()
  if (s.kind === 'schema') return verb === 'DROP' ? 'borraste una tabla' : verb === 'CREATE' ? 'creaste una tabla' : 'cambiaste una tabla'
  const filas = plural(s.changes, 'fila', 'filas')
  return verb === 'INSERT' ? `agregó ${filas}` : verb === 'UPDATE' ? `cambió ${filas}` : verb === 'DELETE' ? `borró ${filas}` : `tocó ${filas}`
}
const short = (sql: string): string => {
  const one = sql.replace(/\s+/g, ' ')
  return one.length > 60 ? `${one.slice(0, 57)}…` : one
}
const error = computed(() => (props.run?.error ? translateError(sqlError(props.run.error), props.rules) : null))
</script>

<template>
  <div class="flex h-full flex-col overflow-y-auto p-3">
    <p v-if="blocked" class="rounded-xl bg-surface-2 p-3 text-sm text-muted">{{ blocked }}</p>
    <template v-else>
      <section v-if="run" aria-label="Lo que devolvió tu código" class="space-y-2.5">
        <h3 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Table2 class="size-3.5" aria-hidden="true" />Resultado de tu código</h3>
        <p v-if="!run.statements.length && !error" class="text-sm text-muted">Tu código no tiene consultas todavía.</p>
        <template v-for="(s, i) in run.statements" :key="i">
          <figure v-if="s.kind === 'rows'" class="space-y-1">
            <figcaption class="text-xs text-muted"><span class="font-bold text-text">Línea {{ s.line }}</span> · <code class="font-mono">{{ short(s.sql) }}</code> · {{ plural(s.rows.length, 'fila', 'filas') }}</figcaption>
            <SqlGrid :columns="s.columns" :rows="s.rows" :label="`Resultado de la línea ${s.line}`" />
            <p v-if="s.truncated" class="text-xs text-muted">Se muestran las primeras {{ MAX_ROWS }} filas.</p>
          </figure>
          <p v-else class="rounded-xl bg-surface-2 px-3 py-1.5 text-sm"><span class="font-bold">Línea {{ s.line }}</span>: {{ summary(s) }}.</p>
        </template>
        <p v-if="error" class="flex items-start gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="status">
          <OctagonX class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span><span class="font-bold">{{ error.line ? `Se detuvo en la línea ${error.line}` : 'Se detuvo' }}:</span> {{ error.title }}</span>
        </p>
      </section>

      <TablesView :class="run ? 'mt-5' : ''" :base="run ? run.before : base" :now="run ? run.after : null" :title="run ? 'Así quedaron tus tablas' : 'Tus tablas'">
        <p v-if="!run" class="text-sm text-muted">Así están los datos ahora. Pulsa <span class="font-bold">Ejecutar</span> para ver qué devuelve tu código.</p>
      </TablesView>
    </template>
  </div>
</template>
