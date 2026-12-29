import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

/**
 * Uso sin internet: al compilar, escribe sw.js con la lista de archivos de la app.
 * Todo se sirve de la copia guardada; una versión nueva se instala aparte y entra al cerrar
 * todas las pestañas (sin mezclar archivos de dos versiones a mitad de una lección).
 */
const SKIP = /cyrillic|vietnamese|\.map$|^sw\.js$/
const PUBLIC = ['favicon.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'img/cohete.svg', 'img/corazon.svg', 'img/estrella.svg', 'img/planta.svg']

export function pwa(): Plugin {
  return {
    name: 'taller-pwa',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files = [...new Set(['index.html', ...Object.keys(bundle), ...PUBLIC])].filter((f) => !SKIP.test(f)).sort()
        const html = bundle['index.html']
        const version = createHash('sha256').update(files.join()).update(html?.type === 'asset' ? html.source : '').digest('hex').slice(0, 10)
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker(version, files) })
      },
    },
  }
}

const worker = (version: string, files: string[]): string => `const CACHE = 'taller-${version}'
const FILES = ${JSON.stringify(files)}
const at = (f) => new URL(f, self.registration.scope).href
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(at(f), { cache: 'reload' }))))))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('taller-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const key = e.request.mode === 'navigate' && url.href.split(/[?#]/)[0] === self.registration.scope ? at('index.html') : url.origin + url.pathname
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit ?? fetch(e.request)))
})
`
