# Fases

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Bootstrap, tokens, UI base, layout, vistas mock | ✔ |
| 1 | Esquemas de lección, PRIMM, andamiaje, errores, IndexedDB, respaldo completo | ✔ |
| 2 | Intérprete PSeInt + Etapa 1 (17 lecciones: 3 misiones de depuración + Jefe) | ✔ |
| 3 | Sandbox web + Etapa 2 HTML (12 lecciones) + Etapa 3 CSS (11) + proyecto en espiral | ✔ |
| 3.5 | Rediseño infantil: tema claro cálido, 4 pasos, "Aprende primero", cajas de memoria, asistente de bloques, mapa por bloques, modo tutor | ✔ |
| 4 | Etapa 4 JavaScript (15 lecciones: 2 misiones + proyecto + Jefe CRUD), multiarchivo, consola, Memoria, localStorage aislado, pantalla "Otro navegador" | ✔ |
| 4.5 | Rediseño "Taller Indie Jugable": color por etapa, relieve táctil, Nunito, guía central, bloques de colores, burbujas, mapa con camino de nodos; currículo reestructurado (E1 27+5, E2 15+4, E3 17+4, E4 24+5 base+extra) con prácticas extra; respaldo v4 | ✔ |
| 4.6 | Taller en dos modos: escenario centrado (Aprende primero + Adivina) y 2 columnas Lección \| Editor+Resultado; Cajas de memoria solo con variables; aviso de predicción; pestañas en tablet/móvil | ✔ |
| 5 | Simulador HTTP / Express en Worker (sin red, con tiempo límite) + Etapa 5 Node.js y HTTP (13 lecciones base + 4 extra: rutas, JSON, parámetros, códigos, POST/PUT/DELETE, Jefe API) + laboratorio Red HTTP | ✔ |
| 5.1 | "Aprende primero" a fondo: tarjetas con pieza por pieza, ejemplo → así se ve en pantalla (verificado), cuidado / así sí y consejo; reescritas las 118 lecciones de las Etapas 1–5 | ✔ |
| 6 | Motor SQL (sql.js en Worker) + Etapa 6 Bases de datos (14 lecciones base + 4 extra: SELECT, WHERE, ORDER BY, COUNT, INSERT, UPDATE, DELETE, CREATE TABLE, JOIN), laboratorio Tablas y tarjetas «¿Y en MySQL?» | ✔ |
| 7 | Etapa 7 Full-Stack (12 lecciones base + 4 extra: API con base de datos, fetch, envío, validación, estados de carga, pruebas de humo, Jefe = API del proyecto), better-sqlite3 simulado, puente fetch página → servidor, exportador .zip, pulido y auditoría | ✔ |
| 8.0 | Guardado seguro: rescate de datos dañados campo a campo (con copia y aviso), pestañas sincronizadas, aviso si falla el guardado; opciones de Adivina mezcladas; ciclos sin llaves protegidos | ✔ |
| 8.1 | Resultado siempre a la vista (pestañas en portátiles bajos y celulares, cambio automático), mapa con etapas plegables, guía desde arriba, color de etapa en controles, modo de color automático | ✔ |
| 8.2 | Cada objetivo sin lograr explica qué se probó y qué pasó; primera pista automática al atascarse; registro de intentos | ✔ |
| 8.3 | Bienvenida, perfiles, recordatorio de respaldo, uso sin internet (PWA), carga por etapa, respaldo v5 | ✔ |
| 8.4 | Tuerca (mascota), tienda ampliada, diplomas, vista del proyecto, lectura en voz alta | ✔ |
| 8.5 | Calentamiento (repaso espaciado), modo libre, panel para personas adultas, 7 retos de SQL, primeras lecciones más ligeras, almacén del taller en piezas, recorridos en Chrome (`npm run e2e`) | ✔ |
| 9 | (Opcional) backend Node + Express + MySQL | — |

## Decisiones
- **CodeMirror 6** sobre Monaco: peso y soporte en tablets.
- **Hash router**: despliegue estático sin configurar el servidor.
- **`<dialog>` nativo** para modales: foco atrapado y Escape sin dependencias.
- **TypeScript ~6.0**: compatibilidad con vue-tsc.
- Preferencias en **localStorage** durante la Fase 0; migran a IndexedDB en la Fase 1 (el respaldo JSON tiene `schemaVersion` para migrar).
- **Motor mock en Fase 1** (eliminado en Fase 2): validó el ciclo pedagógico con el mismo contrato `RunResult`.
- **Intérprete como generador** (Fase 2): una sola implementación sirve para Paso a paso, Ejecutar con velocidad y la evaluación sin interfaz; `Leer` nunca usa `window.prompt`.
- **Resaltado con `StreamLanguage`** en vez de una gramática Lezer: suficiente para PSeInt y sin dependencias nuevas (solo `@codemirror/autocomplete`, ya incluida por `codemirror`).
- **Criterios acumulativos**: un criterio logrado queda marcado aunque luego el código falle (sin castigo).
- **Borradores por nivel de andamiaje**: cambiar Completar/Modificar/Construir nunca borra código.
- **Wrapper KV propio** (~60 líneas) en vez de `idb`: solo se necesita get/set/delete.
- **Estrellas empiezan en 0**: se ganan con objetivos base y retos; la Fase 0 usaba 30 de demostración.
- **Vista previa sin recargar** (Fase 3): el iframe se crea una vez y cada cambio reemplaza `head`/`body` vía `postMessage`. Con JavaScript (Fase 4) cada cambio sí recarga (500 ms de pausa), como un navegador real: los scripts de `DOMParser` son inertes.
- **Analizadores HTML/CSS propios** (~400 líneas) en vez de un linter: mensajes para niños, posiciones exactas para Rayos X y para editar declaraciones desde el Laboratorio de Caja.
- **Criterios de estilo**: `style` (computado en el iframe) solo para propiedades que el alumno escribe (los valores por defecto cambian entre navegadores y jsdom); `css-rule` lee el CSS escrito (para `@media`, que no se ve con el ancho de revisión). Las 23 soluciones se comprobaron también en Chrome con el iframe real.
- **Sin cierre automático de etiquetas** en el editor: cerrar lo que abres es parte de lo que se aprende.
- **Imágenes de muestra locales** (`public/img/*.svg`): funcionan sin conexión dentro del sandbox.
- **Rediseño infantil (3.5)**: la Etapa 1 se reordenó en 4 bloques (Primeras palabras: Escribir/Leer → Cajas de memoria → Tomar decisiones → Repetir acciones); (entonces Leer iba antes de las variables; desde la 4.5 va al final de Cajas de memoria). Los ids de lección no cambiaron, así que el progreso guardado sigue valiendo.
- **Andamiaje automático por lección**: el nivel lo fija la lección; el control manual quedó en Opciones → "Nivel de ayuda (para tutores)". Cambiarlo por paso borraría de la vista el código del alumno.
- **"Aprende primero" visto = estado de sesión**: no cambia la forma del estado persistido (sin migración). `tutorMode` usa `.default(false)` igual que `runSpeed`.
- **Consola al volver**: la última ejecución terminada se recuerda por lección durante la sesión; tras recargar, una lección lograda ofrece "Ver la salida otra vez".
- **JS = un iframe nuevo por carga** (Fase 4): reasignar `srcdoc` al mismo iframe a veces lo dejaba en blanco en Chromium, y un iframe nuevo garantiza que nada de la carga anterior (temporizadores, eventos) sobrevive. El token cambia en cada carga: los mensajes viejos se descartan solos.
- **localStorage virtual**: en un iframe de origen opaco `localStorage` lanza `SecurityError`; el runtime lo reemplaza por un objeto propio que arranca con la memoria de la lección/proyecto y avisa cada cambio. Así nunca toca la memoria del Taller.
- **Revisión determinista**: cada Revisar arranca con `web.storage` (no con lo que el alumno probó). Los escenarios (`click`, `type`, `reload`) son la "persona simulada"; `reload` conserva el localStorage de ese momento.
- **Memoria (visualizador de estado)**: vigila las variables de primer nivel (`topLevelNames`, sin ejecutar nada en la app) y se vuelve a leer tras cada evento y cada 800 ms.
- **Un elemento que falta no es "error"**: si un escenario no encuentra su botón, solo fallan sus criterios; `limpio` mide excepciones reales del JS del alumno.
- **Jefe con datos ya guardados**: arranca con dos elementos en `"catalogo"`; hay que leerlos de localStorage para verlos, y por eso el "otro navegador" (memoria vacía) muestra el catálogo vacío.
- **Bucles infinitos**: `protectLoops` agrega un contador (sin cambiar las líneas) en cada `for`/`while`/`do` con llaves; a las 100 000 vueltas lanza un error traducido.
- **alert/prompt/confirm**: sin `allow-modals` no abren ventanas; alert y confirm escriben en la Consola, prompt avisa que se use un `<input>`.

### Rediseño 4.5 (Taller Indie Jugable)
- **Ids renombrados**: `h-enlaces-imagenes` → `h-enlaces`, `h-formularios` → `h-form-campos` (`src/core/curriculum/lesson-ids.ts`). Se migran al hidratar y en el respaldo v3 → v4. El progreso de ids que siguen existiendo se conserva tal cual; ids desconocidos se ignoran.
- **Lo logrado nunca se cierra**: `isLessonUnlocked` devuelve true para una lección ya lograda, aunque el currículo inserte lecciones nuevas antes.
- **Prácticas extra** (`kind: 'extra'`) no bloquean: el desbloqueo lineal y el dominio solo cuentan lecciones base.

### Taller en dos modos (4.6)
- **Modo = función pura** (`workspaceMode` en `src/core/curriculum/workspace-mode.ts`): escenario mientras falte la guía o la predicción; "Ir directo al editor" solo con la lección lograda o Modo tutor.
- **Cajas de memoria condicionales** (`showsMemory`): se ven si el código (sin textos ni comentarios) usa `Definir`, `<-` o `Leer`, o si la ejecución creó variables.
- Sin cambios de estado persistido (sin migración).

### Servidor simulado (Fase 5)
- **Worker clásico desde Blob** en vez de un módulo de Vite: el código del alumno va en el mismo script, así un error de sintaxis llega con su línea por el evento `error` del Worker, y la app nunca usa `new Function`.
- **Mismo origen, sin red**: un Worker hereda el origen de la app, por eso el runtime borra red, almacenamiento y mensajería antes de arrancar el código del alumno (el iframe sandbox de la Etapa 4 tenía origen opaco; aquí no hace falta DOM).
- **Respuestas síncronas**: una ruta debe responder antes de terminar su función (no se enseña async todavía). Si no responde → `http-sin-respuesta` en vez de quedarse colgada como en Node.
- **`fetch` desde la página queda para la Etapa 7** (Full-Stack): la Etapa 5 se centra en el servidor; el alumno es el cliente con el formulario de la Red HTTP. La habilidad `fetch` se cambió por `json-api` (Datos JSON).
- **Sin cambios de estado persistido** (sin migración): la memoria del servidor es de sesión.
- `lesson` del store pasó a `shallowRef`: con los cuerpos JSON de `http` el tipo desenvuelto por Vue era demasiado profundo para TypeScript, y las lecciones nunca se mutan.

### Tarjetas "Aprende primero" a fondo (5.1)
- **Las tarjetas viven fuera de la lección** (`src/data/stages/cards/stage-N.ts`): son el texto más largo del currículo y así se auditan juntas, bloque por bloque. La etapa las une al construirse.
- **El resultado se comprueba, no se escribe a mano**: `tests/concept-cards.test.ts` ejecuta los ejemplos (PSeInt, JS sin página, servidor) y compara con `exampleOutput`; HTML/CSS se dibujan de verdad en un iframe sin scripts (`sandbox="allow-same-origin"` solo para medir el alto, sin clics), así que no hay nada que inventar.
- **Rescates sin regalo**: el test impide que una tarjeta de misión muestre una línea corregida de la solución.
- **Comentarios (`//`) fuera de la lección 1**: se explican donde aparecen por primera vez (`p1-extra-recibo` y, en el camino base, `p1-premio`, que ahora ofrece el bloque Comentario).
- Sin cambios en el estado guardado (sin migración).

### Bases de datos (Fase 6)
- **sql.js en vez de un intérprete propio**: SQL de verdad (mismos errores y resultados que SQLite fuera del taller). Pesa ~750 kB, pero vive en el Worker y solo se descarga en la Etapa 6.
- **Un Worker nuevo por revisión**: cada ejecución empieza con los datos de la lección (como los casos del servidor), y una consulta sin fin no congela nada: el Worker se termina a los 3 s.
- **Las revisiones comparan con una consulta de referencia** (`sameAs`) en vez de copiar filas a mano en el currículo; los cambios se miran con consultas sobre la base final (`sql-state`).
- **`sql-result` acepta cualquier SELECT del código**: Pruébalo, Cámbialo y Tu turno piden consultas distintas, y la solución de referencia debe cumplirlas a la vez.
- **MySQL se compara en tarjetas** («¿Y en MySQL?», una por bloque): casi todo se escribe igual; la diferencia que se muestra es `INT AUTO_INCREMENT` / `VARCHAR`.
- Sin cambios en el estado guardado (sin migración).

### Full-Stack (Fase 7)
- **better-sqlite3 simulado sobre sql.js** en el mismo Worker del servidor: la API (`prepare` + `all/get/run`, `?`, `lastInsertRowid`, `changes`) es la del paquete real, así el .zip funciona con `npm install` sin cambiar una línea.
- **La base sobrevive al reinicio** (el gancho de la Etapa 5): el laboratorio exporta la base antes de reiniciar y el servidor nuevo arranca con ella. «Volver a los datos iniciales» la reinicia. La revisión siempre empieza con los datos de la lección.
- **fetch es un puente, no red**: el runtime de la página reemplaza `fetch` por uno que solo acepta rutas de su servidor (`/api/…` o `http://localhost:…`); otras direcciones fallan con «Failed to fetch». El cuerpo solo llega con `Content-Type: application/json`, como con `express.json()`.
- **Una lección, un lado**: en los bloques 1 y 4 se edita el servidor (Red HTTP); en los 2 y 3, la página con un servidor fijo del club de lectura. El Jefe edita `server.js` del proyecto en espiral.
- **Exportador .zip propio** (STORE, sin compresión): sin dependencias nuevas; `unzip -t` lo valida. Express 5 y better-sqlite3 12 en el package.json.
- Sin cambios de forma en el estado guardado (`server.js` cabe en `files`): sin migración.
- En tests, jsdom no avisa `unhandledrejection`: `tests/helpers/web.ts` lo reenvía a la página (como el navegador) y Vitest ignora esos rechazos ya entregados.

### Fase 8
- **Rescatar en vez de descartar** (`repair.ts`): antes, un solo campo inválido borraba todo el progreso en silencio. Ahora se conserva lo sano, el original queda en `danado:<clave>` y se avisa.
- **Escribir solo si cambió**: abrir la app no reescribe nada; las otras pestañas del mismo perfil reciben un aviso (BroadcastChannel) y el progreso se **une**, nunca se pisa.
- **`transaction.commit()` explícito** en IndexedDB: sin él, recargar en los primeros 250 ms tras lograr una lección perdía esa escritura.
- **El primer perfil usa las claves de siempre** (sin prefijo): quien ya tenía progreso no migra nada. Cambiar de perfil recarga la app.
- **Explicaciones sin regalar la solución** (`explain.ts`): describen lo observado («Probé respondiendo «Ana»… Esperaba ver…»). También en el Jefe, porque es comportamiento y no una pista.
- **La posición de la respuesta en Adivina** se decide al mostrarla (mezcla estable por lección): el currículo puede seguir escribiendo la correcta primero.
- **Service worker propio** (~20 líneas, `build/pwa.ts`), sin `skipWaiting`: una versión nueva entra al cerrar todas las pestañas, para no mezclar archivos a mitad de una lección.
- **Índice del currículo generado** (`outline.json`): el mapa ya no descarga las 152 lecciones (paquete inicial 840 → ~435 kB). Un test falla si queda desactualizado.
- **Voz solo del propio equipo** (`localService`): el texto no sale del navegador; sin voz en español, el botón no aparece.
- **El diploma pide todas las lecciones base**: abrirlas o vencer al Jefe con el Modo tutor no basta.
- **Playwright con el Chrome instalado** (`channel: 'chrome'`): no descarga navegadores.
