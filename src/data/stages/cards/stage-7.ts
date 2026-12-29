import { cmp, code, ex, out, part, term, type Cards } from './helpers'

/**
 * Etapa 7 · Full-Stack: tarjetas "Aprende primero".
 * Servidor: cada línea de `exampleOutput` es una petición y su respuesta real («MÉTODO /ruta {cuerpo}? → código cuerpo»),
 * con la base del club de lectura. Página: la Consola real del ejemplo hablando con el servidor del club.
 * tests/concept-cards.test.ts lo comprueba todo.
 */
const RESP = 'Así responde el servidor'
const CONSOLA = 'Así se ve en la Consola'

export const CARDS_7: Cards = {
  // ── Tu API con base de datos ───────────────────────────────────
  'fs-conectar': [
    {
      title: 'Página, servidor y base',
      visual: 'servidor',
      analogy: 'Una app completa tiene tres partes, como un restaurante: la página es el salón donde pides, el servidor es la cocina y la base de datos es la despensa donde todo se guarda.',
      terms: [term('base de datos', 'donde el servidor guarda los datos en tablas'), term('API', 'las rutas del servidor que dan o reciben datos')],
      tip: 'La página nunca abre la despensa: siempre le pide las cosas a la cocina.',
    },
    {
      title: 'Conectar la base',
      visual: 'tabla',
      analogy: 'better-sqlite3 deja que tu servidor hable SQL con la base. Preparas la consulta y .all() te trae todas sus filas.',
      syntaxParts: [
        part('require("better-sqlite3")', 'traer SQLite', 'El paquete que conecta Node con la base.', 'action'),
        part('new Database("club.db")', 'abrir la base', 'El archivo donde viven las tablas.', 'var'),
        part('db.prepare("…")', 'preparar', 'La consulta SQL que quieres hacer.', 'string'),
        part('.all()', 'traer todo', 'Todas las filas, como una lista.', 'structure'),
      ],
      example: ex(code('app.get("/api/cinco", function (req, res) {', '  const libros = db.prepare("SELECT titulo FROM libros WHERE estrellas = 5").all()', '  res.json(libros)', '})'), [2, 'La consulta corre en la base de verdad']),
      exampleOutput: out(['GET /api/cinco → 200 [{"titulo":"Viaje a la Luna"}]'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Cada fila, un objeto',
      visual: 'ficha',
      analogy: 'Cada fila de la tabla llega como un objeto: sus columnas son sus propiedades. Por eso res.json puede enviarlas tal cual.',
      terms: [term('.all()', 'ejecuta la consulta y da una lista de filas')],
      comparison: cmp('res.json(db.prepare("SELECT * FROM libros"))', 'Sin .all() mandas la consulta preparada, no sus filas.', 'res.json(db.prepare("SELECT * FROM libros").all())', '.all() ejecuta la consulta y trae las filas.'),
    },
    {
      title: '¿Y en tu compu?',
      visual: 'caja',
      analogy: 'En el taller la base ya está lista. En tu compu, después de instalar Node, escribes npm install express better-sqlite3 y el mismo código funciona igual.',
      tip: 'better-sqlite3 es un paquete real que usan muchas apps. Lo que aprendes aquí sirve fuera del taller.',
    },
  ],
  'fs-una-fila': [
    {
      title: 'El hueco ?',
      visual: 'pregunta',
      analogy: 'El ? es un hueco en la consulta. .get(dato) lo rellena con lo que llegó en la ruta y trae una sola fila, o nada si no existe.',
      syntaxParts: [
        part('WHERE id = ?', 'el hueco', 'Aquí irá el dato.', 'string'),
        part('.get(req.params.id)', 'rellenar y traer', 'Una fila (o nada).', 'structure'),
        part('if (!libro)', '¿no llegó?', 'Verdadero si no encontró la fila.', 'action'),
        part('res.status(404)', 'no encontrado', 'El código para «no existe».', 'number'),
      ],
      example: ex(
        code(
          'app.get("/api/libros/:id", function (req, res) {',
          '  const libro = db.prepare("SELECT titulo FROM libros WHERE id = ?").get(req.params.id)',
          '  if (!libro) {',
          '    return res.status(404).json({ error: "No existe" })',
          '  }',
          '  res.json(libro)',
          '})',
        ),
        [2, 'El ? se rellena con el :id de la ruta'],
      ),
      exampleOutput: out(['GET /api/libros/3 → 200 {"titulo":"El misterio del faro"}', 'GET /api/libros/7 → 404 {"error":"No existe"}'], { mode: 'text', caption: RESP }),
    },
    {
      title: '.get o .all',
      visual: 'lista',
      analogy: '.get trae una fila o nada. .all siempre trae una lista, aunque esté vacía: una lista vacía no es «nada», así que if (!lista) nunca avisa.',
      comparison: cmp('const libros = db.prepare("SELECT * FROM libros WHERE id = ?").all(req.params.id)\nif (!libros) {', 'Una lista vacía [] no es «nada»: el if nunca se cumple.', 'const libro = db.prepare("SELECT * FROM libros WHERE id = ?").get(req.params.id)\nif (!libro) {', '.get da nada si no existe: el if sí avisa.'),
    },
    {
      title: 'Nunca pegues datos al SQL',
      visual: 'lupa',
      analogy: 'Si pegas lo que llega a la consulta, alguien puede escribir SQL en la ruta y meterse con tu base. El ? lo rellena la base de forma segura.',
      terms: [term('inyección SQL', 'colar órdenes de SQL dentro de un dato')],
      comparison: cmp('db.prepare("SELECT * FROM libros WHERE id = " + req.params.id)', 'Pegar el dato deja la puerta abierta a la inyección SQL.', 'db.prepare("SELECT * FROM libros WHERE id = ?").get(req.params.id)', 'El ? es seguro: el dato nunca se vuelve SQL.'),
    },
  ],
  'fs-guardar': [
    {
      title: '.run guarda',
      visual: 'caja',
      analogy: 'Las consultas que cambian la base (INSERT, UPDATE, DELETE) se ejecutan con .run. Te devuelve un recibo: cuántas filas cambió y el id de la fila nueva.',
      syntaxParts: [
        part('VALUES (?)', 'los huecos', 'Uno por cada dato.', 'string'),
        part('.run(req.body.titulo)', 'guardar', 'Un dato por cada ?, en orden.', 'structure'),
        part('info.lastInsertRowid', 'el id nuevo', 'El que le dio la base.', 'var'),
        part('res.status(201)', 'creado', 'El código para «guardé algo nuevo».', 'number'),
      ],
      example: ex(code('app.post("/api/libros", function (req, res) {', '  const info = db.prepare("INSERT INTO libros (titulo) VALUES (?)").run(req.body.titulo)', '  res.status(201).json({ id: info.lastInsertRowid })', '})')),
      exampleOutput: out(['POST /api/libros {"titulo":"Cuentos"} → 201 {"id":5}', 'POST /api/libros {"titulo":"Poemas"} → 201 {"id":6}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'La base no olvida',
      visual: 'tabla',
      analogy: 'En la Etapa 5, reiniciar el servidor borraba tu arreglo. La base guarda en un archivo: reinicia el servidor y lo guardado sigue ahí.',
      comparison: cmp('const libros = []\nlibros.push(req.body)', 'En un arreglo: al reiniciar el servidor, se borra.', 'db.prepare("INSERT INTO libros (titulo) VALUES (?)").run(req.body.titulo)', 'En la base: sobrevive a los reinicios.'),
    },
    {
      title: '201: creado',
      visual: 'semaforo',
      analogy: '200 dice «todo bien». 201 dice algo más preciso: «guardé algo nuevo». Las apps lo usan para saber que el dato quedó guardado.',
      terms: [term('201', 'creado: se guardó algo nuevo')],
      tip: 'Después de un POST, pide GET /api/libros en la Red y mira la pestaña Base de datos: la fila nueva sale en verde.',
    },
  ],
  'fs-rescate-api': [
    {
      title: 'Un 500 te está hablando',
      visual: 'lupa',
      analogy: '500 quiere decir que algo se rompió dentro del servidor. El Traductor te dice en qué línea y qué no entendió la base.',
      tip: 'Arregla un error a la vez: pulsa Ejecutar y lee el siguiente.',
    },
    {
      title: 'Compara con la base',
      visual: 'tabla',
      analogy: 'La consulta y la base deben coincidir: el nombre de cada tabla y columna, y un dato por cada ?. La pestaña Base de datos muestra los nombres reales.',
      tip: 'Cuenta con el dedo: ¿cuántos ? tiene la consulta y cuántos datos le das?',
    },
  ],
  'fs-extra-borrar': [
    {
      title: 'Borrar con ?',
      visual: 'caja',
      analogy: 'DELETE también se ejecuta con .run. Su recibo trae info.changes: cuántas filas borró. Si es 0, ese libro no existía.',
      terms: [term('info.changes', 'cuántas filas cambió o borró la consulta')],
    },
    {
      title: '204: listo',
      visual: 'semaforo',
      analogy: '204 quiere decir «hecho, y no tengo nada que mostrarte». Es lo que responde un borrado que salió bien.',
      tip: 'res.status(204).end() responde sin cuerpo.',
    },
  ],

  // ── Tu página pide datos ───────────────────────────────────────
  'fs-fetch': [
    {
      title: 'La página pide, el servidor responde',
      visual: 'servidor',
      analogy: 'La página no puede abrir la base. Con fetch le hace una petición al servidor, como tú en la Red HTTP, y recibe los datos en JSON.',
      terms: [term('fetch', 'hacer una petición desde la página'), term('await', 'esperar a que llegue la respuesta')],
    },
    {
      title: 'fetch y await',
      visual: 'mensaje',
      analogy: 'Pedir algo por la red tarda. await espera la respuesta sin congelar la página; solo se puede usar dentro de una async function.',
      syntaxParts: [
        part('async function', 'función que espera', 'Permite usar await adentro.', 'structure'),
        part('await fetch("/api/libros")', 'pedir y esperar', 'GET a tu servidor.', 'action'),
        part('await respuesta.json()', 'leer los datos', 'Convierte el JSON en una lista.', 'action'),
      ],
      example: ex(
        code('async function contar() {', '  const respuesta = await fetch("/api/libros")', '  const libros = await respuesta.json()', '  console.log(libros.length + " libros")', '  console.log("El primero: " + libros[0].titulo)', '}', '', 'contar()'),
        [2, 'La página le pide los libros al servidor'],
      ),
      exampleOutput: out(['4 libros', 'El primero: El dragón dormilón'], { mode: 'console', caption: CONSOLA }),
    },
    {
      title: 'Sin await, no hay respuesta',
      visual: 'pregunta',
      analogy: 'fetch no da la respuesta al instante: da una promesa, un «ya te la doy». Sin await, guardas la promesa en vez de la respuesta.',
      terms: [term('promesa', 'un valor que todavía no llega')],
      comparison: cmp('const respuesta = fetch("/api/libros")', 'Sin await, respuesta es una promesa: no tiene .json().', 'const respuesta = await fetch("/api/libros")', 'Con await, esperas la respuesta de verdad.'),
    },
    {
      title: 'Mira la pestaña Red',
      visual: 'lupa',
      analogy: 'Cada fetch de tu página aparece en la pestaña Red: qué pidió, qué código volvió y qué datos trajo. Es tu ventana al viaje página → servidor → base.',
      tip: 'Si la página no muestra nada, mira primero la Red: ¿llegó la petición? ¿volvió 200?',
    },
  ],
  'fs-cargando': [
    {
      title: 'Tres momentos de una página',
      visual: 'semaforo',
      analogy: 'Mientras espera, la página avisa «Cargando…». Cuando llegan los datos, los muestra. Y si llega una lista vacía, lo dice: nunca una pantalla en blanco sin explicación.',
      syntaxParts: [
        part('"Cargando…"', 'antes', 'Aviso mientras se espera.', 'string'),
        part('await fetch(…)', 'mientras', 'La petición viaja.', 'action'),
        part('length === 0', '¿vacía?', 'Llegó una lista sin nada.', 'operator'),
      ],
      example: ex(
        code('async function buscar() {', '  console.log("Cargando…")', '  const respuesta = await fetch("/api/libros?buscar=zzz")', '  const libros = await respuesta.json()', '  if (libros.length === 0) {', '    console.log("Ningún libro con zzz")', '  }', '}', '', 'buscar()'),
        [5, 'La lista llegó, pero vacía'],
      ),
      exampleOutput: out(['Cargando…', 'Ningún libro con zzz'], { mode: 'console', caption: CONSOLA }),
    },
    {
      title: 'Una lista vacía también es respuesta',
      visual: 'lista',
      analogy: 'Si el servidor responde [], forEach no dibuja nada y la página queda en blanco. Un aviso explica que no es un error: simplemente no hay datos.',
      comparison: cmp('libros.forEach(function (libro) {\n  …\n})', 'Con [] no se dibuja nada y nadie sabe por qué.', 'if (libros.length === 0) {\n  estado.textContent = "Todavía no hay libros"\n}', 'Con [] la página lo dice.'),
    },
    {
      title: 'En internet todo tarda',
      visual: 'contador',
      analogy: 'El servidor del taller responde en un instante. En internet una respuesta puede tardar segundos: ahí el «Cargando…» evita que alguien piense que la página se rompió.',
      tip: 'textContent reemplaza el texto: el aviso de carga desaparece solo cuando escribes el siguiente.',
    },
  ],
  'fs-rescate-fetch': [
    {
      title: 'Todo lo que viaja, se espera',
      visual: 'pregunta',
      analogy: 'Pedir por la red y leer lo que llegó son dos esperas distintas. Si una no espera, la página intenta usar algo que todavía no llega.',
      tip: 'Busca en la Consola qué no es una función y mira de dónde salió esa caja.',
    },
    {
      title: '«Cargando…» para siempre',
      visual: 'lupa',
      analogy: 'Si la página se queda en «Cargando…», el código se detuvo antes de llegar a la línea que cambia el aviso. El Traductor te dice en qué línea fue.',
    },
  ],
  'fs-extra-buscar': [
    {
      title: 'Preguntas en la ruta',
      visual: 'lupa',
      analogy: 'Lo que va después del ? en una dirección es una pregunta para el servidor: /api/libros?buscar=luna pide solo los libros con «luna».',
      terms: [term('?buscar=', 'dato extra que viaja en la dirección')],
    },
    {
      title: 'Cada clic, otra petición',
      visual: 'clic',
      analogy: 'Al buscar, la página vuelve a pedir datos y redibuja la lista desde cero. Por eso cargar empieza vaciándola.',
      tip: 'Prueba con «el»: ¿cuántos libros tienen «el» en el título?',
    },
  ],

  // ── Tu página guarda datos ─────────────────────────────────────
  'fs-enviar': [
    {
      title: 'fetch también envía',
      visual: 'servidor',
      analogy: 'Para guardar, fetch lleva un segundo dato: cómo enviar. El método POST, un encabezado que avisa «van datos JSON» y el cuerpo con los datos.',
      syntaxParts: [
        part('method: "POST"', 'qué hacer', 'Guardar algo nuevo.', 'action'),
        part('headers: { … }', 'el aviso', '«Te mando JSON».', 'structure'),
        part('body: JSON.stringify(…)', 'los datos', 'El objeto convertido en texto JSON.', 'string'),
      ],
      example: ex(
        code(
          'async function enviar() {',
          '  const respuesta = await fetch("/api/libros", {',
          '    method: "POST",',
          '    headers: { "Content-Type": "application/json" },',
          '    body: JSON.stringify({ titulo: "Cuentos" }),',
          '  })',
          '  console.log(respuesta.status)',
          '  const datos = await respuesta.json()',
          '  console.log("id " + datos.id)',
          '}',
          '',
          'enviar()',
        ),
        [5, 'El cuerpo viaja como texto JSON'],
      ),
      exampleOutput: out(['201', 'id 5'], { mode: 'console', caption: CONSOLA }),
    },
    {
      title: 'Sin el aviso, no llega',
      visual: 'mensaje',
      analogy: 'express.json() solo lee el cuerpo si el encabezado dice que es JSON. Sin Content-Type, el servidor recibe un cuerpo vacío.',
      comparison: cmp('fetch("/api/libros", {\n  method: "POST",\n  body: JSON.stringify({ titulo: "Cuentos" }),\n})', 'Sin Content-Type, el servidor no ve el título.', 'fetch("/api/libros", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({ titulo: "Cuentos" }),\n})', 'Con el aviso, express.json() lee el cuerpo.'),
    },
    {
      title: 'Guardar y volver a pedir',
      visual: 'bucle',
      analogy: 'Después del POST, la página vuelve a pedir la lista. Así muestra lo que de verdad quedó en la base, no lo que cree que guardó.',
      tip: 'Recarga la vista previa: la página empieza de cero, pero la base del servidor recuerda todo.',
    },
  ],
  'fs-validar': [
    {
      title: 'Nunca confíes en lo que llega',
      visual: 'lupa',
      analogy: 'A tu servidor puede llegarle cualquier cosa: desde tu página, desde la Red o desde otro programa. Por eso revisa los datos antes de guardar, aunque la página también los revise.',
      terms: [term('validar', 'revisar que los datos estén bien antes de usarlos')],
    },
    {
      title: '400 y return',
      visual: 'semaforo',
      analogy: 'Si algo falta, el servidor responde 400 con un { error } que explica qué pasó. return termina la función ahí: nada se guarda.',
      syntaxParts: [
        part('if (!req.body.titulo)', '¿falta?', 'Verdadero si no llegó.', 'action'),
        part('return', 'detenerse', 'No sigue hasta el INSERT.', 'structure'),
        part('res.status(400)', 'petición incorrecta', 'Los datos están mal.', 'number'),
        part('{ error: "…" }', 'por qué', 'Un mensaje que ayuda.', 'string'),
      ],
      example: ex(code('app.post("/api/libros", function (req, res) {', '  if (!req.body.titulo) {', '    return res.status(400).json({ error: "Escribe un título" })', '  }', '  res.status(201).json({ ok: true })', '})')),
      exampleOutput: out(['POST /api/libros {} → 400 {"error":"Escribe un título"}', 'POST /api/libros {"titulo":"Hola"} → 201 {"ok":true}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Sin return, responde dos veces',
      visual: 'pregunta',
      analogy: 'Sin return, la función sigue después del error y vuelve a responder. Cada petición recibe una sola respuesta.',
      comparison: cmp('if (!req.body.titulo) {\n  res.status(400).json({ error: "Falta" })\n}\nres.status(201).json({ ok: true })', 'Responde 400 y luego intenta responder 201.', 'if (!req.body.titulo) {\n  return res.status(400).json({ error: "Falta" })\n}\nres.status(201).json({ ok: true })', 'return corta la función tras el error.'),
    },
    {
      title: 'Prueba con datos raros',
      visual: 'trofeo',
      analogy: 'Los buenos programadores intentan romper su propio servidor: cuerpos vacíos, números enormes, textos larguísimos. Cada uno debería recibir un 400 claro.',
      tip: 'En la Red HTTP envía {} y { "titulo": "Hola", "estrellas": 99 }. Mira la Base de datos: nada raro debería entrar.',
    },
  ],
  'fs-mostrar-error': [
    {
      title: '¿Salió bien?',
      visual: 'semaforo',
      analogy: 'respuesta.ok es true si el código está entre 200 y 299. Si es false, el servidor rechazó la petición y su { error } explica por qué.',
      syntaxParts: [
        part('respuesta.ok', '¿todo bien?', 'true con 200–299.', 'var'),
        part('respuesta.status', 'el código', 'El número: 201, 400, 404…', 'number'),
        part('datos.error', 'el porqué', 'El mensaje del servidor.', 'string'),
      ],
      example: ex(
        code(
          'async function probar() {',
          '  const respuesta = await fetch("/api/libros", {',
          '    method: "POST",',
          '    headers: { "Content-Type": "application/json" },',
          '    body: JSON.stringify({}),',
          '  })',
          '  console.log(respuesta.ok)',
          '  console.log(respuesta.status)',
          '  const datos = await respuesta.json()',
          '  console.log(datos.error)',
          '}',
          '',
          'probar()',
        ),
        [5, 'Un libro sin título'],
      ),
      exampleOutput: out(['false', '400', 'Falta el título'], { mode: 'console', caption: CONSOLA }),
    },
    {
      title: 'No celebres antes de tiempo',
      visual: 'pregunta',
      analogy: 'fetch no falla porque el servidor diga 400: la respuesta llega igual. Si no miras respuesta.ok, la página dice «¡Guardado!» aunque no se guardó nada.',
      comparison: cmp('await fetch("/api/libros", opciones)\nmensaje.textContent = "¡Guardado!"', 'Dice «¡Guardado!» incluso con un 400.', 'const respuesta = await fetch("/api/libros", opciones)\nif (!respuesta.ok) {\n  mensaje.textContent = "No se guardó"\n  return\n}', 'Primero revisa si salió bien.'),
    },
    {
      title: 'Mensajes que ayudan',
      visual: 'mensaje',
      analogy: 'Un buen error dice qué pasó y qué hacer: «Falta el título» es mejor que «Error». Mostrarlo de otro color ayuda a verlo a la primera.',
      tip: 'Prueba los dos caminos en la vista previa: con el título vacío y con un título.',
    },
  ],
  'fs-extra-tablero': [
    {
      title: 'Un botón por libro',
      visual: 'clic',
      analogy: 'Dentro del forEach, cada libro recibe su propio botón. Como se crea junto al libro, su clic ya sabe cuál libro quitar.',
    },
    {
      title: 'DELETE desde la página',
      visual: 'caja',
      analogy: 'Para borrar, fetch solo necesita la ruta con el id y method: "DELETE". No lleva cuerpo. Después, vuelve a cargar la lista.',
      tip: 'Mira la Base de datos después de quitar uno. Puedes volver a los datos iniciales con su botón.',
    },
  ],

  // ── Llévatelo ──────────────────────────────────────────────────
  'fs-salud': [
    {
      title: 'Una ruta de salud',
      visual: 'servidor',
      analogy: 'La ruta de salud responde «estoy bien» y lo básico de tus datos. Muchas apps reales tienen una para revisar que todo funciona.',
      syntaxParts: [
        part('COUNT(*) AS total', 'contar', 'Cuenta filas y les da nombre.', 'string'),
        part('.get()', 'una fila', 'COUNT siempre da una sola fila.', 'structure'),
        part('fila.total', 'el número', 'La columna con nombre total.', 'var'),
        part('{ ok: true }', 'estoy bien', 'Lo primero que se revisa.', 'number'),
      ],
      example: ex(code('app.get("/api/resumen", function (req, res) {', '  const fila = db.prepare("SELECT COUNT(*) AS total FROM libros WHERE estrellas >= 4").get()', '  res.json({ buenos: fila.total })', '})')),
      exampleOutput: out(['GET /api/resumen → 200 {"buenos":2}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Prueba de humo',
      visual: 'lupa',
      analogy: 'Quien arregla aparatos los enciende un momento para ver si sale humo. Tú, después de cada cambio, pides tus rutas importantes y miras que respondan bien.',
      terms: [term('prueba de humo', 'revisión rápida de que lo básico funciona')],
      comparison: cmp('res.json(db.prepare("SELECT COUNT(*) AS total FROM libros").all())', '.all() da una lista: [{"total":4}].', 'res.json({ total: db.prepare("SELECT COUNT(*) AS total FROM libros").get().total })', '.get().total da el número: 4.'),
    },
    {
      title: 'Tu lista de humo',
      visual: 'trofeo',
      analogy: 'Una buena prueba de humo: /api/salud responde ok, la lista responde 200, guardar responde 201 y algo mal hecho responde 400.',
      tip: 'Hazla en la Red HTTP después de cada cambio importante. Toma menos de un minuto.',
    },
  ],
  'fs-extra-humo': [
    {
      title: 'Un robot que prueba',
      visual: 'robot',
      analogy: 'Probar a mano cansa. Una función que pide cada ruta y anota el resultado hace la prueba de humo por ti, todas las veces que quieras.',
    },
    {
      title: '✔ y ✘',
      visual: 'contador',
      analogy: 'respuesta.ok decide qué marca poner: ✔ si salió bien, ✘ si no. Con la ruta y el código al lado, sabes qué revisar.',
      tip: 'Agrega una ruta que no existe a propósito: tu robot debe marcarla con ✘ y 404.',
    },
  ],
  'fs-jefe': [
    {
      title: 'Jefe: la API de tu proyecto',
      visual: 'trofeo',
      analogy: 'Junta todo: rutas que leen, buscan y guardan en la base, validación con 400 y una ruta de salud. Al lograrlo, descarga tu proyecto en .zip desde Mi progreso y pruébalo en tu compu con npm install y npm start.',
      tip: 'Haz tu prueba de humo en la Red antes de pulsar Ejecutar: lista, uno, uno que no existe, guardar, guardar sin nombre y salud.',
    },
  ],
}
