import { shallowRef } from 'vue'
import { ServerHost, type HttpExchange, type HttpRequest, type HttpResponse, type ServerInfo } from '@/core/engines/http-sim'
import type { SqlTable } from '@/core/engines/sql'

/** Registro del laboratorio del servidor: peticiones con su respuesta y avisos (encendido, reinicio…). */
export type ServerLogEntry = { kind: 'exchange'; exchange: HttpExchange } | { kind: 'event'; text: string }
export interface ServerView {
  status: 'off' | 'starting' | 'on' | 'error'
  info: ServerInfo | null
  log: ServerLogEntry[]
  /** Con base de datos: cómo están sus tablas ahora. */
  tables: SqlTable[] | null
  /** Sube cada vez que el alumno reinicia el servidor (la vista previa se recarga para pedir los datos otra vez). */
  epoch: number
}
const off = (): ServerView => ({ status: 'off', info: null, log: [], tables: null, epoch: 0 })

/** Laboratorio del servidor: un Worker propio cuya memoria dura hasta reiniciarlo. `source` = código y base actuales. */
export function createServerLab(source: () => { code: string; db?: string } | null) {
  const view = shallowRef<ServerView>(off())
  let live: ServerHost | null = null
  const pushLog = (entry: ServerLogEntry): ServerLogEntry[] => [...view.value.log, entry].slice(-40)
  function stop(note?: string): void {
    live?.stop()
    live = null
    if (view.value.status !== 'off' || note) view.value = { ...view.value, status: 'off', log: note ? pushLog({ kind: 'event', text: note }) : view.value.log }
  }
  async function refreshTables(host: ServerHost): Promise<void> {
    if (source()?.db === undefined) return
    const state = await host.db()
    if (live === host && state) view.value = { ...view.value, tables: state.tables }
  }
  /**
   * Enciende un servidor nuevo con el código actual (la memoria del anterior se pierde).
   * `dbData`: la base del servidor anterior (reiniciar no borra la base de datos, como en la vida real).
   */
  async function start(note: string, dbData?: string): Promise<void> {
    const src = source()
    if (!src || typeof Worker === 'undefined') return
    live?.stop()
    const host = new ServerHost(src.code, { db: src.db, dbData })
    live = host
    view.value = { ...view.value, status: 'starting', info: null, log: pushLog({ kind: 'event', text: note }) }
    const info = await host.ready
    if (live !== host) return
    view.value = { ...view.value, status: info.error || !info.listening ? 'error' : 'on', info }
    await refreshTables(host)
  }
  /** Reiniciar: la memoria (arreglos) se borra; la base de datos conserva sus datos. */
  async function restart(): Promise<void> {
    const hasDb = source()?.db !== undefined
    const data = hasDb && live?.alive ? await live.exportDb() : null
    await start(hasDb ? 'Reiniciaste el servidor: la memoria empezó de cero, pero la base de datos guardó todo.' : 'Reiniciaste el servidor: su memoria empezó de cero.', data ?? undefined)
    view.value = { ...view.value, epoch: view.value.epoch + 1 }
  }
  /** Vuelve la base a los datos iniciales de la lección (servidor nuevo). */
  async function resetDb(): Promise<void> {
    await start('Volviste a los datos iniciales de la base.')
    view.value = { ...view.value, epoch: view.value.epoch + 1 }
  }
  async function send(req: HttpRequest): Promise<HttpExchange | null> {
    if (!live) await start('Encendiste el servidor.')
    const host = live
    if (!host) return null
    const exchange = await host.request(req)
    if (live !== host) return exchange
    const crashed = !host.alive
    view.value = { ...view.value, status: crashed ? 'error' : view.value.status, log: pushLog({ kind: 'exchange', exchange }) }
    await refreshTables(host)
    return exchange
  }
  /** fetch de la página (Etapa 7): lo responde este servidor (se enciende solo). */
  async function fetch(req: HttpRequest): Promise<HttpResponse | null> {
    if (!live) await start('Tu página encendió el servidor.')
    return (await send(req))?.response ?? null
  }
  /** Otra lección: apaga el servidor y limpia su registro. */
  function reset(): void {
    stop()
    view.value = off()
  }
  return { view, start, stop, reset, restart, resetDb, send, fetch }
}
