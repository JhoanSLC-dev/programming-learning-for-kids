import { z } from 'zod'
import { DEFAULT_THEME_ID } from '@/app/themes'

export const PreferencesSchema = z.object({
  themeId: z.string().min(1),
  colorMode: z.enum(['dark', 'light', 'auto']),
  ownedThemes: z.array(z.string()).min(1),
  /** Estrellas: se ganan al completar objetivos base y retos; se gastan en la tienda. */
  stars: z.number().int().min(0),
  editorFontSize: z.number().int().min(12).max(24),
  reduceMotion: z.boolean(),
  confetti: z.boolean(),
  workMode: z.enum(['asistido', 'libre']),
  /** Ritmo de Ejecutar. `.default` mantiene válidas las preferencias guardadas antes de la Fase 2. */
  runSpeed: z.enum(['lento', 'normal', 'rapido', 'instantaneo']).default('normal'),
  /** Modo tutor: abre todas las lecciones para repasar o saltar según la edad. */
  tutorMode: z.boolean().default(false),
  /** Dentro del Modo tutor: saltar el paso 1 (Adivina) e ir directo a Pruébalo. */
  tutorSkipPredict: z.boolean().default(false),
  /** Tienda: avatares, accesorios de Tuerca y marcos del diploma ya desbloqueados. */
  ownedItems: z.array(z.string()).default([]),
  accessory: z.string().default('ninguno'),
  diplomaFrame: z.string().default('sencillo'),
  /** Lecciones logradas al hacer (o posponer) el último respaldo. */
  backupMark: z.number().int().min(0).default(0),
})
export type Preferences = z.infer<typeof PreferencesSchema>

export const DEFAULT_PREFERENCES: Preferences = {
  themeId: DEFAULT_THEME_ID,
  colorMode: 'light',
  ownedThemes: [DEFAULT_THEME_ID],
  stars: 0,
  editorFontSize: 16,
  reduceMotion: false,
  confetti: true,
  workMode: 'asistido',
  runSpeed: 'normal',
  tutorMode: false,
  tutorSkipPredict: false,
  ownedItems: [],
  accessory: 'ninguno',
  diplomaFrame: 'sencillo',
  backupMark: 0,
}

export const defaultPreferences = (): Preferences => structuredClone(DEFAULT_PREFERENCES)

/** Clave de la Fase 0 (localStorage). Se migra una vez a IndexedDB y se borra. */
export const LEGACY_PREFS_KEY = 'taller:preferences:v1'

export function takeLegacyPreferences(storage: Storage): Preferences | null {
  try {
    const raw = storage.getItem(LEGACY_PREFS_KEY)
    if (raw === null) return null
    storage.removeItem(LEGACY_PREFS_KEY)
    const parsed = PreferencesSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
