import type { Expr, Program, Stmt, SubDef, VarType } from './ast'
import { PseintError, closest } from './errors'
import { normalize } from './lexer'
import { robotCommand, type RobotState } from './robot'

export type Value = number | string | boolean

/** Eventos que el intérprete emite. Se pausa en cada `line` (antes de ejecutar esa sentencia). */
export type ExecEvent =
  | { kind: 'line'; line: number }
  | { kind: 'output'; text: string; newline: boolean; line: number }
  | { kind: 'input'; name: string; line: number; retry: string | null }

export interface VarSlot {
  name: string
  /** Tipo declarado con Definir, o inferido del primer valor ('numero' si no se declaró). */
  type: VarType | 'numero' | null
  declared: boolean
  value: Value | undefined
}
export interface Frame {
  name: string
  vars: Map<string, VarSlot>
}

export interface ExecContext {
  frames: Frame[]
  steps: number
  maxSteps: number
  robot: RobotState | null
  random: () => number
}

export const DEFAULT_MAX_STEPS = 5000
const MAX_DEPTH = 50
const key = (name: string): string => normalize(name)

const TYPE_LABEL: Record<string, string> = { entero: 'Entero', real: 'Real', numero: 'número', cadena: 'Cadena', logico: 'Lógico' }
const kindOf = (v: Value): 'numero' | 'cadena' | 'logico' => (typeof v === 'number' ? 'numero' : typeof v === 'string' ? 'cadena' : 'logico')
const KIND_LABEL = { numero: 'un número', cadena: 'un texto', logico: 'un valor lógico' } as const

export function formatValue(v: Value): string {
  if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO'
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Number.parseFloat(v.toFixed(6)))
  return v
}

export function* execute(program: Program, ctx: ExecContext): Generator<ExecEvent, void, string | undefined> {
  const subs = new Map(program.subs.map((s) => [key(s.name), s]))
  let line = program.line

  function fail(code: string, data: Record<string, string> = {}, at = line): never {
    throw new PseintError(code, at, data)
  }
  const frame = (): Frame => ctx.frames[ctx.frames.length - 1]!

  function tick(at: number): ExecEvent {
    line = at
    if (++ctx.steps > ctx.maxSteps) fail('demasiados-pasos', { max: String(ctx.maxSteps) })
    return { kind: 'line', line: at }
  }

  function lookup(name: string): VarSlot {
    const slot = frame().vars.get(key(name))
    if (!slot) {
      const suggestion = closest(name, [...frame().vars.values()].map((s) => s.name))
      fail(suggestion ? 'variable-desconocida-sugerencia' : 'variable-desconocida', { name, suggestion: suggestion ?? '' })
    }
    return slot
  }

  function assign(name: string, value: Value): void {
    const vars = frame().vars
    let slot = vars.get(key(name))
    if (!slot) {
      slot = { name, type: null, declared: false, value: undefined }
      vars.set(key(name), slot)
    }
    const kind = kindOf(value)
    if (slot.type === null) slot.type = kind
    const t = slot.type
    const ok = t === 'entero' || t === 'real' || t === 'numero' ? kind === 'numero' : t === kind
    if (!ok) fail('tipo-incompatible', { name: slot.name, expected: TYPE_LABEL[t]!, got: KIND_LABEL[kind], value: formatValue(value) })
    if (t === 'entero' && !Number.isInteger(value)) fail('entero-con-decimales', { name: slot.name, value: formatValue(value) })
    slot.value = value
  }

  function* block(stmts: Stmt[]): Generator<ExecEvent, void, string | undefined> {
    for (const s of stmts) yield* stmt(s)
  }

  function* stmt(s: Stmt): Generator<ExecEvent, void, string | undefined> {
    yield tick(s.line)
    switch (s.kind) {
      case 'define':
        for (const name of s.names) {
          if (frame().vars.get(key(name))?.declared) fail('variable-repetida', { name })
          frame().vars.set(key(name), { name, type: s.type, declared: true, value: undefined })
        }
        return
      case 'assign':
        assign(s.name, yield* evaluate(s.expr))
        return
      case 'write': {
        let text = ''
        for (const e of s.exprs) text += formatValue(yield* evaluate(e))
        yield { kind: 'output', text, newline: s.newline, line: s.line }
        return
      }
      case 'read':
        for (const name of s.names) yield* readInto(name, s.line)
        return
      case 'if': {
        const branch = (yield* condition(s.cond, 'Si')) ? s.then : s.else
        if (branch) yield* block(branch)
        return
      }
      case 'while':
        while (yield* condition(s.cond, 'Mientras')) {
          yield* block(s.body)
          yield tick(s.line)
        }
        return
      case 'for': {
        const from = yield* number(s.from, 'para-no-numero')
        const to = yield* number(s.to, 'para-no-numero')
        const step = s.step ? yield* number(s.step, 'para-no-numero') : 1
        if (step === 0) fail('paso-cero')
        for (let i = from; step > 0 ? i <= to : i >= to; i += step) {
          assign(s.name, i)
          yield* block(s.body)
          yield tick(s.line)
          i = lookup(s.name).value as number // el alumno pudo cambiar la variable dentro del ciclo
        }
        return
      }
      case 'callStmt':
        yield* call(s.name, s.args, false)
        return
    }
  }

  function* readInto(name: string, at: number): Generator<ExecEvent, void, string | undefined> {
    const existing = frame().vars.get(key(name))
    const type = existing?.type ?? null
    let retry: string | null = null
    for (;;) {
      const raw = yield { kind: 'input', name: existing?.name ?? name, line: at, retry }
      if (raw === undefined) fail('faltan-entradas', { name })
      const text = raw.trim()
      const asNumber = text !== '' && Number.isFinite(Number(text.replace(',', '.'))) ? Number(text.replace(',', '.')) : null
      const asBool = /^(verdadero|v|falso|f)$/i.test(text) ? /^v/i.test(text) : null
      let value: Value | null
      if (type === 'entero') value = asNumber !== null && Number.isInteger(asNumber) ? asNumber : null
      else if (type === 'real' || type === 'numero') value = asNumber
      else if (type === 'logico') value = asBool
      else if (type === 'cadena') value = raw
      else value = asNumber ?? raw // sin Definir: un número si lo parece, si no, texto
      if (value !== null) {
        line = at
        assign(name, value)
        return
      }
      retry = type === 'entero' ? 'Escribe un número entero, sin decimales.' : type === 'logico' ? 'Escribe Verdadero o Falso.' : 'Escribe un número.'
    }
  }

  function* condition(e: Expr, where: string): Generator<ExecEvent, boolean, string | undefined> {
    const v = yield* evaluate(e)
    if (typeof v !== 'boolean') fail('condicion-no-logica', { where, value: formatValue(v) })
    return v
  }

  function* number(e: Expr, code: string): Generator<ExecEvent, number, string | undefined> {
    const v = yield* evaluate(e)
    if (typeof v !== 'number') fail(code, { value: formatValue(v) })
    return v
  }

  function* evaluate(e: Expr): Generator<ExecEvent, Value, string | undefined> {
    switch (e.kind) {
      case 'num':
      case 'str':
      case 'bool':
        return e.value
      case 'var': {
        const slot = lookup(e.name)
        if (slot.value === undefined) fail('variable-sin-valor', { name: slot.name })
        return slot.value
      }
      case 'neg': {
        const v = yield* evaluate(e.arg)
        if (typeof v !== 'number') fail('operacion-incompatible', { op: '-', left: KIND_LABEL[kindOf(v)], right: '' })
        return -v
      }
      case 'not': {
        const v = yield* evaluate(e.arg)
        if (typeof v !== 'boolean') fail('logico-no-booleano', { op: 'NO', value: formatValue(v) })
        return !v
      }
      case 'call':
        return (yield* call(e.name, e.args, true)) as Value
      case 'bin': {
        const a = yield* evaluate(e.left)
        if (e.op === 'y' || e.op === 'o') {
          if (typeof a !== 'boolean') fail('logico-no-booleano', { op: e.op.toUpperCase(), value: formatValue(a) })
          if (e.op === 'y' && !a) return false
          if (e.op === 'o' && a) return true
          const b = yield* evaluate(e.right)
          if (typeof b !== 'boolean') fail('logico-no-booleano', { op: e.op.toUpperCase(), value: formatValue(b) })
          return b
        }
        const b = yield* evaluate(e.right)
        return binary(e.op, a, b)
      }
    }
  }

  function binary(op: string, a: Value, b: Value): Value {
    const sameKind = kindOf(a) === kindOf(b)
    if (['=', '<>', '<', '>', '<=', '>='].includes(op)) {
      if (!sameKind) fail('comparacion-incompatible', { left: KIND_LABEL[kindOf(a)], right: KIND_LABEL[kindOf(b)] })
      switch (op) {
        case '=': return a === b
        case '<>': return a !== b
        case '<': return a < b
        case '>': return a > b
        case '<=': return a <= b
        default: return a >= b
      }
    }
    if (op === '+' && typeof a === 'string' && typeof b === 'string') return a + b
    if (typeof a !== 'number' || typeof b !== 'number') fail('operacion-incompatible', { op: op === 'mod' ? 'MOD' : op, left: KIND_LABEL[kindOf(a)], right: KIND_LABEL[kindOf(b)] })
    switch (op) {
      case '+': return a + b
      case '-': return a - b
      case '*': return a * b
      case '^': return a ** b
      case '/':
        if (b === 0) fail('division-cero')
        return a / b
      default:
        if (b === 0) fail('division-cero')
        return a % b
    }
  }

  function* call(name: string, argExprs: Expr[], needValue: boolean): Generator<ExecEvent, Value | undefined, string | undefined> {
    const k = key(name)
    const sub = subs.get(k)
    if (sub) return yield* callSub(sub, argExprs, needValue)
    if (ctx.robot && (k === 'avanzar' || k === 'girarderecha' || k === 'girarizquierda')) {
      if (needValue) fail('subproceso-sin-retorno', { name })
      if (argExprs.length) fail('argumentos-incorrectos', { name, expected: '0', got: String(argExprs.length) })
      const crash = robotCommand(ctx.robot, k)
      if (crash) fail(crash === 'muro' ? 'robot-muro' : 'robot-borde')
      return undefined
    }
    const builtin = BUILTINS[k]
    if (builtin) {
      if (!needValue) fail('funcion-sin-uso', { name })
      const args: Value[] = []
      for (const a of argExprs) args.push(yield* evaluate(a))
      if (args.length !== builtin.arity) fail('argumentos-incorrectos', { name, expected: String(builtin.arity), got: String(args.length) })
      return builtin.fn(args, fail, ctx.random)
    }
    const known = [...subs.values()].map((s) => s.name).concat(ctx.robot ? ['Avanzar', 'GirarDerecha', 'GirarIzquierda'] : [])
    const suggestion = closest(name, known)
    return fail(suggestion ? 'subproceso-desconocido-sugerencia' : 'subproceso-desconocido', { name, suggestion: suggestion ?? '' })
  }

  function* callSub(sub: SubDef, argExprs: Expr[], needValue: boolean): Generator<ExecEvent, Value | undefined, string | undefined> {
    if (needValue && !sub.returnVar) fail('subproceso-sin-retorno', { name: sub.name })
    if (argExprs.length !== sub.params.length) fail('argumentos-incorrectos', { name: sub.name, expected: String(sub.params.length), got: String(argExprs.length) })
    if (ctx.frames.length >= MAX_DEPTH) fail('recursion-profunda', { name: sub.name })
    const values: Value[] = []
    for (const a of argExprs) values.push(yield* evaluate(a))
    const callLine = line
    ctx.frames.push({ name: sub.name, vars: new Map() })
    sub.params.forEach((p, i) => assign(p, values[i]!))
    yield tick(sub.line)
    yield* block(sub.body)
    yield tick(sub.endLine)
    let result: Value | undefined
    if (sub.returnVar) {
      const slot = frame().vars.get(key(sub.returnVar))
      if (slot?.value === undefined) fail('retorno-sin-valor', { name: sub.name, var: sub.returnVar })
      result = slot.value
    }
    ctx.frames.pop()
    line = callLine
    return result
  }

  ctx.frames.push({ name: program.name, vars: new Map() })
  yield tick(program.line)
  yield* block(program.body)
  yield tick(program.endLine)
}

type Fail = (code: string, data?: Record<string, string>) => never
const num = (v: Value | undefined, name: string, fail: Fail): number =>
  typeof v === 'number' ? v : fail('argumento-tipo', { name, expected: 'un número' })
const str = (v: Value | undefined, name: string, fail: Fail): string =>
  typeof v === 'string' ? v : fail('argumento-tipo', { name, expected: 'un texto' })

const BUILTINS: Record<string, { arity: number; fn: (args: Value[], fail: Fail, random: () => number) => Value }> = {
  raiz: { arity: 1, fn: ([x], fail) => (num(x, 'RAIZ', fail) < 0 ? fail('raiz-negativa') : Math.sqrt(x as number)) },
  rc: { arity: 1, fn: ([x], fail) => (num(x, 'RC', fail) < 0 ? fail('raiz-negativa') : Math.sqrt(x as number)) },
  abs: { arity: 1, fn: ([x], fail) => Math.abs(num(x, 'ABS', fail)) },
  trunc: { arity: 1, fn: ([x], fail) => Math.trunc(num(x, 'TRUNC', fail)) },
  redon: { arity: 1, fn: ([x], fail) => Math.round(num(x, 'REDON', fail)) },
  azar: { arity: 1, fn: ([x], fail, random) => Math.floor(random() * num(x, 'AZAR', fail)) },
  longitud: { arity: 1, fn: ([x], fail) => str(x, 'LONGITUD', fail).length },
  mayusculas: { arity: 1, fn: ([x], fail) => str(x, 'MAYUSCULAS', fail).toUpperCase() },
  minusculas: { arity: 1, fn: ([x], fail) => str(x, 'MINUSCULAS', fail).toLowerCase() },
}
