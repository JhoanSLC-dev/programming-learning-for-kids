import { defineStore } from 'pinia'
import { ref } from 'vue'
import { findTheme, type ColorMode } from '@/app/themes'
import { PreferencesSchema, defaultPreferences, takeLegacyPreferences, type Preferences } from '@/core/storage/preferences'
import { loadValidated, persist } from './persistence'

export const usePreferencesStore = defineStore('preferences', () => {
  const prefs = ref<Preferences>(defaultPreferences())
  persist(prefs, 'preferences')

  async function hydrate(): Promise<void> {
    const stored = await loadValidated('preferences', PreferencesSchema)
    const legacy = stored ? null : takeLegacyPreferences(localStorage)
    prefs.value = stored ?? legacy ?? defaultPreferences()
  }

  function toggleColorMode(): void {
    prefs.value.colorMode = prefs.value.colorMode === 'dark' ? 'light' : ('dark' satisfies ColorMode)
  }
  function selectTheme(id: string): void {
    if (prefs.value.ownedThemes.includes(id)) prefs.value.themeId = id
  }
  /** Devuelve false si no alcanza el saldo, ya lo tiene o no existe. */
  function buyTheme(id: string): boolean {
    const theme = findTheme(id)
    if (theme.id !== id || prefs.value.ownedThemes.includes(id) || prefs.value.stars < theme.price) return false
    prefs.value.stars -= theme.price
    prefs.value.ownedThemes = [...prefs.value.ownedThemes, id]
    return true
  }
  function addStars(n: number): void {
    prefs.value.stars += n
  }
  function replace(next: Preferences): void {
    prefs.value = structuredClone(next)
  }

  return { prefs, hydrate, toggleColorMode, selectTheme, buyTheme, addStars, replace }
})
