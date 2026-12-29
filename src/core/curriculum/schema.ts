import { z } from 'zod'
import type { JsValue } from '@/core/engines/sandbox/runtime'

/**
 * Contrato del currículo. Todo el contenido de src/data/stages/ debe validar
 * contra StagesSchema (lo comprueba tests/curriculum.test.ts).
 * Límites de longitud = "enunciado corto, máximo 3–4 líneas por bloque".
 */
const Short = z.string().min(1).max(220)
const Id = z.string().regex(/^[a-z0-9-]+$/, 'id en minúsculas, números y guiones')

/** 'escenario' y 'puente' se añaden solos si la lección tiene robot o puente a JS. */
export const LabTabSchema = z.enum(['console', 'variables', 'escenario', 'puente', 'preview', 'dom', 'box', 'storage', 'network', 'sql'])
export type LabTab = z.infer<typeof LabTabSchema>

/** Motores disponibles. Cada fase añade el suyo (pseint en Fase 2, web en Fase 3…). */
export const EngineIdSchema = z.enum(['pseint', 'web', 'http', 'sql'])
export type EngineId = z.infer<typeof EngineIdSchema>

export const ScaffoldingLevelSchema = z.enum(['completar', 'modificar', 'construir'])
export type ScaffoldingLevel = z.infer<typeof ScaffoldingLevelSchema>

export const PrimmStepSchema = z.enum(['predict', 'run', 'investigate', 'modify', 'make', 'done'])
export type PrimmStep = z.infer<typeof PrimmStepSchema>

const isRegex = (p: string): boolean => {
  try {
    new RegExp(p)
    return true
  } catch {
    return false
  }
}
const Pattern = z.string().min(1).refine(isRegex, 'expresión regular inválida')
/** Selector CSS válido (se comprueba si hay DOM disponible, como en los tests). */
const Selector = z
  .string()
  .min(1)
  .refine((s) => {
    if (typeof document === 'undefined') return true
    try {
      document.createDocumentFragment().querySelector(s)
      return true
    } catch {
      return false
    }
  }, 'selector CSS inválido')

/** Comprobaciones automáticas. Se evalúan sobre el código y el resultado de la última ejecución. */
const ScenarioId = z.string().regex(/^[a-z][a-z0-9-]*$/)
/** Escenario de revisión de JavaScript: pasos que hace una persona simulada (máx. 12). */
export const ScenarioSchema = z.object({
  id: ScenarioId,
  steps: z
    .array(
      z.discriminatedUnion('do', [
        z.object({ do: z.literal('click'), selector: z.string().min(1) }),
        z.object({ do: z.literal('type'), selector: z.string().min(1), text: z.string().max(200) }),
        z.object({ do: z.literal('reload') }),
      ]),
    )
    .min(1)
    .max(12),
})
export type Scenario = z.infer<typeof ScenarioSchema>

/** Valor JSON (cuerpo de una petición). Tipo explícito: el inferido de z.json() es demasiado profundo para Vue. */
const JsonSchema: z.ZodType<JsValue> = z.lazy(() => z.union([z.null(), z.boolean(), z.number(), z.string(), z.array(JsonSchema), z.record(z.string(), JsonSchema)]))

/** Petición HTTP de una lección (ejemplo o caso de revisión). */
export const HttpRequestSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE']),
  path: z.string().regex(/^\/[^\s]*$/, 'la ruta empieza con / y no lleva espacios'),
  body: JsonSchema.optional(),
})

export const CriterionCheckSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('runs-clean') }),
  z.object({ kind: z.literal('output-equals'), lines: z.array(z.string()).min(1) }),
  z.object({ kind: z.literal('output-not-equals'), lines: z.array(z.string()).min(1) }),
  z.object({ kind: z.literal('output-includes'), text: z.string().min(1) }),
  z.object({ kind: z.literal('output-min-lines'), count: z.number().int().min(1) }),
  z.object({ kind: z.literal('code-matches'), pattern: Pattern, min: z.number().int().min(1).optional() }),
  z.object({ kind: z.literal('code-not-matches'), pattern: Pattern }),
  /** Ejecuta de nuevo el programa con estas entradas (Leer) y revisa la salida. */
  z
    .object({
      kind: z.literal('io-case'),
      inputs: z.array(z.string()),
      includes: z.array(z.string().min(1)).optional(),
      /** Textos que NO deben aparecer (p. ej. "No puedes" contiene "puedes"). */
      excludes: z.array(z.string().min(1)).optional(),
      lines: z.array(z.string()).optional(),
    })
    .refine((c) => c.includes || c.lines || c.excludes, 'io-case necesita includes, excludes o lines'),
  z.object({ kind: z.literal('stage-goal') }),
  // ── Motor web (DOM y estilos leídos dentro del iframe). `scenario`: después de jugar ese escenario ──
  z.object({ kind: z.literal('dom-count'), selector: Selector, min: z.number().int().min(0).optional(), max: z.number().int().min(0).optional(), scenario: ScenarioId.optional() }),
  /** Algún elemento cuyo texto incluye `includes` y/o tiene al menos `minLength` letras. */
  z.object({ kind: z.literal('dom-text'), selector: Selector, includes: z.string().min(1).optional(), minLength: z.number().int().min(1).optional(), scenario: ScenarioId.optional() }),
  /** Todos los elementos (al menos uno) tienen el atributo con valor (que cumple `pattern`). */
  z.object({ kind: z.literal('dom-attr'), selector: Selector, attr: z.string().min(1), pattern: Pattern.optional(), scenario: ScenarioId.optional() }),
  /** Estilo computado en todos los elementos (al menos uno). Usar solo propiedades que el alumno escribe. */
  z.object({
    kind: z.literal('style'),
    selector: Selector,
    prop: z.string().min(1),
    equals: z.array(z.string()).optional(),
    notEquals: z.array(z.string()).optional(),
    minPx: z.number().optional(),
  }),
  /** Declaración en el CSS escrito (sirve para @media, que no se ve con el ancho de la revisión). */
  z.object({ kind: z.literal('css-rule'), prop: z.string().min(1), value: Pattern.optional(), selector: Pattern.optional(), inMedia: z.boolean().optional() }),
  // ── JavaScript (lo que vio el runtime del iframe) ──
  z.object({ kind: z.literal('console-includes'), text: z.string().min(1), scenario: ScenarioId.optional() }),
  /** Variable de primer nivel en la memoria: tipo, largo mínimo (arreglos/textos) o texto incluido. */
  z.object({
    kind: z.literal('js-var'),
    name: z.string().regex(/^[A-Za-z_$][\w$]*$/),
    type: z.enum(['array', 'object', 'string', 'number', 'boolean']).optional(),
    minLength: z.number().int().min(0).optional(),
    /** Número: valor mínimo. */
    min: z.number().optional(),
    includes: z.string().min(1).optional(),
    scenario: ScenarioId.optional(),
  }),
  /** Clave guardada en localStorage. `minLength`: su JSON es un arreglo con al menos N elementos. */
  z.object({
    kind: z.literal('storage-key'),
    key: z.string().min(1),
    minLength: z.number().int().min(0).optional(),
    includes: z.string().min(1).optional(),
    excludes: z.string().min(1).optional(),
    scenario: ScenarioId.optional(),
  }),
  // ── Servidor (Express simulado) ──
  /** El servidor llamó a app.listen. */
  z.object({ kind: z.literal('http-listening') }),
  /** Existe la ruta (método + texto exacto de la ruta, como "/tareas/:id"). */
  z.object({ kind: z.literal('http-route'), method: z.enum(['GET', 'POST', 'PUT', 'DELETE']), path: z.string().min(1) }),
  /**
   * Última respuesta del caso `case`: código, texto incluido/excluido en el cuerpo y,
   * si el cuerpo es un arreglo, cuántos elementos tiene.
   */
  z.object({
    kind: z.literal('http-response'),
    case: ScenarioId,
    status: z.number().int().min(100).max(599).optional(),
    includes: z.string().min(1).optional(),
    excludes: z.string().min(1).optional(),
    minItems: z.number().int().min(0).optional(),
    maxItems: z.number().int().min(0).optional(),
  }),

  // ── SQL ──
  /**
   * Alguna tabla de resultados del código (un SELECT) cumple todo: columnas exactas, cuántas filas,
   * texto incluido/excluido y `sameAs`: mismas filas que esa consulta sobre los datos iniciales.
   */
  z.object({
    kind: z.literal('sql-result'),
    columns: z.array(z.string().min(1)).min(1).optional(),
    minRows: z.number().int().min(0).optional(),
    maxRows: z.number().int().min(0).optional(),
    includes: z.string().min(1).optional(),
    excludes: z.string().min(1).optional(),
    sameAs: z.string().min(1).optional(),
    /** Con sameAs: el orden de las filas también cuenta. */
    ordered: z.boolean().optional(),
  }),
  /** Consulta sobre la base que dejó el código del alumno: filas exactas (en orden) o cuántas. */
  z.object({
    kind: z.literal('sql-state'),
    query: z.string().min(1),
    equals: z.array(z.array(z.union([z.string(), z.number(), z.null()]))).optional(),
    minRows: z.number().int().min(0).optional(),
    maxRows: z.number().int().min(0).optional(),
  }),
  // ── Full-Stack (Etapa 7) ──
  /**
   * Consulta sobre la base del servidor: al terminar el caso `case` (lección de servidor) o tras la
   * carga / el escenario `scenario` (lección de página con servidor).
   */
  z.object({
    kind: z.literal('db-state'),
    query: z.string().min(1),
    case: ScenarioId.optional(),
    scenario: ScenarioId.optional(),
    equals: z.array(z.array(z.union([z.string(), z.number(), z.null()]))).optional(),
    minRows: z.number().int().min(0).optional(),
    maxRows: z.number().int().min(0).optional(),
  }),
])
export type CriterionCheck = z.infer<typeof CriterionCheckSchema>

export const AcceptanceCriterionSchema = z.object({
  id: Id,
  label: Short,
  checks: z.array(CriterionCheckSchema).min(1),
})
export type AcceptanceCriterion = z.infer<typeof AcceptanceCriterionSchema>

export const HintTierSchema = z.object({ text: Short })
export type HintTier = z.infer<typeof HintTierSchema>

/** Traducción humana de un código de error de motor. Admite {line}, {word}, {suggestion}. */
export const ErrorRuleSchema = z.object({
  code: z.string().min(1),
  title: z.string().min(1).max(80),
  explanation: Short,
  expected: Short,
  hint: Short,
})
export type ErrorRule = z.infer<typeof ErrorRuleSchema>

export const PrimmConfigSchema = z.object({
  predict: z.object({
    question: Short,
    options: z.array(z.object({ id: Id, label: z.string().min(1).max(120) })).min(2).max(4),
    answerId: Id,
    explanation: Short,
  }),
  investigate: z.object({ prompt: Short, focusLines: z.array(z.number().int().min(1)) }),
  modify: z.object({ prompt: Short, criteriaIds: z.array(Id).min(1) }),
  make: z.object({ prompt: Short, criteriaIds: z.array(Id).min(1) }),
})
export type PrimmConfig = z.infer<typeof PrimmConfigSchema>

export const ChallengeSchema = z.object({
  id: Id,
  title: z.string().min(1).max(60),
  prompt: Short,
  criteria: z.array(AcceptanceCriterionSchema).min(1),
  stars: z.number().int().min(1).max(10),
})
export type Challenge = z.infer<typeof ChallengeSchema>

/**
 * Asistente guiado de un bloque: campos rellenables que arman la línea en vivo.
 * `template` usa {clave} por cada campo; `parts` explica cada pieza antes de insertar.
 */
export const SnippetGuideSchema = z
  .object({
    template: z.string().min(1),
    fields: z
      .array(
        z.object({
          key: z.string().regex(/^[a-z]+$/),
          label: z.string().min(1).max(40),
          default: z.string().min(1),
          options: z.array(z.string().min(1)).min(2).optional(),
        }),
      )
      .max(4),
    parts: z.array(z.object({ code: z.string().min(1).max(30), meaning: z.string().min(1).max(120) })).min(1).max(4),
  })
  .refine((g) => g.fields.every((f) => g.template.includes(`{${f.key}}`)), 'cada campo debe aparecer en la plantilla')
export type SnippetGuide = z.infer<typeof SnippetGuideSchema>

/** Bloque del Modo Asistido. `select`: texto que queda seleccionado tras insertar. `guide`: asistente guiado. */
export const SnippetSchema = z.object({
  label: z.string().min(1).max(30),
  code: z.string().min(1),
  select: z.string().optional(),
  guide: SnippetGuideSchema.optional(),
})

/** Micro-esquemas SVG disponibles para las tarjetas conceptuales (ConceptVisual.vue). */
export const ConceptVisualSchema = z.enum([
  'consola', 'caja', 'flecha', 'comillas', 'pregunta', 'operaciones', 'camino', 'logica', 'bucle', 'contador', 'robot', 'receta', 'maquina', 'lupa', 'trofeo',
  'etiqueta', 'arbol', 'formulario', 'pincel', 'capas', 'fila', 'pantallas', 'lista', 'ficha', 'clic',
  'servidor', 'semaforo', 'mensaje', 'marco', 'renglones', 'tabla',
])
export type ConceptVisual = z.infer<typeof ConceptVisualSchema>

/** Color semántico de cada pieza de una orden (mismos roles que el editor y los bloques). */
export const SyntaxColorSchema = z.enum(['action', 'string', 'number', 'var', 'operator', 'structure', 'punctuation'])
export type SyntaxColor = z.infer<typeof SyntaxColorSchema>

/**
 * "Aprende primero": tarjeta corta (una idea) con ilustración, explicación cercana,
 * anatomía de la orden (`syntaxParts`), ejemplo con su resultado real (`exampleOutput`),
 * error común (`comparison`), palabras de esta lección (`terms`) y un `tip`.
 */
export const ConceptCardSchema = z
  .object({
    title: z.string().min(1).max(60),
    /** Ampliación: se lee solo si la persona pulsa «Saber más» (nunca antes de una tarjeta principal). */
    more: z.literal(true).optional(),
    visual: ConceptVisualSchema,
    analogy: Short,
    syntaxParts: z
      .array(z.object({ token: z.string().min(1).max(40), role: z.string().min(1).max(30), explanation: z.string().max(120), colorRole: SyntaxColorSchema }))
      .min(2)
      .max(6)
      .optional(),
    terms: z.array(z.object({ term: z.string().min(1).max(40), meaning: z.string().min(1).max(120) })).max(4).optional(),
    example: z
      .object({
        code: z.string().min(1).max(400),
        notes: z.array(z.object({ line: z.number().int().min(1), text: z.string().min(1).max(120) })).max(4),
      })
      .optional(),
    /** Lo que produce de verdad el ejemplo (en PSeInt lo comprueba el test ejecutándolo). */
    exampleOutput: z
      .object({
        /** html = la página real del ejemplo, dibujada en un iframe sin scripts; el resto usa `lines`. */
        mode: z.enum(['bubbles', 'console', 'boxes', 'html', 'text', 'table']).optional(),
        lines: z.array(z.string().max(90)).min(1).max(8).optional(),
        /** Solo html: HTML sobre el que se aplica el ejemplo cuando el ejemplo es CSS. */
        page: z.string().min(1).max(600).optional(),
        /** Respuestas que escribe la persona en cada Leer / campo. */
        inputs: z.array(z.string().max(40)).max(6).optional(),
        caption: z.string().min(1).max(120).optional(),
      })
      .refine((o) => (o.mode === 'html' ? !o.lines : !!o.lines && !o.page), 'html dibuja la página (sin lines); los demás modos llevan lines')
      .optional(),
    comparison: z
      .object({ wrongCode: z.string().min(1).max(200), wrongReason: z.string().min(1).max(140), rightCode: z.string().min(1).max(200), rightReason: z.string().min(1).max(140) })
      .optional(),
    tip: z.string().min(1).max(170).optional(),
  })
  .refine((c) => !c.example || c.example.notes.every((n) => n.line <= c.example!.code.split('\n').length), 'una nota apunta a una línea que no existe')
  .refine((c) => !c.exampleOutput || c.example, 'exampleOutput necesita un example')
export type ConceptCard = z.infer<typeof ConceptCardSchema>

const Cell = z.object({ x: z.number().int().min(0), y: z.number().int().min(0) })
export const RobotConfigSchema = z.object({
  cols: z.number().int().min(2).max(10),
  rows: z.number().int().min(1).max(10),
  start: Cell.extend({ dir: z.enum(['N', 'E', 'S', 'O']) }),
  goal: Cell,
  walls: z.array(Cell),
})
export type RobotConfigData = z.infer<typeof RobotConfigSchema>
export type Snippet = z.infer<typeof SnippetSchema>

export const LessonSchema = z
  .object({
    id: Id,
    title: z.string().min(1).max(60),
    /** concept/practice = lección · debug = misión de rescate · extra = práctica opcional (no bloquea) · boss = Jefe. */
    kind: z.enum(['concept', 'practice', 'debug', 'extra', 'boss']),
    skills: z.array(Id).min(1),
    engine: EngineIdSchema,
    goal: Short,
    scaffolding: z.object({
      default: ScaffoldingLevelSchema,
      starters: z.partialRecord(ScaffoldingLevelSchema, z.string()),
    }),
    primm: PrimmConfigSchema.optional(),
    /** 1 a 3 tarjetas de "Aprende primero"; también se repasan con "Ver guía". */
    conceptCards: z.array(ConceptCardSchema).min(1).max(4).optional(),
    criteria: z.array(AcceptanceCriterionSchema).min(1),
    challenges: z.array(ChallengeSchema).max(2),
    hints: z.array(HintTierSchema),
    errorRules: z.array(ErrorRuleSchema),
    snippets: z.array(SnippetSchema),
    rewardStars: z.number().int().min(0).max(20),
    /** Escenario del robot (Avanzar, GirarDerecha, GirarIzquierda). */
    robot: RobotConfigSchema.optional(),
    /** Muestra el Puente ES → EN (equivalencia con JavaScript). */
    bridge: z.boolean().optional(),
    /** Pantalla puente al lograr la lección (Etapa 4: el proyecto abierto en "otro navegador"). */
    finale: z.enum(['otro-navegador']).optional(),
    /**
     * Motor web. `file`: qué se edita. `html`/`css`: archivo acompañante fijo.
     * `project`: se edita el archivo del proyecto en espiral (se conserva entre lecciones);
     * el código inicial solo siembra el archivo si está vacío ({{nombre}}, {{item}}… según plantilla).
     * `boxSelector`: regla que el Laboratorio de Caja abre primero.
     */
    web: z
      .object({
        file: z.enum(['html', 'css', 'js']),
        html: z.string().optional(),
        css: z.string().optional(),
        /** app.js acompañante fijo (o, en lecciones de HTML/CSS, el JS que ya trae la página). */
        js: z.string().optional(),
        project: z.boolean().optional(),
        boxSelector: z.string().optional(),
        /** localStorage con el que arranca la lección (y cada revisión). */
        storage: z.record(z.string(), z.string()).optional(),
        /** Escenarios de revisión: una persona simulada que hace clic, escribe o recarga. */
        scenarios: z.array(ScenarioSchema).max(6).optional(),
        /**
         * Etapa 7: servidor que responde los fetch de la página (server.js fijo + datos iniciales de
         * su base). Cada revisión y cada escenario arrancan con un servidor nuevo.
         */
        server: z.object({ code: z.string().min(1), db: z.string().optional() }).optional(),
      })
      .optional(),
    /**
     * Servidor (Express simulado). `demo`: petición que se envía al encender el servidor
     * (la que muestra el resultado de Adivina). `cases`: peticiones de revisión, cada caso
     * sobre un servidor recién encendido.
     */
    http: z
      .object({
        demo: HttpRequestSchema,
        cases: z.array(z.object({ id: ScenarioId, requests: z.array(HttpRequestSchema).min(1).max(8) })).max(12),
        /** Etapa 7: datos iniciales de la base del servidor (require("better-sqlite3")). */
        db: z.string().optional(),
        /** Etapa 7: se edita el server.js del proyecto (se conserva entre lecciones). */
        project: z.boolean().optional(),
      })
      .optional(),
    /** SQL (sql.js). `setup`: CREATE TABLE + INSERT con los datos con que arranca cada ejecución. */
    sql: z.object({ setup: z.string() }).optional(),
  })
  .superRefine((l, ctx) => {
    const issue = (message: string): void => void ctx.addIssue({ code: 'custom', message: `${l.id}: ${message}` })
    if (l.scaffolding.starters[l.scaffolding.default] === undefined) issue('falta el código inicial del nivel por defecto')
    const ids = l.criteria.map((c) => c.id)
    if (new Set(ids).size !== ids.length) issue('ids de criterio repetidos')
    if (l.kind === 'concept' && !l.primm) issue('una lección de concepto necesita PRIMM')
    if (l.kind === 'boss' && (l.hints.length > 0 || l.primm)) issue('el Jefe de Etapa no lleva pistas guiadas ni PRIMM')
    const usesGoal = [...l.criteria, ...l.challenges.flatMap((c) => c.criteria)].some((c) => c.checks.some((k) => k.kind === 'stage-goal'))
    if (usesGoal && !l.robot) issue('stage-goal necesita un robot')
    if ((l.engine === 'web') !== (l.web !== undefined)) issue('engine "web" y la configuración web van juntos')
    if ((l.engine === 'http') !== (l.http !== undefined)) issue('engine "http" y la configuración http van juntos')
    if ((l.engine === 'sql') !== (l.sql !== undefined)) issue('engine "sql" y la configuración sql van juntos')
    const caseIds = new Set((l.http?.cases ?? []).map((c) => c.id))
    if (caseIds.size !== (l.http?.cases ?? []).length) issue('ids de caso repetidos')
    if (l.web?.file === 'css' && !l.web.project && l.web.html === undefined) issue('una lección de CSS necesita su HTML (o ser del proyecto)')
    if (l.web?.project && Object.keys(l.scaffolding.starters).length !== 1) issue('una lección del proyecto tiene un solo nivel (siembra el archivo)')
    if (l.web?.file === 'js' && !l.web.project && l.web.html === undefined) issue('una lección de JavaScript necesita su HTML (o ser del proyecto)')
    if (l.web?.server && l.web.file !== 'js') issue('una página con servidor se edita en app.js')
    if (l.http?.project && Object.keys(l.scaffolding.starters).length !== 1) issue('una lección del proyecto tiene un solo nivel (siembra el archivo)')
    const scenarioIds = new Set((l.web?.scenarios ?? []).map((s) => s.id))
    if (scenarioIds.size !== (l.web?.scenarios ?? []).length) issue('ids de escenario repetidos')
    for (const c of [...l.criteria, ...l.challenges.flatMap((ch) => ch.criteria)])
      for (const k of c.checks) {
        if ('scenario' in k && k.scenario && !scenarioIds.has(k.scenario)) issue(`escenario inexistente: ${k.scenario}`)
        if (k.kind === 'http-response' && !caseIds.has(k.case)) issue(`caso inexistente: ${k.case}`)
        if (k.kind === 'db-state') {
          if (k.case && !caseIds.has(k.case)) issue(`caso inexistente: ${k.case}`)
          if (l.http ? l.http.db === undefined || !k.case : l.web?.server?.db === undefined) issue('db-state necesita una base (http.db con case, o web.server.db)')
        }
      }
    if (l.robot) {
      const { cols, rows, start, goal, walls } = l.robot
      const inside = (c: { x: number; y: number }): boolean => c.x < cols && c.y < rows
      if (![start, goal, ...walls].every(inside)) issue('el robot tiene celdas fuera del tablero')
    }
    if (l.primm) {
      const { predict, modify, make } = l.primm
      if (!predict.options.some((o) => o.id === predict.answerId)) issue('answerId no está entre las opciones')
      for (const id of [...modify.criteriaIds, ...make.criteriaIds]) if (!ids.includes(id)) issue(`PRIMM referencia un criterio inexistente: ${id}`)
    }
  })
export type Lesson = z.infer<typeof LessonSchema>
export type LessonKind = Lesson['kind']

export const SkillSchema = z.object({ id: Id, label: z.string().min(1).max(40) })
export type Skill = z.infer<typeof SkillSchema>

/** Ilustraciones de bloque (ModuleArt.vue): una por bloque temático. */
export const ModuleArtSchema = z.enum([
  'palabras', 'cajas', 'decisiones', 'repetir', 'maquinas',
  'texto', 'enlaces', 'arbol', 'formulario',
  'pincel', 'capas', 'fila', 'pantallas',
  'consola', 'fichas', 'clic', 'catalogo', 'memoria',
  'servidor', 'rutas', 'codigos', 'api',
  'tablas', 'contar', 'cambiar', 'relaciones',
  'conexion', 'cohete',
])
export type ModuleArt = z.infer<typeof ModuleArtSchema>

/** Bloque temático del mapa de ruta: 3 a 9 lecciones contiguas, con ilustración propia. */
export const ModuleSchema = z.object({
  id: Id,
  title: z.string().min(1).max(40),
  blurb: z.string().min(1).max(120),
  art: ModuleArtSchema,
  lessonIds: z.array(Id).min(3).max(9),
})
export type StageModule = z.infer<typeof ModuleSchema>

export const StageSchema = z
  .object({
    id: z.string().regex(/^stage-[1-7]$/),
    order: z.number().int().min(1).max(7),
    tech: z.string().min(1),
    title: z.string().min(1),
    summary: z.string().min(1).max(200),
    /** Qué limitación de la etapa anterior resuelve (narrativa de conexión). */
    why: Short,
    skills: z.array(SkillSchema).min(1),
    labTabs: z.array(LabTabSchema).min(1),
    icon: z.string().min(1),
    /** Color de acento de la etapa (tokens --stage-* en themes.ts). */
    theme: z.enum(['pseint', 'html', 'css', 'js', 'node', 'db', 'fullstack']),
    /** Bloques temáticos (en orden, sin huecos ni repetidas). Obligatorios si la etapa tiene lecciones. */
    modules: z.array(ModuleSchema).optional(),
    lessons: z.array(LessonSchema),
  })
  .superRefine((s, ctx) => {
    const skillIds = s.skills.map((k) => k.id)
    for (const l of s.lessons)
      for (const k of l.skills)
        if (!skillIds.includes(k)) ctx.addIssue({ code: 'custom', message: `${l.id}: habilidad desconocida ${k}` })
    const bosses = s.lessons.filter((l) => l.kind === 'boss')
    if (bosses.length > 1 || (bosses.length === 1 && s.lessons.at(-1)?.kind !== 'boss'))
      ctx.addIssue({ code: 'custom', message: `${s.id}: máximo un Jefe de Etapa y debe ir al final` })
    if (s.lessons.length > 0 && !s.modules) ctx.addIssue({ code: 'custom', message: `${s.id}: una etapa con lecciones necesita bloques` })
    if (s.lessons[0]?.kind === 'extra') ctx.addIssue({ code: 'custom', message: `${s.id}: la primera lección no puede ser práctica extra` })
    if (s.modules && s.modules.flatMap((m) => m.lessonIds).join() !== s.lessons.map((l) => l.id).join())
      ctx.addIssue({ code: 'custom', message: `${s.id}: los bloques deben cubrir todas las lecciones, en orden` })
  })
export type Stage = z.infer<typeof StageSchema>

export const StagesSchema = z
  .array(StageSchema)
  .length(7)
  .refine((list) => list.every((s, i) => s.order === i + 1), 'Las etapas deben estar en orden 1..7')
  .refine((list) => {
    const ids = list.flatMap((s) => s.lessons.map((l) => l.id))
    return new Set(ids).size === ids.length
  }, 'Ids de lección repetidos entre etapas')
