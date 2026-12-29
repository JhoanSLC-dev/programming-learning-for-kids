import { cmp, code, ex, out, part, term, type Cards } from './helpers'

/**
 * Etapa 4 · JavaScript: tarjetas "Aprende primero".
 * Consola (mode console): salida real del ejemplo (el test ejecuta los que no tocan la página).
 * Página (mode text): cómo queda la página después del ejemplo.
 * Cero adelantos: cada ejemplo usa solo lo ya presentado (tests/concept-order.test.ts).
 */
const PAGINA = 'Así queda la página'

export const CARDS_4: Cards = {
  // ── Primeros pasos ───────────────────────────────────────────
  'j-consola': [
    {
      title: 'app.js: órdenes para el navegador',
      visual: 'consola',
      analogy: 'JavaScript le da órdenes al navegador desde el archivo app.js. Las lee de arriba hacia abajo, como en PSeInt.',
      syntaxParts: [
        part('console.log', 'la orden', 'Como Escribir: muestra en la Consola.', 'action'),
        part('(', 'abre', 'Lo que quieres mostrar va entre paréntesis.', 'punctuation'),
        part('"¡Hola!"', 'el mensaje', 'Texto entre comillas.', 'string'),
        part(')', 'cierra', 'Siempre en pareja.', 'punctuation'),
      ],
      terms: [term('console.log(…)', 'mostrar algo en la Consola'), term('Consola', 'donde ves lo que piensa tu programa')],
      example: ex('console.log("¡Hola desde JavaScript!")'),
      exampleOutput: out(['¡Hola desde JavaScript!']),
    },
    {
      title: 'También hace cuentas',
      visual: 'operaciones',
      analogy: 'Sin comillas, console.log resuelve la cuenta antes de mostrarla. Con comillas, la muestra como texto.',
      example: ex(code('console.log(2 + 3)', 'console.log("2 + 3")')),
      exampleOutput: out(['5', '2 + 3']),
      comparison: cmp('console.log("Hola"', 'Falta el ) del final: error.', 'console.log("Hola")', 'Paréntesis que abre y que cierra.'),
    },
    {
      title: 'Comentarios con //',
      visual: 'receta',
      analogy: 'Como en PSeInt, una línea que empieza con // es una nota para ti: el navegador se la salta.',
      example: ex(code('// Mi primer programa', 'console.log("Listo")')),
      exampleOutput: out(['Listo']),
      tip: 'Cada console.log muestra un renglón nuevo en la Consola, como cada Escribir.',
    },
  ],
  'j-variables': [
    {
      title: 'let: una caja que puede cambiar',
      visual: 'caja',
      analogy: 'Como en PSeInt, una variable es una caja con nombre. let crea una caja cuyo contenido puede cambiar después. El = guarda, como la flecha <-.',
      syntaxParts: [
        part('let', 'crear', 'Una caja que puede cambiar.', 'action'),
        part('puntos', 'nombre', 'Sin espacios.', 'var'),
        part('=', 'guardar', 'Como <- en PSeInt.', 'operator'),
        part('10', 'valor', 'Lo que guarda.', 'number'),
      ],
      terms: [term('let', 'crea una caja que puede cambiar'), term('=', 'guardar en la caja')],
      example: ex(code('let puntos = 10', 'puntos = puntos + 5', 'console.log(puntos)'), [2, 'Toma 10, suma 5 y lo guarda otra vez.']),
      exampleOutput: out(['15']),
    },
    {
      title: 'const: una caja fija',
      visual: 'ficha',
      analogy: 'const crea una caja que no se puede volver a llenar. Úsala para lo que no cambia, como el nombre de un jugador.',
      syntaxParts: [
        part('const', 'crear fija', 'No se puede cambiar después.', 'action'),
        part('jugador', 'nombre', 'La etiqueta.', 'var'),
        part('= "Leo"', 'valor', 'Lo que guarda para siempre.', 'string'),
      ],
      terms: [term('const', 'crea una caja que no cambia')],
      example: ex(code('const jugador = "Leo"', 'console.log(jugador, "entró al juego")')),
      exampleOutput: out(['Leo entró al juego'], { caption: 'Con coma, console.log pone un espacio entre las piezas' }),
      comparison: cmp('const vidas = 3\nvidas = 2', 'Una caja const no se puede cambiar: error.', 'let vidas = 3\nvidas = 2', 'Si va a cambiar, usa let.'),
    },
    {
      title: 'Míralas en la Memoria',
      visual: 'flecha',
      analogy: 'En la pestaña Memoria ves cada caja con su valor. Los textos llevan comillas y los números no, igual que en PSeInt.',
      example: ex(code('let nivel = 1', 'nivel = nivel + 1', 'const nombre = "Mía"')),
      exampleOutput: out(['nivel = 2', 'nombre = "Mía"'], { mode: 'boxes', caption: 'Así quedan en la pestaña Memoria' }),
      comparison: cmp('let mi puntaje = 0', 'Un nombre con espacio: error.', 'let miPuntaje = 0', 'Junta las palabras: miPuntaje.'),
    },
  ],
  'j-operadores': [
    {
      title: '+ también une textos',
      visual: 'mensaje',
      analogy: 'Con textos, + los pega uno detrás de otro. Ojo: no agrega espacios, ponlos tú dentro de las comillas.',
      syntaxParts: [
        part('"Hola, "', 'texto', 'Con su espacio al final.', 'string'),
        part('+', 'unir', 'Pega los dos textos.', 'operator'),
        part('nombre', 'caja', 'Lo que tiene adentro.', 'var'),
      ],
      example: ex(code('const nombre = "Sol"', 'console.log("Hola, " + nombre)')),
      exampleOutput: out(['Hola, Sol']),
      comparison: cmp('console.log("Hola," + "Sol")', 'Sale Hola,Sol: falta el espacio.', 'console.log("Hola, " + "Sol")', 'El espacio va dentro de las comillas.'),
    },
    {
      title: 'Plantillas: cajas dentro del texto',
      visual: 'comillas',
      analogy: 'Con comillas invertidas ` ` puedes meter cajas dentro del texto con ${ }. Es más fácil que unir muchas piezas con +.',
      syntaxParts: [
        part('`', 'comilla invertida', 'Abre la plantilla.', 'punctuation'),
        part('Tengo ', 'texto', 'Se muestra tal cual.', 'string'),
        part('${edad}', 'hueco', 'Aquí va lo que guarda edad.', 'var'),
        part(' años`', 'texto y cierre', 'La plantilla termina con `.', 'string'),
      ],
      terms: [term('` `', 'comillas invertidas: texto con huecos'), term('${ }', 'hueco para una caja o una cuenta')],
      example: ex(code('const edad = 11', 'console.log(`Tengo ${edad} años`)')),
      exampleOutput: out(['Tengo 11 años']),
      comparison: cmp('console.log("Tengo ${edad} años")', 'Con comillas normales, ${edad} se muestra tal cual.', 'console.log(`Tengo ${edad} años`)', 'Con comillas invertidas se llena el hueco.'),
    },
    {
      title: '%: lo que sobra',
      visual: 'operaciones',
      analogy: '% es como MOD en PSeInt: da lo que sobra al dividir. 17 % 5 da 2.',
      syntaxParts: [
        part('17', 'número', 'Lo que repartes.', 'number'),
        part('%', 'resto', 'Lo que sobra.', 'operator'),
        part('5', 'entre', 'Entre cuántos.', 'number'),
      ],
      example: ex(code('console.log(17 % 5)', 'console.log(7 * 3)')),
      exampleOutput: out(['2', '21']),
      tip: 'La comilla invertida está en la tecla de al lado de la P o del 1, según tu teclado.',
    },
  ],
  'j-if': [
    {
      title: 'if: Si, en JavaScript',
      visual: 'camino',
      analogy: 'if es el Si de PSeInt: la condición va entre paréntesis y lo que se hace si es verdad, entre llaves { }.',
      syntaxParts: [
        part('if', 'si', 'Empieza la decisión.', 'action'),
        part('(edad >= 12)', 'condición', 'Entre paréntesis.', 'operator'),
        part('{ … }', 'entonces', 'Las llaves reemplazan a Entonces y FinSi.', 'punctuation'),
      ],
      terms: [term('if (…) { }', 'Si … Entonces … FinSi'), term('else { }', 'SiNo')],
      example: ex(code('let edad = 13', 'if (edad >= 12) {', '  console.log("Puedes subir")', '}')),
      exampleOutput: out(['Puedes subir']),
    },
    {
      title: 'else: el otro camino',
      visual: 'camino',
      analogy: 'else es el SiNo: se hace cuando la condición es falsa. Va justo después de la llave que cierra el if.',
      example: ex(code('let puntos = 40', 'if (puntos > 100) {', '  console.log("¡Récord!")', '} else {', '  console.log("Sigue intentando")', '}')),
      exampleOutput: out(['Sigue intentando']),
      comparison: cmp('if puntos > 100 {\n  console.log("¡Récord!")\n}', 'La condición sin paréntesis: error.', 'if (puntos > 100) {\n  console.log("¡Récord!")\n}', 'La condición, entre paréntesis.'),
    },
    {
      title: '=== pregunta, = guarda',
      visual: 'logica',
      analogy: 'En JavaScript, = guarda en una caja y === pregunta si dos cosas son iguales. Dentro de un if casi siempre quieres ===.',
      syntaxParts: [
        part('=', 'guardar', 'Mete un valor en la caja.', 'operator'),
        part('===', '¿son iguales?', 'Compara, no guarda.', 'operator'),
      ],
      example: ex(code('const color = "azul"', 'if (color === "azul") {', '  console.log("¡Mi favorito!")', '}')),
      exampleOutput: out(['¡Mi favorito!']),
      comparison: cmp('if (color = "rojo") {', 'Con un solo =, guarda "rojo" en vez de preguntar.', 'if (color === "rojo") {', 'Con ===, pregunta.'),
    },
  ],
  'j-debug-tienda': [
    {
      title: 'Mayúsculas que importan',
      visual: 'lupa',
      analogy: 'Para JavaScript, Puntos y puntos son nombres distintos. Si una letra cambia, la caja no se encuentra y la Consola avisa qué nombre no conoce.',
      comparison: cmp('let precioJugo = 20\nconsole.log(preciojugo)', 'preciojugo no existe: la caja se llama precioJugo.', 'let precioJugo = 20\nconsole.log(precioJugo)', 'Mismo nombre, letra por letra.'),
      tip: 'El Traductor te dice el nombre que no reconoce. Búscalo en tu código y compáralo con el let que crea la caja.',
    },
    {
      title: 'Un error a la vez',
      visual: 'consola',
      analogy: 'JavaScript se detiene en el primer error. Cuando lo arregles, ejecuta otra vez: puede aparecer el siguiente.',
      tip: 'Escribe los nombres siempre igual: si empezaste con miNombre, sigue con miNombre.',
    },
  ],
  'j-extra-par': [
    {
      title: 'El resto dice la verdad',
      visual: 'operaciones',
      analogy: 'Un número es par si al dividirlo entre 2 no sobra nada: n % 2 === 0.',
      example: ex(code('let n = 9', 'if (n % 3 === 0) {', '  console.log("Se reparte en 3 sin que sobre")', '}')),
      exampleOutput: out(['Se reparte en 3 sin que sobre']),
    },
    {
      title: 'Los dos caminos',
      visual: 'camino',
      analogy: 'Con if … else siempre se muestra uno de los dos mensajes.',
      tip: 'Cambia el número de n y ejecuta otra vez para probar los dos caminos.',
    },
  ],

  // ── Recetas, listas y fichas ─────────────────────────────────
  'j-funciones': [
    {
      title: 'Una receta con nombre',
      visual: 'receta',
      analogy: 'Una función es una receta con nombre: la escribes una vez y la usas muchas. Es como el SubProceso de PSeInt.',
      syntaxParts: [
        part('function', 'crear', 'Empieza la receta.', 'action'),
        part('saludar', 'nombre', 'Cómo se llama.', 'var'),
        part('(nombre)', 'lo que recibe', 'Un dato para usar adentro.', 'var'),
        part('{ … }', 'los pasos', 'Lo que hace.', 'punctuation'),
      ],
      terms: [term('función', 'una receta con nombre que puedes usar muchas veces')],
      example: ex(code('function saludar(nombre) {', '  return "¡Hola, " + nombre + "!"', '}', 'console.log(saludar("Mía"))', 'console.log(saludar("Leo"))')),
      exampleOutput: out(['¡Hola, Mía!', '¡Hola, Leo!']),
    },
    {
      title: 'return: lo que entrega',
      visual: 'maquina',
      analogy: 'return entrega el resultado a quien usó la función, como la máquina que devuelve algo en PSeInt.',
      syntaxParts: [
        part('return', 'devolver', 'Entrega el resultado y termina.', 'action'),
        part('n * 3', 'el resultado', 'Lo que entrega.', 'number'),
      ],
      example: ex(code('function triple(n) {', '  return n * 3', '}', 'console.log(triple(7))')),
      exampleOutput: out(['21']),
      comparison: cmp('function triple(n) {\n  n * 3\n}\nconsole.log(triple(7))', 'Sin return calcula, pero no entrega nada: sale undefined.', 'function triple(n) {\n  return n * 3\n}\nconsole.log(triple(7))', 'return entrega 21.'),
    },
    {
      title: 'Usarla: nombre y paréntesis',
      visual: 'flecha',
      analogy: 'Para usar una función escribe su nombre y, entre paréntesis, el dato que le das.',
      comparison: cmp('console.log(triple)', 'Sin paréntesis no se usa la función.', 'console.log(triple(4))', 'Con el dato entre paréntesis: da 12.'),
      tip: 'Una función nueva se escribe igual que una que ya funciona: copia la forma y cambia el nombre y la cuenta.',
    },
  ],
  'j-arreglos': [
    {
      title: 'Un tren de vagones',
      visual: 'lista',
      analogy: 'Un arreglo es una lista en orden, como un tren: cada vagón guarda una cosa. Va entre corchetes [ ], con comas entre los elementos.',
      syntaxParts: [
        part('const mochila', 'la caja', 'Guarda toda la lista.', 'var'),
        part('= [', 'abre', 'Empieza la lista.', 'punctuation'),
        part('"lápiz", "regla"', 'los elementos', 'Separados por comas.', 'string'),
        part(']', 'cierra', 'Termina la lista.', 'punctuation'),
      ],
      terms: [term('arreglo [ ]', 'una lista de cosas en orden')],
      example: ex(code('const frutas = ["pera", "uva", "kiwi"]', 'console.log(frutas[0])', 'console.log(frutas[2])'), [2, 'El primero está en la posición 0.']),
      exampleOutput: out(['pera', 'kiwi']),
    },
    {
      title: 'Las posiciones empiezan en 0',
      visual: 'contador',
      analogy: 'El primer vagón es el 0, el segundo el 1, el tercero el 2. Para leer uno, escribe su posición entre corchetes.',
      comparison: cmp('const frutas = ["pera", "uva"]\nconsole.log(frutas[2])', 'No hay posición 2: sale undefined.', 'const frutas = ["pera", "uva"]\nconsole.log(frutas[1])', 'La segunda es la posición 1: uva.'),
    },
    {
      title: 'length cuenta, push agrega',
      visual: 'lista',
      analogy: 'length dice cuántas cosas hay en la lista y push agrega una al final.',
      syntaxParts: [
        part('frutas.length', 'cuántas', 'El largo de la lista.', 'number'),
        part('frutas.push("mango")', 'agregar', 'Un vagón más al final.', 'structure'),
      ],
      example: ex(code('const frutas = ["pera", "uva"]', 'console.log(frutas.length)', 'frutas.push("mango")', 'console.log(frutas.length)')),
      exampleOutput: out(['2', '3']),
      tip: 'Mira la pestaña Memoria: verás el tren crecer con cada push.',
    },
  ],
  'j-ciclos': [
    {
      title: 'Uno por uno con forEach',
      visual: 'bucle',
      analogy: 'forEach recorre el arreglo y hace lo mismo con cada elemento, como un Para que pasa por cada vagón del tren.',
      syntaxParts: [
        part('invitados.forEach', 'recorrer', 'Por cada elemento de la lista…', 'structure'),
        part('(function (invitado)', 'cada uno', 'invitado es el elemento de esta vuelta.', 'var'),
        part('{ … })', 'qué hacer', 'Se repite por cada elemento.', 'punctuation'),
      ],
      terms: [term('forEach', 'hacer algo con cada elemento de la lista')],
      example: ex(code('const invitados = ["Ana", "Leo"]', 'invitados.forEach(function (invitado) {', '  console.log("Bienvenida, " + invitado)', '})')),
      exampleOutput: out(['Bienvenida, Ana', 'Bienvenida, Leo']),
    },
    {
      title: 'El nombre de cada vuelta',
      visual: 'contador',
      analogy: 'El nombre entre los paréntesis de function lo eliges tú: es la caja que guarda el elemento de la vuelta.',
      comparison: cmp('colores.forEach(function (color) {\n  console.log(colores)\n})', 'Muestra la lista entera en cada vuelta.', 'colores.forEach(function (color) {\n  console.log(color)\n})', 'Muestra un color por vuelta.'),
    },
    {
      title: 'Cerrar con })',
      visual: 'marco',
      analogy: 'forEach termina con }) : la llave cierra la función y el paréntesis cierra forEach.',
      comparison: cmp('lista.forEach(function (x) {\n  console.log(x)\n}', 'Falta el ) final: error.', 'lista.forEach(function (x) {\n  console.log(x)\n})', 'Llave y paréntesis.'),
      tip: 'Usa invitados.length para decir cuántos hay, fuera del forEach.',
    },
  ],
  'j-objetos': [
    {
      title: 'Una ficha con datos',
      visual: 'ficha',
      analogy: 'Un objeto es una ficha que guarda varios datos juntos. Cada dato tiene su nombre (la clave) y su valor.',
      syntaxParts: [
        part('{', 'abre la ficha', '', 'punctuation'),
        part('nombre', 'clave', 'El nombre del dato.', 'var'),
        part(': "Nube"', 'valor', 'Después de los dos puntos.', 'string'),
        part(',', 'coma', 'Separa un dato del siguiente.', 'punctuation'),
        part('}', 'cierra la ficha', '', 'punctuation'),
      ],
      terms: [term('objeto { }', 'una ficha con datos'), term('clave: valor', 'el nombre de un dato y lo que guarda')],
      example: ex(code('const gato = {', '  nombre: "Nube",', '  edad: 2,', '}', 'console.log(gato.nombre)')),
      exampleOutput: out(['Nube']),
    },
    {
      title: 'Leer y cambiar con el punto',
      visual: 'flecha',
      analogy: 'ficha.clave lee un dato. Con = lo cambias, igual que una caja.',
      syntaxParts: [
        part('gato', 'la ficha', '', 'var'),
        part('.', 'punto', 'Entra a la ficha.', 'punctuation'),
        part('edad', 'la clave', 'El dato que quieres.', 'var'),
      ],
      example: ex(code('const gato = { nombre: "Nube", edad: 2 }', 'gato.edad = gato.edad + 1', 'console.log(gato.edad)')),
      exampleOutput: out(['3']),
      comparison: cmp('const gato = { nombre: "Nube" edad: 2 }', 'Falta la coma entre los datos: error.', 'const gato = { nombre: "Nube", edad: 2 }', 'Una coma después de cada dato.'),
    },
    {
      title: 'Agregar un dato nuevo',
      visual: 'ficha',
      analogy: 'Para agregar un dato a la ficha, escribe una línea más dentro de las llaves con su clave y su valor.',
      example: ex(code('const gato = {', '  nombre: "Nube",', '  color: "gris",', '}', 'console.log(gato.color)')),
      exampleOutput: out(['gris']),
      tip: 'Las claves van sin comillas y sin espacios; los textos de los valores, con comillas.',
    },
  ],
  'j-arreglo-objetos': [
    {
      title: 'Una pila de fichas',
      visual: 'lista',
      analogy: 'Un arreglo puede guardar fichas: cada elemento es un objeto. Con forEach recorres la pila, ficha por ficha.',
      example: ex(code('const pelis = [', '  { titulo: "Coco", minutos: 105 },', '  { titulo: "Up", minutos: 96 },', ']', 'pelis.forEach(function (peli) {', '  console.log(peli.titulo + ": " + peli.minutos)', '})')),
      exampleOutput: out(['Coco: 105', 'Up: 96']),
    },
    {
      title: 'Sumar dentro del forEach',
      visual: 'bucle',
      analogy: 'Como el acumulador de PSeInt: una caja total empieza en 0 antes del forEach y en cada vuelta le sumas algo.',
      example: ex(code('const pelis = [{ minutos: 105 }, { minutos: 96 }]', 'let total = 0', 'pelis.forEach(function (peli) {', '  total = total + peli.minutos', '})', 'console.log(total)')),
      exampleOutput: out(['201']),
      comparison: cmp('pelis.forEach(function (peli) {\n  let total = 0\n  total = total + peli.minutos\n})', 'total se crea en cada vuelta: vuelve a 0.', 'let total = 0\npelis.forEach(function (peli) {\n  total = total + peli.minutos\n})', 'total se crea una vez, antes.'),
    },
  ],
  'j-extra-boletin': [
    {
      title: 'Todo junto',
      visual: 'maquina',
      analogy: 'Una función puede recibir un arreglo, recorrerlo con forEach para sumar y devolver el resultado con return.',
      example: ex(code('function contar(lista) {', '  let suma = 0', '  lista.forEach(function (n) {', '    suma = suma + n', '  })', '  return suma', '}', 'console.log(contar([1, 2, 3]))')),
      exampleOutput: out(['6']),
    },
    {
      title: 'Promedio = suma ÷ cantidad',
      visual: 'operaciones',
      analogy: 'Para el promedio, divide la suma entre cuántas notas hay: lista.length.',
      tip: 'Prueba con notas fáciles, como 8, 9 y 10: el promedio debe dar 9.',
    },
  ],

  // ── Conectar con tu página ───────────────────────────────────
  'j-dom-texto': [
    {
      title: 'JavaScript toca tu página',
      visual: 'flecha',
      analogy: 'document es tu página. document.querySelector busca un elemento, como un dedo que señala: "#titulo" busca el que tiene id="titulo".',
      syntaxParts: [
        part('document', 'tu página', 'Todo el HTML.', 'var'),
        part('.querySelector', 'buscar', 'Encuentra el primero que coincide.', 'structure'),
        part('("#titulo")', 'qué buscar', 'Como en CSS: # para id.', 'string'),
      ],
      terms: [term('querySelector', 'buscar un elemento de la página'), term('"#id"', 'elegir por id, como en CSS')],
      example: ex(code('const titulo = document.querySelector("#titulo")', 'titulo.textContent = "¡Hola, mundo!"')),
      exampleOutput: out(['<h1 id="titulo">¡Hola, mundo!</h1>'], { mode: 'text', caption: PAGINA }),
    },
    {
      title: 'textContent: el texto de adentro',
      visual: 'etiqueta',
      analogy: 'textContent es el texto que está dentro del elemento. Si guardas uno nuevo con =, la página cambia al instante.',
      syntaxParts: [
        part('mensaje', 'el elemento', 'El que buscaste.', 'var'),
        part('.textContent', 'su texto', 'Lo que dice adentro.', 'structure'),
        part('= "Listo"', 'nuevo texto', 'Reemplaza al anterior.', 'string'),
      ],
      example: ex(code('const mensaje = document.querySelector("#mensaje")', 'mensaje.textContent = "Listo"')),
      exampleOutput: out(['<p id="mensaje">Listo</p>'], { mode: 'text', caption: PAGINA }),
      comparison: cmp('document.querySelector("titulo")', 'Sin #, busca una etiqueta <titulo> que no existe.', 'document.querySelector("#titulo")', 'Con #, busca el id titulo.'),
    },
    {
      title: 'Buscar y guardar en una caja',
      visual: 'caja',
      analogy: 'Guarda lo que encontraste en una caja const: así puedes usarlo varias veces sin buscarlo de nuevo.',
      comparison: cmp('const aviso = document.querySelector("#aviso")\nAviso.textContent = "Hola"', 'Aviso con mayúscula no es la caja aviso.', 'const aviso = document.querySelector("#aviso")\naviso.textContent = "Hola"', 'El mismo nombre de la caja.'),
      tip: 'Mira el HTML de la lección para saber qué ids existen.',
    },
  ],
  'j-classlist': [
    {
      title: 'Ponerle y quitarle ropa',
      visual: 'pincel',
      analogy: 'Las clases de CSS son como ropa: classList.add le pone una y classList.remove se la quita. El CSS ya sabe cómo se ve cada clase.',
      syntaxParts: [
        part('aviso', 'el elemento', '', 'var'),
        part('.classList', 'sus clases', 'La lista de clases del elemento.', 'structure'),
        part('.add("oscuro")', 'poner', 'Agrega la clase.', 'action'),
      ],
      terms: [term('classList.add', 'poner una clase'), term('classList.remove', 'quitar una clase')],
      example: ex(code('const aviso = document.querySelector("#aviso")', 'aviso.classList.add("oscuro")')),
      exampleOutput: out(['<p id="aviso" class="oscuro">…</p>'], { mode: 'text', caption: PAGINA }),
    },
    {
      title: 'Quitar una clase',
      visual: 'pincel',
      analogy: 'remove quita la clase y el elemento vuelve a verse como antes.',
      example: ex(code('const caja = document.querySelector("#caja")', 'caja.classList.remove("grande")')),
      exampleOutput: out(['<div id="caja">…</div>'], { mode: 'text', caption: 'Ya no tiene la clase grande' }),
      comparison: cmp('caja.classList.add(".grande")', 'El punto es solo para CSS: aquí va el nombre solo.', 'caja.classList.add("grande")', 'El nombre de la clase, sin punto.'),
    },
    {
      title: 'La clase existe en el CSS',
      visual: 'capas',
      analogy: 'classList no inventa estilos: solo pone o quita clases que ya están en styles.css.',
      tip: 'Si nada cambia, mira el CSS de la lección: el nombre de la clase debe ser igual, letra por letra.',
    },
  ],
  'j-eventos': [
    {
      title: 'Escuchar un clic',
      visual: 'clic',
      analogy: 'Un evento es algo que pasa en la página, como un clic. addEventListener le dice a un botón qué hacer cuando lo tocan.',
      syntaxParts: [
        part('boton', 'quién escucha', 'El elemento.', 'var'),
        part('.addEventListener', 'escuchar', 'Espera a que pase algo.', 'structure'),
        part('("click",', 'qué evento', 'El clic.', 'string'),
        part('function () { … })', 'qué hacer', 'Se hace en cada clic.', 'action'),
      ],
      terms: [term('evento', 'algo que pasa: un clic, escribir, enviar'), term('addEventListener', 'qué hacer cuando pasa')],
      example: ex(code('const boton = document.querySelector("#saludo")', 'const texto = document.querySelector("#texto")', 'boton.addEventListener("click", function () {', '  texto.textContent = "¡Hola!"', '})')),
      exampleOutput: out(['Antes del clic: (vacío)', 'Después del clic: ¡Hola!'], { mode: 'text', caption: PAGINA }),
    },
    {
      title: 'Una caja que recuerda los clics',
      visual: 'contador',
      analogy: 'Una caja let fuera de la función guarda la cuenta. Cada clic le suma 1 y muestra el nuevo número.',
      example: ex(code('let clics = 0', 'boton.addEventListener("click", function () {', '  clics = clics + 1', '  texto.textContent = "Clics: " + clics', '})')),
      exampleOutput: out(['Después de 3 clics: Clics: 3'], { mode: 'text', caption: PAGINA }),
      comparison: cmp('boton.addEventListener("click", function () {\n  let clics = 0\n  clics = clics + 1\n})', 'La caja se crea en cada clic: siempre vale 1.', 'let clics = 0\nboton.addEventListener("click", function () {\n  clics = clics + 1\n})', 'Se crea una vez, afuera.'),
    },
    {
      title: '"click", bien escrito',
      visual: 'lupa',
      analogy: 'El nombre del evento va en inglés y entre comillas. Si tiene una letra mal, no hay error: simplemente nunca pasa.',
      comparison: cmp('boton.addEventListener("clic", function () {', 'clic en español: ese evento no existe.', 'boton.addEventListener("click", function () {', 'click, en inglés.'),
    },
  ],
  'j-formularios': [
    {
      title: 'El evento submit',
      visual: 'formulario',
      analogy: 'Cuando alguien envía un formulario pasa el evento "submit". Con preventDefault evitas que la página se recargue y se pierda todo.',
      syntaxParts: [
        part('formulario.addEventListener', 'escuchar', 'En el formulario.', 'structure'),
        part('("submit",', 'al enviar', 'El evento de enviar.', 'string'),
        part('evento.preventDefault()', 'no recargar', 'La página se queda como está.', 'action'),
      ],
      terms: [term('submit', 'el evento de enviar un formulario'), term('preventDefault()', 'no hacer lo de siempre (recargar)')],
      example: ex(code('formulario.addEventListener("submit", function (evento) {', '  evento.preventDefault()', '  console.log("¡Enviado!")', '})')),
      exampleOutput: out(['¡Enviado!'], { caption: 'Consola, al enviar' }),
    },
    {
      title: 'value: lo que escribieron',
      visual: 'pregunta',
      analogy: 'campo.value es lo que la persona escribió en el campo, como Leer en PSeInt. Léelo dentro del submit, cuando ya escribieron.',
      syntaxParts: [
        part('campo', 'el input', 'Lo buscaste con querySelector.', 'var'),
        part('.value', 'lo escrito', 'El texto del campo.', 'structure'),
      ],
      example: ex(code('formulario.addEventListener("submit", function (evento) {', '  evento.preventDefault()', '  respuesta.textContent = "Te gusta: " + campo.value', '})')),
      exampleOutput: out(['Te gusta: pizza'], { mode: 'text', inputs: ['pizza'], caption: PAGINA }),
      comparison: cmp('const comida = campo.value\nformulario.addEventListener("submit", function (evento) {', 'Se lee al cargar, cuando el campo todavía está vacío.', 'formulario.addEventListener("submit", function (evento) {\n  const comida = campo.value', 'Se lee al enviar.'),
    },
    {
      title: 'Sin preventDefault, todo se borra',
      visual: 'lupa',
      analogy: 'Al enviar, el navegador recarga la página por su cuenta. preventDefault lo evita.',
      comparison: cmp('formulario.addEventListener("submit", function (evento) {\n  respuesta.textContent = campo.value\n})', 'La página se recarga y el mensaje desaparece.', 'formulario.addEventListener("submit", function (evento) {\n  evento.preventDefault()\n  respuesta.textContent = campo.value\n})', 'Primero preventDefault.'),
    },
  ],
  'j-debug-boton': [
    {
      title: 'Errores que no hacen ruido',
      visual: 'lupa',
      analogy: 'Algunos errores sí avisan en la Consola (buscaste algo que no está). Otros son silenciosos: el código corre, pero el evento nunca pasa.',
      comparison: cmp('document.querySelector("enviar")', 'Busca la etiqueta <enviar>: no existe.', 'document.querySelector("#enviar")', 'Busca el id enviar.'),
      tip: 'Compara el selector con el id del HTML de la lección, letra por letra.',
    },
    {
      title: 'Nombres de eventos en inglés',
      visual: 'clic',
      analogy: 'Si el evento está mal escrito no hay error en la Consola: el botón simplemente no reacciona. Revisa la palabra entre comillas.',
      comparison: cmp('campo.addEventListener("imput", function () {', 'imput no existe: no pasa nada al escribir.', 'campo.addEventListener("input", function () {', 'input, bien escrito.'),
    },
  ],
  'j-extra-contador': [
    {
      title: 'Una caja que crece con cada clic',
      visual: 'clic',
      analogy: 'La cuenta vive en una caja let. En cada clic: súmale 1 y muestra la caja en la página.',
      example: ex(code('let vidas = 3', 'boton.addEventListener("click", function () {', '  vidas = vidas - 1', '  texto.textContent = vidas', '})')),
      exampleOutput: out(['Después de 1 clic: 2'], { mode: 'text', caption: PAGINA }),
    },
    {
      title: 'Mostrar después de sumar',
      visual: 'contador',
      analogy: 'El orden importa: primero cambia la caja y después muéstrala. Si la muestras antes, la página va un clic atrasada.',
      tip: 'Mira la pestaña Memoria mientras haces clic: verás la caja cambiar.',
    },
  ],

  // ── Tu catálogo interactivo ──────────────────────────────────
  'j-listas': [
    {
      title: 'De la Memoria a la página',
      visual: 'lista',
      analogy: 'Para que un arreglo se vea en la página, por cada elemento creas un <li> nuevo, le pones texto y lo agregas a la lista.',
      syntaxParts: [
        part('document.createElement("li")', 'crear', 'Un <li> nuevo, todavía invisible.', 'structure'),
        part('li.textContent = …', 'llenarlo', 'Le pone su texto.', 'var'),
        part('lista.append(li)', 'agregarlo', 'Ahora sí aparece.', 'action'),
      ],
      terms: [term('createElement', 'crear una etiqueta nueva'), term('append', 'poner un elemento dentro de otro')],
      example: ex(code('const lista = document.querySelector("#lista")', 'const li = document.createElement("li")', 'li.textContent = "Matilda"', 'lista.append(li)')),
      exampleOutput: out(['<ul id="lista">', '  <li>Matilda</li>', '</ul>'], { mode: 'text', caption: PAGINA }),
    },
    {
      title: 'Un <li> por cada elemento',
      visual: 'bucle',
      analogy: 'Dentro del forEach se crea un <li> en cada vuelta: así hay uno por cada elemento del arreglo.',
      example: ex(code('const colores = ["rojo", "azul"]', 'colores.forEach(function (color) {', '  const li = document.createElement("li")', '  li.textContent = color', '  lista.append(li)', '})')),
      exampleOutput: out(['<ul id="lista">', '  <li>rojo</li>', '  <li>azul</li>', '</ul>'], { mode: 'text', caption: PAGINA }),
      comparison: cmp('const li = document.createElement("li")\ncolores.forEach(function (color) {\n  li.textContent = color\n  lista.append(li)\n})', 'Un solo <li> para todos: queda solo el último.', 'colores.forEach(function (color) {\n  const li = document.createElement("li")\n  li.textContent = color\n  lista.append(li)\n})', 'Un <li> nuevo en cada vuelta.'),
    },
    {
      title: 'Texto con varios datos',
      visual: 'ficha',
      analogy: 'Si cada elemento es una ficha, arma el texto del <li> con sus claves: libro.titulo, libro.autor…',
      tip: 'Para agregar una clave a todas las fichas, escríbela en cada objeto del arreglo.',
    },
  ],
  'j-agregar': [
    {
      title: 'La lista crece',
      visual: 'lista',
      analogy: 'Al enviar el formulario: agrega lo escrito al arreglo con push y vuelve a dibujar la lista. El arreglo manda; la página lo muestra.',
      example: ex(code('formulario.addEventListener("submit", function (evento) {', '  evento.preventDefault()', '  juegos.push(campo.value)', '  dibujar()', '})')),
      exampleOutput: out(['juegos = ["ajedrez", "damas"]'], { mode: 'text', inputs: ['damas'], caption: 'Así queda el arreglo en la Memoria' }),
    },
    {
      title: 'Borrar antes de volver a dibujar',
      visual: 'capas',
      analogy: 'dibujar empieza con lista.innerHTML = "" para vaciar la lista. Si no, cada vez se repetirían todos los elementos.',
      comparison: cmp('juegos.push(campo.value)', 'El arreglo cambió, pero la página todavía no.', 'juegos.push(campo.value)\ndibujar()', 'Después de cambiar el arreglo, vuelve a dibujar.'),
    },
  ],
  'j-filtros': [
    {
      title: 'filter: un colador',
      visual: 'pregunta',
      analogy: 'filter es como un colador: pasa cada elemento por una pregunta y arma un arreglo nuevo solo con los que responden sí.',
      syntaxParts: [
        part('mascotas.filter', 'colar', 'Revisa cada elemento.', 'structure'),
        part('(function (m) {', 'cada uno', 'm es el elemento de la vuelta.', 'var'),
        part('return m.especie === "gato"', 'la pregunta', 'true = se queda; false = se va.', 'operator'),
        part('})', 'cierra', '', 'punctuation'),
      ],
      terms: [term('filter', 'un arreglo nuevo con los que cumplen la condición')],
      example: ex(code('const numeros = [3, 8, 12, 5]', 'const grandes = numeros.filter(function (n) {', '  return n > 6', '})', 'console.log(grandes.length)')),
      exampleOutput: out(['2'], { caption: 'Se quedaron 8 y 12' }),
    },
    {
      title: 'El original no cambia',
      visual: 'lista',
      analogy: 'filter no borra nada: deja el arreglo original igual y te entrega uno nuevo.',
      example: ex(code('const numeros = [3, 8, 12, 5]', 'const grandes = numeros.filter(function (n) {', '  return n > 6', '})', 'console.log(numeros.length)')),
      exampleOutput: out(['4']),
      comparison: cmp('numeros.filter(function (n) {\n  n > 6\n})', 'Sin return, nadie pasa el colador: queda vacío.', 'numeros.filter(function (n) {\n  return n > 6\n})', 'return responde la pregunta.'),
    },
    {
      title: 'El evento input',
      visual: 'clic',
      analogy: '"input" pasa cada vez que escriben una letra en el campo. Así el buscador filtra mientras escribes.',
      tip: 'Un buscador con el campo vacío debería mostrar todo: piensa qué pasa con "" en tu pregunta.',
    },
  ],
  'j-eliminar': [
    {
      title: 'Quitar del arreglo',
      visual: 'lista',
      analogy: 'splice(posicion, 1) quita un elemento del arreglo: desde esa posición, 1 elemento.',
      syntaxParts: [
        part('tareas.splice', 'quitar', 'Saca elementos del arreglo.', 'structure'),
        part('(posicion,', 'desde dónde', 'La posición del que quitas.', 'number'),
        part('1)', 'cuántos', 'Uno solo.', 'number'),
      ],
      example: ex(code('const letras = ["a", "b", "c"]', 'letras.splice(1, 1)', 'console.log(letras.length)', 'console.log(letras[1])')),
      exampleOutput: out(['2', 'c'], { caption: 'Se fue la "b"' }),
    },
    {
      title: 'Y vuelve a dibujar',
      visual: 'capas',
      analogy: 'Igual que al agregar: después de cambiar el arreglo, llama a dibujar() para que la página lo muestre.',
      comparison: cmp('letras.splice(1)', 'Sin el 1 de cuántos, borra desde ahí hasta el final.', 'letras.splice(1, 1)', 'Solo uno.'),
    },
  ],
  'j-debug-album': [
    {
      title: 'Buscaste algo que no está',
      visual: 'lupa',
      analogy: 'Si querySelector no encuentra nada, la caja guarda null. Al usarla después, la Consola avisa: "no se puede leer…". El problema está en el selector.',
      comparison: cmp('document.querySelector("#mnu")', 'Una letra de menos: no existe ningún #mnu.', 'document.querySelector("#menu")', 'Igual que el id del HTML.'),
      tip: 'Abre el HTML de la lección y copia el id tal cual.',
    },
    {
      title: '¿Lleva #?',
      visual: 'etiqueta',
      analogy: 'Para buscar por id hace falta el # adelante, como en CSS. Sin él, busca una etiqueta con ese nombre.',
      comparison: cmp('document.querySelector("puntaje")', 'Busca una etiqueta <puntaje>.', 'document.querySelector("#puntaje")', 'Busca el id puntaje.'),
    },
  ],
  'j-extra-compras': [
    {
      title: 'Dibujar y sumar a la vez',
      visual: 'lista',
      analogy: 'En el mismo forEach puedes crear cada <li> y sumar su precio a una caja total.',
      example: ex(code('let total = 0', 'gastos.forEach(function (g) {', '  total = total + g.precio', '})', 'totalTexto.textContent = "Total: " + total')),
      exampleOutput: out(['Total: 9'], { mode: 'text', caption: PAGINA }),
    },
    {
      title: 'El total, al final',
      visual: 'contador',
      analogy: 'Muestra el total después del forEach, cuando ya sumaste todo.',
      tip: 'Revisa en la Memoria cuánto vale total al terminar.',
    },
  ],

  // ── Memoria en el navegador ──────────────────────────────────
  'j-json': [
    {
      title: 'JSON: objetos hechos texto',
      visual: 'comillas',
      analogy: 'JSON es una forma de escribir objetos y arreglos como texto, para guardarlos o enviarlos. Las claves van entre comillas.',
      syntaxParts: [
        part('JSON.stringify', 'a texto', 'Convierte el objeto en texto.', 'structure'),
        part('(mascota)', 'qué convertir', 'Un objeto o un arreglo.', 'var'),
      ],
      terms: [term('JSON', 'objetos y arreglos escritos como texto')],
      example: ex(code('const mascota = { nombre: "Nube", edad: 2 }', 'const texto = JSON.stringify(mascota)', 'console.log(texto)')),
      exampleOutput: out(['{"nombre":"Nube","edad":2}']),
    },
    {
      title: 'De vuelta a objeto',
      visual: 'flecha',
      analogy: 'JSON.parse hace el viaje de regreso: convierte el texto en objeto otra vez, para leer sus datos con el punto.',
      syntaxParts: [
        part('JSON.parse', 'a objeto', 'Convierte el texto en objeto.', 'structure'),
        part('(texto)', 'qué convertir', 'Un texto en JSON.', 'var'),
      ],
      example: ex(code('const texto = \'{"nombre":"Nube"}\'', 'const mascota = JSON.parse(texto)', 'console.log(mascota.nombre)')),
      exampleOutput: out(['Nube']),
      comparison: cmp('const texto = JSON.stringify({ nombre: "Nube" })\nconsole.log(texto.nombre)', 'Un texto no tiene claves: sale undefined.', 'const texto = JSON.stringify({ nombre: "Nube" })\nconsole.log(JSON.parse(texto).nombre)', 'Primero parse, después el punto.'),
    },
    {
      title: '¿Texto u objeto?',
      visual: 'pregunta',
      analogy: 'typeof te dice qué tipo de dato hay en una caja: "string" es texto y "object" es un objeto.',
      example: ex(code('const texto = JSON.stringify({ a: 1 })', 'console.log(typeof texto)')),
      exampleOutput: out(['string']),
      tip: 'Los arreglos también se convierten: JSON.stringify(["a", "b"]) da ["a","b"].',
    },
  ],
  'j-localstorage': [
    {
      title: 'Una memoria que no olvida',
      visual: 'caja',
      analogy: 'Al recargar la página, las cajas de app.js empiezan de cero. localStorage es una memoria del navegador que guarda textos con una clave y los recuerda.',
      syntaxParts: [
        part('localStorage.setItem', 'guardar', 'Escribe en la memoria.', 'structure'),
        part('("visitas",', 'la clave', 'El nombre de lo que guardas.', 'string'),
        part('visitas)', 'el valor', 'Se guarda como texto.', 'var'),
      ],
      terms: [term('localStorage', 'memoria del navegador que dura al recargar'), term('clave', 'el nombre con el que guardas y lees')],
      example: ex(code('localStorage.setItem("color", "verde")', 'console.log(localStorage.getItem("color"))')),
      exampleOutput: out(['verde']),
    },
    {
      title: 'Leer lo guardado',
      visual: 'flecha',
      analogy: 'getItem lee lo que se guardó con esa clave. Si nunca se guardó nada, devuelve null; por eso se usa || para dar un valor inicial.',
      syntaxParts: [
        part('localStorage.getItem("visitas")', 'leer', 'Lo guardado, como texto.', 'structure'),
        part('|| 0', 'si no hay nada', 'Usa 0.', 'number'),
      ],
      example: ex(code('const puntos = Number(localStorage.getItem("puntos") || 0)', 'console.log(puntos)'), [1, 'Number convierte el texto en número.']),
      exampleOutput: out(['0'], { caption: 'La primera vez, sin nada guardado' }),
      comparison: cmp('localStorage.setItem("puntos", 5)\nconsole.log(localStorage.getItem("puntos") + 1)', 'Lo guardado es texto: sale 51.', 'localStorage.setItem("puntos", 5)\nconsole.log(Number(localStorage.getItem("puntos")) + 1)', 'Con Number: sale 6.'),
    },
    {
      title: 'Listas en localStorage',
      visual: 'comillas',
      analogy: 'localStorage solo guarda texto. Para guardar un arreglo, conviértelo con JSON.stringify; para leerlo, con JSON.parse.',
      example: ex(code('localStorage.setItem("lista", JSON.stringify(["a", "b"]))', 'const lista = JSON.parse(localStorage.getItem("lista"))', 'console.log(lista.length)')),
      exampleOutput: out(['2']),
      tip: 'Guarda otra vez cada vez que el arreglo cambie: así, al recargar, sigue igual.',
    },
  ],
  'j-proyecto-catalogo': [
    {
      title: 'Tu proyecto se mueve',
      visual: 'clic',
      analogy: 'Tu proyecto recibe su app.js. El arreglo items guarda tu catálogo y dibujar() lo muestra en #lista-items.',
      example: ex(code('formulario.addEventListener("submit", function (evento) {', '  evento.preventDefault()', '  items.push({ nombre: campo.value })', '  dibujar()', '})')),
      exampleOutput: out(['- Primer favorito', '- Lo que escribiste'], { mode: 'text', caption: PAGINA }),
    },
    {
      title: 'La zona del catálogo',
      visual: 'formulario',
      analogy: 'app.js necesita encontrar en tu index.html un formulario #form-item, un campo #campo-nombre y una lista #lista-items.',
      tip: 'Si la Lección te lo pide, usa el botón para agregar esa zona a tu index.html.',
    },
  ],
  'j-extra-tema': [
    {
      title: 'Recordar una preferencia',
      visual: 'caja',
      analogy: 'Para que el modo oscuro se recuerde: al hacer clic, guárdalo en localStorage; al cargar, léelo y pon la clase si hace falta.',
      example: ex(code('localStorage.setItem("idioma", "es")', 'if (localStorage.getItem("idioma") === "es") {', '  console.log("Hola")', '}')),
      exampleOutput: out(['Hola']),
    },
    {
      title: 'toggle: poner o quitar',
      visual: 'pincel',
      analogy: 'classList.toggle pone la clase si no la tiene y la quita si la tiene. classList.contains pregunta si la tiene.',
      tip: 'Después de toggle, guarda "oscuro" o "claro" según document.body.classList.contains("oscuro").',
    },
  ],
  'j-jefe-catalogo': [
    {
      title: 'Todo lo que ya sabes',
      visual: 'trofeo',
      analogy: 'Tu catálogo que recuerda une todas las piezas de la etapa. Piensa siempre en el ciclo: cambiar el arreglo, guardarlo y volver a dibujar.',
      terms: [
        term('JSON.parse / localStorage.getItem', 'leer lo guardado al abrir'),
        term('push / splice', 'agregar y borrar'),
        term('addEventListener', 'responder a clics y envíos'),
        term('JSON.stringify / setItem', 'guardar después de cada cambio'),
      ],
      tip: 'Recarga la página para probar que todo sigue ahí.',
    },
  ],
}
