import { describe, expect, it } from 'vitest'
import { buildServerScript, serverError } from '@/core/engines/http-sim'
import { bootServer } from './helpers/http'

const srv = (...lines: string[]): string => ['const express = require("express")', 'const app = express()', 'app.use(express.json())', ...lines, 'app.listen(3000)'].join('\n')

describe('Express simulado', () => {
  it('arranca, registra rutas y escucha', () => {
    const { info } = bootServer(srv('app.get("/hola", function (req, res) { res.send("Hola") })', 'console.log("listo")'))
    expect(info).toMatchObject({ listening: true, port: 3000, error: null, routes: [{ method: 'GET', path: '/hola' }] })
    expect(info.console[0]).toMatchObject({ text: 'listo', line: 5 })
  })

  it('responde texto, JSON, 404 y parámetros', () => {
    const api = bootServer(srv(
      'const animales = [{ id: 1, nombre: "Toby" }]',
      'app.get("/hola", function (req, res) { res.send("Hola") })',
      'app.get("/animales/:id", function (req, res) {',
      '  const a = animales.find(function (x) { return x.id === Number(req.params.id) })',
      '  if (a === undefined) { res.status(404).json({ error: "No existe" }) } else { res.json(a) }',
      '})',
    ))
    expect(api.handle({ method: 'GET', path: '/hola' }).response).toEqual({ status: 200, kind: 'text', body: 'Hola' })
    expect(api.handle({ method: 'GET', path: '/animales/1' }).response).toEqual({ status: 200, kind: 'json', body: { id: 1, nombre: 'Toby' } })
    expect(api.handle({ method: 'GET', path: '/animales/9' }).response?.status).toBe(404)
    expect(api.handle({ method: 'GET', path: '/nada' }).response).toMatchObject({ status: 404, body: 'Cannot GET /nada' })
    expect(api.handle({ method: 'POST', path: '/hola' }).response?.status).toBe(404)
  })

  it('la memoria vive entre peticiones (POST y luego GET)', () => {
    const api = bootServer(srv(
      'let tareas = []',
      'app.get("/tareas", function (req, res) { res.json(tareas) })',
      'app.post("/tareas", function (req, res) { tareas.push(req.body); res.status(201).json(req.body) })',
    ))
    expect(api.handle({ method: 'POST', path: '/tareas', body: { texto: 'Leer' } }).response).toMatchObject({ status: 201, body: { texto: 'Leer' } })
    expect(api.handle({ method: 'GET', path: '/tareas' }).response?.body).toEqual([{ texto: 'Leer' }])
  })

  it('sin express.json() el cuerpo no llega', () => {
    const api = bootServer(['const express = require("express")', 'const app = express()', 'app.post("/x", function (req, res) { res.json(req.body.texto) })', 'app.listen(3000)'].join('\n'))
    const ex = api.handle({ method: 'POST', path: '/x', body: { texto: 'a' } })
    expect(ex.response?.status).toBe(500)
    expect(serverError(ex.error!)).toMatchObject({ code: 'js-null', line: 3 })
  })

  it('errores propios del simulador, con su línea', () => {
    const codeOf = (src: string) => bootServer(src).info.error?.code
    expect(codeOf('const x = require("http")')).toBe('http-require')
    expect(codeOf('const app = require("express")()\napp.get("hola", function (req, res) {})')).toBe('http-ruta-sin-barra')
    expect(codeOf('const app = require("express")()\napp.get("/hola")')).toBe('http-sin-funcion')
    const api = bootServer(srv(
      'app.get("/mudo", function (req, res) {})',
      'app.get("/doble", function (req, res) { res.send("a"); res.send("b") })',
      'app.get("/raro", function (req, res) { res.status("404").send("x") })',
    ))
    expect(api.handle({ method: 'GET', path: '/mudo' }).error).toMatchObject({ code: 'http-sin-respuesta', line: 4 })
    const doble = api.handle({ method: 'GET', path: '/doble' })
    expect(doble.error).toMatchObject({ code: 'http-doble-respuesta', line: 5 })
    expect(doble.response?.body).toBe('a')
    expect(api.handle({ method: 'GET', path: '/raro' }).error?.code).toBe('http-estado-invalido')
  })

  it('sin app.listen no recibe peticiones', () => {
    const api = bootServer('const app = require("express")()\napp.get("/", function (req, res) { res.send("x") })')
    expect(api.handle({ method: 'GET', path: '/' }).error?.code).toBe('http-apagado')
  })

  it('un ciclo infinito se detiene con un error humano (y el contador se reinicia por petición)', () => {
    const api = bootServer(srv(
      'app.get("/loop", function (req, res) { while (true) {} })',
      'app.get("/ok", function (req, res) { let n = 0; for (let i = 0; i < 60000; i++) { n++ } res.json(n) })',
    ))
    expect(serverError(api.handle({ method: 'GET', path: '/loop' }).error!).code).toBe('js-bucle-infinito')
    expect(api.handle({ method: 'GET', path: '/ok' }).response?.body).toBe(60000)
    expect(api.handle({ method: 'GET', path: '/ok' }).response?.body).toBe(60000)
  })

  it('el script del Worker conserva los números de línea del alumno', () => {
    const code = 'const a = 1\nconst b = 2'
    const { script, offset } = buildServerScript(code, 'tok')
    const lines = script.split('\n')
    expect(lines[offset]).toBe('const a = 1')
    expect(lines[offset + 1]).toBe('const b = 2')
    expect(script).not.toContain('var __tcLoops=0')
  })
})
