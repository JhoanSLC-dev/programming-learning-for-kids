import type { BinaryOp, Expr, Program, Stmt, SubDef, VarType } from './ast'
import { PseintError, closest } from './errors'
import { KEYWORDS_DISPLAY, lex, normalize, type Token } from './lexer'

/** Qué cierre corresponde a cada apertura (para errores "falta FinSi" con la línea del Si). */
const CLOSER_FOR: Record<string, { closer: string; code: string }> = {
  si: { closer: 'finsi', code: 'falta-finsi' },
  mientras: { closer: 'finmientras', code: 'falta-finmientras' },
  para: { closer: 'finpara', code: 'falta-finpara' },
  algoritmo: { closer: 'finalgoritmo', code: 'falta-finalgoritmo' },
  subproceso: { closer: 'finsubproceso', code: 'falta-finsubproceso' },
}
const ALL_CLOSERS = new Set(['finsi', 'sino', 'finmientras', 'finpara', 'finalgoritmo', 'finsubproceso'])
const TYPES: Record<string, VarType> = { entero: 'entero', real: 'real', cadena: 'cadena', logico: 'logico' }
const SUGGESTABLE = ['Avanzar', 'GirarDerecha', 'GirarIzquierda', 'Mostrar', 'Imprimir']

export function parse(source: string): Program {
  return new Parser(lex(source)).program()
}

class Parser {
  private pos = 0
  constructor(private readonly tokens: Token[]) {}

  private get tok(): Token {
    return this.tokens[this.pos]!
  }
  private peek(offset = 1): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)]!
  }
  private isKw(value: string): boolean {
    return this.tok.kind === 'kw' && this.tok.value === value
  }
  private isOp(value: string): boolean {
    return this.tok.kind === 'op' && this.tok.value === value
  }
  private next(): Token {
    const t = this.tok
    if (t.kind !== 'eof') this.pos++
    return t
  }
  private skipNewlines(): void {
    while (this.tok.kind === 'nl') this.pos++
  }
  private fail(code: string, data: Record<string, string> = {}, line = this.tok.line): never {
    throw new PseintError(code, line, data)
  }
  private describe(t: Token): string {
    if (t.kind === 'eof') return 'el final del programa'
    if (t.kind === 'nl') return 'el final de la línea'
    return t.kind === 'str' ? `"${t.value}"` : t.value
  }
  private endOfStatement(): void {
    if (this.tok.kind === 'nl' || this.tok.kind === 'eof') return
    this.fail('sobra-texto', { text: this.describe(this.tok) })
  }

  program(): Program {
    const subs: SubDef[] = []
    let main: Program | null = null
    this.skipNewlines()
    while (this.tok.kind !== 'eof') {
      if (this.isKw('subproceso')) subs.push(this.subDef())
      else if (this.isKw('algoritmo')) {
        if (main) this.fail('algoritmo-repetido')
        main = this.mainDef()
      } else if (main) this.fail('codigo-fuera-del-algoritmo', { text: this.describe(this.tok) })
      else this.fail('falta-algoritmo')
      this.skipNewlines()
    }
    if (!main) this.fail('falta-algoritmo', {}, 1)
    main.subs = subs
    const names = new Set<string>()
    for (const s of subs) {
      const key = normalize(s.name)
      if (names.has(key)) this.fail('subproceso-repetido', { name: s.name }, s.line)
      names.add(key)
    }
    return main
  }

  private mainDef(): Program {
    const line = this.next().line
    if (this.tok.kind !== 'id') this.fail('falta-nombre-algoritmo')
    const name = this.next().value
    this.endOfStatement()
    const { body, endLine } = this.block(['finalgoritmo'], 'algoritmo', line)
    return { name, body, subs: [], line, endLine }
  }

  private subDef(): SubDef {
    const line = this.next().line
    if (this.tok.kind !== 'id') this.fail('falta-nombre-subproceso')
    let name = this.next().value
    let returnVar: string | null = null
    if (this.isOp('<-') || this.isOp('=')) {
      this.next()
      if (this.tok.kind !== 'id') this.fail('falta-nombre-subproceso')
      returnVar = name
      name = this.next().value
    }
    const params: string[] = []
    if (this.isOp('(')) {
      this.next()
      while (!this.isOp(')')) {
        if (this.tok.kind !== 'id') this.fail('parametro-invalido', { text: this.describe(this.tok) })
        params.push(this.next().value)
        if (this.isOp(',')) this.next()
        else if (!this.isOp(')')) this.fail('parentesis-sin-cerrar', {}, line)
      }
      this.next()
    }
    this.endOfStatement()
    const { body, endLine } = this.block(['finsubproceso'], 'subproceso', line)
    return { name, params, returnVar, body, line, endLine }
  }

  /** Lee sentencias hasta un cierre de `terminators`. Devuelve el cierre encontrado. */
  private block(terminators: string[], opener: string, openerLine: number): { body: Stmt[]; endLine: number; closer: string } {
    const body: Stmt[] = []
    for (;;) {
      this.skipNewlines()
      const t = this.tok
      if (t.kind === 'kw' && terminators.includes(t.value)) {
        this.next()
        if (t.value !== 'sino') this.endOfStatement()
        return { body, endLine: t.line, closer: t.value }
      }
      if (t.kind === 'eof' || (t.kind === 'kw' && (ALL_CLOSERS.has(t.value) || t.value === 'subproceso' || t.value === 'algoritmo'))) {
        const missing = CLOSER_FOR[opener]!
        // Un cierre de otro bloque: se olvidó cerrar este, o sobra ese cierre.
        if (t.kind === 'kw' && ALL_CLOSERS.has(t.value) && opener === 'algoritmo') this.fail('cierre-sin-apertura', { word: this.displayKw(t.value) })
        this.fail(missing.code, { line: String(openerLine) }, openerLine)
      }
      body.push(this.statement())
    }
  }

  private displayKw(kw: string): string {
    return KEYWORDS_DISPLAY.find((k) => normalize(k) === kw) ?? kw
  }

  private statement(): Stmt {
    const t = this.tok
    const line = t.line
    if (t.kind === 'kw') {
      const after = this.peek()
      if (after.kind === 'op' && (after.value === '<-' || after.value === '=')) this.fail('palabra-reservada', { word: this.displayKw(t.value) })
      switch (t.value) {
        case 'definir':
          return this.define()
        case 'escribir':
          return this.write()
        case 'leer':
          return this.read()
        case 'si':
          return this.ifStmt()
        case 'mientras':
          return this.whileStmt()
        case 'para':
          return this.forStmt()
        case 'repetir':
        case 'segun':
          this.fail('no-soportado', { word: t.value === 'repetir' ? 'Repetir' : 'Segun' })
      }
      this.fail('palabra-fuera-de-lugar', { word: this.displayKw(t.value) })
    }
    if (t.kind === 'id') {
      const nxt = this.peek()
      if (nxt.kind === 'op' && nxt.value === '<-') {
        this.next()
        this.next()
        const expr = this.expr()
        this.endOfStatement()
        return { kind: 'assign', name: t.value, expr, line }
      }
      if (nxt.kind === 'op' && nxt.value === '=') this.fail('asignacion-con-igual', { name: t.value })
      if (nxt.kind === 'nl' || nxt.kind === 'eof' || (nxt.kind === 'op' && nxt.value === '(')) {
        this.next()
        const args = this.isOp('(') ? this.args(line) : []
        this.endOfStatement()
        return { kind: 'callStmt', name: t.value, args, line }
      }
      const suggestion = closest(t.value, [...KEYWORDS_DISPLAY, ...SUGGESTABLE])
      this.fail(suggestion ? 'instruccion-desconocida-sugerencia' : 'instruccion-desconocida', { word: t.value, suggestion: suggestion ?? '' })
    }
    this.fail('instruccion-desconocida', { word: this.describe(t), suggestion: '' })
  }

  private define(): Stmt {
    const line = this.next().line
    const names = this.idList('definir-sin-variable')
    if (!this.isKw('como')) this.fail('falta-como')
    this.next()
    const typeTok = this.next()
    const type = typeTok.kind === 'kw' ? TYPES[typeTok.value] : undefined
    if (!type) this.fail('tipo-desconocido', { word: this.describe(typeTok) }, typeTok.line)
    this.endOfStatement()
    return { kind: 'define', names, type, line }
  }

  private idList(emptyCode: string): string[] {
    const names: string[] = []
    do {
      if (names.length) this.next()
      if (this.tok.kind !== 'id') this.fail(emptyCode, { text: this.describe(this.tok) })
      names.push(this.next().value)
    } while (this.isOp(','))
    return names
  }

  private write(): Stmt {
    const line = this.next().line
    let newline = true
    if (this.isKw('sin')) {
      this.next()
      if (!this.isKw('saltar')) this.fail('sin-saltar-incompleto')
      this.next()
      newline = false
    }
    if (this.tok.kind === 'nl' || this.tok.kind === 'eof') this.fail('escribir-vacio')
    const exprs = [this.expr()]
    while (this.isOp(',')) {
      this.next()
      exprs.push(this.expr())
    }
    if (this.tok.kind === 'str' || this.tok.kind === 'num' || this.tok.kind === 'id') this.fail('falta-coma')
    this.endOfStatement()
    return { kind: 'write', exprs, newline, line }
  }

  private read(): Stmt {
    const line = this.next().line
    const names = this.idList('leer-sin-variable')
    this.endOfStatement()
    return { kind: 'read', names, line }
  }

  private ifStmt(): Stmt {
    const line = this.next().line
    const cond = this.expr()
    this.skipNewlines()
    if (!this.isKw('entonces')) this.fail('falta-entonces', { line: String(line) }, line)
    this.next()
    const first = this.block(['sino', 'finsi'], 'si', line)
    if (first.closer === 'finsi') return { kind: 'if', cond, then: first.body, else: null, line, endLine: first.endLine }
    const second = this.block(['finsi'], 'si', line)
    return { kind: 'if', cond, then: first.body, else: second.body, line, endLine: second.endLine }
  }

  private whileStmt(): Stmt {
    const line = this.next().line
    const cond = this.expr()
    this.skipNewlines()
    if (!this.isKw('hacer')) this.fail('falta-hacer', { word: 'Mientras', line: String(line) }, line)
    this.next()
    const { body, endLine } = this.block(['finmientras'], 'mientras', line)
    return { kind: 'while', cond, body, line, endLine }
  }

  private forStmt(): Stmt {
    const line = this.next().line
    if (this.tok.kind !== 'id') this.fail('para-sin-variable')
    const name = this.next().value
    if (!this.isOp('<-')) this.fail(this.isOp('=') ? 'asignacion-con-igual' : 'para-sin-flecha', { name })
    this.next()
    const from = this.expr()
    if (!this.isKw('hasta')) this.fail('falta-hasta')
    this.next()
    const to = this.expr()
    let step: Expr | null = null
    if (this.isKw('con')) {
      this.next()
      if (!this.isKw('paso')) this.fail('con-paso-incompleto')
      this.next()
      step = this.expr()
    }
    this.skipNewlines()
    if (!this.isKw('hacer')) this.fail('falta-hacer', { word: 'Para', line: String(line) }, line)
    this.next()
    const { body, endLine } = this.block(['finpara'], 'para', line)
    return { kind: 'for', name, from, to, step, body, line, endLine }
  }

  private args(line: number): Expr[] {
    this.next() // (
    const args: Expr[] = []
    if (this.isOp(')')) {
      this.next()
      return args
    }
    for (;;) {
      args.push(this.expr())
      if (this.isOp(',')) {
        this.next()
        continue
      }
      if (this.isOp(')')) {
        this.next()
        return args
      }
      this.fail('parentesis-sin-cerrar', {}, line)
    }
  }

  // ── Expresiones (de menor a mayor precedencia) ─────────────────────────
  expr(): Expr {
    return this.or()
  }
  private binaryLevel(nextLevel: () => Expr, ops: Record<string, BinaryOp>): Expr {
    let left = nextLevel()
    for (;;) {
      const t = this.tok
      const op = (t.kind === 'op' || t.kind === 'kw') && Object.hasOwn(ops, t.value) ? ops[t.value] : undefined
      if (!op) return left
      this.next()
      left = { kind: 'bin', op, left, right: nextLevel(), line: t.line }
    }
  }
  private or(): Expr {
    return this.binaryLevel(() => this.and(), { o: 'o', '|': 'o' })
  }
  private and(): Expr {
    return this.binaryLevel(() => this.not(), { y: 'y', '&': 'y' })
  }
  private not(): Expr {
    if (this.isKw('no') || this.isOp('~')) {
      const line = this.next().line
      return { kind: 'not', arg: this.not(), line }
    }
    return this.cmp()
  }
  private cmp(): Expr {
    const left = this.add()
    const ops: Record<string, BinaryOp> = { '=': '=', '==': '=', '<>': '<>', '!=': '<>', '<': '<', '>': '>', '<=': '<=', '>=': '>=' }
    const t = this.tok
    if (t.kind !== 'op' || !Object.hasOwn(ops, t.value)) return left
    this.next()
    return { kind: 'bin', op: ops[t.value]!, left, right: this.add(), line: t.line }
  }
  private add(): Expr {
    return this.binaryLevel(() => this.mul(), { '+': '+', '-': '-' })
  }
  private mul(): Expr {
    return this.binaryLevel(() => this.pow(), { '*': '*', '/': '/', mod: 'mod', '%': 'mod' })
  }
  private pow(): Expr {
    const base = this.unary()
    if (!this.isOp('^')) return base
    const line = this.next().line
    return { kind: 'bin', op: '^', left: base, right: this.pow(), line }
  }
  private unary(): Expr {
    if (this.isOp('-')) {
      const line = this.next().line
      return { kind: 'neg', arg: this.unary(), line }
    }
    if (this.isOp('+')) this.next()
    return this.primary()
  }
  private primary(): Expr {
    const t = this.tok
    const line = t.line
    if (t.kind === 'num') {
      this.next()
      return { kind: 'num', value: Number(t.value), line }
    }
    if (t.kind === 'str') {
      this.next()
      return { kind: 'str', value: t.value, line }
    }
    if (t.kind === 'kw' && (t.value === 'verdadero' || t.value === 'falso')) {
      this.next()
      return { kind: 'bool', value: t.value === 'verdadero', line }
    }
    if (t.kind === 'id') {
      this.next()
      if (this.isOp('(')) return { kind: 'call', name: t.value, args: this.args(line), line }
      return { kind: 'var', name: t.value, line }
    }
    if (t.kind === 'op' && t.value === '(') {
      this.next()
      const inner = this.expr()
      if (!this.isOp(')')) this.fail('parentesis-sin-cerrar', {}, line)
      this.next()
      return inner
    }
    this.fail('expresion-incompleta', { found: this.describe(t) })
  }
}
