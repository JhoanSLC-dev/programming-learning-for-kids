<script setup lang="ts">
import { computed } from 'vue'
import { Database } from 'lucide-vue-next'
import SqlGrid from './SqlGrid.vue'
import { MAX_ROWS, diffTable, type SqlTable } from '@/core/engines/sql'

/**
 * Tablas de una base comparadas con sus datos iniciales: filas nuevas en verde,
 * cambiadas en amarillo, borradas tachadas. Sin `now`, muestra los datos iniciales.
 */
const props = defineProps<{ base: SqlTable[] | null; now: SqlTable[] | null; title: string }>()

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`
const tables = computed(() =>
  (props.now ?? props.base ?? []).map((t) => ({ name: t.name, truncated: t.truncated, diff: diffTable(props.now ? props.base?.find((b) => b.name === t.name) : t, t) })),
)
const changed = computed(() => props.now !== null && tables.value.some((t) => t.diff.marks.some((m) => m !== null)))
</script>

<template>
  <section :aria-label="title" class="space-y-2.5">
    <h3 class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-variable"><Database class="size-3.5" aria-hidden="true" />{{ title }}</h3>
    <slot />
    <p v-if="changed" class="flex flex-wrap gap-2 text-xs">
      <span class="rounded-md bg-success/15 px-1.5 font-bold">nueva</span>
      <span class="rounded-md bg-action/10 px-1.5 font-bold">cambió</span>
      <span class="rounded-md bg-danger/10 px-1.5 font-bold line-through">borrada</span>
    </p>
    <p v-if="!tables.length" class="text-sm text-muted">{{ base === null && now === null ? 'Cargando las tablas…' : 'No hay tablas todavía.' }}</p>
    <figure v-for="t in tables" :key="t.name" class="space-y-1">
      <figcaption class="text-sm font-bold">
        {{ t.name }} <span class="font-normal text-muted">· {{ plural(t.diff.rows.filter((_, i) => t.diff.marks[i] !== 'deleted').length, 'fila', 'filas') }}</span>
        <span v-if="now && t.diff.isNew" class="ml-1.5 rounded-md bg-success/15 px-1.5 text-xs">tabla nueva</span>
      </figcaption>
      <SqlGrid :columns="t.diff.columns" :rows="t.diff.rows" :label="`Tabla ${t.name}`" :marks="changed ? t.diff.marks : undefined" :changed-cells="t.diff.changedCells" />
      <p v-if="t.truncated" class="text-xs text-muted">Se muestran las primeras {{ MAX_ROWS }} filas.</p>
    </figure>
  </section>
</template>
