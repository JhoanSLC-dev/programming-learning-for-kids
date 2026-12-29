<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Award, Star, X } from 'lucide-vue-next'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import type { RunEvents } from '@/stores/progress'
import { usePreferencesStore } from '@/stores/preferences'

/** Feedback de logro: aviso discreto + confeti opcional (desactivable y sin movimiento si se pide). */
const props = defineProps<{ events: RunEvents | null; next?: { id: string; title: string } | null; diplomaId?: string | null }>()
const prefs = usePreferencesStore()
const visible = ref(false)
const bursts = ref(0)
let hideTimer: ReturnType<typeof setTimeout> | undefined

const message = computed(() => {
  const e = props.events
  if (!e) return ''
  if (e.baseCompleted) return '¡Objetivo base logrado!'
  if (e.challengesCompleted.length) return '¡Reto opcional superado!'
  return ''
})

watch(
  () => props.events,
  (e) => {
    if (!e || (!e.baseCompleted && e.challengesCompleted.length === 0)) return
    visible.value = true
    clearTimeout(hideTimer)
    hideTimer = setTimeout(() => (visible.value = false), 8000)
    if (prefs.prefs.confetti && !prefs.prefs.reduceMotion) bursts.value++
  },
)

const PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${(i % 7) * 60}ms`,
  color: ['var(--c-accent)', 'var(--c-warning)', 'var(--c-success)', 'var(--c-info)'][i % 4],
  rotate: `${(i * 47) % 360}deg`,
}))
</script>

<template>
  <div v-if="bursts" :key="bursts" class="confetti pointer-events-none fixed inset-x-0 top-0 z-40 h-0" aria-hidden="true">
    <span v-for="(p, i) in PIECES" :key="i" :style="{ left: p.left, animationDelay: p.delay, background: p.color, rotate: p.rotate }" />
  </div>
  <div
    v-if="visible && message"
    role="status"
    class="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-3 rounded-xl border border-success/40 bg-surface px-4 py-3 shadow-lg"
  >
    <RobotTuerca class="-my-1 w-10 shrink-0" mood="fiesta" />
    <span class="font-medium">{{ message }}</span>
    <span v-if="events && events.stars" class="inline-flex items-center gap-1 text-warning"><Star class="size-4" aria-hidden="true" />+{{ events.stars }}</span>
    <RouterLink v-if="diplomaId" :to="`/diploma/${diplomaId}`" class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-stage px-3 py-1.5 text-sm font-bold text-stage-on"><Award class="size-4" aria-hidden="true" />Ver mi diploma</RouterLink>
    <RouterLink v-else-if="events?.baseCompleted && next" :to="`/taller/${next.id}`" class="shrink-0 rounded-lg bg-stage px-3 py-1.5 text-sm font-bold text-stage-on">Siguiente lección</RouterLink>
    <button class="rounded p-1 text-muted hover:text-text" aria-label="Cerrar aviso" @click="visible = false"><X class="size-4" aria-hidden="true" /></button>
  </div>
</template>

<style scoped>
.confetti span {
  position: absolute;
  top: -12px;
  width: 8px;
  height: 14px;
  border-radius: 2px;
  animation: fall 1.4s ease-in forwards;
}
@keyframes fall {
  to {
    transform: translateY(100vh) rotate(540deg);
    opacity: 0;
  }
}
</style>
