import type { Snippet } from '@/core/curriculum/schema'
import { S } from './server-snippets'
import { J } from './js-snippets'

/** Bloques del Modo Asistido para la Etapa 7 (servidor con base de datos + página con fetch). */
export const F = {
  ...S,
  texto: J.texto,
  clic: J.clic,
  todas: { label: 'Todas las filas', code: 'const filas = db.prepare("SELECT * FROM libros").all()', select: 'libros' },
  una: { label: 'Una fila con ?', code: 'const fila = db.prepare("SELECT * FROM libros WHERE id = ?").get(req.params.id)', select: 'libros' },
  guardar: { label: 'Guardar con ?', code: 'const info = db.prepare("INSERT INTO libros (titulo) VALUES (?)").run(req.body.titulo)', select: 'libros' },
  fetch: { label: 'Pedir con fetch', code: 'const respuesta = await fetch("/api/libros")\nconst datos = await respuesta.json()', select: '/api/libros' },
  enviar: {
    label: 'Enviar con fetch',
    code: 'await fetch("/api/libros", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({ titulo: "Mi libro" }),\n})',
    select: 'Mi libro',
  },
  ok: { label: '¿Salió bien?', code: 'if (!respuesta.ok) {\n  \n}' },
} satisfies Record<string, Snippet>
