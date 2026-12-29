import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Regla: src/core/** (motores, currículo, storage) no depende de Vue, Pinia ni componentes. */
function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return tsFiles(path)
    return path.endsWith('.ts') ? [path] : []
  })
}

const FORBIDDEN = /from\s+['"](vue|pinia|vue-router|@\/stores\/[^'"]*|[^'"]+\.vue)['"]/

describe('arquitectura', () => {
  it('src/core no importa Vue, Pinia, stores ni componentes', () => {
    const offenders = tsFiles('src/core').filter((f) => FORBIDDEN.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })

  it('la app no arrastra el currículo completo: solo su índice y la etapa abierta', () => {
    const vue = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? vue(join(dir, n)) : n.endsWith('.vue') ? [join(dir, n)] : []))
    const offenders = [...tsFiles('src'), ...vue('src')].filter((f) => /from\s+['"]@\/data\/stages['"]/.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })

  it('el código de la app no usa eval ni new Function', () => {
    const files = [...tsFiles('src')]
    const offenders = files.filter((f) => /\beval\s*\(|new\s+Function\s*\(/.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })
})
