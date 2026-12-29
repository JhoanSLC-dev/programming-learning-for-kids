<script setup lang="ts">
import { computed } from 'vue'
import type { TreeNode } from '@/core/engines/sandbox'

/** Árbol DOM padre-hijo tal como lo armó el navegador. Pasar el cursor resalta el elemento y su línea. */
const props = defineProps<{ tree: TreeNode[]; active: number | null }>()
const emit = defineEmits<{ hover: [node: TreeNode | null] }>()

const rows = computed(() => {
  const out: { node: TreeNode; depth: number }[] = []
  const walk = (n: TreeNode, depth: number): void => {
    out.push({ node: n, depth })
    for (const k of n.kids) walk(k, depth + 1)
  }
  for (const n of props.tree) walk(n, 0)
  return out
})
</script>

<template>
  <div class="h-full overflow-auto px-2 py-2 font-mono text-xs" @mouseleave="emit('hover', null)">
    <p v-if="!rows.length" class="p-3 font-sans text-sm text-muted">El árbol aparece cuando tu página se muestra.</p>
    <ul v-else role="tree" aria-label="Árbol DOM de tu página">
      <li
        v-for="{ node, depth } in rows"
        :key="node.i"
        role="treeitem"
        :aria-level="depth + 1"
        tabindex="0"
        class="flex cursor-default items-baseline gap-1 truncate rounded px-1 py-0.5 outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
        :class="{ 'bg-accent/15': active === node.i }"
        :style="{ paddingLeft: `${depth * 14 + 4}px` }"
        @mouseenter="emit('hover', node)"
        @focus="emit('hover', node)"
      >
        <span class="text-accent">&lt;{{ node.tag }}&gt;</span>
        <span v-if="node.id" class="text-warning">#{{ node.id }}</span>
        <span v-if="node.cls" class="text-info">.{{ node.cls.trim().split(/\s+/).join('.') }}</span>
        <span v-if="node.text" class="truncate font-sans text-muted">"{{ node.text }}"</span>
        <span v-if="node.start" class="ml-auto shrink-0 text-muted">L{{ node.start }}</span>
      </li>
    </ul>
  </div>
</template>
