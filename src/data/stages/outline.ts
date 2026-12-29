import type { StageOutline } from '@/core/curriculum/outline'
import json from './outline.json'

/** Índice del currículo. outline.json lo escribe tests/outline.test.ts: tras cambiar lecciones, `npm test -- -u`. */
export const OUTLINE = json as unknown as StageOutline[]
