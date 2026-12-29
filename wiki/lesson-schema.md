# Esquema de lección (cómo añadir contenido)

Las lecciones viven en `src/data/stages/stage-N-*.ts` y se validan con `LessonSchema` / `StagesSchema` (`src/core/curriculum/schema.ts`). `npm test` falla si algo no cumple.

## Campos
| Campo | Qué es |
|---|---|
| `id` | minúsculas y guiones, único en todo el currículo |
| `kind` | `concept` (requiere `primm`), `practice`, `debug` = misión de rescate (código saboteado en el starter), `extra` = práctica opcional (no bloquea ni cuenta para el dominio; nunca la primera), `boss` (sin `hints` ni `primm`, siempre la última) |
| `skills` | ids de `stage.skills`; alimentan el mapa de dominio |
| `engine` | motor que ejecuta: `pseint`, `web` (va junto con `web`), `http` (va junto con `http`) o `sql` (va junto con `sql`) |
| `goal` | objetivo base, ≤220 caracteres (10–15 min de trabajo) |
| `scaffolding` | `default` + `starters` por nivel (`completar` con huecos `___`, `modificar`, `construir`) |
| `primm` | `predict` (pregunta, 2–4 opciones, `answerId`, explicación), `investigate` (prompt + `focusLines`), `modify`/`make` (prompt + `criteriaIds` del objetivo base) |
| `criteria` | checklist del objetivo base; cada criterio = lista de `checks` que deben pasar todos |
| `challenges` | 0–2 retos opcionales con sus propios criterios y `stars` |
| `hints` | pistas de la misión, se revelan de una en una |
| `errorRules` | sobrescriben reglas del catálogo global por `code` |
| `snippets` | bloques del Modo Asistido (insertan código real) |
| `rewardStars` | estrellas al lograr el objetivo base (una vez) |
| `robot` | opcional: tablero `{cols, rows, start{x,y,dir}, goal, walls}`; habilita Avanzar/GirarDerecha/GirarIzquierda y la pestaña Escenario |
| `bridge` | opcional: muestra la pestaña Puente a JS |
| `conceptCards` | No se escriben en la lección: viven en `src/data/stages/cards/stage-N.ts` (`CARDS_N[lessonId]`) y la etapa las une al construirse. Ver **Tarjetas "Aprende primero"** abajo. `visual` = micro-esquema de `ConceptVisual.vue` (consola, mensaje, renglones, marco, caja, flecha, comillas, pregunta, operaciones, camino, logica, bucle, contador, robot, receta, maquina, lupa, trofeo, etiqueta, arbol, formulario, pincel, capas, fila, pantallas, lista, ficha, clic, servidor, semaforo). |
| `finale` | opcional: `'otro-navegador'` = pantalla puente al lograr la lección (Jefe de la Etapa 4) |
| `web` | solo con `engine: 'web'`: `{file: 'html'\|'css'\|'js', html?, css?, js?, project?, boxSelector?, storage?, scenarios?}`. `file` = qué se edita; `html`/`css`/`js` = archivo acompañante fijo (una lección de CSS o JS necesita `html` o `project`). `storage` = localStorage con el que arranca la lección y **cada** revisión. `scenarios[{id, steps}]` = persona simulada: `{do:'click', selector}`, `{do:'type', selector, text}`, `{do:'reload'}` (conserva el localStorage); solo se juegan los que usan los criterios. `project: true` edita el archivo del proyecto en espiral: lleva **un solo** nivel de andamiaje, cuyo código solo siembra el archivo si está vacío (marcadores `{{nombre}}`, `{{item}}`, `{{items}}`, `{{ejemplo1..3}}`). `boxSelector` = regla que abre primero el Laboratorio de Caja. `server {code, db?}` (solo con `file: 'js'`, Etapa 7) = servidor fijo con el que habla `fetch` |
| `sql` | solo con `engine: 'sql'` (Etapa 6): `{setup}` = CREATE TABLE + INSERT con los datos con que arranca **cada** ejecución (puede ser vacío, como en el Jefe). Los datos se eligen sin empates (edades y cantidades distintas) para que `sameAs` no apruebe una consulta equivocada por casualidad |
| `http` | solo con `engine: 'http'` (Etapa 5, se edita server.js): `{demo, cases, db?, project?}`. `db` = setup SQL de la base de better-sqlite3 (Etapa 7; cada caso empieza con ella). `project: true` = edita `server.js` del proyecto en espiral (un solo nivel de andamiaje). `demo` = petición `{method: GET\|POST\|PUT\|DELETE, path, body?}` que se envía al encender el servidor con Ejecutar (es la que muestra el resultado de Adivina). `cases[{id, requests}]` (máx. 12, hasta 8 peticiones cada uno) = peticiones de revisión en orden, **cada caso en un servidor recién encendido**; solo se juegan los que usan los criterios |

## Tipos de `checks`
`runs-clean` · `output-equals {lines}` · `output-not-equals {lines}` · `output-includes {text}` · `output-min-lines {count}` · `code-matches {pattern, min?}` · `code-not-matches {pattern}` · `io-case {inputs, includes?, excludes?, lines?}` (vuelve a ejecutar sin interfaz con esas respuestas a `Leer`) · `stage-goal` (el robot llegó a la meta)
Web: `dom-count {selector, min?, max?}` · `dom-text {selector, includes?, minLength?}` (algún elemento) · `dom-attr {selector, attr, pattern?}` (todos, al menos uno) · `style {selector, prop, equals?, notEquals?, minPx?}` (estilo computado en todos, al menos uno) · `css-rule {prop, value?, selector?, inMedia?}` (declaración en el CSS escrito). Los checks de DOM fallan si el archivo tiene errores. En `style` usa solo propiedades que el alumno escribe y valores computados (`rgb(…)`, `700`/`bold`): los valores por defecto cambian entre navegadores.
JavaScript: `console-includes {text}` · `js-var {name, type?, minLength?, min?, includes?}` (variable de primer nivel de app.js; `type` = array/object/string/number/boolean; `includes` busca en su JSON) · `storage-key {key, minLength?, includes?, excludes?}` (`minLength` = su JSON es un arreglo con ≥ N). `dom-count`, `dom-text`, `console-includes`, `js-var` y `storage-key` aceptan `scenario`: se evalúan después de jugar ese escenario. `runs-clean` falla si el JS lanzó un error al cargar o al usar la página (un elemento que falta no cuenta como error).
Servidor: `http-listening` (llamó a `app.listen`) · `http-route {method, path}` (ruta registrada, texto exacto como `/tareas/:id`) · `http-response {case, status?, includes?, excludes?, minItems?, maxItems?}` (última respuesta del caso; `includes` busca en el texto o en el JSON del cuerpo, p. ej. `'"hecha":true'`; `minItems`/`maxItems` si el cuerpo es un arreglo). `runs-clean` falla si el servidor no arranca o si una petición de los casos lanzó un error.
SQL: `sql-result {columns?, minRows?, maxRows?, includes?, excludes?, sameAs?, ordered?}` (pasa si **algún** SELECT del código cumple todo; `sameAs` = mismas filas que esa consulta sobre los datos iniciales, sin importar el orden salvo `ordered`) · `sql-state {query, equals?, minRows?, maxRows?}` (consulta sobre la base que dejó el código: para INSERT/UPDATE/DELETE/CREATE). Ambos fallan si el código tiene un error. Con COUNT, acompaña `sameAs` con `code-matches` (dos filtros distintos pueden contar lo mismo).
Full-Stack: `db-state {query, case? | scenario?, equals?, minRows?, maxRows?}` = consulta sobre la base del servidor al terminar ese caso (`http.db`) o esa carga/escenario de la página (`web.server.db`); falla si hubo un error. `dom-attr` también acepta `scenario`.
Los `pattern` son regex (flags `gim`); se validan al cargar. `includes`/`excludes` ignoran mayúsculas y espacios repetidos; los ecos de lo que escribió el alumno no cuentan.

## Tarjetas "Aprende primero"
Una idea por tarjeta, nunca un muro de texto. Campos (atajos `part`, `ex`, `out`, `render`, `cmp`, `term`, `code` en `cards/helpers.ts`):
- `title`, `visual`, `analogy` (2–4 líneas en lenguaje cercano, sin definiciones de diccionario).
- `syntaxParts[{token, role, explanation, colorRole}]` = anatomía de la orden; `colorRole`: `action` (órdenes), `string`, `number`, `var`, `operator`, `structure` (cierres, métodos), `punctuation`.
- `example{code, notes}` + `exampleOutput` = **Ejemplo → Así se ve en pantalla**. Modos: `console` (por defecto), `bubbles`, `boxes` (`"nombre = valor"`, como la pestaña Memoria), `text` y `html` (la página real en un iframe sin scripts; con `page`, el ejemplo es CSS aplicado a ese HTML). `inputs` = lo que se escribe en cada Leer. En la Etapa 5, cada línea es `MÉTODO /ruta {cuerpo}? → código cuerpo`. En la Etapa 6, modo `table`: la primera línea son los títulos y cada columna se separa con ` | ` (es el último SELECT del ejemplo sobre los datos de la lección).
- `comparison{wrongCode, wrongReason, rightCode, rightReason}` = **Cuidado / Así sí** con un error real de niños.
- `more: true` = tarjeta de ampliación: queda tras «Saber más» (siempre al final, con al menos dos principales antes).
- `terms` = solo palabras de **esta** lección; `tip` = consejo breve al pie.

Reglas (las vigila `tests/concept-cards.test.ts`):
- Concepto: 3–4 tarjetas, con al menos una `syntaxParts`, una `exampleOutput` y una `comparison`. Práctica, rescate y extra: 2–3. Jefe: 1 tarjeta de resumen, sin ejemplo ni comparación. `Tu primer mensaje` = 4 tarjetas (Escribir, comillas, una orden por línea, el marco).
- `exampleOutput` es la salida **real**: el test ejecuta los ejemplos de PSeInt (salida o Memoria), de JS sin página (Consola y Memoria) y del servidor (cada petición); los de HTML/CSS pasan la Lupa sin errores, igual que el "Así sí".
- En PSeInt, "Cuidado" y "Así sí" dan resultados distintos (los fragmentos sueltos se muestran sin ejecutar).
- Cero adelantos: los códigos de las tarjetas entran en `tests/concept-order.test.ts`, y en la Etapa 1 ningún texto nombra algo de un bloque futuro (cajas, Cadena, Entero, Leer, MOD, Logico, SiNo, Mientras, SubProceso).
- Rescates: enseñan a leer la pista y a comparar, con otro ejemplo; ninguna línea corregida de la solución aparece en sus tarjetas.
- El "Recordatorio de la guía" del modo práctica muestra `syntaxParts` (compactas) y `tip` de cada tarjeta.

## Bloques y soluciones
- Bloques PSeInt compartidos: `src/data/stages/pseint-snippets.ts` (`select` = texto que queda seleccionado al insertar). El autocompletado del modo Libre ofrece solo las palabras que aparecen en los bloques de la lección.
- Asistente guiado: un bloque con `guide {template, fields[{key, label, default, options?}], parts[{code, meaning}]}` abre un mini formulario que arma la línea en vivo (`fillSnippet`) y explica cada pieza antes de insertarla. Cada `{clave}` del template debe tener campo.
- Bloques del mapa: `stage.modules[{id, title, blurb, art, lessonIds}]` (3–9 lecciones) agrupa lecciones contiguas; obligatorio en toda etapa con lecciones, deben cubrir todas en orden (lo valida el esquema). `art` = cabecera de `ModuleArt.vue`. Cada bloque lleva al menos una práctica `extra` y cada lección 1–3 `conceptCards` (lo vigila `tests/concept-order.test.ts`). `stage.theme` = color de la etapa (`pseint`, `html`, `css`, `js`, `node`, `db`, `fullstack`).
- El orden de `stage.lessons` sale de los bloques (`modules.flatMap(...)`). Al reordenar, revisa el mapa de conceptos de `tests/concept-order.test.ts`: una lección nueva que presenta un concepto se añade ahí. Renombrar un id exige entrada en `LESSON_RENAMES` (`src/core/curriculum/lesson-ids.ts`).
- Objetivos y criterios concretos: di qué cambiar y da un ejemplo ("Crea una tercera caja, como color <- \"azul\", y muéstrala"), no "Hay tres cajas".
- Bloques JS: `src/data/stages/js-snippets.ts` (`J`). Las lecciones del proyecto de la Etapa 4 usan `#form-item`, `#campo-nombre` y `#lista-items` (`CATALOG_ZONE` en `src/data/projects.ts`; el botón "Agregarla a mi index.html" la inserta).
- Bloques del servidor: `src/data/stages/server-snippets.ts` (`S`).
- Bloques HTML/CSS: `src/data/stages/web-snippets.ts` (`H` y `C`, incluidos presets de Flexbox). Imágenes de muestra en `public/img/` (`img/estrella.svg`…).
- Cada lección necesita su solución en `tests/fixtures/` (`stage-1-solutions.ts`, `stage-2-3-solutions.ts` con `PROJECT_HTML` para las lecciones de CSS del proyecto). `stage-4-solutions.ts` con `PROJECT_JS_HTML` e incluye los retos; `stage-5-solutions.ts` para el servidor). `tests/stage-1-content.test.ts`, `tests/stage-2-3-content.test.ts` y `tests/stage-4-content.test.ts` comprueban que la solución cumple **todos** los criterios base a la vez, que el starter de una misión `debug` falla al menos uno y que `completar` tiene `___`.

## Mensajes de error
Cada `EngineError.code` debe tener regla en `src/core/errors/catalog.ts` con `title`, `explanation` (Capa 1), `expected`, `hint` (Capa 2). Marcadores: `{line}`, `{word}`, `{suggestion}`, `{tag}`, `{prop}`… Las reglas de HTML/CSS/JS están en `catalog-web.ts` y las del servidor en `catalog-http.ts`. Un código sin regla cae en un mensaje genérico llano: nunca se muestra el error crudo.

## Al cambiar lecciones
- `npm test -- -u` regenera `src/data/stages/outline.json` (títulos, orden, tipos y habilidades que usan el mapa y el progreso).
- Un tipo de check nuevo necesita su explicación en `explainCheck` (`src/core/curriculum/explain.ts`); `tests/explain.test.ts` revisa que cada objetivo sin lograr de cada lección tenga la suya, sin restos técnicos.
- Adivina mezcla las opciones: ninguna debe depender de su posición («la anterior»). Las que resumen («Las dos cosas») quedan al final solas.
