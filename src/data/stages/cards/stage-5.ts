import { cmp, code, ex, out, part, term, type Cards } from './helpers'

/**
 * Etapa 5 · Node.js y HTTP: tarjetas "Aprende primero".
 * Cada línea de `exampleOutput` es una petición y su respuesta real: «MÉTODO /ruta {cuerpo}? → código cuerpo».
 * tests/concept-cards.test.ts enciende el servidor del ejemplo y las envía en orden.
 */
const RESP = 'Así responde el servidor'
const srv = (...lines: string[]): string => code(...lines)

export const CARDS_5: Cards = {
  // ── Cliente y servidor ───────────────────────────────────────
  's-hola': [
    {
      title: 'Cliente y servidor',
      visual: 'servidor',
      analogy: 'Un servidor es un programa que espera pedidos y los responde, como la cocina de un restaurante. Tú eres el cliente: haces un pedido (una petición) y recibes una respuesta.',
      syntaxParts: [
        part('require("express")', 'traer Express', 'Una caja de herramientas para servidores.', 'action'),
        part('const app = express()', 'crear la app', 'Tu servidor, todavía apagado.', 'var'),
        part('app.listen(3000, …)', 'encender', 'Empieza a esperar pedidos en el puerto 3000.', 'structure'),
      ],
      terms: [term('servidor', 'programa que espera peticiones y las responde'), term('petición', 'un pedido del cliente al servidor')],
      example: ex(srv('const express = require("express")', 'const app = express()', '', 'app.get("/hola", function (req, res) {', '  res.send("¡Hola!")', '})', '', 'app.listen(3000, function () {', '  console.log("Encendido")', '})')),
      exampleOutput: out(['GET /hola → 200 ¡Hola!'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Tu primera ruta',
      visual: 'camino',
      analogy: 'Una ruta es una puerta con nombre. app.get dice: cuando alguien pida GET /hola, haz esto. res.send manda la respuesta.',
      syntaxParts: [
        part('app.get', 'cuando pidan', 'Con el método GET (pedir).', 'action'),
        part('("/hola",', 'la ruta', 'Siempre empieza con /.', 'string'),
        part('function (req, res)', 'qué hacer', 'req = la petición; res = la respuesta.', 'var'),
        part('res.send("…")', 'responder', 'Manda el texto al cliente.', 'structure'),
      ],
      terms: [term('ruta', 'una dirección del servidor, como /hola'), term('GET', 'el método para pedir algo')],
      example: ex(srv('app.get("/adios", function (req, res) {', '  res.send("¡Chao!")', '})')),
      exampleOutput: out(['GET /adios → 200 ¡Chao!'], { mode: 'text', caption: RESP }),
      comparison: cmp('app.get("adios", function (req, res) {', 'La ruta sin / al inicio: el servidor no arranca.', 'app.get("/adios", function (req, res) {', 'Toda ruta empieza con /.'),
    },
    {
      title: 'Sin listen, no hay servidor',
      visual: 'servidor',
      analogy: 'Las rutas solas no hacen nada: app.listen enciende el servidor. Por eso va al final, después de todas las rutas.',
      comparison: cmp('app.get("/hola", function (req, res) {\n  res.send("¡Hola!")\n})', 'Sin app.listen el servidor queda apagado.', 'app.get("/hola", function (req, res) {\n  res.send("¡Hola!")\n})\n\napp.listen(3000)', 'Con listen, empieza a escuchar.'),
      tip: 'Después de cambiar el código, pulsa Ejecutar para volver a encender el servidor con los cambios.',
    },
  ],
  's-rutas': [
    {
      title: 'Una puerta para cada cosa',
      visual: 'camino',
      analogy: 'Un servidor puede tener muchas rutas: cada una con su nombre y su respuesta. El servidor elige la que coincide con lo que pediste.',
      syntaxParts: [
        part('app.get("/")', 'la entrada', 'La ruta principal: solo /.', 'string'),
        part('app.get("/chiste")', 'otra puerta', 'Otra ruta, otra respuesta.', 'string'),
      ],
      example: ex(srv('app.get("/", function (req, res) {', '  res.send("Bienvenido")', '})', 'app.get("/acertijo", function (req, res) {', '  res.send("¿Qué tiene dientes y no muerde? El peine")', '})')),
      exampleOutput: out(['GET / → 200 Bienvenido', 'GET /acertijo → 200 ¿Qué tiene dientes y no muerde? El peine'], { mode: 'text', caption: RESP }),
    },
    {
      title: '404: no encontrado',
      visual: 'semaforo',
      analogy: 'Si pides una ruta que no existe, el servidor responde con el código 404, que quiere decir "no encontré eso".',
      terms: [term('404', 'no encontrado: esa ruta no existe')],
      example: ex(srv('app.get("/", function (req, res) {', '  res.send("Bienvenido")', '})')),
      exampleOutput: out(['GET /nada → 404 Cannot GET /nada'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Cada ruta debe responder',
      visual: 'lupa',
      analogy: 'Si una ruta no manda respuesta, el cliente se queda esperando. Toda ruta termina con un res.send (o similar).',
      comparison: cmp('app.get("/chiste", function (req, res) {\n  const chiste = "¡Zum-ba!"\n})', 'No responde: el cliente se queda esperando.', 'app.get("/chiste", function (req, res) {\n  res.send("¡Zum-ba!")\n})', 'Responde con res.send.'),
      tip: 'Usa los atajos de la Red HTTP para probar cada ruta con un clic.',
    },
  ],
  's-json': [
    {
      title: 'JSON: datos que viajan',
      visual: 'ficha',
      analogy: 'Los servidores casi nunca responden frases: responden datos. res.json manda un objeto o un arreglo en JSON, el idioma que entienden páginas y servidores.',
      syntaxParts: [
        part('res.json', 'responder datos', 'Convierte el objeto en JSON y lo manda.', 'structure'),
        part('(mascota)', 'qué mandar', 'Un objeto o un arreglo.', 'var'),
      ],
      terms: [term('res.json(…)', 'responder con datos en JSON')],
      example: ex(srv('const mascota = { nombre: "Nube", edad: 2 }', 'app.get("/mascota", function (req, res) {', '  res.json(mascota)', '})')),
      exampleOutput: out(['GET /mascota → 200 {"nombre":"Nube","edad":2}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Listas también',
      visual: 'lista',
      analogy: 'Un arreglo viaja igual: el cliente recibe la lista completa, en orden.',
      example: ex(srv('const juegos = ["ajedrez", "damas"]', 'app.get("/juegos", function (req, res) {', '  res.json(juegos)', '})')),
      exampleOutput: out(['GET /juegos → 200 ["ajedrez","damas"]'], { mode: 'text', caption: RESP }),
      comparison: cmp('const juegos = ["ajedrez" "damas"]', 'Falta la coma entre elementos: error.', 'const juegos = ["ajedrez", "damas"]', 'Una coma entre cada elemento.'),
    },
    {
      title: 'Cambiar los datos',
      visual: 'flecha',
      analogy: 'La respuesta sale de las cajas del servidor: si cambias el objeto o el arreglo, cambia lo que responde.',
      tip: 'En la Red HTTP verás el JSON ordenadito, con cada clave en su línea.',
    },
  ],
  's-extra-menu': [
    {
      title: 'Listas de fichas',
      visual: 'lista',
      analogy: 'Un menú es un arreglo de fichas: cada plato con su nombre y su precio.',
      example: ex(srv('const postres = [', '  { nombre: "Flan", precio: 2 },', ']', 'app.get("/postres", function (req, res) {', '  res.json(postres)', '})')),
      exampleOutput: out(['GET /postres → 200 [{"nombre":"Flan","precio":2}]'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Una ruta nueva, su propia lista',
      visual: 'camino',
      analogy: 'Para /bebidas, crea otro arreglo y otra ruta que lo responda.',
      tip: 'Copia una ruta que ya funciona y cambia el nombre de la ruta y del arreglo.',
    },
  ],

  // ── Rutas con datos ──────────────────────────────────────────
  's-params': [
    {
      title: 'Huecos en la ruta',
      visual: 'camino',
      analogy: 'Una ruta puede tener huecos llamados parámetros. /saludo/:nombre sirve para /saludo/Ana, /saludo/Leo o cualquier nombre.',
      syntaxParts: [
        part('"/saludo/:nombre"', 'ruta con hueco', 'Los dos puntos marcan el hueco.', 'string'),
        part('req.params', 'los huecos', 'Lo que llegó en cada hueco.', 'structure'),
        part('.nombre', 'el hueco', 'Mismo nombre que después de :', 'var'),
      ],
      terms: [term(':nombre', 'un hueco en la ruta'), term('req.params', 'lo que llegó en los huecos')],
      example: ex(srv('app.get("/saludo/:nombre", function (req, res) {', '  res.send("Hola, " + req.params.nombre)', '})')),
      exampleOutput: out(['GET /saludo/Ana → 200 Hola, Ana', 'GET /saludo/Leo → 200 Hola, Leo'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Los huecos llegan como texto',
      visual: 'comillas',
      analogy: 'Lo que llega en un hueco siempre es texto, aunque sea un número. Para hacer cuentas, conviértelo con Number.',
      syntaxParts: [
        part('Number(', 'convertir', 'Texto → número.', 'action'),
        part('req.params.n', 'el hueco', 'Por ejemplo "21".', 'var'),
        part(')', 'cierra', '', 'punctuation'),
      ],
      example: ex(srv('app.get("/mas-uno/:n", function (req, res) {', '  res.json(Number(req.params.n) + 1)', '})')),
      exampleOutput: out(['GET /mas-uno/9 → 200 10'], { mode: 'text', caption: RESP }),
      comparison: cmp('res.json(req.params.n + 1)', 'Texto + 1 pega: "9" + 1 da "91".', 'res.json(Number(req.params.n) + 1)', 'Primero a número: da 10.'),
    },
    {
      title: 'El mismo nombre',
      visual: 'etiqueta',
      analogy: 'El nombre después de : en la ruta es el mismo que lees en req.params. Si no coinciden, llega undefined.',
      comparison: cmp('app.get("/eco/:palabra", function (req, res) {\n  res.send(req.params.texto)\n})', 'El hueco se llama palabra, no texto.', 'app.get("/eco/:palabra", function (req, res) {\n  res.send(req.params.palabra)\n})', 'Mismo nombre en los dos lados.'),
    },
  ],
  's-buscar': [
    {
      title: 'Cada ficha con su id',
      visual: 'ficha',
      analogy: 'Cada cosa guardada tiene un id: un número único, como el número de tu lista en clase. Con él se busca justo esa ficha.',
      syntaxParts: [
        part('animales.find', 'buscar', 'Devuelve el primero que cumple.', 'structure'),
        part('(function (a) {', 'cada uno', 'a es la ficha de la vuelta.', 'var'),
        part('return a.id === id', 'la pregunta', '¿Es esta?', 'operator'),
        part('})', 'cierra', '', 'punctuation'),
      ],
      terms: [term('id', 'un número único para cada ficha'), term('find', 'busca la primera ficha que cumple la condición')],
      example: ex(srv('const libros = [', '  { id: 1, titulo: "Coco" },', '  { id: 2, titulo: "Up" },', ']', 'app.get("/libros/:id", function (req, res) {', '  const id = Number(req.params.id)', '  const libro = libros.find(function (l) {', '    return l.id === id', '  })', '  res.json(libro)', '})')),
      exampleOutput: out(['GET /libros/2 → 200 {"id":2,"titulo":"Up"}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'find es como filter, pero de a uno',
      visual: 'pregunta',
      analogy: 'filter arma una lista con todos los que cumplen; find se detiene en el primero y te lo entrega solo, sin lista.',
      comparison: cmp('const libro = libros.filter(function (l) {\n  return l.id === 2\n})', 'filter devuelve una lista: [ {…} ].', 'const libro = libros.find(function (l) {\n  return l.id === 2\n})', 'find devuelve la ficha sola: {…}.'),
    },
    {
      title: 'Número con número',
      visual: 'comillas',
      analogy: 'El id de las fichas es un número y el del hueco es texto. === los ve distintos: convierte primero con Number.',
      comparison: cmp('return l.id === req.params.id', '2 === "2" es falso: no encuentra nada.', 'return l.id === Number(req.params.id)', 'Número con número: lo encuentra.'),
    },
  ],
  's-rescate-ruta': [
    {
      title: 'Un error a la vez',
      visual: 'lupa',
      analogy: 'Cuando el servidor no arranca, el Traductor te dice la línea del primer problema. Al arreglarlo, el servidor arranca y puede aparecer el siguiente al hacer una petición.',
      comparison: cmp('app.get("menu", function (req, res) {', 'La ruta no empieza con /.', 'app.get("/menu", function (req, res) {', 'Empieza con /.'),
    },
    {
      title: 'Nombres exactos',
      visual: 'etiqueta',
      analogy: 'req.params lleva s al final. Si escribes otro nombre, JavaScript no lo encuentra y la petición falla con 500.',
      comparison: cmp('res.send(req.param.color)', 'req.param no existe: error 500.', 'res.send(req.params.color)', 'req.params, con s.'),
      tip: 'Después de cada arreglo, prueba las dos rutas en la Red HTTP.',
    },
  ],
  's-extra-colores': [
    {
      title: 'Buscar por nombre',
      visual: 'lupa',
      analogy: 'find también busca por texto: compara la clave nombre con lo que llegó en el hueco.',
      example: ex(srv('const frutas = [{ nombre: "pera", ingles: "pear" }]', 'app.get("/frutas/:nombre", function (req, res) {', '  const fruta = frutas.find(function (f) {', '    return f.nombre === req.params.nombre', '  })', '  res.json(fruta)', '})')),
      exampleOutput: out(['GET /frutas/pera → 200 {"nombre":"pera","ingles":"pear"}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Texto con texto',
      visual: 'comillas',
      analogy: 'Aquí no hace falta Number: el nombre de la ruta y la clave son textos.',
      tip: 'Para agregar el verde, suma una ficha más al arreglo.',
    },
  ],

  // ── Códigos y datos nuevos ───────────────────────────────────
  's-codigos': [
    {
      title: 'El semáforo de las respuestas',
      visual: 'semaforo',
      analogy: 'Cada respuesta trae un código que dice cómo salió todo. Los que empiezan con 2 salieron bien; con 4, el pedido tuvo un problema; con 5, falló el servidor.',
      terms: [term('200', 'OK: todo bien'), term('404', 'no existe'), term('403', 'prohibido: no tienes permiso'), term('500', 'el servidor tuvo un error')],
      example: ex(srv('app.get("/secreto", function (req, res) {', '  res.status(403).send("No tienes permiso")', '})')),
      exampleOutput: out(['GET /secreto → 403 No tienes permiso'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'res.status(…) elige el código',
      visual: 'semaforo',
      analogy: 'res.status pone el código y después, en la misma línea, mandas la respuesta con .json o .send.',
      syntaxParts: [
        part('res.status(404)', 'el código', 'Cómo salió.', 'number'),
        part('.json({ error: "…" })', 'la respuesta', 'Explica qué pasó.', 'structure'),
      ],
      example: ex(srv('const libros = [{ id: 1, titulo: "Coco" }]', 'app.get("/libros/:id", function (req, res) {', '  const libro = libros.find(function (l) {', '    return l.id === Number(req.params.id)', '  })', '  if (libro === undefined) {', '    res.status(404).json({ error: "No existe ese libro" })', '  } else {', '    res.json(libro)', '  }', '})')),
      exampleOutput: out(['GET /libros/9 → 404 {"error":"No existe ese libro"}', 'GET /libros/1 → 200 {"id":1,"titulo":"Coco"}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'El código solo no responde',
      visual: 'lupa',
      analogy: 'res.status solo prepara el código. Si no le sigue .json o .send, nunca se manda la respuesta.',
      comparison: cmp('res.status(404)', 'Prepara el código, pero no responde.', 'res.status(404).json({ error: "No existe" })', 'Código y respuesta juntos.'),
      tip: 'Si find no encuentra nada, devuelve undefined: pregúntalo con un if.',
    },
  ],
  's-post': [
    {
      title: 'POST: entregar datos',
      visual: 'formulario',
      analogy: 'Con GET pides; con POST entregas algo nuevo al servidor, como dejar una carta en el buzón. Los datos viajan en el cuerpo de la petición.',
      syntaxParts: [
        part('app.use(express.json())', 'abrir paquetes', 'Así el servidor entiende el JSON que llega.', 'action'),
        part('app.post("/tareas", …)', 'recibir', 'Cuando alguien entregue a /tareas.', 'action'),
        part('req.body.texto', 'el dato', 'Lo que vino en el cuerpo.', 'var'),
      ],
      terms: [term('POST', 'el método para entregar datos nuevos'), term('cuerpo (body)', 'los datos que viajan en la petición')],
      example: ex(srv('app.use(express.json())', 'let notas = []', 'app.post("/notas", function (req, res) {', '  notas.push(req.body.texto)', '  res.json(notas)', '})')),
      exampleOutput: out(['POST /notas {"texto":"Leer"} → 200 ["Leer"]'], { mode: 'text', caption: RESP }),
    },
    {
      title: '201: creado',
      visual: 'semaforo',
      analogy: 'Cuando se guarda algo nuevo, el código correcto es 201 (creado). Responde también lo que se creó, con su id.',
      example: ex(srv('app.use(express.json())', 'let notas = []', 'app.post("/notas", function (req, res) {', '  const nueva = { id: notas.length + 1, texto: req.body.texto }', '  notas.push(nueva)', '  res.status(201).json(nueva)', '})')),
      exampleOutput: out(['POST /notas {"texto":"Leer"} → 201 {"id":1,"texto":"Leer"}', 'POST /notas {"texto":"Jugar"} → 201 {"id":2,"texto":"Jugar"}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Sin express.json, el cuerpo no llega',
      visual: 'lupa',
      analogy: 'app.use(express.json()) va al principio, antes de las rutas. Sin él, req.body es undefined y leer req.body.texto da un error 500.',
      comparison: cmp('const app = express()\n\napp.post("/notas", function (req, res) {\n  res.json(req.body.texto)\n})', 'req.body no llegó: error 500.', 'const app = express()\napp.use(express.json())\n\napp.post("/notas", function (req, res) {\n  res.json(req.body.texto)\n})', 'Primero abre los paquetes JSON.'),
      tip: 'En la Red HTTP elige POST y escribe el cuerpo en JSON, con comillas en las claves: {"texto": "Leer"}.',
    },
  ],
  's-validar': [
    {
      title: 'El portero del servidor',
      visual: 'semaforo',
      analogy: 'Un buen servidor no guarda cualquier cosa: revisa lo que llega y, si falta algo, responde 400 (petición incorrecta) sin guardar nada.',
      syntaxParts: [
        part('if (req.body.texto === undefined)', '¿falta?', 'Revisa el dato.', 'operator'),
        part('res.status(400)', 'rechazar', '400 = la petición está mal.', 'number'),
        part('else { … }', 'si todo bien', 'Guarda y responde 201.', 'action'),
      ],
      terms: [term('400', 'petición incorrecta: faltan datos o están mal')],
      example: ex(srv('app.use(express.json())', 'app.post("/notas", function (req, res) {', '  if (req.body.texto === undefined) {', '    res.status(400).json({ error: "Falta el texto" })', '  } else {', '    res.status(201).json({ texto: req.body.texto })', '  }', '})')),
      exampleOutput: out(['POST /notas {} → 400 {"error":"Falta el texto"}', 'POST /notas {"texto":"Hola"} → 201 {"texto":"Hola"}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Una sola respuesta por petición',
      visual: 'lupa',
      analogy: 'Si respondes 400 y el código sigue de largo, también guardaría y respondería otra vez. El else hace que solo pase uno de los dos caminos.',
      comparison: cmp('if (req.body.texto === undefined) {\n  res.status(400).json({ error: "Falta" })\n}\nres.status(201).json({ ok: true })', 'Sin else responde dos veces: error.', 'if (req.body.texto === undefined) {\n  res.status(400).json({ error: "Falta" })\n} else {\n  res.status(201).json({ ok: true })\n}', 'Con else, una sola respuesta.'),
    },
    {
      title: 'Vacío también está mal',
      visual: 'pregunta',
      analogy: 'Un texto vacío "" sí llegó, pero no sirve. Con || preguntas varias cosas a la vez: si falta O está vacío.',
      syntaxParts: [
        part('texto === undefined', 'falta', '', 'operator'),
        part('||', 'o', 'Basta con que una sea verdad.', 'action'),
        part('texto === ""', 'vacío', '', 'operator'),
      ],
      tip: 'texto.length te dice cuántas letras tiene: sirve para rechazar textos muy cortos.',
    },
  ],
  's-extra-buzon': [
    {
      title: 'Un buzón en el servidor',
      visual: 'formulario',
      analogy: 'Un buzón guarda cada mensaje que llega con POST y los muestra todos con GET.',
      example: ex(srv('app.use(express.json())', 'let cartas = []', 'app.post("/cartas", function (req, res) {', '  cartas.push({ de: req.body.de })', '  res.status(201).json(cartas)', '})')),
      exampleOutput: out(['POST /cartas {"de":"Leo"} → 201 [{"de":"Leo"}]'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Primero revisar, después guardar',
      visual: 'semaforo',
      analogy: 'Antes del push, revisa que llegó el texto. Si falta, responde 400 y no guardes nada.',
      tip: 'Prueba en la Red HTTP un POST sin texto: debe responder 400.',
    },
  ],

  // ── La API completa ──────────────────────────────────────────
  's-put': [
    {
      title: 'PUT: cambiar lo que ya existe',
      visual: 'flecha',
      analogy: 'POST crea algo nuevo; PUT cambia algo que ya existe. La ruta dice cuál (su id) y el cuerpo trae los datos nuevos.',
      syntaxParts: [
        part('app.put("/tareas/:id", …)', 'cambiar', 'Cuál, por su id.', 'action'),
        part('tarea.texto = req.body.texto', 'reescribir', 'Cambia la ficha que encontraste.', 'var'),
      ],
      terms: [term('PUT', 'el método para cambiar algo que ya existe')],
      example: ex(srv('app.use(express.json())', 'let notas = [{ id: 1, texto: "Leer" }]', 'app.put("/notas/:id", function (req, res) {', '  const nota = notas.find(function (n) {', '    return n.id === Number(req.params.id)', '  })', '  nota.texto = req.body.texto', '  res.json(nota)', '})')),
      exampleOutput: out(['PUT /notas/1 {"texto":"Dibujar"} → 200 {"id":1,"texto":"Dibujar"}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Cambiar, no agregar',
      visual: 'lista',
      analogy: 'Con PUT la lista sigue teniendo las mismas fichas: solo cambian sus datos. Si haces push, agregarías una ficha nueva.',
      comparison: cmp('notas.push({ id: 1, texto: req.body.texto })', 'Agrega otra ficha con el mismo id.', 'nota.texto = req.body.texto', 'Cambia la ficha que ya existe.'),
    },
    {
      title: '¿Y si no existe?',
      visual: 'semaforo',
      analogy: 'Si find no encuentra la ficha, no hay nada que cambiar: responde 404 antes de tocar nada.',
      comparison: cmp('const nota = notas.find(function (n) {\n  return n.id === 99\n})\nnota.texto = "Hola"', 'nota es undefined: error 500.', 'if (nota === undefined) {\n  res.status(404).json({ error: "No existe" })\n}', 'Primero pregunta si existe.'),
      tip: 'Puedes cambiar varias claves a la vez: tarea.hecha = req.body.hecha.',
    },
  ],
  's-delete': [
    {
      title: 'DELETE: tachar de la lista',
      visual: 'lista',
      analogy: 'DELETE borra lo que indica la ruta. El servidor arma una lista nueva sin ese elemento, con filter, y la guarda en lugar de la vieja.',
      syntaxParts: [
        part('app.delete("/tareas/:id", …)', 'borrar', 'Cuál, por su id.', 'action'),
        part('tareas = tareas.filter(…)', 'lista nueva', 'Reemplaza a la anterior.', 'var'),
        part('t.id !== id', '¿es distinta?', 'Se quedan todas menos esa.', 'operator'),
      ],
      terms: [term('DELETE', 'el método para borrar'), term('!==', 'distinto de (lo contrario de ===)')],
      example: ex(srv('let notas = [{ id: 1 }, { id: 2 }]', 'app.delete("/notas/:id", function (req, res) {', '  notas = notas.filter(function (n) {', '    return n.id !== Number(req.params.id)', '  })', '  res.json(notas)', '})')),
      exampleOutput: out(['DELETE /notas/1 → 200 [{"id":2}]'], { mode: 'text', caption: RESP }),
    },
    {
      title: '!== y no ===',
      visual: 'pregunta',
      analogy: 'El colador deja pasar a los que se quedan. Si preguntas ===, se quedaría solo la que querías borrar.',
      comparison: cmp('return n.id === Number(req.params.id)', 'Se queda solo la que querías borrar.', 'return n.id !== Number(req.params.id)', 'Se quedan todas las demás.'),
    },
    {
      title: 'let, no const',
      visual: 'caja',
      analogy: 'Como la caja recibe una lista nueva, tiene que haberse creado con let. Con const, JavaScript no deja reemplazarla.',
      comparison: cmp('const notas = [{ id: 1 }]\nnotas = notas.filter(function (n) {\n  return n.id !== 1\n})', 'Una caja const no se puede reemplazar: error.', 'let notas = [{ id: 1 }]\nnotas = notas.filter(function (n) {\n  return n.id !== 1\n})', 'Con let sí.'),
      tip: 'Para saber si existía, busca antes con find: si no está, responde 404.',
    },
  ],
  's-rescate-api': [
    {
      title: 'Tres errores, uno a la vez',
      visual: 'lupa',
      analogy: 'Prueba cada ruta en la Red HTTP y mira el código y el error traducido. Cada prueba te lleva a un error distinto.',
      tip: 'Si req.body es undefined, revisa si el servidor sabe abrir paquetes JSON (express.json) antes de las rutas.',
    },
    {
      title: 'El código correcto',
      visual: 'semaforo',
      analogy: 'Cuando algo se crea, el código es 201, no 200. Y al comparar ids, número con número.',
      comparison: cmp('res.json(carta)', 'Sale 200: no dice que se creó algo.', 'res.status(201).json(carta)', 'Sale 201: creado.'),
    },
  ],
  's-extra-votos': [
    {
      title: 'Sumar en el servidor',
      visual: 'contador',
      analogy: 'Una ruta PUT puede cambiar un número de la ficha: busca la opción y súmale 1, como el acumulador de PSeInt.',
      example: ex(srv('let likes = [{ id: 1, total: 0 }]', 'app.put("/likes/:id", function (req, res) {', '  const like = likes.find(function (l) {', '    return l.id === Number(req.params.id)', '  })', '  like.total = like.total + 1', '  res.json(like)', '})')),
      exampleOutput: out(['PUT /likes/1 → 200 {"id":1,"total":1}', 'PUT /likes/1 → 200 {"id":1,"total":2}'], { mode: 'text', caption: RESP }),
    },
    {
      title: 'Rutas largas',
      visual: 'camino',
      analogy: 'Una ruta puede tener texto después del hueco: /opciones/:id/votar. El hueco sigue llamándose id.',
      tip: 'Antes de sumar, pregunta si la opción existe: si no, 404.',
    },
  ],
  's-jefe-api': [
    {
      title: 'Todo lo que ya sabes',
      visual: 'trofeo',
      analogy: 'Tu API completa usa todas las piezas de la etapa: una ruta para cada acción y el código correcto en cada respuesta. Prueba cada ruta en la Red HTTP.',
      terms: [
        term('GET / POST / PUT / DELETE', 'ver, crear, cambiar y borrar'),
        term(':id + find', 'encontrar una ficha'),
        term('200 / 201', 'bien / creado'),
        term('400 / 404', 'datos mal / no existe'),
      ],
      tip: 'Haz una ruta, pruébala y recién entonces sigue con la siguiente.',
    },
  ],
}
