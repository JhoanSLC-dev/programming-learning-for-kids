import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { pwa } from './build/pwa.ts'

export default defineConfig({
  plugins: [vue(), tailwindcss(), pwa()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    // Rechazos de código del alumno que tests/helpers/web.ts ya entregó a su página (como hace el navegador).
    onUnhandledError: (e) => !(e as unknown as Record<symbol, boolean>)[Symbol.for('tc-forwarded-rejection')],
  },
})
