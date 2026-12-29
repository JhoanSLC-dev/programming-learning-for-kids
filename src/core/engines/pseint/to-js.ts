import type { Expr, Program, Stmt } from './ast'

/**
 * Puente ES → EN: traduce el AST a JavaScript equivalente SOLO para mostrarlo.
 * Nunca se ejecuta.
 */
const OPS: Record<string, string> = { y: '&&', o: '||', '=': '===', '<>': '!==', mod: '%', '^': '**' }
const FUNCS: Record<string, (a: string[]) => string> = {
  raiz: (a) => `Math.sqrt(${a[0]})`, rc: (a) => `Math.sqrt(${a[0]})`, abs: (a) => `Math.abs(${a[0]})`,
  trunc: (a) => `Math.trunc(${a[0]})`, redon: (a) => `Math.round(${a[0]})`, azar: (a) => `Math.floor(Math.random() * ${a[0]})`,
  longitud: (a) => `${a[0]}.length`, mayusculas: (a) => `${a[0]}.toUpperCase()`, minusculas: (a) => `${a[0]}.toLowerCase()`,
}

function expr(e: Expr): string {
  switch (e.kind) {
    case 'num': return String(e.value)
    case 'str': return JSON.stringify(e.value)
    case 'bool': return String(e.value)
    case 'var': return e.name
    case 'neg': return `-${expr(e.arg)}`
    case 'not': return `!(${expr(e.arg)})`
    case 'bin': return `${wrap(e.left)} ${OPS[e.op] ?? e.op} ${wrap(e.right)}`
    case 'call': {
      const args = e.args.map(expr)
      return FUNCS[e.name.toLowerCase()]?.(args) ?? `${e.name}(${args.join(', ')})`
    }
  }
}
const wrap = (e: Expr): string => (e.kind === 'bin' ? `(${expr(e)})` : expr(e))

function stmts(list: Stmt[], depth: number, out: string[]): void {
  const pad = '  '.repeat(depth)
  for (const s of list) {
    switch (s.kind) {
      case 'define': out.push(`${pad}let ${s.names.join(', ')};`); break
      case 'assign': out.push(`${pad}${s.name} = ${expr(s.expr)};`); break
      case 'write': out.push(`${pad}console.log(${s.exprs.map(expr).join(' + ')});`); break
      case 'read': for (const n of s.names) out.push(`${pad}${n} = prompt("${n}");`); break
      case 'callStmt': out.push(`${pad}${s.name}(${s.args.map(expr).join(', ')});`); break
      case 'if':
        out.push(`${pad}if (${expr(s.cond)}) {`)
        stmts(s.then, depth + 1, out)
        if (s.else) {
          out.push(`${pad}} else {`)
          stmts(s.else, depth + 1, out)
        }
        out.push(`${pad}}`)
        break
      case 'while':
        out.push(`${pad}while (${expr(s.cond)}) {`)
        stmts(s.body, depth + 1, out)
        out.push(`${pad}}`)
        break
      case 'for': {
        const step = s.step ? expr(s.step) : '1'
        const cmp = step.startsWith('-') ? '>=' : '<='
        out.push(`${pad}for (let ${s.name} = ${expr(s.from)}; ${s.name} ${cmp} ${expr(s.to)}; ${s.name} += ${step}) {`)
        stmts(s.body, depth + 1, out)
        out.push(`${pad}}`)
        break
      }
    }
  }
}

export function toJs(program: Program): string {
  const out: string[] = []
  for (const sub of program.subs) {
    out.push(`function ${sub.name}(${sub.params.join(', ')}) {`)
    if (sub.returnVar) out.push(`  let ${sub.returnVar};`)
    stmts(sub.body, 1, out)
    if (sub.returnVar) out.push(`  return ${sub.returnVar};`)
    out.push('}', '')
  }
  out.push(`// Algoritmo ${program.name}`)
  stmts(program.body, 0, out)
  return out.join('\n')
}
