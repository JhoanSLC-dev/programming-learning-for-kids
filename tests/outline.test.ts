import { describe, expect, it } from 'vitest'
import { outlineOf } from '@/core/curriculum/outline'
import { STAGES } from '@/data/stages'
import { loadStage } from '@/data/stages/load'

describe('índice del currículo', () => {
  it('outline.json está al día (si cambiaste lecciones: npm test -- -u)', async () => {
    await expect(`${JSON.stringify(STAGES.map(outlineOf), null, 1)}\n`).toMatchFileSnapshot('../src/data/stages/outline.json')
  })
  it('cada etapa se carga por separado', async () => {
    for (const s of STAGES) expect(await loadStage(s.id)).toBe(s)
    await expect(loadStage('stage-9')).rejects.toThrow()
  })
})
