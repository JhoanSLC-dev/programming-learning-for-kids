import type { Program } from './ast'
import { PseintError } from './errors'
import { DEFAULT_MAX_STEPS, execute, formatValue, type ExecContext, type ExecEvent } from './interpreter'
import { parse } from './parser'
import { createRobot, type RobotConfig } from './robot'
import type { EngineError, FrameView, OutputLine, RunResult, StageView } from '../types'

export type RunStatus = 'paused' | 'waiting-input' | 'done' | 'error'

export interface RunOptions {
  maxSteps?: number
  robot?: RobotConfig | null
  random?: () => number
}

export interface InputRequest {
  name: string
  line: number
  retry: string | null
}

const TYPE_LABEL: Record<string, string> = { entero: 'Entero', real: 'Real', numero: 'número', cadena: 'Cadena', logico: 'Lógico' }

/**
 * Controla una ejecución paso a paso. `step()` avanza hasta la siguiente línea
 * (la que está a punto de ejecutarse). Sin temporizadores: quien lo usa decide el ritmo.
 */
export class PseintRun {
  status: RunStatus = 'paused'
  line: number | null = null
  output: OutputLine[] = []
  trace: number[] = []
  error: EngineError | null = null
  inputRequest: InputRequest | null = null
  readonly program: Program | null = null

  private readonly ctx: ExecContext
  private readonly gen: Generator<ExecEvent, void, string | undefined> | null = null
  private sameLine = false

  constructor(source: string, opts: RunOptions = {}) {
    this.ctx = {
      frames: [],
      steps: 0,
      maxSteps: opts.maxSteps ?? DEFAULT_MAX_STEPS,
      robot: opts.robot ? createRobot(opts.robot) : null,
      random: opts.random ?? Math.random,
    }
    try {
      this.program = parse(source)
      this.gen = execute(this.program, this.ctx)
    } catch (e) {
      this.setError(e)
    }
  }

  get finished(): boolean {
    return this.status === 'done' || this.status === 'error'
  }

  step(): void {
    if (this.status === 'paused') this.advance(undefined)
  }

  /** Corre hasta pedir una entrada o terminar. El límite de pasos garantiza que termina. */
  runUntilBlocked(): void {
    while (this.status === 'paused') this.advance(undefined)
  }

  provideInput(text: string): void {
    if (this.status !== 'waiting-input' || !this.inputRequest) return
    this.output.push({ text: `> ${text}`, line: this.inputRequest.line, echo: true })
    this.sameLine = false
    this.inputRequest = null
    this.status = 'paused'
    this.advance(text)
  }

  private advance(send: string | undefined): void {
    if (!this.gen) return
    try {
      for (;;) {
        const r = this.gen.next(send)
        send = undefined
        if (r.done) {
          this.status = 'done'
          this.line = null
          return
        }
        const ev = r.value
        if (ev.kind === 'line') {
          this.line = ev.line
          this.trace.push(ev.line)
          return
        }
        if (ev.kind === 'output') {
          const last = this.output.at(-1)
          if (this.sameLine && last) last.text += ev.text
          else this.output.push({ text: ev.text, line: ev.line })
          this.sameLine = !ev.newline
          continue
        }
        this.status = 'waiting-input'
        this.inputRequest = { name: ev.name, line: ev.line, retry: ev.retry }
        return
      }
    } catch (e) {
      this.setError(e)
    }
  }

  private setError(e: unknown): void {
    this.status = 'error'
    this.inputRequest = null
    this.error =
      e instanceof PseintError
        ? { code: e.code, line: e.line, raw: e.message, data: e.data }
        : { code: 'error-interno', line: this.line, raw: e instanceof Error ? e.message : String(e), data: {} }
    if (this.error.line !== null) this.line = this.error.line
  }

  frames(): FrameView[] {
    return this.ctx.frames.map((f) => ({
      name: f.name,
      vars: [...f.vars.values()].map((v) => ({
        name: v.name,
        type: v.type ? TYPE_LABEL[v.type]! : 'sin tipo',
        declared: v.declared,
        value: v.value === undefined ? null : typeof v.value === 'string' ? `"${v.value}"` : formatValue(v.value),
      })),
    }))
  }

  stage(): StageView | null {
    const r = this.ctx.robot
    if (!r) return null
    return {
      cols: r.config.cols, rows: r.config.rows, x: r.x, y: r.y, dir: r.dir,
      goal: r.config.goal, walls: r.config.walls, path: [...r.path], crashed: r.crashed, reachedGoal: r.reachedGoal,
    }
  }

  result(): RunResult {
    return { output: this.output.map((o) => ({ ...o })), trace: [...this.trace], error: this.error, frames: this.frames(), stage: this.stage() }
  }
}

/** Ejecución completa sin interfaz (evaluación de criterios con entradas de prueba). */
export function runPseint(source: string, opts: RunOptions & { inputs?: string[] } = {}): RunResult {
  const run = new PseintRun(source, opts)
  const inputs = [...(opts.inputs ?? [])]
  for (;;) {
    run.runUntilBlocked()
    if (run.status !== 'waiting-input') break
    const next = inputs.shift()
    if (next === undefined || run.inputRequest?.retry) {
      // Sin entradas, o una entrada inválida: en modo prueba no se reintenta.
      run.status = 'error'
      run.error = { code: 'faltan-entradas', line: run.inputRequest?.line ?? null, raw: 'Input requested but none provided', data: { name: run.inputRequest?.name ?? '' } }
      break
    }
    run.provideInput(next)
  }
  return run.result()
}
