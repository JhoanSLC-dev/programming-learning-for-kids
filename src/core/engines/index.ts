import type { EngineId } from '@/core/curriculum/schema'
import type { RunResult } from './types'
import { runPseint, type RunOptions } from './pseint'
import { runWeb, type WebRunOptions } from './sandbox'
import { runHttp } from './http-sim'
import { runSql } from './sql'

export type { RunResult, EngineError, OutputLine, FrameView, VarView, StageView } from './types'

export interface HeadlessOptions extends RunOptions, WebRunOptions {
  inputs?: string[]
}

/** Ejecución sin interfaz, usada para evaluar criterios (incluye casos con entradas). */
const ENGINES: Record<EngineId, (code: string, opts: HeadlessOptions) => RunResult> = {
  pseint: runPseint,
  web: runWeb,
  http: runHttp,
  sql: runSql,
}

export function runEngine(engine: EngineId, code: string, opts: HeadlessOptions = {}): RunResult {
  return ENGINES[engine](code, opts)
}
