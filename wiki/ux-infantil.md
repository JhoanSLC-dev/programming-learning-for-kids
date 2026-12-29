# Reglas de UX infantil (8–13 años)

Revisadas con niños reales tras la Fase 3. Toda pantalla nueva del alumno debe cumplirlas.

## Aspecto ("Taller Indie Jugable")
- **Color por etapa** (`STAGE_COLORS` en `themes.ts`, AA verificado en todos los temas): PSeInt violeta, HTML coral, CSS celeste, JS ámbar oscuro, Node esmeralda, SQL cian, Full-Stack frambuesa. Se aplica con la clase `stage-<theme>` en un contenedor; dentro, `bg-stage`, `text-stage`, `bg-stage-soft`, `text-stage-on`, `border-stage`.
- **Táctil**: tarjetas `rounded-2xl` con `.tc-card`; botones `rounded-xl` con `.tc-press` (borde inferior que baja 2 px al presionar; sin movimiento con movimiento reducido). `BaseButton` tiene `variant="stage"` y `size="lg"`.
- Tipografía **Nunito** (`@fontsource-variable/nunito`, con respaldo `ui-rounded`/sistema). Editor monoespaciado sin ligaduras, 16 px por defecto.
- Fondo de cuaderno: puntos tenues (`body` en `tokens.css`), nunca plano.
- Tema por defecto **claro cálido** (fondo marfil, tarjetas blancas, bordes suaves); el oscuro sigue en el botón de tema y en Ajustes. Contraste AA en todo (`tests/themes.test.ts`, incluidos los colores de rol sobre `surface` y `surface-2`).
- **Colores por rol**, no un solo acento: `action` (instrucciones y palabras clave), `variable` (cajas), `string` (texto), `number` (números), `rescue` (misiones de rescate), `danger` (errores). El editor usa los mismos colores.
- Texto base algo más grande en Misión (0.95 rem) y Editor (16 px por defecto).
- Ilustraciones geométricas simples en SVG: cabecera por bloque del mapa (`ModuleArt.vue`) y micro-esquemas en las tarjetas (`ConceptVisual.vue`). Siempre `aria-hidden`.

## Layout del taller (dos modos)
- **Escenario centrado** (Aprende primero y 1. Adivina, `PredictStage.vue`): una tarjeta `max-w-4xl` con objetivo, pestañas **Guía | Reto**, código de muestra ajustado a su contenido y opciones como **tarjetas-botón** grandes (radiogroup con flechas). Al elegir, **Comprobar y probar →** se enciende en el color de la etapa; al guardar, el taller pasa a 2 columnas y **ejecuta solo**. "Ir directo al editor" solo con la lección lograda o en Modo tutor.
- **Práctica en 2 columnas** (Pruébalo, Cámbialo, Tu turno, `WorkspaceLayout.vue`): **Lección** (~42 %, mín. 380 px; paso actual en grande, recordatorio plegable de la guía + "Ver guía completa", objetivos con barra, retos y "Siguiente lección", botón **Ampliar editor**) | **Taller** (Editor arriba ~55 %, Resultado abajo ~45 %).
- Al llegar desde Adivina: aviso amable ("¡Acertaste!" / "Pasó otra cosa, ¡y así se aprende!") y el Resultado se resalta un momento.
- **Cajas de memoria** solo si el programa usa variables (`Definir`, `<-`, `Leer`) o la ejecución creó alguna (`showsMemory`), junto a la Conversación.
- El **Resultado nunca queda fuera de la pantalla**: portátil bajo (<800 px de alto) → pestañas Código | Resultado junto a la Lección; tablet → Lección | Código y Resultado; celular → Lección | Código | Resultado. Al ejecutar se muestra solo el panel que toca, con un resumen de qué falta.
- La lógica de modo vive en `src/core/curriculum/workspace-mode.ts` (probada en `tests/workspace-mode.test.ts`).

## Celulares (360–430 px, táctil)
- **Sin scroll horizontal** en ninguna vista: lo que es ancho (tablas, código, filas de bloques, rutas del servidor, pestañas del laboratorio) se desliza **dentro de su caja** (`overflow-x-auto` + piezas `shrink-0`), nunca la página.
- **Objetivos táctiles ≥44 px**: regla global `@media (pointer: coarse)` en `tokens.css` (botones, enlaces de bloque, pestañas, radios, `select`, `summary`, campos; casillas de 20 px dentro de su etiqueta). No toca el escritorio con ratón. Excepción explícita: clase `.tc-tap-free`. Un campo dentro de una caja de alto fijo usa `pointer-coarse:h-11` en la caja.
- **Navegación principal**: en <640 px, icono con su nombre debajo (sin logo; «Ruta» lleva al mapa); 640–767 px solo iconos; ≥768 px icono + nombre.
- **Cabecera del taller**: fila 1 = volver · título · Progreso/Ajustes/tema; fila 2 = **solo el paso actual** («2. Pruébalo · de 4») + Con bloques/Teclado. Desde 768 px, los 4 pasos en una fila.
- **Código y Resultado** en pantallas bajas o angostas: se apilan con alto mínimo propio (editor ~34 rem, resultado ~32 rem, acotados por `dvh`) y la columna se desplaza; así el editor nunca queda de dos líneas. Desde 768 px de ancho y 800 px de alto vuelve el reparto 55/45.
- Controles del editor: «Reiniciar» y «Opciones» quedan solo con icono en <640 px (el nombre sigue para lectores de pantalla y en `title`).
- Bloques del modo Asistido: una sola fila deslizable en <640 px.
- Texto mínimo 12 px; modales `<dialog>` a `100% − 2rem` de ancho con desplazamiento propio.
- Comprobación: medir `scrollWidth` y controles <44 px en 360, 375 y 390 px (vistas + una lección por etapa, `fs-fetch`, `fs-salud`, `fs-jefe`).

## Pocos controles a la vista (revelación progresiva)
- Barra superior: **1. Adivina · 2. Pruébalo · 3. Cámbialo · 4. Tu turno**, con iconos de hecho / ahora / después. Nunca la palabra "PRIMM".
- Editor: visibles solo **Ejecutar, Paso a paso y Reiniciar**. Velocidad aparece junto a ellos solo en lecciones de ciclos (`skills` incluye `ciclos`). Velocidad (en el resto), tamaño de letra, nivel de ayuda y "volver al código inicial" viven en **Opciones**.
- Mientras falta la predicción, Ejecutar queda **gris y deshabilitado** y "Guardar predicción" es el botón principal.
- Todo icono sin texto lleva `title` y `aria-label`; los de la cabecera muestran además su nombre en pantallas anchas.

## Enseñar antes de evaluar
- Las tarjetas **Aprende primero** (`conceptCards`) se ven en el **escenario centrado** al entrar a una lección no lograda (y en un modal ancho con "Ver guía completa"): una idea por tarjeta, contador "1 de 4", Anterior / Siguiente / **¡Entendido, a probar!**. En orden: esquema SVG + explicación cercana, **Pieza por pieza** (fichas en el color de cada rol, como el editor y los bloques), **Ejemplo → Así se ve en pantalla** (lado a lado; apilados en pantallas chicas; sin cortar líneas), **Cuidado / Así sí** (coral y verde suaves), palabras y **Consejo**. Mientras se lee la guía, el reto queda discreto ("Tu reto después de leer:"). **Ver guía** en la Misión la reabre siempre; el **Recordatorio de la guía** muestra la forma exacta de cada orden.
- **1 concepto nuevo por lección** (5–10 min). Nunca se usa en código (starter, ejemplo o solución) algo que no enseñó una lección anterior: lo vigila `tests/concept-order.test.ts` (mapa patrón → lección que lo presenta, por etapa).
- Jerga traducida: Cadena = texto, Entero = número sin decimales, `<-` = guardar en la caja, `"nombre"` ≠ `nombre`.
- Objetivos y criterios **accionables**: qué cambiar y un ejemplo.
- Los **retos** se abren solos (y destacados) al lograr el objetivo base. Al lograrla, las **pistas desaparecen** y aparece **Siguiente lección →** (siguiente lección base) más el enlace a la práctica extra opcional.

## Laboratorio de la Etapa 1
- Cajas de memoria y Consola **a la vez** (nunca la memoria escondida en una pestaña).
- Cada variable es una caja con etiqueta, tipo en palabras simples (`texto`, `número`, `sí/no`), valor grande y un "salto" breve al crearse o cambiar (se anula con movimiento reducido).
- **Vista burbujas** (por defecto en Primeras palabras y Cajas de memoria): Escribir habla el programa (izquierda) y Leer responde el usuario (derecha); el interruptor cambia a Consola.
- **Bloques de colores** por categoría con icono: Salida verde, Variables violeta, Lectura azul, Decisiones ámbar, Repeticiones coral, Mini-máquinas y bloques web en el color de la etapa.
- Modo Asistido: los bloques con asistente piden los datos, muestran la línea armada y explican cada pieza antes de insertarla.

## Mapa y ritmo
- Ancho de escritorio (`max-w-6xl`). Arriba, **Continúa tu misión**: lección actual, progreso de la etapa, **Seguir aprendiendo** y acceso al proyecto (Mi Catálogo; deshabilitado con `title` hasta la Etapa 2).
- Etapas 1–6 en bloques temáticos (3–9 pasos) con su color, ilustración (`ModuleArt.vue`), barra propia y **camino de nodos**: lección = círculo del color de la etapa, práctica extra = estrella opcional, misión de rescate = bicho coral, Jefe = tarjeta ámbar con corona.
- Cerradas: solo candado (motivo en `title` y para lectores de pantalla); el texto "Se abre al lograr…" se ve únicamente en la primera lección cerrada de cada etapa.
- Solo está abierta la etapa en curso; las demás se pliegan a una fila con su avance («Ver lecciones»).
- **Modo tutor** (Ajustes → Para familias y docentes, tras una multiplicación para no entrar sin querer) abre todas las lecciones; dentro, **Saltar el paso «1. Adivina»** (`tutorSkipPredict`) empieza en Pruébalo. No cambia el progreso logrado.

## Bases de datos (Etapa 6)
- El laboratorio se llama **Tablas** (sin jerga): arriba, lo que devolvió cada instrucción («Línea 2: agregó 1 fila»); abajo, **Así quedaron tus tablas**, con filas **nueva** (verde), **cambió** (amarillo, dato nuevo en negrita) y **borrada** (tachada). Los valores vacíos dicen «vacío».
- En **1. Adivina** se ven los datos de la base debajo del código: sin ellos no se puede predecir.
- Cada ejecución empieza con los datos de la lección: probar un DELETE no rompe nada.
- Los errores de SQLite pasan por el Traductor con la palabra que confundió a la base y su línea («No existe la columna «gato»: si es un texto, va entre comillas simples»).

## Full-Stack (Etapa 7)
- Lecciones de página: el laboratorio suma **Red** (lo que tu página pidió y lo que respondió el servidor) y **Base de datos** (con filas nueva / cambió / borrada y «Volver a los datos iniciales»).
- Reiniciar el servidor lo dice claro: «la memoria empezó de cero, pero la base de datos guardó todo».
- Los errores de `fetch` también pasan por el Traductor (dirección que no es tu servidor, cuerpo leído dos veces, `.json()` de algo que no es JSON).
- **Mi progreso** tiene «Descargar mi proyecto (.zip)» con un README en español para abrirlo en casa con ayuda de una persona adulta; sin proyecto elegido, el botón está desactivado y explica cuándo llega.

## Acompañar sin castigar (Fase 8)
- **Tuerca** (`RobotTuerca.vue`): saluda, celebra y piensa contigo en la Lupa. Es decorativo; lo que importa siempre va en texto.
- **Qué falta** va debajo de cada objetivo ya pedido: qué se probó, qué se esperaba y qué apareció. Al editar desaparece.
- Tras dos revisiones sin errores y sin avances llega sola la primera pista (nunca en el Jefe).
- **Calentamiento**: 3 preguntas de lecciones logradas. Olvidar no quita nada, solo la acerca. Sin estrellas ni rachas.
- **Mis creaciones** (`/libre`): sin objetivos. Cada lenguaje se abre al llegar a su etapa y los bloques son los de lecciones logradas.
- **Escuchar**: lee la guía, el objetivo y los errores con la voz del equipo.
- **Informe para personas adultas** (`/adultos`): habla de esfuerzo («dónde insistió más»), nunca de notas.
