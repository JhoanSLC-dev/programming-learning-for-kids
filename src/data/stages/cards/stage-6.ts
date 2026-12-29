import { cmp, code, ex, out, part, term, type Cards } from './helpers'

/**
 * Etapa 6 · Bases de datos: tarjetas "Aprende primero".
 * `exampleOutput` en modo table: la primera línea son los títulos y cada columna se separa con « | ».
 * tests/concept-cards.test.ts ejecuta el ejemplo sobre los datos de la lección y compara con el último SELECT.
 * Las tarjetas «¿Y en MySQL?» muestran código de MySQL: no se ejecutan aquí.
 */
const RES = 'Así responde la base de datos'
const tabla = (lines: string[], caption = RES) => out(lines, { mode: 'table', caption })

export const CARDS_6: Cards = {
  // ── Mira tus tablas ──────────────────────────────────────────
  'q-tabla': [
    {
      title: '¿Qué es una base de datos?',
      visual: 'tabla',
      analogy: 'Una base de datos guarda información en tablas, como una hoja de cálculo. Cada fila es una cosa (una mascota) y cada columna, un dato de esa cosa (su nombre, su edad).',
      terms: [term('tabla', 'datos ordenados en filas y columnas'), term('fila', 'una cosa: una mascota'), term('columna', 'un dato de cada fila: su nombre')],
      tip: 'En el Resultado, «Tus tablas» te muestra los datos de la base en todo momento.',
    },
    {
      title: 'Pedir una tabla: SELECT',
      visual: 'lupa',
      analogy: 'Para ver los datos le haces una pregunta a la base, en un idioma llamado SQL. SELECT * FROM mascotas quiere decir: muéstrame todo de la tabla mascotas.',
      syntaxParts: [
        part('SELECT', 'muéstrame', 'La orden para pedir datos.', 'action'),
        part('*', 'todo', 'Todas las columnas.', 'operator'),
        part('FROM mascotas', 'de esta tabla', 'El nombre de la tabla.', 'var'),
        part(';', 'fin', 'Termina la consulta.', 'punctuation'),
      ],
      example: ex('SELECT * FROM mascotas;', [1, 'Una consulta: pide la tabla mascotas completa.']),
      exampleOutput: tabla(['id | nombre | especie | edad', '1 | Coco | perro | 3', '2 | Luna | gato | 5', '3 | Kiwi | loro | 1', '4 | Toby | perro | 7', '5 | Nube | gato | 2', '6 | Pipo | conejo | 4', '7 | Rocky | perro | 6']),
      comparison: cmp('SELECT * FROM juguete;', 'La tabla se llama juguetes: con otro nombre, la base no la encuentra.', 'SELECT * FROM juguetes;', 'El nombre exacto de la tabla, letra por letra.'),
    },
    {
      title: 'Una consulta por renglón',
      visual: 'renglones',
      analogy: 'Puedes escribir varias consultas, una debajo de la otra. Cada una termina con punto y coma, y cada una trae su propio resultado.',
      syntaxParts: [part('SELECT * FROM mascotas;', 'primera', 'Su resultado sale primero.', 'action'), part('SELECT * FROM juguetes;', 'segunda', 'Su resultado sale debajo.', 'action')],
      comparison: cmp('SELECT * FROM mascotas SELECT * FROM juguetes', 'Sin punto y coma, la base no sabe dónde termina la primera.', 'SELECT * FROM mascotas;\nSELECT * FROM juguetes;', 'Cada consulta con su ; al final.'),
      tip: 'Las líneas que empiezan con -- son notas para ti: la base no las ejecuta.',
    },
    {
      title: '¿Y en MySQL?',
      visual: 'pantallas',
      analogy: 'Aquí practicas con SQLite, una base que vive dentro del taller. En internet se usa mucho MySQL: vive en un servidor, pero SELECT * FROM se escribe igual.',
      terms: [term('SQL', 'el idioma para hablar con las bases de datos'), term('SQLite / MySQL', 'dos bases de datos que hablan SQL')],
    },
  ],
  'q-columnas': [
    {
      title: 'Solo las columnas que necesitas',
      visual: 'fila',
      analogy: 'En vez del * puedes nombrar las columnas que quieres ver. Las filas son las mismas, pero cada una muestra menos datos.',
      syntaxParts: [
        part('SELECT', 'muéstrame', 'Pedir datos.', 'action'),
        part('nombre, especie', 'estas columnas', 'Separadas por comas.', 'var'),
        part('FROM mascotas;', 'de esta tabla', 'De dónde salen.', 'structure'),
      ],
      example: ex('SELECT nombre, especie FROM mascotas;', [1, 'Dos columnas: nombre y especie.']),
      exampleOutput: tabla(['nombre | especie', 'Coco | perro', 'Luna | gato', 'Kiwi | loro', 'Toby | perro', 'Nube | gato', 'Pipo | conejo', 'Rocky | perro']),
    },
    {
      title: 'Tú eliges el orden',
      visual: 'flecha',
      analogy: 'Las columnas salen en el orden en que las escribes. Si escribes edad primero, la edad sale a la izquierda.',
      example: ex('SELECT edad, nombre FROM mascotas;'),
      exampleOutput: tabla(['edad | nombre', '3 | Coco', '5 | Luna', '1 | Kiwi', '7 | Toby', '2 | Nube', '4 | Pipo', '6 | Rocky']),
      comparison: cmp('SELECT edad nombre FROM mascotas;', 'Sin coma, nombre se vuelve el título de la edad: sale una sola columna.', 'SELECT edad, nombre FROM mascotas;', 'Con coma, son dos columnas.'),
    },
    {
      title: 'Nombres exactos',
      visual: 'etiqueta',
      analogy: 'Las columnas se escriben tal como aparecen en los títulos de la tabla. Si una no existe, el Traductor te dice cuál.',
      comparison: cmp('SELECT nombres FROM mascotas;', 'La columna se llama nombre, sin s.', 'SELECT nombre FROM mascotas;', 'Igual que el título de la tabla.'),
      tip: 'Mira los títulos de «Tus tablas» antes de escribir las columnas.',
    },
  ],
  'q-where': [
    {
      title: 'WHERE: el filtro',
      visual: 'semaforo',
      analogy: 'WHERE es como un portero: revisa cada fila y solo deja pasar las que cumplen la condición. Las demás quedan en la tabla, pero no salen en el resultado.',
      syntaxParts: [
        part('SELECT nombre', 'muéstrame', 'Qué columnas.', 'action'),
        part('FROM mascotas', 'de esta tabla', 'Dónde buscar.', 'structure'),
        part('WHERE', 'solo si', 'Empieza el filtro.', 'action'),
        part('edad > 5', 'la condición', 'Que la edad sea mayor que 5.', 'operator'),
      ],
      example: ex('SELECT nombre, edad FROM mascotas WHERE edad > 5;', [1, 'Solo pasan las filas con edad mayor que 5.']),
      exampleOutput: tabla(['nombre | edad', 'Toby | 7', 'Rocky | 6']),
    },
    {
      title: 'Comparar números',
      visual: 'operaciones',
      analogy: 'Con > preguntas «mayor que», con < «menor que» y con = «igual a». Son las mismas comparaciones que ya usaste antes.',
      syntaxParts: [part('edad > 5', 'mayor que', 'El 5 no cuenta.', 'operator'), part('edad < 2', 'menor que', 'Solo las de 1 año.', 'operator'), part('id = 2', 'igual a', 'Exactamente 2.', 'operator')],
      example: ex('SELECT * FROM mascotas WHERE id = 2;'),
      exampleOutput: tabla(['id | nombre | especie | edad', '2 | Luna | gato | 5']),
      comparison: cmp('SELECT * FROM mascotas WHERE edad > 7;', 'Toby tiene 7 justos: «mayor que 7» no lo incluye, y sale vacío.', 'SELECT * FROM mascotas WHERE edad = 7;', 'Igual a 7: sale Toby.'),
    },
    {
      title: 'El filtro va al final',
      visual: 'renglones',
      analogy: 'El orden de las piezas importa: primero SELECT, después FROM y al final WHERE.',
      comparison: cmp('SELECT nombre WHERE edad > 5 FROM mascotas;', 'WHERE antes de FROM: la base se confunde.', 'SELECT nombre FROM mascotas WHERE edad > 5;', 'SELECT, FROM y WHERE, en ese orden.'),
      tip: 'Lee la consulta en voz alta: «muéstrame el nombre, de mascotas, solo si la edad es mayor que 5».',
    },
  ],
  'q-where-texto': [
    {
      title: 'Buscar un texto',
      visual: 'comillas',
      analogy: "Para buscar un texto, escríbelo entre comillas simples: 'loro'. Así la base sabe que es un dato y no el nombre de una columna.",
      syntaxParts: [
        part('WHERE especie', 'la columna', 'Dónde mirar.', 'var'),
        part('=', 'igual a', 'Que sea idéntico.', 'operator'),
        part("'loro'", 'el texto', 'Entre comillas simples.', 'string'),
      ],
      example: ex("SELECT nombre, especie FROM mascotas WHERE especie = 'loro';"),
      exampleOutput: tabla(['nombre | especie', 'Kiwi | loro']),
    },
    {
      title: 'Sin comillas, es una columna',
      visual: 'etiqueta',
      analogy: 'Si olvidas las comillas, la base cree que loro es el nombre de una columna. Como esa columna no existe, se detiene con un error.',
      comparison: cmp('SELECT nombre FROM mascotas WHERE especie = loro;', 'Sin comillas: «no existe la columna loro».', "SELECT nombre FROM mascotas WHERE especie = 'loro';", 'Con comillas simples: es un texto.'),
    },
    {
      title: 'Letra por letra',
      visual: 'lupa',
      analogy: "La base compara el texto letra por letra. 'loros' no es lo mismo que 'loro': si escribes otra cosa, no aparece nada (y no es un error).",
      example: ex("SELECT nombre FROM mascotas WHERE nombre = 'Pipo';"),
      exampleOutput: tabla(['nombre', 'Pipo']),
      comparison: cmp("SELECT nombre FROM mascotas WHERE especie = 'conejos';", "En la tabla dice 'conejo': el resultado sale vacío.", "SELECT nombre FROM mascotas WHERE especie = 'conejo';", 'Igual que en la tabla.'),
      tip: 'Si tu consulta no da error pero sale vacía, revisa que el texto sea idéntico al de la tabla.',
    },
  ],
  'q-extra-filtros': [
    {
      title: 'Número o texto',
      visual: 'pregunta',
      analogy: "Antes de filtrar, pregúntate qué buscas: un número va sin comillas (edad > 4) y un texto va entre comillas simples (especie = 'gato').",
      syntaxParts: [part('edad > 4', 'número', 'Sin comillas.', 'number'), part("especie = 'gato'", 'texto', 'Con comillas simples.', 'string')],
    },
    {
      title: 'Una consulta por pedido',
      visual: 'renglones',
      analogy: 'Escribe cada consulta debajo de su nota (las líneas con --), y termina cada una con punto y coma.',
      tip: 'Ejecuta después de cada consulta: así ves si el resultado es el que esperabas.',
    },
  ],
  'q-rescate-filtro': [
    {
      title: 'Lee la pista',
      visual: 'lupa',
      analogy: 'El Traductor te dice en qué línea se detuvo la base y qué palabra no entendió. Arregla ese problema, ejecuta, y si aparece otro, arréglalo también.',
      comparison: cmp('SELECT nombre FROM mascota;', '«No existe la tabla mascota»: le falta una letra.', 'SELECT nombre FROM mascotas;', 'El nombre exacto, como en «Tus tablas».'),
    },
    {
      title: '¿Texto o columna?',
      visual: 'comillas',
      analogy: 'Si el Traductor dice que no existe una columna que en realidad es un dato que buscas, le faltan las comillas.',
      comparison: cmp('SELECT * FROM mascotas WHERE nombre = Coco;', 'La base busca una columna llamada Coco.', "SELECT * FROM mascotas WHERE nombre = 'Coco';", "Con comillas, 'Coco' es un texto."),
      tip: 'Cuando ya no haya errores, revisa que salgan justo los 2 gatos.',
    },
  ],

  // ── Ordena y cuenta ──────────────────────────────────────────
  'q-order': [
    {
      title: 'ORDER BY: en orden',
      visual: 'contador',
      analogy: 'ORDER BY acomoda las filas según una columna, como ordenar a tus amigos por estatura. Con números va de menor a mayor; con textos, en orden alfabético.',
      syntaxParts: [
        part('SELECT nombre', 'muéstrame', 'Qué columnas.', 'action'),
        part('FROM mascotas', 'de esta tabla', 'De dónde.', 'structure'),
        part('ORDER BY nombre', 'ordenado por', 'La columna que manda el orden.', 'action'),
      ],
      example: ex('SELECT nombre FROM mascotas ORDER BY nombre;', [1, 'Orden alfabético: de la A a la Z.']),
      exampleOutput: tabla(['nombre', 'Coco', 'Kiwi', 'Luna', 'Nube', 'Pipo', 'Rocky', 'Toby']),
    },
    {
      title: 'Al revés con DESC',
      visual: 'flecha',
      analogy: 'DESC (de «descendente») da vuelta el orden: de mayor a menor, o de la Z a la A.',
      syntaxParts: [part('ORDER BY edad', 'menor a mayor', 'El orden normal.', 'action'), part('DESC', 'al revés', 'Mayor a menor.', 'operator')],
      example: ex('SELECT nombre FROM mascotas ORDER BY nombre DESC;'),
      exampleOutput: tabla(['nombre', 'Toby', 'Rocky', 'Pipo', 'Nube', 'Luna', 'Kiwi', 'Coco']),
      comparison: cmp('SELECT nombre FROM mascotas DESC ORDER BY nombre;', 'DESC va después de la columna, no antes.', 'SELECT nombre FROM mascotas ORDER BY nombre DESC;', 'ORDER BY, la columna y luego DESC.'),
    },
    {
      title: 'Primero filtra, después ordena',
      visual: 'renglones',
      analogy: 'Si usas WHERE y ORDER BY juntos, WHERE va primero: la base filtra las filas y después ordena las que quedaron.',
      example: ex("SELECT nombre, edad FROM mascotas WHERE especie = 'perro' ORDER BY edad;"),
      exampleOutput: tabla(['nombre | edad', 'Coco | 3', 'Rocky | 6', 'Toby | 7']),
      comparison: cmp("SELECT nombre FROM mascotas ORDER BY edad WHERE especie = 'perro';", 'ORDER BY antes de WHERE: error.', "SELECT nombre FROM mascotas WHERE especie = 'perro' ORDER BY edad;", 'WHERE y después ORDER BY.'),
    },
  ],
  'q-count': [
    {
      title: 'COUNT: contar filas',
      visual: 'contador',
      analogy: 'A veces no quieres la lista, solo saber cuántas hay. COUNT(*) cuenta las filas y responde con un solo número.',
      syntaxParts: [
        part('SELECT', 'muéstrame', 'Pedir un dato.', 'action'),
        part('COUNT(*)', 'cuántas filas', 'Cuenta en vez de listar.', 'structure'),
        part('FROM mascotas;', 'de esta tabla', 'Qué filas contar.', 'var'),
      ],
      example: ex('SELECT COUNT(*) FROM mascotas;'),
      exampleOutput: tabla(['COUNT(*)', '7']),
    },
    {
      title: 'Contar con filtro',
      visual: 'semaforo',
      analogy: 'Con WHERE, COUNT cuenta solo las filas que pasan el filtro. Primero se filtra y después se cuenta.',
      example: ex("SELECT COUNT(*) FROM mascotas WHERE especie = 'gato';", [1, 'Cuenta solo los gatos.']),
      exampleOutput: tabla(['COUNT(*)', '2']),
      comparison: cmp('SELECT * FROM mascotas WHERE COUNT(*) > 1;', 'COUNT no va dentro de WHERE: error.', 'SELECT COUNT(*) FROM mascotas WHERE edad > 1;', 'COUNT(*) va después de SELECT.'),
    },
    {
      title: 'Escríbelo en inglés',
      visual: 'etiqueta',
      analogy: 'Las palabras de SQL vienen del inglés: count significa contar. Los paréntesis con el * van pegados.',
      comparison: cmp('SELECT CONTAR(*) FROM mascotas;', '«No conozco CONTAR»: no es una función de SQL.', 'SELECT COUNT(*) FROM mascotas;', 'COUNT, en inglés.'),
      tip: 'ORDER BY, WHERE, COUNT y el resto se escriben igual en MySQL.',
    },
  ],
  'q-extra-ranking': [
    {
      title: 'Las piezas en orden',
      visual: 'renglones',
      analogy: 'Cuando juntas varias piezas, siempre van en este orden: SELECT, FROM, WHERE y ORDER BY.',
      syntaxParts: [
        part('SELECT …', '1', 'Qué ver.', 'action'),
        part('FROM …', '2', 'De qué tabla.', 'structure'),
        part('WHERE …', '3', 'El filtro.', 'action'),
        part('ORDER BY …', '4', 'El orden.', 'action'),
      ],
    },
    {
      title: 'Lista o número',
      visual: 'pregunta',
      analogy: 'Si te piden «cuáles», es una lista: SELECT con columnas. Si te piden «cuántos», es un número: SELECT COUNT(*).',
      tip: 'Mira el resultado de cada consulta antes de seguir con la siguiente.',
    },
  ],

  // ── Cambia los datos ─────────────────────────────────────────
  'q-insert': [
    {
      title: 'INSERT: una fila nueva',
      visual: 'formulario',
      analogy: 'INSERT INTO agrega una fila, como llenar una ficha nueva. Dices qué columnas llenas y después, en VALUES, sus valores en el mismo orden.',
      syntaxParts: [
        part('INSERT INTO mascotas', 'agrega en', 'La tabla.', 'action'),
        part('(nombre, especie, edad)', 'estas columnas', 'Las que vas a llenar.', 'var'),
        part('VALUES', 'con estos valores', 'Empiezan los datos.', 'action'),
        part("('Lupe', 'pez', 1)", 'los datos', 'En el mismo orden.', 'string'),
      ],
      example: ex("INSERT INTO mascotas (nombre, especie, edad) VALUES ('Lupe', 'pez', 1);\nSELECT * FROM mascotas WHERE especie = 'pez';", [1, 'Agrega a Lupe.'], [2, 'La busca para verla.']),
      exampleOutput: tabla(['id | nombre | especie | edad', '8 | Lupe | pez | 1']),
    },
    {
      title: 'El id se pone solo',
      visual: 'contador',
      analogy: 'No escribiste el id de Lupe, pero tiene el 8: la tabla le dio el siguiente número libre. Así cada fila tiene su número único.',
      comparison: cmp("INSERT INTO mascotas (nombre, especie, edad) VALUES ('Lupe', 'pez');", 'Tres columnas y solo dos valores: no coinciden.', "INSERT INTO mascotas (nombre, especie, edad) VALUES ('Lupe', 'pez', 1);", 'Tres columnas, tres valores.'),
    },
    {
      title: 'Textos con comillas',
      visual: 'comillas',
      analogy: 'Como en WHERE, los textos van entre comillas simples y los números sin comillas.',
      comparison: cmp('INSERT INTO mascotas (nombre, especie, edad) VALUES (Lupe, pez, 1);', 'Sin comillas, la base cree que Lupe es una columna.', "INSERT INTO mascotas (nombre, especie, edad) VALUES ('Lupe', 'pez', 1);", "Textos entre comillas: 'Lupe'."),
      tip: 'Agrega un SELECT después del INSERT para ver tu fila nueva en el resultado.',
    },
    {
      title: '¿Y en MySQL?',
      visual: 'pantallas',
      analogy: 'INSERT INTO … VALUES se escribe igual en MySQL. Lo único distinto es cómo se crea la tabla para que el id se ponga solo: lo verás en el último bloque.',
    },
  ],
  'q-update': [
    {
      title: 'UPDATE: cambiar datos',
      visual: 'pincel',
      analogy: 'UPDATE cambia datos que ya están en la tabla, como corregir una ficha. SET dice qué columna cambia y WHERE, cuáles filas.',
      syntaxParts: [
        part('UPDATE mascotas', 'cambia en', 'La tabla.', 'action'),
        part('SET edad = 6', 'pon esto', 'La columna y su valor nuevo.', 'var'),
        part("WHERE nombre = 'Luna'", 'solo aquí', 'Las filas que cambian.', 'action'),
      ],
      example: ex("UPDATE mascotas SET edad = 6 WHERE nombre = 'Luna';\nSELECT nombre, edad FROM mascotas WHERE especie = 'gato';"),
      exampleOutput: tabla(['nombre | edad', 'Luna | 6', 'Nube | 2']),
    },
    {
      title: '¡Cuidado con olvidar WHERE!',
      visual: 'semaforo',
      analogy: 'Sin WHERE, UPDATE cambia todas las filas de la tabla. Por eso, antes de ejecutar, revisa siempre que tu UPDATE tenga su WHERE.',
      example: ex('UPDATE mascotas SET edad = 1;\nSELECT nombre, edad FROM mascotas;', [1, 'Sin WHERE: ¡todas pasan a tener 1 año!']),
      exampleOutput: tabla(['nombre | edad', 'Coco | 1', 'Luna | 1', 'Kiwi | 1', 'Toby | 1', 'Nube | 1', 'Pipo | 1', 'Rocky | 1']),
      comparison: cmp('UPDATE mascotas SET edad = 6;', 'Sin WHERE: cambian las 7.', "UPDATE mascotas SET edad = 6 WHERE nombre = 'Luna';", 'Solo cambia Luna.'),
    },
    {
      title: 'SET con =',
      visual: 'etiqueta',
      analogy: 'En SET, el = significa «ponle este valor». Un texto nuevo también va entre comillas simples.',
      syntaxParts: [part('SET edad = 6', 'un número', 'Sin comillas.', 'number'), part("SET especie = 'gata'", 'un texto', 'Con comillas.', 'string')],
      tip: 'En «Así quedaron tus tablas», las filas cambiadas dicen «cambió» y el dato nuevo sale en negrita.',
    },
  ],
  'q-delete': [
    {
      title: 'DELETE: borrar filas',
      visual: 'lupa',
      analogy: 'DELETE FROM borra filas de la tabla. WHERE elige cuáles, igual que en UPDATE. Lo borrado ya no vuelve.',
      syntaxParts: [
        part('DELETE FROM mascotas', 'borra de', 'La tabla.', 'action'),
        part("WHERE nombre = 'Kiwi'", 'solo estas', 'Las filas que se borran.', 'action'),
      ],
      example: ex("DELETE FROM mascotas WHERE nombre = 'Kiwi';\nSELECT COUNT(*) FROM mascotas;", [1, 'Borra a Kiwi.'], [2, 'Quedan 6.']),
      exampleOutput: tabla(['COUNT(*)', '6']),
    },
    {
      title: 'Un filtro, varias filas',
      visual: 'semaforo',
      analogy: 'El WHERE puede elegir varias filas a la vez: se borran todas las que cumplen la condición.',
      example: ex('DELETE FROM mascotas WHERE edad > 4;\nSELECT nombre FROM mascotas;', [1, 'Borra las de más de 4 años.']),
      exampleOutput: tabla(['nombre', 'Coco', 'Kiwi', 'Nube', 'Pipo']),
    },
    {
      title: 'Sin WHERE se vacía',
      visual: 'trofeo',
      analogy: 'DELETE sin WHERE borra todas las filas: la tabla queda vacía. Revisa siempre el WHERE antes de ejecutar.',
      comparison: cmp('DELETE FROM mascotas;', 'Sin WHERE: se borran las 7.', "DELETE FROM mascotas WHERE nombre = 'Kiwi';", 'Solo se borra Kiwi.'),
      tip: 'Aquí puedes probar sin miedo: cada vez que ejecutas, la tabla vuelve a empezar con sus datos.',
    },
  ],
  'q-rescate-cambio': [
    {
      title: 'Primero, que corra',
      visual: 'lupa',
      analogy: 'Empieza por el error que te muestra el Traductor: te dice la línea y el nombre que la base no encontró.',
      comparison: cmp('SELECT * FROM mascota;', '«No existe la tabla mascota».', 'SELECT * FROM mascotas;', 'Como en «Tus tablas».'),
    },
    {
      title: 'Después, mira qué cambió',
      visual: 'tabla',
      analogy: 'Que no haya error no quiere decir que esté bien. Mira «Así quedaron tus tablas»: si cambiaron más filas de las que querías, al UPDATE le falta algo.',
      example: ex('UPDATE mascotas SET edad = 1;\nSELECT nombre, edad FROM mascotas;'),
      exampleOutput: tabla(['nombre | edad', 'Coco | 1', 'Luna | 1', 'Kiwi | 1', 'Toby | 1', 'Nube | 1', 'Pipo | 1', 'Rocky | 1']),
      tip: '¿Qué pieza usas para elegir una sola fila? La viste en UPDATE y en DELETE.',
    },
  ],
  'q-extra-cambios': [
    {
      title: 'Tres órdenes para cambiar',
      visual: 'lista',
      analogy: 'INSERT agrega, UPDATE cambia y DELETE borra. Cada cosa que pasó en la clínica es una instrucción.',
      syntaxParts: [
        part('INSERT INTO', 'agregar', 'Una fila nueva.', 'action'),
        part('UPDATE … SET', 'cambiar', 'Datos que ya existen.', 'action'),
        part('DELETE FROM', 'borrar', 'Quitar filas.', 'action'),
      ],
    },
    {
      title: 'WHERE siempre',
      visual: 'semaforo',
      analogy: 'UPDATE y DELETE necesitan WHERE para no tocar todas las filas. INSERT no lleva WHERE: la fila es nueva.',
      tip: 'El SELECT del final te muestra cómo quedó todo: revisa que cambiaron solo las tres cosas.',
    },
  ],

  // ── Tablas que se conectan ───────────────────────────────────
  'q-create': [
    {
      title: 'CREATE TABLE: tu propia tabla',
      visual: 'tabla',
      analogy: 'CREATE TABLE crea una tabla vacía. Le das un nombre y, entre paréntesis, sus columnas: cada una con su nombre y su tipo de dato.',
      syntaxParts: [
        part('CREATE TABLE libros', 'crea la tabla', 'Con este nombre.', 'action'),
        part('id INTEGER PRIMARY KEY', 'el número único', 'Se pone solo en cada fila.', 'var'),
        part('titulo TEXT', 'una columna de texto', 'Nombre y tipo.', 'string'),
        part('paginas INTEGER', 'una de números', 'Números enteros.', 'number'),
      ],
      example: ex(
        code('CREATE TABLE libros (', '  id INTEGER PRIMARY KEY,', '  titulo TEXT,', '  paginas INTEGER', ');', "INSERT INTO libros (titulo, paginas) VALUES ('El Principito', 96);", 'SELECT * FROM libros;'),
        [1, 'La tabla nueva.'],
        [6, 'Su primera fila.'],
      ),
      exampleOutput: tabla(['id | titulo | paginas', '1 | El Principito | 96']),
    },
    {
      title: 'Tipos de datos',
      visual: 'caja',
      analogy: 'Cada columna dice qué guarda: INTEGER para números enteros y TEXT para textos. PRIMARY KEY marca la columna que identifica cada fila.',
      terms: [term('INTEGER', 'números enteros: 3, 96, 2017'), term('TEXT', 'textos: nombres, títulos'), term('PRIMARY KEY', 'el número único de cada fila')],
      comparison: cmp('CREATE TABLE libros (\n  id INTEGER PRIMARY KEY\n  titulo TEXT\n);', 'Falta la coma entre columnas.', 'CREATE TABLE libros (\n  id INTEGER PRIMARY KEY,\n  titulo TEXT\n);', 'Cada columna separada con coma (la última, sin coma).'),
    },
    {
      title: 'Un nombre por tabla',
      visual: 'etiqueta',
      analogy: 'No puede haber dos tablas con el mismo nombre. Si ya existe, la base te avisa.',
      comparison: cmp('CREATE TABLE mascotas (\n  id INTEGER PRIMARY KEY\n);', 'mascotas ya existe en esta base.', 'CREATE TABLE juegos (\n  id INTEGER PRIMARY KEY\n);', 'Un nombre nuevo.'),
      tip: 'Los nombres de tablas y columnas van sin espacios ni tildes: anio en vez de año.',
    },
    {
      title: '¿Y en MySQL?',
      visual: 'pantallas',
      analogy: 'Aquí está una de las pocas diferencias: en MySQL el id se pone solo con AUTO_INCREMENT, y para textos se suele usar VARCHAR con un largo máximo.',
      example: ex(code('CREATE TABLE libros (', '  id INT AUTO_INCREMENT PRIMARY KEY,', '  titulo VARCHAR(100),', '  paginas INT', ');'), [2, 'En SQLite: id INTEGER PRIMARY KEY'], [3, 'Texto de hasta 100 letras.']),
      tip: 'SELECT, WHERE, ORDER BY, INSERT, UPDATE, DELETE y JOIN se escriben igual en las dos.',
    },
  ],
  'q-join': [
    {
      title: 'Tablas que se conectan',
      visual: 'capas',
      analogy: 'En vez de escribir el nombre del dueño en cada mascota, la mascota guarda su número: dueno_id. Es como una etiqueta que dice «mi dueño es el 1».',
      syntaxParts: [part('mascotas.dueno_id', 'el número del dueño', 'Lo guarda cada mascota.', 'var'), part('duenos.id', 'el número de cada dueño', 'En la tabla duenos.', 'var')],
      terms: [term('tabla.columna', 'de qué tabla es la columna: duenos.nombre')],
    },
    {
      title: 'JOIN … ON',
      visual: 'flecha',
      analogy: 'JOIN junta cada mascota con la fila de su dueño. ON dice cómo se reconocen: el dueno_id de la mascota es igual al id del dueño.',
      syntaxParts: [
        part('FROM mascotas', 'empieza aquí', 'La primera tabla.', 'structure'),
        part('JOIN duenos', 'únela con', 'La segunda tabla.', 'action'),
        part('ON mascotas.dueno_id = duenos.id', 'así se conectan', 'Los números que coinciden.', 'operator'),
      ],
      example: ex(code('SELECT mascotas.nombre, duenos.nombre', 'FROM mascotas', 'JOIN duenos ON mascotas.dueno_id = duenos.id', "WHERE mascotas.especie = 'gato';"), [3, 'Cada mascota con su dueño.'], [4, 'Solo los gatos.']),
      exampleOutput: tabla(['nombre | nombre', 'Luna | Leo', 'Nube | Leo']),
    },
    {
      title: 'Di de qué tabla',
      visual: 'etiqueta',
      analogy: 'Las dos tablas tienen una columna nombre. Si escribes solo nombre, la base no sabe cuál; con mascotas.nombre o duenos.nombre queda claro.',
      comparison: cmp(
        'SELECT nombre FROM mascotas JOIN duenos ON mascotas.dueno_id = duenos.id;',
        '¿El nombre de cuál tabla? Error.',
        'SELECT duenos.nombre FROM mascotas JOIN duenos ON mascotas.dueno_id = duenos.id;',
        'tabla.columna: no hay dudas.',
      ),
      tip: 'Después del JOIN puedes seguir usando WHERE y ORDER BY, como siempre.',
    },
  ],
  'q-extra-join': [
    {
      title: 'La receta del JOIN',
      visual: 'receta',
      analogy: 'Copia la estructura de siempre y cambia solo lo que preguntan: qué columnas mostrar, qué filtrar y cómo ordenar.',
      syntaxParts: [
        part('SELECT tabla.columna', 'qué ver', 'Con el nombre de la tabla.', 'action'),
        part('FROM … JOIN … ON …', 'unir', 'Igual que en la lección.', 'structure'),
        part('WHERE …', 'filtrar', 'Opcional.', 'action'),
        part('ORDER BY …', 'ordenar', 'Opcional, al final.', 'action'),
      ],
    },
    {
      title: '¿De qué tabla es el dato?',
      visual: 'pregunta',
      analogy: 'El nombre de Kiwi está en mascotas y el nombre de su dueño, en duenos. Antes de escribir, piensa de qué tabla sale cada dato.',
      tip: 'Si la base se queja de una columna ambigua, agrégale el nombre de la tabla adelante.',
    },
  ],
  'q-jefe': [
    {
      title: 'Todo lo que ya sabes',
      visual: 'trofeo',
      analogy: 'La base de tu catálogo usa todas las piezas de la etapa: crear tablas, llenarlas, cambiarlas y unirlas. Ve paso a paso y ejecuta después de cada uno.',
      terms: [
        term('CREATE TABLE', 'crear una tabla con sus columnas'),
        term('INSERT / UPDATE / DELETE', 'agregar, cambiar y borrar filas'),
        term('SELECT … WHERE … ORDER BY', 'buscar, filtrar y ordenar'),
        term('JOIN … ON', 'unir dos tablas'),
      ],
      tip: 'Cada item guarda el id de su categoría en categoria_id, como las mascotas guardan el de su dueño.',
    },
  ],
}
