import { computed, ref, type ComputedRef } from 'vue'
import type { ColorMode } from '@/app/themes'
import { usePreferencesStore } from '@/stores/preferences'

const systemDark = ref(false)
if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const mql = window.matchMedia('(prefers-color-scheme: dark)')
  systemDark.value = mql.matches
  mql.addEventListener('change', (e) => (systemDark.value = e.matches))
}

/** Modo de color que se ve ahora: el elegido o, en «Automático», el del sistema. */
export function useColorMode(): ComputedRef<ColorMode> {
  const store = usePreferencesStore()
  return computed(() => (store.prefs.colorMode === 'auto' ? (systemDark.value ? 'dark' : 'light') : store.prefs.colorMode))
}
