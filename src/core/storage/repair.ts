import type { ZodType } from 'zod'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

export interface Repaired<T> {
  value: T
  /** Rutas que no se pudieron conservar tal cual (p. ej. "lessons.p1-hola"). */
  lost: string[]
}

/**
 * Rescata lo válido de un dato guardado que no pasa su esquema: campo por campo y, en los
 * registros (lecciones, borradores…), entrada por entrada. Lo que no sirve toma el valor de
 * `fallback`. `fixEntry` intenta arreglar una entrada dañada antes de descartarla.
 */
export function repair<T extends object>(raw: unknown, schema: ZodType<T>, fallback: T, fixEntry?: (field: string, entry: unknown) => unknown): Repaired<T> {
  const whole = schema.safeParse(raw)
  if (whole.success) return { value: whole.data, lost: [] }
  if (!isObj(raw)) return { value: fallback, lost: ['todo'] }
  const base = fallback as Obj
  const out: Obj = { ...base }
  const lost: string[] = []
  const fits = (field: string, value: unknown): boolean => schema.safeParse({ ...base, [field]: value }).success
  for (const [field, value] of Object.entries(raw)) {
    if (fits(field, value)) {
      out[field] = value
      continue
    }
    if (!isObj(value)) {
      lost.push(field)
      continue
    }
    const kept: Obj = {}
    for (const [id, entry] of Object.entries(value)) {
      if (fits(field, { [id]: entry })) kept[id] = entry
      else {
        lost.push(`${field}.${id}`)
        const fixed = fixEntry?.(field, entry)
        if (fixed !== undefined && fits(field, { [id]: fixed })) kept[id] = fixed
      }
    }
    if (fits(field, kept)) out[field] = kept
  }
  const parsed = schema.safeParse(out)
  return parsed.success ? { value: parsed.data, lost } : { value: fallback, lost: ['todo'] }
}
