/** Error de PSeInt con código estable para el traductor humano (src/core/errors). */
export class PseintError extends Error {
  constructor(
    readonly code: string,
    readonly line: number | null,
    readonly data: Record<string, string> = {},
    raw?: string,
  ) {
    super(raw ?? `${code} at line ${line ?? '?'}`)
  }
}

export function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]!
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]!
}

/** Palabra más parecida (distancia ≤ 2), para sugerir "¿Quisiste decir…?". */
export function closest(word: string, candidates: Iterable<string>): string | null {
  let best: string | null = null
  let bestDist = 3
  const w = word.toLowerCase()
  for (const c of candidates) {
    const d = levenshtein(w, c.toLowerCase())
    if (d < bestDist) [best, bestDist] = [c, d]
  }
  return best
}
