import type { Stage } from '@/core/curriculum/schema'
import { STAGE_1 } from './stage-1-pseint'
import { STAGE_2 } from './stage-2-html'
import { STAGE_3 } from './stage-3-css'
import { STAGE_4 } from './stage-4-js'
import { STAGE_5 } from './stage-5-node'
import { STAGE_6 } from './stage-6-db'
import { STAGE_7 } from './stage-7-fullstack'

/** Currículo completo en orden pedagógico. Validado por tests/curriculum.test.ts. */
export const STAGES: Stage[] = [STAGE_1, STAGE_2, STAGE_3, STAGE_4, STAGE_5, STAGE_6, STAGE_7]
