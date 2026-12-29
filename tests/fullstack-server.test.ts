import { describe, expect, it } from 'vitest'
import { serverError } from '@/core/engines/http-sim'
import { bootServer, nodeServerInspector, serverDb } from './helpers/http'

const SETUP = `CREATE TABLE items (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, precio INTEGER);
INSERT INTO items (nombre, precio) VALUES ('Lápiz', 2), ('Cuaderno', 5);`
const HEAD = `const express = require("express")
const Database = require("better-sqlite3")
const db = new Database("tienda.db")
const app = express()
app.use(express.json())
app.use(express.static("public"))
`

describe('better-sqlite3 simulado en el servidor', () => {
  it('all, get y run con ? usan la base de la lección', async () => {
    const code = `${HEAD}app.get("/api/items", (req, res) => res.json(db.prepare("SELECT * FROM items").all()))
app.get("/api/items/:id", (req, res) => {
  const item = db.prepare("SELECT * FROM items WHERE id = ?").get(req.params.id)
  if (!item) return res.status(404).json({ error: "No existe" })
  res.json(item)
})
app.post("/api/items", (req, res) => {
  const info = db.prepare("INSERT INTO items (nombre, precio) VALUES (?, ?)").run(req.body.nombre, req.body.precio)
  res.status(201).json({ id: info.lastInsertRowid, cambios: info.changes })
})
app.listen(3000)`
    const api = bootServer(code, await serverDb(SETUP))
    expect(api.info.error).toBeNull()
    expect(api.handle({ method: 'GET', path: '/api/items' }).response?.body).toEqual([{ id: 1, nombre: 'Lápiz', precio: 2 }, { id: 2, nombre: 'Cuaderno', precio: 5 }])
    expect(api.handle({ method: 'GET', path: '/api/items/2' }).response?.body).toEqual({ id: 2, nombre: 'Cuaderno', precio: 5 })
    expect(api.handle({ method: 'GET', path: '/api/items/9' }).response?.status).toBe(404)
    expect(api.handle({ method: 'POST', path: '/api/items', body: { nombre: 'Goma', precio: 1 } }).response?.body).toEqual({ id: 3, cambios: 1 })
    expect(api.db(['SELECT nombre FROM items WHERE id = 3'])?.probes['SELECT nombre FROM items WHERE id = 3']?.rows).toEqual([['Goma']])
  })

  it('cada servidor nuevo arranca con los datos de la lección', async () => {
    const code = `${HEAD}app.post("/api/items", (req, res) => { db.prepare("INSERT INTO items (nombre) VALUES (?)").run("x"); res.sendStatus(201) })
app.listen(3000)`
    const ins = await nodeServerInspector(code, [{ id: 'a', requests: [{ method: 'POST', path: '/api/items', body: {} }] }, { id: 'b', requests: [{ method: 'POST', path: '/api/items', body: {} }] }], { db: SETUP, probes: ['SELECT COUNT(*) FROM items'] })
    expect(ins.db?.a?.probes['SELECT COUNT(*) FROM items']?.rows).toEqual([[3]])
    expect(ins.db?.b?.probes['SELECT COUNT(*) FROM items']?.rows).toEqual([[3]])
    expect(ins.db?.a?.tables.map((t) => t.name)).toEqual(['items'])
  })

  it('los errores de SQL y de parámetros salen traducibles con su línea', async () => {
    const db = await serverDb(SETUP)
    const bad = bootServer(`${HEAD}app.get("/x", (req, res) => {
  res.json(db.prepare("SELECT * FROM producto").all())
})
app.get("/y", (req, res) => res.json(db.prepare("SELECT * FROM items WHERE id = ?").get()))
app.get("/z", (req, res) => res.json(db.prepare("INSERT INTO items (nombre) VALUES ('a')").all()))
app.listen(3000)`, db)
    const x = bad.handle({ method: 'GET', path: '/x' })
    expect(x.response?.status).toBe(500)
    expect(serverError(x.error!)).toMatchObject({ code: 'sql-tabla', line: 8, data: { word: 'producto' } })
    expect(serverError(bad.handle({ method: 'GET', path: '/y' }).error!).code).toBe('db-parametros')
    expect(serverError(bad.handle({ method: 'GET', path: '/z' }).error!).code).toBe('db-sin-datos')
  })

  it('sin base en la lección, better-sqlite3 no existe', () => {
    const api = bootServer(`const Database = require("better-sqlite3")`)
    expect(api.info.error?.code).toBe('http-require')
  })
})

describe('fetch de la página al servidor simulado', () => {
  const SERVER = `${HEAD}app.get("/api/items", (req, res) => res.json(db.prepare("SELECT * FROM items").all()))
app.post("/api/items", (req, res) => {
  if (!req.body.nombre) return res.status(400).json({ error: "Falta el nombre" })
  db.prepare("INSERT INTO items (nombre, precio) VALUES (?, ?)").run(req.body.nombre, 1)
  res.status(201).json({ ok: true })
})
app.listen(3000)`
  const HTML = '<!doctype html><html><body><form id="f"><input id="n" name="n"><button>Agregar</button></form><p id="estado"></p><ul id="lista"></ul></body></html>'
  const JS = `async function cargar() {
  document.querySelector("#estado").textContent = "Cargando…"
  const respuesta = await fetch("/api/items")
  const items = await respuesta.json()
  document.querySelector("#lista").innerHTML = items.map((i) => "<li>" + i.nombre + "</li>").join("")
  document.querySelector("#estado").textContent = items.length + " ítems"
}
document.querySelector("#f").addEventListener("submit", async (e) => {
  e.preventDefault()
  const r = await fetch("/api/items", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nombre: document.querySelector("#n").value }) })
  if (!r.ok) document.querySelector("#estado").textContent = "Error " + r.status
  else cargar()
})
cargar()`

  it('la página carga datos, envía un formulario y la base cambia', async () => {
    const { jsdomInspector, nodePageServer } = await import('./helpers/web')
    const start = await nodePageServer(SERVER, SETUP)
    const q = [{ selector: '#lista li', attrs: [], props: [] }, { selector: '#estado', attrs: [], props: [] }]
    const ins = await jsdomInspector(HTML, {
      queries: q,
      js: {
        code: JS, storage: {}, watch: [], server: { start, probes: ['SELECT nombre FROM items'] },
        scenarios: [
          { key: 'agrega', steps: [{ do: 'type', selector: '#n', text: 'Goma' }, { do: 'click', selector: 'button' }, { do: 'reload' }], queries: q },
          { key: 'vacio', steps: [{ do: 'click', selector: 'button' }], queries: q },
        ],
      },
    })
    expect(ins.js?.errors).toEqual([])
    expect(ins.dom['#lista li']?.map((e) => e.text)).toEqual(['Lápiz', 'Cuaderno'])
    expect(ins.dom['#estado']?.[0]?.text).toBe('2 ítems')
    // Recargar la página conserva el servidor: el ítem nuevo sigue ahí.
    expect(ins.js?.scenarios.agrega?.dom['#lista li']?.map((e) => e.text)).toEqual(['Lápiz', 'Cuaderno', 'Goma'])
    expect(ins.js?.scenarios.agrega?.db?.probes['SELECT nombre FROM items']?.rows).toHaveLength(3)
    expect(ins.js?.scenarios.vacio?.dom['#estado']?.[0]?.text).toBe('Error 400')
    expect(ins.js?.scenarios.vacio?.db?.probes['SELECT nombre FROM items']?.rows).toHaveLength(2)
  })

  it('sin Content-Type JSON el servidor no lee el cuerpo; otra dirección no tiene red', async () => {
    const { jsPage, nodePageServer } = await import('./helpers/web')
    const server = (await nodePageServer(SERVER, SETUP))()
    const page = await jsPage(HTML, {
      js: `fetch("/api/items", { method: "POST", body: JSON.stringify({ nombre: "x" }) }).then((r) => console.log("estado", r.status))
fetch("https://ejemplo.com/datos").catch((e) => console.log(e.name, e.message))
fetch("/nada").then((r) => r.json()).catch((e) => console.log(e.name))`,
      storage: {}, watch: [],
    }, server)
    const logs = page.run().console.map((l) => l.text)
    expect(logs).toContain('estado 400')
    expect(logs).toContain('TypeError Failed to fetch')
    expect(logs).toContain('SyntaxError')
    page.close()
  })
})
