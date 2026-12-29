# Taller de Código — guía para sesiones

Plataforma educativa local-first (8–13 años): PSeInt → HTML → CSS → JS → Node/HTTP → SQL → Full-Stack.
Fase actual: **8 completada** (guardado seguro, resultado siempre visible, explicación de cada objetivo, perfiles, uso sin internet, Tuerca, tienda, diplomas, Calentamiento, modo libre y panel para adultos). Antes, **7 completada** (las 7 etapas construidas) (Etapa 7 Full-Stack: 12+4 lecciones, better-sqlite3 simulado en el servidor, `fetch` de la página a su servidor, exportador .zip del proyecto, auditoría). Antes, **6 completada** (motor SQL con sql.js en Worker + Etapa 6 Bases de datos: 14+4 lecciones, laboratorio Tablas, tarjetas «¿Y en MySQL?»). Antes, **5.1 completada** (tarjetas "Aprende primero" a fondo en las 5 etapas) y **5 completada** (Express simulado en Worker sin red + Etapa 5 Node.js y HTTP: 13+4 lecciones, laboratorio Red HTTP). Antes, 4.6 (taller en dos modos: escenario centrado para Aprende primero/Adivina y 2 columnas Lección | Editor+Resultado) y 4.5 (rediseño "Taller Indie Jugable": color por etapa, relieve táctil, guía central, bloques de colores, burbujas, mapa con camino de nodos; currículo reestructurado con prácticas extra: E1 27+5, E2 15+4, E3 17+4, E4 24+5). Antes: Etapa 4 JavaScript (Fase 4), sandbox web + Etapas 2–3 (Fase 3) y rediseño infantil de la Etapa 1. Reglas de UX infantil: `wiki/ux-infantil.md`. Ver `wiki/architecture.md`, `wiki/lesson-schema.md` y `wiki/phases.md`.

## Comandos
- `npm run dev` — servidor de desarrollo
- `npm run type-check` — `vue-tsc -b`
- `npm test` — `vitest run`
- `npm run build` — type-check + `vite build`
- `npm run e2e` — compila y recorre la app en el Chrome instalado (`e2e/`)
- `npm test -- -u` — tras cambiar lecciones: regenera `src/data/stages/outline.json`

Cierre de fase = type-check, test, build y e2e en verde + actualizar este archivo y `wiki/` + pausa para aprobación.

## Reglas no negociables
- Código del alumno: jamás `eval`/`new Function` en el contexto de Vue. HTML/CSS/JS → `<iframe sandbox="allow-scripts">` + `postMessage` validado. Express simulado → Worker con timeout. SQL → sql.js en un Worker nuevo por revisión, con timeout. PSeInt → límite de pasos.
- `src/core/**` es TS puro: no importa `vue`, `pinia`, `vue-router`, stores ni `.vue` (lo vigila `tests/architecture.test.ts`).
- Currículo solo en `src/data/stages/`, validado con Zod en tests. Nada de lecciones dentro de componentes.
- Ningún error crudo como único mensaje: siempre pasa por el traductor humano (`src/core/errors/`).
- Sin rachas punitivas, vidas ni cronómetros. Progreso por dominio.
- **1 concepto nuevo por lección**: nada se usa en código antes de la lección que lo enseña (`tests/concept-order.test.ts`). Prácticas `extra` opcionales, nunca bloquean.
- Sin botones falsos: o tienen comportamiento, o están `disabled` con `title` que explica cuándo llegan.
- UI del alumno sin jerga: nunca "PRIMM" (se muestra como 1. Adivina · 2. Pruébalo · 3. Cámbialo · 4. Tu turno). Ver `wiki/ux-infantil.md`.
- Texto visible en español neutro. Tipado estricto, sin `any`.

## Contratos clave
- Lección = datos (`LessonSchema` en `src/core/curriculum/schema.ts`). Añadir lecciones: ver `wiki/lesson-schema.md`. Tarjetas "Aprende primero" en `src/data/stages/cards/stage-N.ts` (`CARDS_N[lessonId]`, atajos en `cards/helpers.ts`): concepto 3–4 con `syntaxParts` + `exampleOutput` (resultado real, verificado en `tests/concept-cards.test.ts`) + `comparison`; práctica/rescate/extra 2–3; Jefe 1; plantilla en `wiki/lesson-schema.md`. La etapa agrupa lecciones en `modules` (mapa de ruta). Bloques con `guide` = asistente guiado.
- Modo tutor: `prefs.tutorMode` → `isLessonUnlocked(…, unlockAll)` / `isStageUnlocked(…, unlockAll)`; `prefs.tutorSkipPredict` salta Adivina. Desbloqueo lineal sobre lecciones base (`isBaseLesson`, `nextBaseLesson`); una lección ya lograda siempre está abierta.
- Ids renombrados: `LESSON_RENAMES` en `src/core/curriculum/lesson-ids.ts` (se migran al hidratar y en el respaldo).
- Motor sin interfaz = `(code, {inputs, robot}) => RunResult` registrado en `src/core/engines/index.ts`. Errores salen como `EngineError{code,line,raw,data}`; cada `code` nuevo necesita regla en `src/core/errors/catalog.ts` (lo vigila `tests/errors.test.ts`).
- Web: `SandboxHost` (`src/core/engines/sandbox/host.ts`) = un iframe por vista previa, repintado sin recargar (`render`) o, con JS, recargado con `load()` (iframe y token nuevos); mensajes con token + Zod. Revisión: `workspace.checkWeb()` → `inspectWeb(doc, {queries, js?})` (iframe oculto; en tests `setInspector(jsdomInspector)` de `tests/helpers/web.ts`, que usa el mismo `jsRuntime`).
- JS del alumno: `jsRuntime` (dentro del iframe) da localStorage virtual, consola, errores, memoria y escenarios. Errores → `classifyJsError` → reglas `js-*` de `catalog-web.ts`. Checks `console-includes`, `js-var`, `storage-key` y `scenario` en los de DOM.
- Servidor (Etapa 5): lección `engine: 'http'` + `http {demo, cases}`. `ServerHost` (`src/core/engines/http-sim/host.ts`) = un Worker clásico por servidor (Blob: `serverRuntime` autocontenido + código del alumno), sin red, mensajes con token + Zod, 2 s de límite. Revisión: `workspace.checkHttp()` → `inspectServer` (servidor nuevo por caso; en tests `setServerInspector(nodeServerInspector)` de `tests/helpers/http.ts`) → checks `http-listening`, `http-route`, `http-response`. Errores → `catalog-http.ts`. Laboratorio: `ServerLab.vue`.
- SQL (Etapa 6): lección `engine: 'sql'` + `sql {setup}` (CREATE + INSERT con que arranca cada ejecución). `inspectSql` (`src/core/engines/sql/`) = un Worker de módulo por revisión (sql.js + wasm, sin red), token + Zod, 3 s de límite; la ejecución pura es `inspectSqlWith` (`run.ts`), la misma en tests (`setSqlInspector(nodeSqlInspector)` de `tests/helpers/sql.ts`). Revisión: `workspace.checkSql()` → checks `sql-result` (algún SELECT: columnas, filas, `sameAs` = mismas filas que una consulta de referencia sobre los datos iniciales) y `sql-state` (consulta sobre la base final: `equals`/`minRows`/`maxRows`). Errores de SQLite → `sqlError` → `catalog-sql.ts`. Laboratorio: `SqlLab.vue` (resultados + tablas con filas nuevas/cambiadas/borradas, `diffTable`); Adivina muestra las tablas iniciales (`ws.sqlBase`).
- Full-Stack (Etapa 7): el servidor simulado trae `require("better-sqlite3")` sobre sql.js (`new Database()` = la base de la lección, `prepare().all/get/run` con `?`; errores `db-*` y `sql-*` con su línea). La base va en el mismo Worker (`importScripts` de sql.js antes de quitar la red); reiniciar en el laboratorio exporta la base y la conserva. Lección `http.db` (setup) / `http.project` (edita `server.js` del proyecto); lección de página `web.server {code, db}` = servidor fijo con el que habla `fetch` del alumno (puente en `jsRuntime` → `SandboxHost.onFetch` → `PageServer`; revisión con servidor nuevo por carga/escenario, `reload` lo conserva). Check `db-state {query, case?|scenario?, equals?, minRows?, maxRows?}`. Tests: `nodePageServer` (`tests/helpers/web.ts`).
- Exportador: `makeZip` (STORE + CRC32, `src/core/export/zip.ts`) + `projectBundle` (public/, server.js, package.json, crear-base.js, database.sql, README) → botón en Mi progreso.
- Proyecto en espiral: `useProjectStore().files['index.html'|'styles.css'|'app.js'|'server.js']` + `storage` (localStorage del alumno, aislado del de la plataforma); lecciones con `web.project` lo editan y nunca lo reinician. Respaldo en `BACKUP_VERSION` 5 (v3→v4 renombra ids de lección; v4→v5 añade perfil y creaciones).
- PSeInt paso a paso: `PseintRun` (generador). El store `workspace` expone `exec` y `play/pause/stepOnce/restart/submitInput`; `run()` existe para tests (con `runSpeed='instantaneo'`).
- Cada lección lleva solución de referencia en `tests/fixtures/` (nunca en `src/`).
- Persistencia: `src/core/storage/kv.ts` (IndexedDB → localStorage → memoria). Stores se hidratan en `hydrateStores()` antes de montar; guardan con debounce (`persist()`); `flushPersistence()` fuerza.
- Guardado: `loadValidated(clave, schema, fallback, fixEntry?)` rescata lo sano (`repair.ts`) y avisa; `persist` solo escribe si cambió; `onRemoteChange` sincroniza pestañas (el progreso se une con `mergeProgress`: campo nuevo en el progreso = unirlo ahí).
- Perfiles: `useProfilesStore` + `scopedKV` (perfil `main` sin prefijo; clave nueva por perfil = añadirla a `PROFILE_KEYS`).
- Índice del currículo: mapa, progreso y desbloqueo usan `OUTLINE` (`src/data/stages/outline.ts`); las lecciones completas se cargan con `loadStage(id)`. La app nunca importa `src/data/stages/index.ts` (solo tests).
- Explicaciones: `explainCriteria` (`src/core/curriculum/explain.ts`) → `workspace.feedback`. Check nuevo = su caso en `explainCheck`.
- `workspace.ts` se apoya en `pseint-runner.ts` (Ejecutar/Paso a paso, también en el modo libre) y `server-lab.ts`.
- Uso sin internet: `build/pwa.ts` escribe `sw.js`; un archivo nuevo en `public/` se añade a su lista `PUBLIC`.
- Respaldo JSON: `BACKUP_VERSION` + `MIGRATIONS` en `backup.ts`. Cambiar la forma del estado = subir versión y añadir migración + test.
- Criterios logrados nunca se pierden (unión). Estrellas se otorgan una sola vez por objetivo/reto.

## Convenciones
- Vue: `<script setup lang="ts">`, `defineModel` para v-model, alias `@/` → `src/`.
- Color de etapa: clase `stage-<theme>` en el contenedor + utilidades `bg-stage`, `text-stage`, `bg-stage-soft`, `text-stage-on` (`STAGE_COLORS` en `themes.ts`, AA en `tests/themes.test.ts`). Relieve táctil: `.tc-press` (botones), `.tc-card` (tarjetas). Fuente Nunito.
- Taller en dos modos (`workspaceMode` en `src/core/curriculum/workspace-mode.ts`): escenario centrado (`PredictStage.vue`) para Aprende primero + Adivina; 2 columnas Lección | Editor+Resultado (`WorkspaceLayout.vue`) para practicar, con pestañas si la pantalla es baja o angosta: el Resultado nunca queda fuera. Cajas de memoria solo con variables (`showsMemory`). Reglas en `wiki/ux-infantil.md`.
- Colores: solo utilidades semánticas (`bg-surface`, `text-muted`, `text-accent`…) y de rol (`text-action` instrucciones, `text-variable` cajas, `text-string` texto, `text-number` números, `text-rescue` misiones de rescate). Nunca hex en componentes salvo previsualización de paletas. Tema por defecto: claro cálido.
- Tokens en `src/app/themes.ts` (fuente única). Un tema nuevo debe pasar `tests/themes.test.ts` (AA 4.5:1).
- Iconos: `lucide-vue-next`, siempre `aria-hidden="true"`; el botón lleva `aria-label`.
- Editor: CodeMirror 6 (`CodeEditor.vue`), colores por variables CSS, sin ligaduras.
- Router con hash history (hosting estático sin reescrituras).

## Versiones fijadas (verificadas 2026-12-24)
Vue 3.5, Vite 8, `@fontsource-variable/nunito` 5, CodeMirror 6 (+ `@codemirror/autocomplete` 6.20, `lang-html` 6.4, `lang-css` 6.3, `lang-javascript` 6.2, `lang-sql` 6.10), sql.js 1.17 (+ `@types/sql.js`; solo se carga en el Worker), fake-indexeddb (solo tests), Playwright (`@playwright/test`, solo e2e, usa el Chrome instalado), Vue Router 5, Pinia 4, Zod 4, Tailwind 4 (plugin `@tailwindcss/vite`, configuración CSS-first en `src/app/tokens.css`), Vitest 5, TypeScript **~6.0** (TS 7 es el port nativo; vue-tsc usa la API JS de TS).
`npm audit`: avisos moderados solo en dev (`@vue/test-utils` → `js-beautify` → `glob`), no llegan al bundle.
