<script setup lang="ts">
import { watch } from 'vue'
import { Square, Volume2 } from 'lucide-vue-next'
import { useSpeech } from '@/composables/useSpeech'

/** «Escuchar»: solo aparece si el equipo tiene una voz en español. */
const props = defineProps<{ text: string }>()
const speech = useSpeech()
watch(() => props.text, speech.stop)
</script>

<template>
  <button
    v-if="speech.available.value"
    type="button"
    class="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-bold text-stage hover:bg-stage-soft"
    :aria-pressed="speech.active.value"
    @click="speech.toggle(text)"
  >
    <component :is="speech.active.value ? Square : Volume2" class="size-4" aria-hidden="true" />{{ speech.active.value ? 'Parar' : 'Escuchar' }}
  </button>
</template>
