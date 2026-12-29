import { createBackup, type Backup } from '@/core/storage/backup'
import { downloadJson } from '@/app/download'
import { OUTLINE } from '@/data/stages/outline'
import { isLessonDone } from '@/core/curriculum/mastery'
import { flushPersistence } from '@/stores/persistence'
import { useCreationsStore } from '@/stores/creations'
import { usePreferencesStore } from '@/stores/preferences'
import { useProfilesStore } from '@/stores/profiles'
import { useProgressStore } from '@/stores/progress'
import { useProjectStore } from '@/stores/project'
import { useWorkspaceStore } from '@/stores/workspace'

const lessonIds = OUTLINE.flatMap((s) => s.lessons.map((l) => l.id))

/** Respaldo del perfil activo. `backupMark` = lecciones logradas cuando se hizo (o se pospuso) el último. */
export function useBackup() {
  const prefs = usePreferencesStore()
  const progress = useProgressStore()
  const ws = useWorkspaceStore()
  const project = useProjectStore()
  const creations = useCreationsStore()
  const profiles = useProfilesStore()
  const doneCount = (): number => lessonIds.filter((id) => isLessonDone(progress.state, id)).length
  const mark = (): void => void (prefs.prefs.backupMark = doneCount())

  function exportBackup(): void {
    mark()
    const a = profiles.active
    const data = createBackup({
      profile: a ? { name: a.name, avatar: a.avatar } : null,
      preferences: prefs.prefs, progress: progress.state, workspace: ws.state, project: project.state, creations: creations.state,
    })
    downloadJson(data, `taller-respaldo-${new Date().toISOString().slice(0, 10)}.json`)
  }
  async function restore(b: Backup): Promise<void> {
    prefs.replace(b.preferences)
    progress.replace(b.progress)
    ws.replace(b.workspace)
    project.replace(b.project)
    creations.replace(b.creations)
    if (b.profile && profiles.active) await profiles.update(profiles.active.id, b.profile)
    await flushPersistence()
  }
  return { exportBackup, restore, doneCount, mark }
}
