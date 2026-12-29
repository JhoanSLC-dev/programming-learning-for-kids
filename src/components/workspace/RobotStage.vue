<script setup lang="ts">
import { computed } from 'vue'
import type { RobotConfigData } from '@/core/curriculum/schema'
import type { StageView } from '@/core/engines'

/** Escenario visual: tablero con robot, meta y muros. Sin ejecución, muestra la posición inicial. */
const props = defineProps<{ config: RobotConfigData; stage: StageView | null }>()
const CELL = 48
const ROT = { N: -90, E: 0, S: 90, O: 180 } as const

const view = computed<StageView>(
  () =>
    props.stage ?? {
      cols: props.config.cols, rows: props.config.rows, x: props.config.start.x, y: props.config.start.y, dir: props.config.start.dir,
      goal: props.config.goal, walls: props.config.walls, path: [props.config.start], crashed: false, reachedGoal: false,
    },
)
const pathPoints = computed(() => view.value.path.map((p) => `${p.x * CELL + CELL / 2},${p.y * CELL + CELL / 2}`).join(' '))
const DIR_LABEL = { N: 'arriba', E: 'derecha', S: 'abajo', O: 'izquierda' } as const
</script>

<template>
  <div class="flex h-full flex-col items-center justify-center gap-3 p-4">
    <svg
      :viewBox="`0 0 ${view.cols * CELL} ${view.rows * CELL}`"
      class="w-full max-w-md"
      role="img"
      :aria-label="`Robot en la columna ${view.x + 1}, fila ${view.y + 1}, mirando a la ${DIR_LABEL[view.dir]}. Meta en columna ${view.goal.x + 1}, fila ${view.goal.y + 1}.`"
    >
      <template v-for="y in view.rows" :key="y">
        <rect
          v-for="x in view.cols"
          :key="x"
          :x="(x - 1) * CELL + 1"
          :y="(y - 1) * CELL + 1"
          :width="CELL - 2"
          :height="CELL - 2"
          rx="6"
          fill="var(--c-surface-2)"
          stroke="var(--c-border)"
        />
      </template>
      <rect v-for="(w, i) in view.walls" :key="`w${i}`" :x="w.x * CELL + 4" :y="w.y * CELL + 4" :width="CELL - 8" :height="CELL - 8" rx="4" fill="var(--c-muted)" />
      <g :transform="`translate(${view.goal.x * CELL + CELL / 2} ${view.goal.y * CELL + CELL / 2})`">
        <circle r="14" fill="none" stroke="var(--c-success)" stroke-width="3" stroke-dasharray="4 3" />
        <circle r="5" fill="var(--c-success)" />
      </g>
      <polyline :points="pathPoints" fill="none" stroke="var(--c-accent)" stroke-opacity="0.45" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      <g class="robot" :style="{ transform: `translate(${view.x * CELL + CELL / 2}px, ${view.y * CELL + CELL / 2}px) rotate(${ROT[view.dir]}deg)` }">
        <circle r="16" :fill="view.crashed ? 'var(--c-danger)' : 'var(--c-accent)'" />
        <path d="M2 -7 L11 0 L2 7 Z" fill="var(--c-accent-fg)" />
      </g>
    </svg>
    <p class="text-sm" :class="view.crashed ? 'text-danger' : view.reachedGoal ? 'text-success' : 'text-muted'" aria-live="polite">
      {{ view.crashed ? '¡Choque! Mira la Lupa de errores.' : view.reachedGoal ? '¡El robot llegó a la meta!' : 'Lleva el robot hasta el círculo verde.' }}
    </p>
  </div>
</template>

<style scoped>
.robot {
  transition: transform 0.25s ease;
}
</style>
