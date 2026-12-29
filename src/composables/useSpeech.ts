import { computed, onScopeDispose, ref } from 'vue'

/** Lectura en voz alta con las voces del equipo (sin servicios externos). */
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
const voice = ref<SpeechSynthesisVoice | null>(null)
const speaking = ref<symbol | null>(null)

function pickVoice(): void {
  const spanish = (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().startsWith('es'))
  // Primero las del propio equipo: funcionan sin internet y el texto no sale de aquí.
  voice.value = spanish.find((v) => v.localService) ?? null
}
pickVoice()
synth?.addEventListener?.('voiceschanged', pickVoice)

export function useSpeech() {
  const id = Symbol('lectura')
  function stop(): void {
    if (speaking.value === id) synth?.cancel()
    speaking.value = speaking.value === id ? null : speaking.value
  }
  function toggle(text: string): void {
    if (!synth || !voice.value) return
    if (speaking.value === id) return stop()
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice.value
    u.lang = voice.value.lang
    u.rate = 0.95
    u.onend = u.onerror = () => {
      if (speaking.value === id) speaking.value = null
    }
    speaking.value = id
    synth.speak(u)
  }
  onScopeDispose(stop)
  return { available: computed(() => voice.value !== null), active: computed(() => speaking.value === id), toggle, stop }
}
