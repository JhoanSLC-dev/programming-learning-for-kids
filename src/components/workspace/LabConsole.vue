<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { Bot, Play, Send, TriangleAlert, User } from 'lucide-vue-next'
import type { ExecView } from '@/stores/workspace'

/** Consola amigable. Leer se responde aquí (nunca con window.prompt). */
/** lessonDone: la lección ya se logró (la consola invita a volver a ver la salida). */
/** bubbles: Vista burbujas: Escribir habla el programa (izquierda) y Leer responde el usuario (derecha). */
const props = defineProps<{ exec: ExecView | null; lessonDone?: boolean; bubbles?: boolean }>()
const answerText = (text: string): string => text.replace(/^>\s?/, '')
const emit = defineEmits<{ hoverLine: [line: number | null]; submit: [text: string]; rerun: [] }>()
const answer = ref('')
const input = ref<HTMLInputElement>()

watch(
  () => props.exec?.inputRequest,
  async (req) => {
    if (!req) return
    await nextTick()
    input.value?.focus()
  },
)
function send(): void {
  emit('submit', answer.value)
  answer.value = ''
}
</script>

<template>
  <div class="flex h-full flex-col">
    <div class="min-h-0 flex-1 overflow-auto p-3 font-mono text-sm" role="log" aria-label="Salida del programa">
      <div v-if="!exec && lessonDone" class="space-y-2 p-3 font-sans">
        <p class="text-muted">Ya lograste esta lección y tu código está guardado. Vuelve a ejecutarlo para ver lo que muestra.</p>
        <button class="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm hover:border-accent" @click="emit('rerun')">
          <Play class="size-4 text-accent" aria-hidden="true" />Ver la salida otra vez
        </button>
      </div>
      <p v-else-if="!exec" class="p-3 font-sans text-muted">Aquí aparecerá lo que muestre tu programa al ejecutarlo.</p>
      <template v-else>
        <p v-if="exec.output.length === 0 && exec.status === 'done'" class="p-3 font-sans text-muted">Tu programa terminó sin mostrar nada.</p>
        <template v-if="bubbles">
          <div
            v-for="(o, i) in exec.output"
            :key="i"
            class="tc-pop my-1.5 flex items-end gap-2 font-sans"
            :class="o.echo ? 'flex-row-reverse' : ''"
            @mouseenter="emit('hoverLine', o.line)"
            @mouseleave="emit('hoverLine', null)"
          >
            <span class="grid size-7 shrink-0 place-items-center rounded-full" :class="o.echo ? 'bg-info/15 text-info' : 'bg-stage-soft text-stage'">
              <component :is="o.echo ? User : Bot" class="size-4" aria-hidden="true" />
            </span>
            <p
              class="max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[0.95rem] leading-snug"
              :class="o.echo ? 'rounded-br-md bg-info/15 text-text' : 'rounded-bl-md border border-border bg-surface text-text'"
            >
              <span class="sr-only">{{ o.echo ? 'Tú respondiste:' : 'El programa dice:' }}</span>{{ o.echo ? answerText(o.text) : o.text }}
            </p>
            <span class="shrink-0 text-[0.7rem] text-muted">línea {{ o.line }}</span>
          </div>
        </template>
        <div
          v-for="(o, i) in bubbles ? [] : exec.output"
          :key="i"
          class="group flex gap-3 rounded px-2 py-1 hover:bg-surface-2"
          :class="o.echo ? 'text-info' : ''"
          @mouseenter="emit('hoverLine', o.line)"
          @mouseleave="emit('hoverLine', null)"
        >
          <span class="whitespace-pre-wrap break-words">{{ o.text }}</span>
          <span class="ml-auto shrink-0 font-sans text-xs text-muted opacity-0 transition group-hover:opacity-100">línea {{ o.line }}</span>
        </div>
        <p v-if="exec.error" class="mt-2 flex items-center gap-2 rounded bg-danger/10 px-2 py-1.5 font-sans text-danger">
          <TriangleAlert class="size-4 shrink-0" aria-hidden="true" />
          El programa se detuvo{{ exec.error.line ? ` en la línea ${exec.error.line}` : '' }}. Mira la Lupa de errores.
        </p>
      </template>
    </div>
    <form v-if="exec?.inputRequest" class="border-t border-border p-3" @submit.prevent="send">
      <label for="leer-input" class="mb-1.5 block text-sm">
        El programa pide <strong class="font-mono">{{ exec.inputRequest.name }}</strong>
        <span class="ml-1 text-xs text-muted">(línea {{ exec.inputRequest.line }})</span>
      </label>
      <p v-if="exec.inputRequest.retry" class="mb-1.5 text-xs text-warning">{{ exec.inputRequest.retry }}</p>
      <div class="flex gap-2">
        <input
          id="leer-input"
          ref="input"
          v-model="answer"
          autocomplete="off"
          class="min-w-0 flex-1 rounded-lg border border-border bg-surface-2 px-3 py-1.5 font-mono text-sm focus:border-accent"
        />
        <button type="submit" class="inline-flex items-center gap-1 rounded-lg bg-accent px-3 text-sm font-medium text-accent-fg">
          <Send class="size-4" aria-hidden="true" />Enviar
        </button>
      </div>
    </form>
  </div>
</template>
