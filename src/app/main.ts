import { createApp, watchEffect } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { applyTheme } from './themes'
import { usePreferencesStore } from '@/stores/preferences'
import { MAIN_PROFILE } from '@/core/storage/profiles'
import { useProfilesStore } from '@/stores/profiles'
import { hydrateStores } from '@/stores'
import { connectTabs, flushOnHide } from '@/stores/persistence'
import { useColorMode } from '@/composables/useColorMode'
import './tokens.css'

async function bootstrap(): Promise<void> {
  const app = createApp(App).use(createPinia())
  await hydrateStores()
  connectTabs(useProfilesStore().active?.id ?? MAIN_PROFILE)
  flushOnHide()
  const prefs = usePreferencesStore()
  const mode = useColorMode()
  watchEffect(() => {
    const root = document.documentElement
    applyTheme(root, prefs.prefs.themeId, mode.value)
    root.dataset.reduceMotion = String(prefs.prefs.reduceMotion)
  })
  app.use(router).mount('#app')
  if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
}

void bootstrap()
