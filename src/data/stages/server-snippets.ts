import type { Snippet } from '@/core/curriculum/schema'
import { J } from './js-snippets'

/** Bloques del Modo Asistido para el servidor (Express). Cada lección elige los que ya presentó. */
export const S = {
  log: J.log,
  si: J.si,
  push: J.push,
  filter: J.filter,
  get: { label: 'Ruta GET', code: 'app.get("/ruta", function (req, res) {\n  res.send("Hola")\n})', select: '/ruta' },
  json: { label: 'Responder JSON', code: 'res.json({ mensaje: "Hola" })', select: '{ mensaje: "Hola" }' },
  param: { label: 'Leer :parámetro', code: 'const id = Number(req.params.id)', select: 'id' },
  find: { label: 'Buscar en la lista', code: 'const cosa = lista.find(function (c) {\n  return c.id === id\n})', select: 'lista' },
  status404: { label: 'Responder 404', code: 'res.status(404).json({ error: "No existe" })', select: 'No existe' },
  post: { label: 'Ruta POST', code: 'app.post("/ruta", function (req, res) {\n  const nueva = req.body\n  res.status(201).json(nueva)\n})', select: '/ruta' },
  body: { label: 'Leer el cuerpo', code: 'const texto = req.body.texto', select: 'texto' },
  status400: { label: 'Responder 400', code: 'res.status(400).json({ error: "Faltan datos" })', select: 'Faltan datos' },
  put: { label: 'Ruta PUT', code: 'app.put("/ruta/:id", function (req, res) {\n  \n})', select: '/ruta/:id' },
  del: { label: 'Ruta DELETE', code: 'app.delete("/ruta/:id", function (req, res) {\n  \n})', select: '/ruta/:id' },
} satisfies Record<string, Snippet>
