import type { ConceptCard, SyntaxColor } from '@/core/curriculum/schema'

/**
 * Atajos para escribir tarjetas "Aprende primero" sin ruido.
 * Plantilla de una tarjeta (ver wiki/lesson-schema.md): ilustración + explicación cercana,
 * `syntaxParts` (pieza por pieza), `example` + `exampleOutput` (así se ve en pantalla),
 * `comparison` (cuidado vs así sí), `terms` de ESTA lección y un `tip`.
 */
export type Cards = Record<string, ConceptCard[]>
type Part = NonNullable<ConceptCard['syntaxParts']>[number]
type Output = NonNullable<ConceptCard['exampleOutput']>

export const part = (token: string, role: string, explanation: string, colorRole: SyntaxColor): Part => ({ token, role, explanation, colorRole })
export const ex = (code: string, ...notes: [line: number, text: string][]): NonNullable<ConceptCard['example']> => ({ code, notes: notes.map(([line, text]) => ({ line, text })) })
export const out = (lines: string[], extra: Omit<Output, 'lines' | 'page'> = {}): Output => ({ lines, ...extra })
/** La página real del ejemplo (HTML), o el ejemplo CSS aplicado a `page`. */
export const render = (extra: Omit<Output, 'lines' | 'mode'> = {}): Output => ({ mode: 'html', ...extra })
export const cmp = (wrongCode: string, wrongReason: string, rightCode: string, rightReason: string): NonNullable<ConceptCard['comparison']> => ({ wrongCode, wrongReason, rightCode, rightReason })
export const term = (t: string, meaning: string): NonNullable<ConceptCard['terms']>[number] => ({ term: t, meaning })
/** Une líneas de código; cada ">" al inicio = 4 espacios de sangría (">" adentro, ">>" más adentro). */
export const code = (...lines: string[]): string => lines.map((l) => l.replace(/^>+/, (m) => '    '.repeat(m.length))).join('\n')
