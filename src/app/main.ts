import { createApp, watchEffect } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { applyTheme } from './themes'
import { usePreferencesStore } from '@/stores/preferences'
import { hydrateStores } from '@/stores'
import { connectTabs, flushOnHide } from '@/stores/persistence'
import './tokens.css'

async function bootstrap(): Promise<void> {
  const app = createApp(App).use(createPinia())
  await hydrateStores()
  connectTabs('principal')
  flushOnHide()
  const prefs = usePreferencesStore()
  watchEffect(() => {
    const root = document.documentElement
    applyTheme(root, prefs.prefs.themeId, prefs.prefs.colorMode)
    root.dataset.reduceMotion = String(prefs.prefs.reduceMotion)
  })
  app.use(router).mount('#app')
}

void bootstrap()
