import { describe, expect, it } from 'vitest'
import { STAGE_COLORS, STAGE_THEME_KEYS, THEMES, contrastRatio, type Palette } from '@/app/themes'

// Pares texto/fondo usados en la UI. WCAG AA: 4.5:1 para texto normal.
const PAIRS: [keyof Palette, keyof Palette][] = [
  ['text', 'bg'], ['text', 'surface'], ['text', 'surface2'],
  ['muted', 'bg'], ['muted', 'surface'], ['muted', 'surface2'],
  ['accentFg', 'accent'], ['accent', 'bg'], ['accent', 'surface'],
  ['success', 'surface'], ['warning', 'surface'], ['danger', 'surface'], ['info', 'surface'],
  ['action', 'surface'], ['variable', 'surface'], ['string', 'surface'], ['number', 'surface'], ['rescue', 'surface'],
  ['action', 'surface2'], ['variable', 'surface2'], ['string', 'surface2'], ['number', 'surface2'], ['rescue', 'surface2'],
]

describe('temas', () => {
  it('hay al menos 3 temas con ids únicos y uno gratis', () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(3)
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length)
    expect(THEMES.some((t) => t.price === 0)).toBe(true)
  })

  for (const theme of THEMES) {
    for (const mode of ['dark', 'light'] as const) {
      it.each(PAIRS)(`${theme.id}/${mode}: %s sobre %s cumple AA`, (fg, bg) => {
        const p = theme.palettes[mode]
        expect(contrastRatio(p[fg], p[bg])).toBeGreaterThanOrEqual(4.5)
      })
    }
  }

  for (const mode of ['dark', 'light'] as const)
    it.each(STAGE_THEME_KEYS)(`color de etapa %s (${mode}) cumple AA en todos los temas`, (key) => {
      const c = STAGE_COLORS[mode][key]
      for (const theme of THEMES) {
        const p = theme.palettes[mode]
        for (const bg of [p.bg, p.surface, p.surface2, c.soft]) expect(contrastRatio(c.fg, bg), `${theme.id} ${bg}`).toBeGreaterThanOrEqual(4.5)
        expect(contrastRatio(p.text, c.soft)).toBeGreaterThanOrEqual(4.5)
      }
      expect(contrastRatio(c.on, c.fg)).toBeGreaterThanOrEqual(4.5)
    })

  it('contrastRatio da 21 para negro/blanco', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1)
  })
})
