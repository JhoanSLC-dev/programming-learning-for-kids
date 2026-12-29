import { describe, expect, it } from 'vitest'
import { nodeSqlInspector } from './helpers/sql'
import { sqlError, withSql, runSql } from '@/core/engines/sql'
import { checkPasses, sqlQueries } from '@/core/curriculum/evaluate'
import { translateError } from '@/core/errors/translate'
import type { CriterionCheck } from '@/core/curriculum/schema'

const SETUP = "CREATE TABLE mascotas (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, especie TEXT, edad INTEGER);\nINSERT INTO mascotas (nombre, especie, edad) VALUES ('Coco', 'perro', 3), ('Luna', 'gato', 5), ('Kiwi', 'loro', 1);"
const inspect = (code: string, probes: string[] = [], references: string[] = []) => nodeSqlInspector({ setup: SETUP, code, probes, references })

describe('motor SQL (sql.js)', () => {
  it('ejecuta cada instrucción con su línea y muestra las tablas antes y después', async () => {
    const ins = await inspect("SELECT nombre FROM mascotas;\n\n-- nueva\nINSERT INTO mascotas (nombre, especie, edad) VALUES ('Nube', 'gato', 2);\nSELECT COUNT(*) FROM mascotas")
    expect(ins.error).toBeNull()
    expect(ins.statements.map((s) => [s.line, s.kind, s.changes])).toEqual([[1, 'rows', 0], [4, 'change', 1], [5, 'rows', 0]])
    expect(ins.statements[0]!.rows).toEqual([['Coco'], ['Luna'], ['Kiwi']])
    expect(ins.statements[1]!.sql.startsWith('INSERT')).toBe(true)
    expect(ins.before[0]!.rows).toHaveLength(3)
    expect(ins.after[0]!.rows).toHaveLength(4)
    expect(ins.after[0]!.columns).toEqual(['id', 'nombre', 'especie', 'edad'])
  })

  it('se detiene en el primer error, con la línea de la palabra que confundió', async () => {
    const ins = await inspect("SELECT nombre FROM mascotas;\nSELECT nombre\nFRUM mascotas;\nSELECT 1")
    expect(ins.statements).toHaveLength(1)
    expect(ins.error).toEqual({ message: 'near "mascotas": syntax error', line: 3 })
  })

  it('cada error común sale traducido, sin marcadores ni mensaje crudo', async () => {
    const cases: [string, string][] = [
      ['SELECT * FROM mascota', 'sql-tabla'],
      ["SELECT * FROM mascotas WHERE especie = gato", 'sql-columna'],
      ["SELECT * FROM mascotas WHERE especie = 'gato", 'sql-simbolo'],
      ['SELECT * FROM mascotas WHERE (edad > 1', 'sql-incompleto'],
      ["INSERT INTO mascotas (id, nombre) VALUES (1, 'Otra')", 'sql-repetido'],
      ['INSERT INTO mascotas (especie) VALUES (\'pez\')', 'sql-vacio'],
      ["INSERT INTO mascotas (nombre, edad) VALUES ('Sol')", 'sql-valores'],
      ['SELECT * FROM mascotas WHERE COUNT(*) > 1', 'sql-agregado'],
      ['SELECT CONTAR(*) FROM mascotas', 'sql-funcion'],
      ['CREATE TABLE mascotas (id INTEGER)', 'sql-ya-existe'],
    ]
    for (const [code, expected] of cases) {
      const err = withSql(runSql(), await inspect(code)).error
      expect(err?.code, code).toBe(expected)
      expect(JSON.stringify(translateError(err!)), code).not.toMatch(/\{\w+\}/)
    }
    expect(sqlError({ message: 'algo raro', line: 2 }).code).toBe('sql-otro')
  })

  it('las comprobaciones leen la última tabla de resultados y la base final', async () => {
    const check = async (code: string, k: CriterionCheck): Promise<boolean> => {
      const { probes, references } = sqlQueries([{ id: 'x', label: 'x', checks: [k] }])
      return checkPasses(k, { code, result: withSql(runSql(), await inspect(code, probes, references)) })
    }
    const gatos = "SELECT nombre FROM mascotas WHERE especie = 'gato'"
    expect(await check(gatos, { kind: 'sql-result', columns: ['nombre'], minRows: 1, maxRows: 1, includes: 'luna' })).toBe(true)
    expect(await check(gatos, { kind: 'sql-result', sameAs: "SELECT nombre FROM mascotas WHERE edad = 5" })).toBe(true)
    expect(await check('SELECT nombre FROM mascotas', { kind: 'sql-result', sameAs: 'SELECT nombre FROM mascotas ORDER BY nombre', ordered: true })).toBe(false)
    expect(await check('SELECT nombre FROM mascotas', { kind: 'sql-result', sameAs: 'SELECT nombre FROM mascotas ORDER BY nombre' })).toBe(true)
    const borrar = "DELETE FROM mascotas WHERE nombre = 'Kiwi'"
    expect(await check(borrar, { kind: 'sql-state', query: 'SELECT COUNT(*) FROM mascotas', equals: [[2]] })).toBe(true)
    expect(await check(borrar, { kind: 'sql-result', minRows: 0 })).toBe(false)
    expect(await check('SELECT * FROM nada', { kind: 'sql-state', query: 'SELECT * FROM mascotas', minRows: 1 })).toBe(false)
  })

  it('una tabla enorme se corta a 200 filas', async () => {
    const ins = await inspect('WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n LIMIT 1000) SELECT x FROM n')
    expect(ins.statements[0]!.rows).toHaveLength(200)
    expect(ins.statements[0]!.truncated).toBe(true)
  })
})
