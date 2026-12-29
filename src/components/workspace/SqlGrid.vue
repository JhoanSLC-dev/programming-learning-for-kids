<script setup lang="ts">
import type { SqlCell } from '@/core/engines/sql'

/** Una tabla como hoja de cálculo. `marks`: cómo cambió cada fila (nueva, cambiada o borrada). */
export type RowMark = 'new' | 'changed' | 'deleted' | null
defineProps<{ columns: string[]; rows: SqlCell[][]; label: string; marks?: RowMark[]; changedCells?: boolean[][]; compact?: boolean }>()
const MARK = { new: 'bg-success/15', changed: 'bg-action/10', deleted: 'bg-danger/10 text-muted line-through' } as const
const TAG = { new: 'nueva', changed: 'cambió', deleted: 'borrada' } as const
const show = (c: SqlCell): string => (c === null ? 'vacío' : String(c))
</script>

<template>
  <div class="overflow-x-auto rounded-xl border border-border">
    <table class="min-w-full border-collapse font-mono" :class="compact ? 'text-xs' : 'text-sm'" :aria-label="label">
      <thead class="bg-stage-soft text-stage">
        <tr>
          <th v-for="c in columns" :key="c" scope="col" class="border-b border-border px-2.5 py-1 text-left font-bold whitespace-nowrap">{{ c }}</th>
          <th v-if="marks" scope="col" class="w-0 border-b border-border px-2 py-1"><span class="sr-only">Cambio</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!rows.length">
          <td :colspan="columns.length + (marks ? 1 : 0)" class="px-2.5 py-1.5 font-sans text-muted italic">Sin filas</td>
        </tr>
        <tr v-for="(r, i) in rows" :key="i" class="border-b border-border/60 last:border-0" :class="marks?.[i] ? MARK[marks[i]!] : ''">
          <td v-for="(c, j) in r" :key="j" class="px-2.5 py-1 whitespace-nowrap" :class="[c === null ? 'text-muted italic' : typeof c === 'number' ? 'text-number' : '', changedCells?.[i]?.[j] ? 'font-bold' : '']">{{ show(c) }}</td>
          <td v-if="marks" class="px-2 py-1 font-sans text-xs font-bold whitespace-nowrap">{{ marks[i] ? TAG[marks[i]!] : '' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
