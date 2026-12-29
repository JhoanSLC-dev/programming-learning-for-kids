import { z } from 'zod'
import type { SqlInspection, SqlRequest } from './types'

/** Tiempo máximo de una revisión (una consulta recursiva sin fin, por ejemplo). */
export const SQL_TIMEOUT_MS = 3000

const Cell = z.union([z.string(), z.number(), z.null()])
const Rows = z.object({ columns: z.array(z.string()), rows: z.array(z.array(Cell)), truncated: z.boolean() })
const Table = Rows.extend({ name: z.string() })
const Inspection = z.object({
  before: z.array(Table),
  after: z.array(Table),
  statements: z.array(Rows.extend({ line: z.number(), sql: z.string(), kind: z.enum(['rows', 'change', 'schema']), changes: z.number() })),
  error: z.object({ message: z.string(), line: z.number().nullable(), code: z.string().optional() }).nullable(),
  probes: z.record(z.string(), Rows.nullable()),
  references: z.record(z.string(), Rows.nullable()),
})
const Message = z.union([z.object({ token: z.string(), inspection: Inspection }), z.object({ token: z.string(), failed: z.string() })])

const randomToken = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

/** Sin respuesta a tiempo: se apaga el Worker y el alumno ve «tardó demasiado». */
export const timedOut = (req: SqlRequest): SqlInspection => ({
  before: [],
  after: [],
  statements: [],
  error: { message: 'timeout', line: null, code: 'sql-tiempo' },
  probes: Object.fromEntries(req.probes.map((q) => [q, null])),
  references: Object.fromEntries(req.references.map((q) => [q, null])),
})

/** Una revisión = un Worker nuevo (base limpia), con token, Zod y tiempo límite. */
export function inspectInWorker(request: SqlRequest): Promise<SqlInspection> {
  const token = randomToken()
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  return new Promise<SqlInspection>((resolve, reject) => {
    const end = (fn: () => void): void => {
      clearTimeout(timer)
      worker.terminate()
      fn()
    }
    const timer = setTimeout(() => end(() => resolve(timedOut(request))), SQL_TIMEOUT_MS)
    worker.addEventListener('message', (e: MessageEvent) => {
      const parsed = Message.safeParse(e.data)
      if (!parsed.success || parsed.data.token !== token) return
      const msg = parsed.data
      end(() => ('inspection' in msg ? resolve(msg.inspection) : reject(new Error(msg.failed))))
    })
    worker.addEventListener('error', () => end(() => reject(new Error('worker'))))
    worker.postMessage({ token, request: JSON.parse(JSON.stringify(request)) as SqlRequest })
  })
}
