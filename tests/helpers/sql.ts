import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { SqlJsStatic } from 'sql.js'
import { inspectSqlWith, type SqlInspector } from '@/core/engines/sql'

/** sql.js en proceso para los tests (en la app corre en un Worker). El wasm se lee del disco. */
const require = createRequire(import.meta.url)
const init = require('sql.js') as (cfg: { wasmBinary: ArrayBuffer }) => Promise<SqlJsStatic>
const wasm = readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm'))
let loaded: Promise<SqlJsStatic> | null = null
export const loadSql = (): Promise<SqlJsStatic> => (loaded ??= init({ wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) }))

export const nodeSqlInspector: SqlInspector = async (request) => inspectSqlWith(await loadSql(), request)
