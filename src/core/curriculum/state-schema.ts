import { z } from 'zod'
import { PrimmStepSchema, ScaffoldingLevelSchema } from './schema'

/** Estado del alumno (persistido en IndexedDB e incluido en el respaldo JSON). */
export const LessonProgressSchema = z.object({
  baseDone: z.boolean(),
  /** Criterios logrados alguna vez: una vez marcados no se pierden (sin castigo). */
  criteriaMet: z.array(z.string()),
  challengesDone: z.array(z.string()),
  primm: z.object({ step: PrimmStepSchema, predictionId: z.string().nullable() }),
  completedAt: z.iso.datetime().nullable(),
})
export type LessonProgress = z.infer<typeof LessonProgressSchema>

/** Intentos antes de lograr la lección. Solo sirve para ayudar (y para el informe de la persona adulta). */
export const LessonActivitySchema = z.object({ runs: z.number().int().min(0), errors: z.number().int().min(0), hints: z.number().int().min(0) })
export type LessonActivity = z.infer<typeof LessonActivitySchema>

/** Repaso espaciado: `box` = cuántas veces seguidas se recordó; `due` = cuándo conviene volver a preguntarla. */
export const ReviewSchema = z.object({ box: z.number().int().min(0).max(5), due: z.iso.datetime() })
export type Review = z.infer<typeof ReviewSchema>

export const StudentProgressSchema = z.object({
  lessons: z.record(z.string(), LessonProgressSchema),
  activity: z.record(z.string(), LessonActivitySchema).optional(),
  reviews: z.record(z.string(), ReviewSchema).optional(),
})
export type StudentProgress = z.infer<typeof StudentProgressSchema>

export const WorkspaceStateSchema = z.object({
  /** Borradores por lección y por nivel de andamiaje: cambiar de nivel nunca borra código. */
  drafts: z.record(
    z.string(),
    z.object({ level: ScaffoldingLevelSchema, codes: z.partialRecord(ScaffoldingLevelSchema, z.string()) }),
  ),
  lastLessonId: z.string().nullable(),
})
export type WorkspaceState = z.infer<typeof WorkspaceStateSchema>

export const SpiralTemplateSchema = z.enum(['catalogo', 'tienda', 'refugio', 'misiones'])
export const SpiralProjectStateSchema = z.object({
  template: SpiralTemplateSchema,
  name: z.string().min(1).max(60),
  /** Archivos del proyecto (index.html, styles.css, app.js…). Se llenan desde la Fase 3. */
  files: z.record(z.string(), z.string()),
  /** localStorage virtual del proyecto (Etapa 4), aislado de los datos de la plataforma. */
  storage: z.record(z.string(), z.string()).default({}),
  updatedAt: z.iso.datetime().nullable(),
})
export type SpiralProjectState = z.infer<typeof SpiralProjectStateSchema>

/** Modo libre: programas de PSeInt o páginas web propias, sin objetivos ni revisión. */
export const CreationSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['pseint', 'web']),
  title: z.string().min(1).max(60),
  files: z.record(z.string(), z.string()),
  updatedAt: z.iso.datetime(),
})
export type Creation = z.infer<typeof CreationSchema>
export const CreationsStateSchema = z.object({ items: z.array(CreationSchema) })
export type CreationsState = z.infer<typeof CreationsStateSchema>
export const emptyCreations = (): CreationsState => ({ items: [] })

export const emptyProgress = (): StudentProgress => ({ lessons: {} })
export const emptyWorkspace = (): WorkspaceState => ({ drafts: {}, lastLessonId: null })
export const defaultProject = (): SpiralProjectState => ({
  template: 'catalogo',
  name: 'Mi Catálogo de Favoritos',
  files: {},
  storage: {},
  updatedAt: null,
})
