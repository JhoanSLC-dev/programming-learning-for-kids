import { defineStore } from 'pinia'
import { nextReview } from '@/core/curriculum/review'
import { ref } from 'vue'
import type { Lesson } from '@/core/curriculum/schema'
import { StudentProgressSchema, emptyProgress, type LessonProgress, type StudentProgress } from '@/core/curriculum/state-schema'
import { usePreferencesStore } from './preferences'
import { loadValidated, onRemoteChange, persist } from './persistence'
import { mergeProgress, rescueLesson } from '@/core/curriculum/progress-merge'
import { migrateProgressIds } from '@/core/curriculum/lesson-ids'

export interface RunEvents {
  baseCompleted: boolean
  challengesCompleted: string[]
  stars: number
}

const freshLesson = (lesson: Lesson): LessonProgress => ({
  baseDone: false,
  criteriaMet: [],
  challengesDone: [],
  primm: { step: lesson.primm ? 'predict' : 'done', predictionId: null },
  completedAt: null,
})

const includesAll = (have: string[], need: string[]): boolean => need.every((id) => have.includes(id))

export const useProgressStore = defineStore('progress', () => {
  const state = ref<StudentProgress>(emptyProgress())
  persist(state, 'progress')

  const load = (): Promise<StudentProgress | null> =>
    loadValidated('progress', StudentProgressSchema, emptyProgress(), (field, entry) => (field === 'lessons' ? rescueLesson(entry) : undefined))
  async function hydrate(): Promise<void> {
    const stored = await load()
    state.value = stored ? migrateProgressIds(stored) : emptyProgress()
  }
  // Otra pestaña avanzó: con cambios propios sin guardar, se unen los dos avances.
  onRemoteChange('progress', async (hasLocalChanges) => {
    const remote = await load()
    if (remote) state.value = hasLocalChanges ? mergeProgress(state.value, remote) : remote
  })

  /** Lectura sin efectos (segura dentro de computed). */
  function view(lesson: Lesson): LessonProgress {
    return state.value.lessons[lesson.id] ?? freshLesson(lesson)
  }
  function ensure(lesson: Lesson): LessonProgress {
    return (state.value.lessons[lesson.id] ??= freshLesson(lesson))
  }

  /** Avanza PRIMM y el objetivo base según los criterios ya logrados. */
  function settle(lesson: Lesson, lp: LessonProgress): RunEvents {
    const events: RunEvents = { baseCompleted: false, challengesCompleted: [], stars: 0 }
    if (lesson.primm) {
      if (lp.primm.step === 'modify' && includesAll(lp.criteriaMet, lesson.primm.modify.criteriaIds)) lp.primm.step = 'make'
      if (lp.primm.step === 'make' && includesAll(lp.criteriaMet, lesson.primm.make.criteriaIds)) lp.primm.step = 'done'
    }
    const allMet = includesAll(lp.criteriaMet, lesson.criteria.map((c) => c.id))
    if (!lp.baseDone && allMet && lp.primm.step === 'done') {
      lp.baseDone = true
      lp.completedAt = new Date().toISOString()
      events.baseCompleted = true
      events.stars += lesson.rewardStars
    }
    return events
  }

  function predict(lesson: Lesson, optionId: string): void {
    const lp = ensure(lesson)
    if (lp.primm.step !== 'predict') return
    lp.primm.predictionId = optionId
    lp.primm.step = 'run'
  }

  /** Solo quien ya completó la lección puede saltarse la predicción. */
  function skipPredict(lesson: Lesson): RunEvents | null {
    const lp = ensure(lesson)
    if (!lp.baseDone || lp.primm.step !== 'predict') return null
    lp.primm.step = 'modify'
    return settle(lesson, lp)
  }

  /** Modo tutor con "Saltar paso Adivina": pasa de Adivina a Pruébalo sin predicción. */
  function tutorSkipPredict(lesson: Lesson): void {
    const lp = ensure(lesson)
    if (lesson.primm && lp.primm.step === 'predict') lp.primm.step = 'investigate'
  }

  function finishInvestigate(lesson: Lesson): RunEvents {
    const lp = ensure(lesson)
    if (lp.primm.step === 'investigate') lp.primm.step = 'modify'
    return award(settle(lesson, lp))
  }

  /** Registra una ejecución: criterios logrados (base) y retos superados. */
  function applyRun(lesson: Lesson, metIds: string[], challengeIds: string[]): RunEvents {
    const lp = ensure(lesson)
    lp.criteriaMet = [...new Set([...lp.criteriaMet, ...metIds])]
    if (lp.primm.step === 'run') lp.primm.step = 'investigate'
    const events = settle(lesson, lp)
    for (const id of challengeIds) {
      if (lp.challengesDone.includes(id)) continue
      const ch = lesson.challenges.find((c) => c.id === id)
      if (!ch) continue
      lp.challengesDone.push(id)
      events.challengesCompleted.push(id)
      events.stars += ch.stars
    }
    return award(events)
  }

  /** Cuenta intentos y pistas mientras la lección no está lograda. */
  function log(lesson: Lesson, what: { run?: boolean; error?: boolean; hint?: boolean }): void {
    if (view(lesson).baseDone) return
    const a = ((state.value.activity ??= {})[lesson.id] ??= { runs: 0, errors: 0, hints: 0 })
    if (what.run) a.runs++
    if (what.error) a.errors++
    if (what.hint) a.hints++
  }

  /** Respuesta del Calentamiento: decide cuándo volver a preguntar esta lección. */
  function review(lessonId: string, remembered: boolean): void {
    const all = (state.value.reviews ??= {})
    all[lessonId] = nextReview(all[lessonId], remembered, new Date())
  }

  function award(events: RunEvents): RunEvents {
    if (events.stars > 0) usePreferencesStore().addStars(events.stars)
    return events
  }

  function replace(next: StudentProgress): void {
    state.value = structuredClone(next)
  }

  return { state, hydrate, view, predict, skipPredict, tutorSkipPredict, finishInvestigate, applyRun, log, review, replace }
})
