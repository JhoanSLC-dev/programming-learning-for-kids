import { describe, expect, it } from 'vitest'
import { crc32, makeZip } from '@/core/export/zip'
import { linkAssets, projectBundle, slugify } from '@/core/export/project-bundle'
import { STAGE_7 } from '@/data/stages/stage-7-fullstack'
import { FULLSTACK_SOLUTIONS } from './fixtures/stage-7-solutions'
import { bootServer, serverDb } from './helpers/http'

/** Lee un .zip STORE: el directorio central dice dónde está cada archivo. */
function unzip(zip: Uint8Array): Record<string, string> {
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength)
  const dec = new TextDecoder()
  const end = zip.length - 22
  expect(v.getUint32(end, true)).toBe(0x06054b50)
  const count = v.getUint16(end + 10, true)
  let at = v.getUint32(end + 16, true)
  const out: Record<string, string> = {}
  for (let i = 0; i < count; i++) {
    expect(v.getUint32(at, true)).toBe(0x02014b50)
    const size = v.getUint32(at + 20, true)
    const nameLen = v.getUint16(at + 28, true)
    const crc = v.getUint32(at + 16, true)
    const name = dec.decode(zip.subarray(at + 46, at + 46 + nameLen))
    const local = v.getUint32(at + 42, true)
    const dataAt = local + 30 + v.getUint16(local + 26, true)
    const data = zip.subarray(dataAt, dataAt + size)
    expect(crc32(data), name).toBe(crc)
    out[name] = dec.decode(data)
    at += 46 + nameLen
  }
  return out
}

describe('exportador .zip', () => {
  it('CRC-32 estándar', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })

  it('el .zip guarda cada archivo tal cual, con nombres en UTF-8', () => {
    const files = { 'a/ñandú.txt': 'Hola ✔', 'a/b/vacío.js': '' }
    expect(unzip(makeZip(Object.entries(files).map(([path, content]) => ({ path, content }))))).toEqual(files)
  })

  it('nombre de carpeta sin acentos ni espacios', () => {
    expect(slugify('Mi Catálogo de Favoritos')).toBe('mi-catalogo-de-favoritos')
    expect(slugify('¡¡!!')).toBe('mi-proyecto')
  })

  it('la página enlaza styles.css y app.js (una sola vez)', () => {
    const html = linkAssets('<html><head></head><body></body></html>', true, true)
    expect(html).toContain('<link rel="stylesheet" href="styles.css">\n</head>')
    expect(html).toContain('<script src="app.js"></script>\n</body>')
    expect(linkAssets(html, true, true)).toBe(html)
  })

  it('proyecto completo: public/, servidor, base, package.json y README', async () => {
    const setup = STAGE_7.lessons.find((l) => l.id === 'fs-jefe')!.http!.db!
    const server = FULLSTACK_SOLUTIONS['fs-jefe']!
    const files = unzip(makeZip(projectBundle({ name: 'Mi Club', files: { 'index.html': '<html><head></head><body></body></html>', 'styles.css': 'h1 { color: red }', 'app.js': 'console.log(1)', 'server.js': server }, baseHtml: '', dbSetup: setup })))
    expect(Object.keys(files).sort()).toEqual(['mi-club/README.md', 'mi-club/crear-base.js', 'mi-club/database.sql', 'mi-club/package.json', 'mi-club/public/app.js', 'mi-club/public/index.html', 'mi-club/public/styles.css', 'mi-club/server.js'])
    const pkg = JSON.parse(files['mi-club/package.json']!) as { scripts: Record<string, string>; dependencies: Record<string, string> }
    expect(pkg.scripts).toEqual({ 'crear-base': 'node crear-base.js', start: 'node server.js' })
    expect(Object.keys(pkg.dependencies).sort()).toEqual(['better-sqlite3', 'express'])
    expect(files['mi-club/crear-base.js']).toContain('new Database("proyecto.db")')
    expect(files['mi-club/README.md']).toContain('npm run crear-base')
    // El servidor que te llevas funciona con la base que te llevas.
    const api = bootServer(files['mi-club/server.js']!, await serverDb(files['mi-club/database.sql']!))
    expect(api.handle({ method: 'GET', path: '/api/salud' }).response?.body).toEqual({ ok: true, items: 1 })
  })

  it('sin servidor todavía: un servidor mínimo que entrega la página, sin base', () => {
    const files = unzip(makeZip(projectBundle({ name: 'Galería', files: {}, baseHtml: '<h1>Galería</h1>', dbSetup: 'x' })))
    expect(Object.keys(files).sort()).toEqual(['galeria/README.md', 'galeria/package.json', 'galeria/public/index.html', 'galeria/server.js'])
    expect(files['galeria/server.js']).toContain('express.static("public")')
    expect(files['galeria/README.md']).not.toContain('crear-base')
    expect(files['galeria/public/index.html']).toBe('<h1>Galería</h1>')
  })
})
