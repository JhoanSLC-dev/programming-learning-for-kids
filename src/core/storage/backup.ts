import { z } from 'zod'
import { migrateProgressIds, migrateWorkspaceIds } from '../curriculum/lesson-ids'
import { PreferencesSchema, type Preferences } from './preferences'
import {
  SpiralProjectStateSchema,
  StudentProgressSchema,
  WorkspaceStateSchema,
  defaultProject,
  emptyProgress,
  emptyWorkspace,
  type SpiralProjectState,
  type StudentProgress,
  type WorkspaceState,
} from '@/core/curriculum/state-schema'

export const BACKUP_VERSION = 4

export const BackupSchema = z.object({
  app: z.literal('taller-codigo'),
  schemaVersion: z.literal(BACKUP_VERSION),
  exportedAt: z.iso.datetime(),
  preferences: PreferencesSchema,
  progress: StudentProgressSchema,
  workspace: WorkspaceStateSchema,
  project: SpiralProjectStateSchema,
})
export type Backup = z.infer<typeof BackupSchema>

export interface BackupData {
  preferences: Preferences
  progress: StudentProgress
  workspace: WorkspaceState
  project: SpiralProjectState
}

export function createBackup(data: BackupData, now = new Date()): Backup {
  return { app: 'taller-codigo', schemaVersion: BACKUP_VERSION, exportedAt: now.toISOString(), ...structuredClone(data) }
}

/** Migraciones por versión: cada una lleva el JSON de vN a vN+1. */
const MIGRATIONS: Record<number, (json: Record<string, unknown>) => Record<string, unknown>> = {
  1: (v1) => ({ ...v1, schemaVersion: 2, progress: emptyProgress(), workspace: emptyWorkspace(), project: defaultProject() }),
  // v3 (Fase 4): el proyecto guarda su localStorage virtual.
  2: (v2) => {
    const project = (typeof v2.project === 'object' && v2.project !== null ? v2.project : {}) as Record<string, unknown>
    return { ...v2, schemaVersion: 3, project: { ...project, storage: project.storage ?? {} } }
  },
  // v4: currículo reordenado; las lecciones partidas en dos cambian de id (LESSON_RENAMES).
  3: (v3) => {
    const progress = StudentProgressSchema.safeParse(v3.progress)
    const workspace = WorkspaceStateSchema.safeParse(v3.workspace)
    return {
      ...v3,
      schemaVersion: 4,
      progress: progress.success ? migrateProgressIds(progress.data) : v3.progress,
      workspace: workspace.success ? migrateWorkspaceIds(workspace.data) : v3.workspace,
    }
  },
}

export function migrateBackup(json: unknown): unknown {
  if (typeof json !== 'object' || json === null) return json
  let current = json as Record<string, unknown>
  while (typeof current.schemaVersion === 'number' && current.schemaVersion < BACKUP_VERSION) {
    const step = MIGRATIONS[current.schemaVersion]
    if (!step) break
    current = step(current)
  }
  return current
}

export type RestoreResult = { ok: true; backup: Backup } | { ok: false; message: string }

export function parseBackup(text: string): RestoreResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, message: 'El archivo no es un JSON válido. ¿Es el respaldo que descargaste aquí?' }
  }
  const result = BackupSchema.safeParse(migrateBackup(json))
  if (!result.success) {
    return { ok: false, message: 'El archivo no tiene el formato de respaldo del Taller. No se cambió nada.' }
  }
  return { ok: true, backup: result.data }
}
