# Arquitectura

## Principios
1. **Local-first**: todo corre en el navegador. Un backend real sería opcional (Fase 9).
2. **Motores desacoplados**: `src/core/engines/*` son TS puro, testeables en Node, sin Vue/Pinia.
3. **Currículo como datos**: `src/data/stages/` → validado por esquemas Zod de `src/core/curriculum/`.
4. **Ejecución aislada**: iframe sandbox / Web Worker / intérprete con límite de pasos.

## Capas
```
views/ ──> components/{ui,workspace}/ ──> stores/ (Pinia) ──> core/ (TS puro) <── data/stages/
                                                      │
                                           core/storage (IndexedDB, respaldo JSON)
```

| Carpeta | Responsabilidad | Estado |
|---|---|---|
| `src/app/` | bootstrap, router, tokens/temas | Fase 0 ✔ |
| `src/components/ui/` | Button, Badge, Panel, Modal (`<dialog>`), Tabs (ARIA), AppNav, ThemeToggle | Fase 0 ✔ |
| `src/components/workspace/` | Layout 3 paneles, Header, Misión + PrimmGate, Editor (marcas, huecos, bloques), Andamiaje, Lupa 2 capas, Consola con `Leer`, RunControls, Inspector de variables, Escenario del robot, Puente a JS, Celebración; Vista previa web, Rayos X (árbol DOM), Laboratorio de Caja/Flexbox, selector del proyecto; pestañas de archivos, Laboratorio de JS (Consola, Memoria, localStorage), pantalla "Otro navegador" | Fase 4 ✔ |
| `src/app/editor/` | lenguaje PSeInt para CodeMirror (resaltado stream) + autocompletado progresivo; HTML/CSS con `@codemirror/lang-html`/`lang-css` | Fase 3 ✔ |
| `src/core/curriculum/` | esquemas Zod (lección, estado), evaluador de criterios, dominio/desbloqueo | Fase 1 ✔ |
| `src/core/storage/` | KV (IndexedDB/localStorage/memoria), preferencias, rescate de datos dañados (`repair`), perfiles (`scopedKV`), respaldo v5 + migraciones | Fase 8 ✔ |
| `src/core/engines/pseint` | lexer → parser (AST) → intérprete generador; `PseintRun` (paso a paso) y `runPseint` (sin interfaz); robot; `toJs` | Fase 2 ✔ |
| `src/core/engines/sandbox` | iframe `allow-scripts` + protocolo `postMessage` validado; analizadores HTML/CSS (errores humanos, Rayos X, edición de declaraciones); lectura de DOM y estilos computados; runtime de JS (consola, errores, memoria, localStorage virtual, escenarios) | Fase 4 ✔ |
| `src/core/engines/http-sim` | Express simulado: runtime autocontenido (rutas, `req`/`res`, `express.json`, consola), `ServerHost` (un Worker por servidor, sin red), revisión por casos, `withServer` | Fase 5 ✔ |
| `src/core/engines/sql`, `src/core/export` | SQLite en un Worker; .zip del proyecto | Fase 7 ✔ |
| `src/core/errors/` | catálogo + `translateError()` (Capa 1 / Capa 2) | Fase 1 ✔ |
| `src/stores/` | preferences, progress, workspace (ejecución paso a paso y revisión web), project (proyecto en espiral, con app.js y localStorage) + profiles, creations, `pseint-runner.ts` y `server-lab.ts` (piezas del taller; el modo libre reutiliza la primera) + `persistence.ts` | Fase 8 ✔ |
| `build/pwa.ts`, `e2e/` | `sw.js` al compilar; recorridos en Chrome | Fase 8 ✔ |

## Temas y tokens
- `src/app/themes.ts` define temas × modo (oscuro/claro). `applyTheme()` escribe `--c-*` en `<html>`.
- `tokens.css` mapea `--c-*` → utilidades Tailwind con `@theme inline` (cambian en vivo sin recompilar).
- `prefers-reduced-motion` y la preferencia "Reducir movimiento" (`html[data-reduce-motion]`) anulan transiciones.
- Tipografía: Nunito (UI, redondeada) y JetBrains Mono (editor) auto-hospedadas vía `@fontsource-variable`; ligaduras desactivadas en todo lo monoespaciado.

## Layout del taller
- Escritorio (≥1100 px) alto: Lección | Editor arriba + Resultado abajo. Bajo (<800 px de alto): Editor y Resultado en pestañas; con la Lección contraída, lado a lado.
- Tablet: pestañas Lección | Código y Resultado. Celular o tablet baja: Lección | Código | Resultado, con `ResultSummary` sobre el resultado.
- `WorkspaceView` pide el panel con `focus`/`focusKey`: terminar → Resultado; error → Código; «Ya lo entendí» → deja el Código a mano. Todo queda montado (`v-show`).
- El laboratorio muestra `stage.labTabs` + `escenario` si la lección tiene `robot` + `puente` si tiene `bridge`. Si hay `console` y `variables` (Etapa 1) se muestran juntas: Cajas de memoria arriba y Consola abajo (pestaña "Memoria y consola"); en el Escenario, las cajas van debajo del tablero. Cuando el programa pide un dato, la Consola pasa al frente.
- Etapa 2: `preview` + `dom` (Rayos X: vista previa con resaltado + árbol). Etapa 3: `preview` + `box` (controles + vista previa) + `dom`.

## Motor PSeInt
- `lex()` normaliza (sin tildes, minúsculas; alias Proceso→Algoritmo, Mostrar→Escribir…), `parse()` arma el AST y lanza `PseintError{code,line,data}` en el primer error de sintaxis, señalando la línea de apertura cuando falta un cierre (`falta-finsi`…).
- `execute()` es un **generador**: emite `{kind:'line'}` antes de cada instrucción, `output` y `input`. Cada `line` cuenta un paso; al pasar `maxSteps` (5000) → `demasiados-pasos`. Recursión > 50 → `recursion-profunda`.
- `PseintRun`: `step()`, `runUntilBlocked()`, `provideInput()` (reintenta si el dato no sirve para el tipo), `frames()`, `stage()`, `result()`. `runPseint(code, {inputs, robot})` ejecuta de una vez con entradas en cola (criterios `io-case`).
- Nombres y palabras clave no distinguen mayúsculas ni tildes. `toJs()` es solo de lectura: nunca se ejecuta.

## Sandbox web (Fase 3)
- `SandboxHost` crea **un** `<iframe sandbox="allow-scripts">` (sin `allow-same-origin`: origen opaco, la app no es alcanzable) con un `srcdoc` que lleva una CSP sin red (`default-src 'none'`, imágenes y estilos permitidos).
- Dentro corre `sandboxMain` (autocontenido, se inyecta con `toString()`; se borra su `<script>` al arrancar). Cada mensaje lleva un token aleatorio; el padre comprueba `event.source` + token y valida la forma con Zod (`protocol.ts`).
- **Sin parpadeo**: cambiar el código no recarga el iframe; `render` parsea con `DOMParser` (scripts inertes) y reemplaza `head`/`body` en el mismo documento. La vista previa pinta con 180 ms de pausa.
- **Rayos X**: `analyzeHtml()` marca cada etiqueta con `data-tc="inicio-fin"`. Editor → `highlight({line})`; iframe → `hover` (línea y nodo); árbol → `highlight({node})`. El contorno es un `<tc-xray>` fuera del `<body>`.
- Enlaces y formularios no navegan: se intercepta clic/Enter y se avisa ("Tu formulario enviaría: nombre = Ana"). Sin `allow-forms` el navegador bloquea el envío antes del evento `submit`.
- **Revisión** (`workspace.checkWeb`): `runWeb` (errores del archivo editado) → `inspectWeb(doc, domQueries(criterios))` en un iframe oculto de 1024 px que se destruye al terminar → `evaluateCriteria` (síncrono, sobre `result.dom`). Los tests cambian el inspector por jsdom con `setInspector()`.
- **Laboratorio de Caja**: no tiene estado; lee con `getDeclaration()` y escribe con `setDeclaration()` sobre el CSS real (bidireccional).
- **Proyecto en espiral**: `project.files['index.html' | 'styles.css' | 'app.js']` + `project.storage` (localStorage virtual, persistido y en el respaldo v3). Las lecciones con `web.project` editan ese archivo (se siembra la primera vez con la plantilla; no se reinicia). `updatedAt === null` = aún no hay plantilla → se muestra el selector.

## JavaScript en el sandbox (Fase 4)
- `SandboxHost.load(doc, {js, storage, watch})` arma el documento completo con `buildLiveSrcdoc`: CSP + `sandboxMain(…, live=true)` al inicio del `<head>` y `jsRuntime` al final del `<body>` (`withRuntime`; el JSON va escapado para que `</script>` no cierre la etiqueta). Cada carga = iframe nuevo + token nuevo.
- `jsRuntime` (autocontenido, `runtime.ts`): localStorage virtual, `console.log/info/warn/error`, `error` y `unhandledrejection` (líneas de `app.js` gracias a `//# sourceURL=app.js`), memoria vigilada (`__tcWatch`), envolturas de `addEventListener` para releer la memoria tras cada evento, formularios → evento `submit` real, acciones de escenario (`__tcAct`). Ejecuta `app.js` con un `<script>` insertado justo después de sí mismo (antes de `DOMContentLoaded`).
- Mensajes nuevos (todos con Zod): `console`, `jserror`, `state`, `storage`, `loaded`, `acted`; `snapshot` trae además `js` (lo que vio el runtime).
- `classifyJsError` (Chrome, Firefox, jsdom) → `js-referencia`, `js-null`, `js-no-funcion`, `js-constante`, `js-sintaxis`, `js-json`, `js-tipo`, `js-bucle-infinito`, `js-error`, `js-falta-elemento`; sus reglas están en `catalog-web.ts` (`{where}` = "En la línea N" o "En tu código").
- **Laboratorio de JS** (`JsLab.vue`): vista previa arriba (siempre visible, ahí se hace clic) con "Recargar vista previa"; abajo Consola (`JsConsole`, errores ya traducidos), Memoria (`StateInspector` + `JsValueView`) y localStorage (`StorageInspector`, con "Borrar memoria"). La memoria de una lección suelta vive solo en la sesión; la del proyecto se guarda.
- **Revisión**: `checkWeb()` arma `InspectRequest{queries, js:{code, storage: web.storage, watch, scenarios}}` → `inspectInHiddenFrame` carga, inspecciona y juega cada escenario usado por los criterios en una carga nueva → `withInspection()` une todo en `RunResult.js {run, scenarios}`.
- **Editor multiarchivo**: `workspace.editorFiles` / `activeFile` / `editorCode`. El archivo principal (`web.file`) es el que revisan los criterios; los acompañantes se editan solo en lecciones del proyecto (si no, son de solo lectura).
- **Pantalla puente** (`BrowserBridge.vue`, `lesson.finale = 'otro-navegador'`): el mismo proyecto en dos vistas previas, con tu localStorage y con uno vacío. Se abre sola al lograr el Jefe y luego con su botón.

## Servidor simulado (Fase 5)
- **Un servidor = un Worker clásico** creado desde un `Blob`: `serverRuntime` (autocontenido, inyectado con `toString()`) + el código del alumno como `function __tcStudent(require, console, process) { … }` **al final** del script. La declaración se eleva, así el runtime ya quitó la red antes de llamarla; `offset` traduce las líneas del script a las del alumno.
- **Aislamiento**: antes de arrancar se borran (del objeto y sus prototipos) `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `indexedDB`, `caches`, `importScripts`, `navigator`, `Worker`, `BroadcastChannel`, `postMessage`, `addEventListener`… El runtime guardó antes su propio `postMessage`. Los mensajes llevan token (que el alumno no ve) y se validan con Zod. Sin `new Function` ni `eval` en la app.
- **Tiempo**: `protectLoops` corta los ciclos a las 100 000 vueltas (contador global que el runtime reinicia en cada petición); si aun así el Worker no responde en 2 s, se termina (`http-tiempo`). Errores de sintaxis: el evento `error` del Worker trae la línea.
- **Express simulado**: `require("express")` (otro paquete → `http-require`), `app.get/post/put/delete(ruta, fn)` con `:parámetros`, `app.use(express.json())` (sin él, `req.body` es `undefined`, como en Node), `app.listen(puerto, fn?)`, `req.{params, query, body, path}`, `res.status(n)` encadenable, `res.json`, `res.send`, `res.sendStatus`, `res.end`. Ruta desconocida → 404 `Cannot GET /x`; excepción en la ruta → 500 + error traducido; sin respuesta, doble respuesta, código inválido, ruta sin `/` y servidor sin `listen` tienen su código (`catalog-http.ts`). Las respuestas son síncronas.
- **Memoria**: los arreglos del alumno viven mientras el Worker siga vivo. "Reiniciar servidor" crea otro: los datos se pierden (gancho de la Etapa 6). Editar el código apaga el servidor del laboratorio.
- **Revisión** (`workspace.checkHttp`): `inspectServer(code, casos usados)` arranca un Worker para el arranque y uno nuevo por caso → `withServer` (consola como salida, primer error) → `evaluateCriteria`. Luego enciende el servidor del laboratorio y envía `http.demo`. En tests, `setServerInspector(nodeServerInspector)` (`tests/helpers/http.ts`) corre el mismo runtime en proceso.
- **Laboratorio** (`ServerLab.vue`): estado del servidor + Reiniciar, registro de peticiones (método, ruta, cuerpo, consola de esa petición, código con su significado, cuerpo de la respuesta, error traducido) y formulario (método, ruta, cuerpo JSON validado, atajos con las rutas registradas).

## Motor SQL (Fase 6)
- **SQL real**: sql.js 1.17 (SQLite compilado a WebAssembly). Solo se carga en `src/core/engines/sql/worker.ts` (Worker de módulo con `?url` para el wasm): el paquete principal no lo trae.
- **Una revisión = un Worker nuevo**: base en memoria → `sql.setup` → código del alumno, instrucción por instrucción (`iterateStatements`, con su línea; con «near "X"», la línea de X) hasta el primer error. Devuelve tablas antes y después (máx. 200 filas cada una), cada instrucción (`rows` / `change` con filas tocadas / `schema`), las consultas `probes` sobre la base final y las `references` sobre una base recién creada. Token + Zod; a los 3 s se termina el Worker (`sql-tiempo`). Sin red ni archivos: la base desaparece con el Worker.
- **Pura y comprobable**: `inspectSqlWith(SQL, request)` (`run.ts`) es la misma en el Worker y en los tests (`tests/helpers/sql.ts` carga sql.js en Node leyendo el wasm del disco).
- **Errores**: `sqlError` clasifica los mensajes de SQLite (tabla o columna que no existe, sintaxis, texto sin cerrar, valores que no coinciden, repetidos, NOT NULL, columna ambigua, COUNT en WHERE…) → reglas `sql-*` de `catalog-sql.ts`.
- **Revisión** (`workspace.checkSql`): `sqlQueries(criterios)` → `inspectSql` → `withSql` (primer error) → `evaluateCriteria`. Al abrir la lección, `loadSqlBase` trae las tablas iniciales para Adivina y el laboratorio. Editar el código descarta el resultado anterior.
- **Laboratorio** (`SqlLab.vue` + `SqlGrid.vue`): resultado de cada instrucción (tabla o «línea N: agregó 1 fila») y «Así quedaron tus tablas» con `diffTable` (por la primera columna si identifica cada fila: nueva / cambió / borrada).

## Full-Stack (Fase 7)
- **Base en el servidor**: con `db` (setup), el script del Worker hace `importScripts(sql-wasm-browser.js)` + `initSqlJs` (y +6 s de arranque) antes de quitar la red; después `serverRuntime(…, sql)` expone `require("better-sqlite3")`. `prepare` valida al preparar; `?` que no coinciden → `db-parametros`, tipos raros → `db-tipo`, `all/get` sin SELECT → `db-sin-datos`, errores de SQLite → `db-sql` → `sqlError` (`sql-*` con la línea del servidor). Mensajes `db` (tablas + probes) y `export` (base en base64, para reiniciar sin perderla: `dbData`).
- **fetch de la página**: `jsRuntime` cambia `window.fetch`; cada pedido sale como `{type:'fetch', id, request}` y vuelve con `__tcFetched(id, respuesta)` (Response con `ok`, `status`, `headers.get`, `json()`, `text()`; 8 s de límite). `SandboxHost.onFetch` lo pasa al `PageServer` (en la app, `startPageServer` = `ServerHost`; en el taller, `workspace.pageFetch`). La revisión enciende un servidor nuevo por carga y escenario y espera `idle()` tras cada paso; `Inspection.js.db` / escenario `.db` guardan la base final para `db-state`.
- **Exportador** (`src/core/export/`): `projectBundle` arma `<slug>/public/{index.html, styles.css, app.js}` (enlaza CSS y JS que en el taller se inyectan), `server.js` (o uno mínimo con `express.static`), `package.json`, `crear-base.js` + `database.sql` (si usa better-sqlite3) y `README.md`; `makeZip` lo empaqueta.

## Guardado, perfiles y uso sin internet (Fase 8)
- `persist(ref, clave)` guarda con 250 ms de pausa y solo si el JSON cambió; `flushOnHide` guarda al ocultar la página. `loadValidated` rescata con `repair` y anota en `recovered`. `saveFailed`/`recovered` se ven en `StorageNotices.vue`.
- `connectTabs(perfil)` + `onRemoteChange(clave)`: otra pestaña guardó → se vuelve a leer; el progreso se une (`mergeProgress`), «Mis creaciones» conserva la versión más nueva.
- `profiles` (clave global) + `scopedKV`: perfil `main` sin prefijo, los demás `p:<id>:`. `hydrateStores` abre el activo.
- Estado nuevo: `progress.activity` (intentos, errores, pistas), `progress.reviews` (Calentamiento), `creations`, y en preferencias `ownedItems`, `accessory`, `diplomaFrame`, `backupMark`.
- `OUTLINE` (índice) para mapa, progreso y desbloqueo; `loadStage(id)` para las lecciones completas.
- `sw.js` sirve todo desde la copia guardada; solo se registra en la versión compilada.

## Flujo de una ejecución
```
RunControls (Ejecutar / Paso a paso / Pausar / Reiniciar / Velocidad)
  └─ workspaceStore.play() | stepOnce()
       ├─ compuerta: si PRIMM está en "predict" no ejecuta
       ├─ new PseintRun(code, {robot}) → step() a ritmo SPEED_MS (lento 700, normal 300, rápido 60, al instante)
       ├─ exec (shallowRef): status, línea activa, salida, marcos de variables, escenario, petición de Leer
       ├─ Leer → Consola muestra un formulario; submitInput() continúa (sigue solo si venía de Ejecutar)
       ├─ editar el código detiene la ejecución
       └─ al terminar: evaluateCriteria(criteria, {runWith: runEngine(…, {inputs})}) + explainCriteria + retos
            → progressStore.applyRun() → unión de criterios, avance PRIMM, estrellas (una vez)
humanError = translateError(exec.error, lesson.errorRules); Capa 2 tras 2 fallos o a pedido (nunca en Jefe)
```
PRIMM: predict → run (1ª ejecución) → investigate (botón "Ya lo entendí") → modify (criteriaIds) → make (criteriaIds) → done.
Desbloqueo: lección n requiere la n-1; el Jefe requiere todas las de su etapa; la etapa k requiere el Jefe de k-1.
