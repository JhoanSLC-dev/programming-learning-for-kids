import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { Lesson, ScaffoldingLevel } from '@/core/curriculum/schema'
import { WorkspaceStateSchema, emptyWorkspace, type WorkspaceState } from '@/core/curriculum/state-schema'
import { dbProbes, domQueries, evaluateCriteria, sqlQueries, usedCases, usedScenarios, type EvalInput } from '@/core/curriculum/evaluate'
import { explainCriteria } from '@/core/curriculum/explain'
import { runEngine, type RunResult } from '@/core/engines'
import { PseintRun } from '@/core/engines/pseint'
import { analyzeHtml, composeDocument, inspectWeb, topLevelNames, withInspection, type InspectRequest, type WebFile } from '@/core/engines/sandbox'
import { inspectServer, startPageServer, withServer, type HttpRequest, type HttpResponse } from '@/core/engines/http-sim'
import { inspectSql, withSql, type SqlInspection, type SqlTable } from '@/core/engines/sql'
import { CATALOG_ZONE, PROJECT_BASE_HTML, fillTemplate } from '@/data/projects'
import { useProjectStore, type ProjectFile } from './project'
import { AUTO_HINT_AFTER, translateError, type HumanError } from '@/core/errors/translate'
import { createPseintRunner, type ExecView } from './pseint-runner'
import { createServerLab } from './server-lab'
import { useProgressStore, type RunEvents } from './progress'
import { loadValidated, onRemoteChange, persist } from './persistence'
import { migrateWorkspaceIds } from '@/core/curriculum/lesson-ids'

const LEVELS: ScaffoldingLevel[] = ['completar', 'modificar', 'construir']
const FILE_NAMES = { html: 'index.html', css: 'styles.css', js: 'app.js' } as const satisfies Record<WebFile, ProjectFile>


export type { ExecView } from './pseint-runner'
export type { ServerLogEntry, ServerView } from './server-lab'

export const useWorkspaceStore = defineStore('workspace', () => {
  const state = ref<WorkspaceState>(emptyWorkspace())
  persist(state, 'workspace')

  // Estado de sesión (no se persiste).
  /** Datos fijos del currículo: shallowRef (nunca se mutan y su tipo es demasiado profundo para desenvolver). */
  const lesson = shallowRef<Lesson | null>(null)
  const lastResult = ref<RunResult | null>(null)
  const failedRuns = ref(0)
  /** Por qué falta cada objetivo, según la última revisión (se borra al editar). */
  const feedback = ref<Record<string, string>>({})
  /** Revisiones seguidas sin errores pero sin lograr nada nuevo: hora de ofrecer una pista. */
  const stuckRuns = ref(0)
  const hintRequested = ref(false)
  const lastEvents = ref<RunEvents | null>(null)
  const exec = shallowRef<ExecView | null>(null)
  /** Lecciones cuya guía "Aprende primero" ya se leyó en esta sesión. */
  const guideSeen = ref<string[]>([])
  /** Archivo abierto en el editor (multiarchivo). El principal es `lesson.web.file`. */
  const activeFile = ref<WebFile>('html')
  /** localStorage virtual de lecciones que no son del proyecto: por lección y solo en esta sesión. */
  const lessonStorage = ref<Record<string, Record<string, string>>>({})
  /** Última ejecución terminada por lección: al volver a una lección, la consola no aparece vacía. */
  const lastExecs = new Map<string, ExecView>()
  /** SQL: última revisión (resultados + tablas) y las tablas con que arranca la lección. */
  const sqlRun = shallowRef<SqlInspection | null>(null)
  const sqlBase = shallowRef<SqlTable[] | null>(null)
  const load = (): Promise<WorkspaceState | null> => loadValidated('workspace', WorkspaceStateSchema, emptyWorkspace())
  async function hydrate(): Promise<void> {
    const stored = await load()
    state.value = stored ? migrateWorkspaceIds(stored) : emptyWorkspace()
  }
  onRemoteChange('workspace', async (hasLocalChanges) => {
    const remote = hasLocalChanges ? null : await load()
    if (remote) state.value = remote
  })

  const draft = computed(() => (lesson.value ? state.value.drafts[lesson.value.id] : undefined))
  const availableLevels = computed(() => LEVELS.filter((l) => lesson.value?.scaffolding.starters[l] !== undefined))
  const level = computed<ScaffoldingLevel>({
    get: () => draft.value?.level ?? lesson.value?.scaffolding.default ?? 'modificar',
    set: (next) => setLevel(next),
  })
  const starter = (l: ScaffoldingLevel): string => lesson.value?.scaffolding.starters[l] ?? ''

  // ── Proyecto en espiral: algunas lecciones web editan el archivo del proyecto ──
  const project = useProjectStore()
  const projectFile = computed<ProjectFile | null>(() => {
    const l = lesson.value
    if (l?.http?.project) return 'server.js'
    return l?.web?.project ? FILE_NAMES[l.web.file] : null
  })
  const projectSeed = (): string => fillTemplate(starter(lesson.value?.scaffolding.default ?? 'modificar'), project.state)
  /** Siembra el archivo del proyecto la primera vez (solo cuando ya hay plantilla elegida). */
  function seedProject(): void {
    const f = projectFile.value
    if (f && project.chosen && project.file(f) === undefined) project.write(f, projectSeed())
  }
  function chooseProject(template: Parameters<typeof project.choose>[0], name: string): void {
    project.choose(template, name)
    seedProject()
  }

  const code = computed<string>({
    get: () => {
      const f = projectFile.value
      if (f) return project.file(f) ?? projectSeed()
      return draft.value?.codes[level.value] ?? starter(level.value)
    },
    set: (value) => {
      if (!lesson.value) return
      const f = projectFile.value
      if (f) project.write(f, value)
      else {
        const d = (state.value.drafts[lesson.value.id] ??= { level: level.value, codes: {} })
        d.codes[d.level] = value
      }
      feedback.value = {}
      // Editar detiene la ejecución en curso: sus resaltados ya no corresponden al código.
      if (pseint.running()) restart()
      if (lesson.value.engine === 'web') exec.value = null
      if (lesson.value.engine === 'sql') {
        exec.value = null
        sqlRun.value = null
      }
      if (lesson.value.engine === 'http') {
        exec.value = null
        if (server.value.status !== 'off') lab.stop('Cambiaste el código: pulsa Ejecutar para encender el servidor con los cambios.')
      }
    },
  })
  /** El código del proyecto es trabajo acumulado: no se reinicia. */
  const canReset = computed(() => projectFile.value === null)

  /** Archivos de la lección web: el que se edita + sus acompañantes (fijos o del proyecto). */
  const webParts = computed(() => {
    const web = lesson.value?.web
    if (!web) return null
    const other = (f: ProjectFile, fixed: string | undefined): string => (web.project ? (project.file(f) ?? '') : (fixed ?? ''))
    const html = web.file === 'html' ? code.value : other('index.html', web.html)
    const css = web.file === 'css' ? code.value : other('styles.css', web.css)
    const js = web.file === 'js' ? code.value : other('app.js', web.js)
    /** Con JavaScript la vista previa se recarga y ejecuta app.js (sin él, se repinta sin recargar). */
    const runsJs = web.file === 'js' || (!web.project && web.js !== undefined)
    return { html, css, js, file: web.file, runsJs }
  })

  /** Pestañas del editor: el archivo principal y sus acompañantes (solo lectura fuera del proyecto). */
  const editorFiles = computed<{ id: WebFile; name: string; editable: boolean }[]>(() => {
    const web = lesson.value?.web
    const parts = webParts.value
    if (!web || !parts) return []
    return (['html', 'css', 'js'] as const)
      .filter((f) => f === web.file || (f === 'html' ? true : f === 'css' ? parts.css.trim() !== '' : parts.runsJs && parts.js.trim() !== ''))
      .map((f) => ({ id: f, name: FILE_NAMES[f], editable: f === web.file || web.project === true }))
  })
  /** Código del archivo abierto en el editor. El principal es `code` (el que revisan los criterios). */
  const editorCode = computed<string>({
    get: () => {
      const parts = webParts.value
      if (!parts || activeFile.value === parts.file) return code.value
      return parts[activeFile.value]
    },
    set: (value) => {
      const web = lesson.value?.web
      if (!web || activeFile.value === web.file) code.value = value
      else if (web.project) {
        project.write(FILE_NAMES[activeFile.value], value)
        exec.value = null
      }
    },
  })

  /** localStorage virtual de la lección: el del proyecto (persistido) o uno propio de la sesión. */
  const jsStorage = computed<Record<string, string>>(() => {
    const l = lesson.value
    if (!l?.web) return {}
    return l.web.project ? project.state.storage : (lessonStorage.value[l.id] ?? l.web.storage ?? {})
  })
  function saveStorage(next: Record<string, string>): void {
    const l = lesson.value
    if (!l?.web) return
    if (l.web.project) project.setStorage(next)
    else lessonStorage.value = { ...lessonStorage.value, [l.id]: { ...next } }
  }
  /** El index.html del proyecto ya tiene la zona del catálogo que usa app.js. */
  const hasCatalogZone = computed(() => /id\s*=\s*["']?lista-items/i.test(webParts.value?.html ?? ''))
  /** Agrega la zona del catálogo (formulario + lista) al index.html del proyecto, antes de </body>. */
  function addCatalogZone(): void {
    if (!lesson.value?.web?.project || hasCatalogZone.value) return
    const html = project.file('index.html')?.trim() ? project.file('index.html')! : fillTemplate(PROJECT_BASE_HTML, project.state)
    const zone = fillTemplate(CATALOG_ZONE, project.state)
    const at = html.search(/<\/main\s*>|<\/body\s*>/i)
    project.write('index.html', at >= 0 ? `${html.slice(0, at)}${zone}\n${html.slice(at)}` : `${html}\n${zone}`)
  }
  /** Documento de la vista previa: si se edita HTML, cada etiqueta lleva sus líneas (Rayos X). */
  const previewDoc = computed(() => {
    const p = webParts.value
    return p ? composeDocument(p.file === 'html' && !p.runsJs ? analyzeHtml(p.html).instrumented : p.html, p.css) : ''
  })
  const checking = ref(false)

  const humanError = computed<HumanError | null>(() => {
    const err = exec.value?.error ?? null
    return err && lesson.value ? translateError(err, lesson.value.errorRules) : null
  })
  /** Capa 2 visible: bajo demanda o tras 2 intentos fallidos (nunca en el Jefe de Etapa). */
  const showLayer2 = computed(() => lesson.value?.kind !== 'boss' && (hintRequested.value || failedRuns.value >= AUTO_HINT_AFTER))

  const predictPending = (): boolean => {
    const l = lesson.value
    return !!l?.primm && useProgressStore().view(l).primm.step === 'predict'
  }

  /** Datos iniciales de la base de la lección (SQL, servidor o página con servidor). */
  const dbSetup = (l: Lesson | null): string | undefined => l?.sql?.setup ?? l?.http?.db ?? l?.web?.server?.db
  function open(next: Lesson): void {
    if (lesson.value?.id !== next.id) {
      pseint.stop()
      lab.reset()
      sqlRun.value = null
      sqlBase.value = null
      exec.value = lastExecs.get(next.id) ?? null
      lastResult.value = null
      failedRuns.value = 0
      hintRequested.value = false
      lastEvents.value = null
      feedback.value = {}
      stuckRuns.value = 0
    }
    if (lesson.value?.id !== next.id) activeFile.value = next.web?.file ?? 'html'
    lesson.value = next
    state.value.lastLessonId = next.id
    seedProject()
    if (dbSetup(next) !== undefined && !sqlBase.value) void loadSqlBase(next)
  }

  /** Tablas iniciales (para Adivina y para el laboratorio antes de ejecutar). */
  async function loadSqlBase(l: Lesson): Promise<void> {
    try {
      const ins = await inspectSql({ setup: dbSetup(l) ?? '', code: '', probes: [], references: [] })
      if (lesson.value?.id === l.id) sqlBase.value = ins.before
    } catch {
      // Sin tablas iniciales: el laboratorio las mostrará al ejecutar.
    }
  }

  function markGuideSeen(): void {
    const id = lesson.value?.id
    if (id && !guideSeen.value.includes(id)) guideSeen.value = [...guideSeen.value, id]
  }

  function setLevel(next: ScaffoldingLevel): void {
    if (!lesson.value || !availableLevels.value.includes(next)) return
    const d = (state.value.drafts[lesson.value.id] ??= { level: next, codes: {} })
    d.level = next
  }

  function resetCode(): void {
    if (!canReset.value) return
    code.value = starter(level.value)
    restart()
    if (lesson.value) lastExecs.delete(lesson.value.id)
  }

  // ── Ejecución ──────────────────────────────────────────────────────────
  const pseint = createPseintRunner({
    exec,
    // La compuerta de Adivina: sin predicción guardada no se ejecuta.
    create: () => (!lesson.value || predictPending() ? null : new PseintRun(code.value, { robot: lesson.value.robot ?? null })),
    // Al terminar: evalúa criterios (con re-ejecuciones sin interfaz para io-case) y registra el progreso.
    onFinish: (run) => {
      const l = lesson.value
      if (!l) return
      if (exec.value) lastExecs.set(l.id, exec.value)
      const source = code.value
      const robot = l.robot ?? null
      record(l, { code: source, result: run.result(), runWith: (inputs) => runEngine(l.engine, source, { inputs, robot }) })
    },
  })
  const { pause, stepOnce, restart, submitInput } = pseint
  function play(): void {
    if (lesson.value?.engine === 'web') return void checkWeb()
    if (lesson.value?.engine === 'http') return void checkHttp()
    if (lesson.value?.engine === 'sql') return void checkSql()
    pseint.play()
  }

  /** Revisión web: errores del archivo editado + lectura del DOM dentro del iframe sandbox. */
  async function checkWeb(): Promise<void> {
    const l = lesson.value
    const parts = webParts.value
    if (!l?.web || !parts || checking.value || predictPending()) return
    checking.value = true
    const source = code.value
    const doc = composeDocument(parts.html, parts.css)
    let result = runEngine('web', source, { web: { file: l.web.file } })
    const all = [...l.criteria, ...l.challenges.flatMap((c) => c.criteria)]
    const req: InspectRequest = { queries: domQueries(all) }
    if (parts.runsJs) {
      const scenarios = usedScenarios(all).flatMap((id) => {
        const sc = l.web?.scenarios?.find((x) => x.id === id)
        return sc ? [{ key: id, steps: sc.steps, queries: domQueries(all, id) }] : []
      })
      // Cada revisión arranca con la memoria inicial de la lección: el resultado no depende de pruebas anteriores.
      req.js = { code: parts.js, storage: l.web.storage ?? {}, watch: topLevelNames(parts.js), scenarios }
      // Página con servidor: cada carga de revisión habla con un servidor recién encendido.
      const srv = l.web.server
      if (srv) req.js.server = { start: () => startPageServer(srv.code, { db: srv.db }), probes: dbProbes(all) }
    }
    try {
      if (!result.error) result = withInspection(result, await inspectWeb(doc, req))
    } catch {
      result.error = { code: 'sandbox-sin-respuesta', line: null, raw: 'sandbox-timeout', data: {} }
    } finally {
      checking.value = false
    }
    if (lesson.value?.id !== l.id) return
    exec.value = { status: result.error ? 'error' : 'done', playing: false, line: null, output: [], frames: [], stage: null, inputRequest: null, error: result.error }
    record(l, { code: source, result })
  }

  // ── Servidor (Express simulado en un Worker) ─────────────────────────
  /** Código y base del servidor del laboratorio: el del alumno (Etapa 5–7) o el fijo de una página. */
  const lab = createServerLab(() => {
    const l = lesson.value
    if (l?.http) return { code: code.value, db: l.http.db }
    if (l?.web?.server) return { code: l.web.server.code, db: l.web.server.db }
    return null
  })
  const server = lab.view
  const { send: sendRequest, restart: restartServer, resetDb: resetServerDb } = lab
  const pageFetch = async (req: HttpRequest): Promise<HttpResponse | null> => (lesson.value?.web?.server ? lab.fetch(req) : null)
  /** Revisión del servidor: arranque + casos en servidores nuevos; luego enciende el del laboratorio y envía el ejemplo. */
  async function checkHttp(): Promise<void> {
    const l = lesson.value
    if (!l?.http || checking.value || predictPending()) return
    checking.value = true
    const source = code.value
    const all = [...l.criteria, ...l.challenges.flatMap((c) => c.criteria)]
    const ids = usedCases(all)
    let result = runEngine('http', source)
    try {
      const opts = l.http.db === undefined ? {} : { db: l.http.db, probes: dbProbes(all) }
      result = withServer(result, await inspectServer(source, l.http.cases.filter((c) => ids.includes(c.id)), opts))
    } catch {
      result.error = { code: 'http-tiempo', line: null, raw: 'inspect-failed', data: { where: 'En tu código' } }
    } finally {
      checking.value = false
    }
    if (lesson.value?.id !== l.id) return
    exec.value = { status: result.error ? 'error' : 'done', playing: false, line: null, output: result.output, frames: [], stage: null, inputRequest: null, error: result.error }
    record(l, { code: source, result })
    if (code.value !== source) return
    await lab.start('Encendiste el servidor con tu código.')
    await sendRequest(l.http.demo)
  }

  /** SQL: base nueva con los datos de la lección + el código del alumno, en un Worker. */
  async function checkSql(): Promise<void> {
    const l = lesson.value
    if (!l?.sql || checking.value || predictPending()) return
    checking.value = true
    const source = code.value
    const { probes, references } = sqlQueries([...l.criteria, ...l.challenges.flatMap((c) => c.criteria)])
    let result = runEngine('sql', source)
    try {
      const ins = await inspectSql({ setup: l.sql.setup, code: source, probes, references })
      result = withSql(result, ins)
    } catch {
      result.error = { code: 'sql-otro', line: null, raw: 'inspect-failed', data: { where: 'En tu código', word: '' } }
    } finally {
      checking.value = false
    }
    if (lesson.value?.id !== l.id) return
    sqlRun.value = result.sql ?? null
    exec.value = { status: result.error ? 'error' : 'done', playing: false, line: null, output: [], frames: [], stage: null, inputRequest: null, error: result.error }
    record(l, { code: source, result })
  }

  function record(l: Lesson, input: EvalInput): void {
    const { result } = input
    lastResult.value = result
    failedRuns.value = result.error ? failedRuns.value + 1 : 0
    if (!result.error) hintRequested.value = false
    const progress = useProgressStore()
    progress.log(l, { run: true, error: result.error !== null })
    const before = progress.view(l).criteriaMet.length
    const met = evaluateCriteria(l.criteria, input)
    feedback.value = explainCriteria(l, input)
    const challenges = l.challenges.filter((ch) => evaluateCriteria(ch.criteria, input).length === ch.criteria.length).map((ch) => ch.id)
    lastEvents.value = progress.applyRun(l, met, challenges)
    const lp = progress.view(l)
    const practicing = !lp.baseDone && (!l.primm || lp.primm.step === 'modify' || lp.primm.step === 'make')
    stuckRuns.value = practicing && !result.error && lp.criteriaMet.length === before ? stuckRuns.value + 1 : result.error ? stuckRuns.value : 0
  }

  /** Atajo usado por tests: ejecuta con el ritmo actual. */
  function run(): RunEvents | null {
    lastEvents.value = null
    play()
    return lastEvents.value
  }

  function replace(next: WorkspaceState): void {
    state.value = structuredClone(next)
  }

  return {
    state, feedback, stuckRuns, lesson, lastResult, failedRuns, hintRequested, lastEvents, exec, checking, guideSeen,
    level, availableLevels, code, humanError, showLayer2, canReset, webParts, previewDoc,
    activeFile, editorFiles, editorCode, jsStorage, saveStorage, hasCatalogZone, addCatalogZone,
    server, sqlRun, sqlBase,
    hydrate, open, markGuideSeen, setLevel, resetCode, play, pause, stepOnce, restart, submitInput, run, checkWeb, checkHttp, checkSql, sendRequest, restartServer, resetServerDb, pageFetch, chooseProject, replace,
  }
})
