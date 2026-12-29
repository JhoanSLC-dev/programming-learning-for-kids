import { defineStore } from 'pinia'
import { ref } from 'vue'
import { findTheme } from '@/app/themes'
import { useColorMode } from '@/composables/useColorMode'
import { PreferencesSchema, defaultPreferences, takeLegacyPreferences, type Preferences } from '@/core/storage/preferences'
import { loadValidated, onRemoteChange, persist } from './persistence'

export const usePreferencesStore = defineStore('preferences', () => {
  const prefs = ref<Preferences>(defaultPreferences())
  persist(prefs, 'preferences')

  const load = (): Promise<Preferences | null> => loadValidated('preferences', PreferencesSchema, defaultPreferences())
  onRemoteChange('preferences', async (hasLocalChanges) => {
    const remote = hasLocalChanges ? null : await load()
    if (remote) prefs.value = remote
  })
  async function hydrate(): Promise<void> {
    const stored = await load()
    const legacy = stored ? null : takeLegacyPreferences(localStorage)
    prefs.value = stored ?? legacy ?? defaultPreferences()
  }

  function toggleColorMode(): void {
    prefs.value.colorMode = useColorMode().value === 'dark' ? 'light' : 'dark'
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
  const owns = (id: string): boolean => prefs.value.ownedItems.includes(id)
  /** Avatares, accesorios y marcos. Devuelve false si no alcanza el saldo o ya lo tiene. */
  function buyItem(id: string, price: number): boolean {
    if (owns(id) || prefs.value.stars < price) return false
    prefs.value.stars -= price
    prefs.value.ownedItems = [...prefs.value.ownedItems, id]
    return true
  }
  function addStars(n: number): void {
    prefs.value.stars += n
  }
  function replace(next: Preferences): void {
    prefs.value = structuredClone(next)
  }

  return { prefs, hydrate, toggleColorMode, selectTheme, buyTheme, owns, buyItem, addStars, replace }
})
