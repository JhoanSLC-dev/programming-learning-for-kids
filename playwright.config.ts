import { defineConfig } from '@playwright/test'

/** Recorridos completos sobre la app compilada, con el Chrome instalado (no descarga navegadores). */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'node_modules/.tmp/e2e',
  timeout: 45_000,
  fullyParallel: true,
  use: { baseURL: 'http://127.0.0.1:4188', channel: 'chrome', locale: 'es-CO' },
  webServer: { command: 'npx vite preview --host 127.0.0.1 --port 4188 --strictPort', url: 'http://127.0.0.1:4188', reuseExistingServer: false },
})
