<script setup lang="ts">
import type { ConceptCard, SyntaxColor } from '@/core/curriculum/schema'

/** Anatomía de una orden: cada pieza en su color de rol, con su etiqueta debajo. */
defineProps<{ parts: NonNullable<ConceptCard['syntaxParts']>; compact?: boolean }>()

const COLOR: Record<SyntaxColor, string> = {
  action: 'text-action border-action/40 bg-action/10',
  string: 'text-string border-string/40 bg-string/10',
  number: 'text-number border-number/40 bg-number/10',
  var: 'text-variable border-variable/40 bg-variable/10',
  operator: 'text-accent border-accent/40 bg-accent/10',
  structure: 'text-info border-info/40 bg-info/10',
  punctuation: 'text-muted border-border bg-surface-2',
}
</script>

<template>
  <ol class="flex flex-wrap items-start gap-2" :aria-label="compact ? 'Cómo se escribe' : 'Pieza por pieza'">
    <li v-for="(p, i) in parts" :key="i" class="flex flex-col items-center gap-1" :class="compact ? '' : 'max-w-[11rem]'">
      <code class="rounded-xl border-2 px-2.5 font-mono font-semibold whitespace-pre" :class="[COLOR[p.colorRole], compact ? 'py-0.5 text-sm' : 'py-1 text-base']">{{ p.token }}</code>
      <span class="text-center text-xs font-bold">{{ p.role }}</span>
      <span v-if="!compact && p.explanation" class="text-center text-xs leading-snug text-muted">{{ p.explanation }}</span>
    </li>
  </ol>
</template>
