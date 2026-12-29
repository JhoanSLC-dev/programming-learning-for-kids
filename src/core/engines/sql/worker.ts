/**
 * Worker del motor SQL: carga sql.js (SQLite en WebAssembly) y hace UNA revisión.
 * Sin red ni almacenamiento: la base vive en memoria y desaparece con el Worker.
 */
import initSqlJs from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { inspectSqlWith } from './run'
import type { SqlRequest } from './types'

interface Scope {
  postMessage(message: unknown): void
  addEventListener(type: 'message', listener: (e: MessageEvent<{ token: string; request: SqlRequest }>) => void): void
}
const scope = self as unknown as Scope
const ready = initSqlJs({ locateFile: () => wasmUrl })

scope.addEventListener('message', (e) => {
  const { token, request } = e.data
  void ready.then(
    (SQL) => {
      try {
        scope.postMessage({ token, inspection: inspectSqlWith(SQL, request) })
      } catch (err) {
        // Los datos iniciales de la lección fallaron: error del currículo, no del alumno.
        scope.postMessage({ token, failed: err instanceof Error ? err.message : String(err) })
      }
    },
    () => scope.postMessage({ token, failed: 'sql.js no cargó' }),
  )
})
