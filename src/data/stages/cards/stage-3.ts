import { cmp, code, ex, part, render, term, type Cards } from './helpers'

/**
 * Etapa 3 · CSS: tarjetas "Aprende primero". Cada `render({ page })` aplica el CSS del ejemplo
 * a ese HTML en un iframe sin scripts: es lo que de verdad se ve. Cero adelantos: cada ejemplo
 * usa solo propiedades ya presentadas (lo vigila tests/concept-order.test.ts).
 */
const TITULO = '<h1>Mi página</h1><p>Hola, estoy aprendiendo CSS.</p>'
const TARJETA = '<div class="tarjeta">Soy una tarjeta</div><div class="tarjeta">Y yo otra</div>'
const FILA = '<div class="fila"><div class="caja">1</div><div class="caja">2</div><div class="caja">3</div></div>'

export const CARDS_3: Cards = {
  // ── Primeros estilos ─────────────────────────────────────────
  'c-selectores': [
    {
      title: 'Una regla: a quién y qué',
      visual: 'pincel',
      analogy: 'CSS viste tu página. Una regla dice a quién vestir (el selector) y qué cambiarle (propiedad: valor), todo entre llaves.',
      syntaxParts: [
        part('h1', 'selector', 'A quién: todos los <h1>.', 'var'),
        part('{', 'abre', 'Empiezan los cambios.', 'punctuation'),
        part('color', 'propiedad', 'Qué cambias.', 'action'),
        part(': purple;', 'valor', 'Cómo queda. Termina en ;', 'string'),
        part('}', 'cierra', 'Terminan los cambios.', 'punctuation'),
      ],
      terms: [term('selector', 'a quién se aplica la regla'), term('propiedad: valor;', 'qué cambias y cómo')],
      example: ex(code('h1 {', '  color: purple;', '}')),
      exampleOutput: render({ page: TITULO }),
    },
    {
      title: 'styles.css viste a index.html',
      visual: 'capas',
      analogy: 'El HTML dice qué hay en la página; styles.css dice cómo se ve. La página ya está conectada con tu archivo de estilos.',
      example: ex(code('h1 {', '  color: teal;', '}', 'p {', '  color: gray;', '}'), [4, 'Otra regla: ahora para los párrafos.']),
      exampleOutput: render({ page: TITULO }),
      comparison: cmp('h1 {\n  color: purple\n  font-weight: bold;\n}', 'Falta el ; después de purple: la línea siguiente se pierde.', 'h1 {\n  color: purple;\n  font-weight: bold;\n}', 'Cada declaración termina en ;.'),
    },
    {
      title: 'Colores con nombre',
      visual: 'pincel',
      analogy: 'CSS conoce muchos colores por su nombre en inglés: red, blue, green, purple, orange, teal, crimson…',
      comparison: cmp('h1 {\n  color: morado;\n}', 'morado está en español: CSS no lo conoce.', 'h1 {\n  color: purple;\n}', 'Los nombres de colores van en inglés.'),
      tip: 'Si un color no se aplica, prueba con otro nombre en inglés: a veces es solo una letra.',
    },
  ],
  'c-clases': [
    {
      title: 'Apodos para elegir piezas',
      visual: 'etiqueta',
      analogy: 'class="aviso" le pone un apodo a un elemento. En CSS, .aviso (con punto) elige solo a los que tienen ese apodo.',
      syntaxParts: [
        part('.', 'punto', 'Quiere decir "clase".', 'punctuation'),
        part('aviso', 'el apodo', 'El mismo que en class="aviso".', 'var'),
        part('{ color: crimson; }', 'los cambios', 'Solo para los que tienen la clase.', 'string'),
      ],
      terms: [term('class', 'un apodo que puede repetirse'), term('.aviso', 'elige por clase')],
      example: ex(code('.aviso {', '  color: crimson;', '}')),
      exampleOutput: render({ page: '<p>Párrafo normal</p><p class="aviso">¡Párrafo con aviso!</p>' }),
    },
    {
      title: 'id: un nombre único',
      visual: 'ficha',
      analogy: 'id="lema" es un nombre que solo tiene un elemento en toda la página. En CSS se elige con # adelante.',
      syntaxParts: [
        part('#', 'numeral', 'Quiere decir "id".', 'punctuation'),
        part('lema', 'el id', 'El mismo que en id="lema".', 'var'),
      ],
      terms: [term('#lema', 'elige por id: uno solo')],
      example: ex(code('#lema {', '  font-style: italic;', '}')),
      exampleOutput: render({ page: '<p>Un párrafo</p><p id="lema">¡Aprender jugando!</p>' }),
      comparison: cmp('aviso {\n  color: crimson;\n}', 'Sin punto, busca una etiqueta <aviso> que no existe.', '.aviso {\n  color: crimson;\n}', 'Con punto: la clase aviso.'),
    },
    {
      title: 'En HTML sin punto, en CSS con punto',
      visual: 'comillas',
      analogy: 'El punto y el # solo van en CSS. En el HTML se escribe el nombre a secas: class="aviso", id="lema".',
      comparison: cmp('<p class=".aviso">Hola</p>', 'El punto no va en el HTML.', '<p class="aviso">Hola</p>', 'En HTML, el nombre solo.'),
    },
  ],
  'c-color-letra': [
    {
      title: 'Letras y fondo',
      visual: 'pincel',
      analogy: 'color pinta las letras; background-color pinta el fondo de la caja del elemento.',
      syntaxParts: [
        part('color', 'letras', 'El color del texto.', 'action'),
        part('background-color', 'fondo', 'El color detrás del texto.', 'action'),
      ],
      example: ex(code('h1 {', '  color: white;', '  background-color: teal;', '}')),
      exampleOutput: render({ page: TITULO }),
    },
    {
      title: 'Que se pueda leer',
      visual: 'pantallas',
      analogy: 'Elige colores que contrasten: letras oscuras sobre fondo claro, o letras claras sobre fondo oscuro.',
      comparison: cmp('p {\n  color: yellow;\n  background-color: white;\n}', 'Amarillo sobre blanco casi no se lee.', 'p {\n  color: navy;\n  background-color: lightyellow;\n}', 'Oscuro sobre claro: se lee bien.'),
      tip: 'La regla body pinta el fondo de toda la página.',
    },
  ],
  'c-letras': [
    {
      title: 'Tamaño, alineación y tipo de letra',
      visual: 'pincel',
      analogy: 'font-size cambia el tamaño de la letra, text-align la alinea y font-family elige el tipo de letra.',
      syntaxParts: [
        part('font-size: 40px;', 'tamaño', 'px = puntitos de la pantalla.', 'number'),
        part('text-align: center;', 'alinear', 'left, center o right.', 'string'),
        part('font-family: serif;', 'tipo de letra', 'serif, sans-serif, monospace…', 'string'),
      ],
      example: ex(code('h1 {', '  font-size: 40px;', '  text-align: center;', '  font-family: serif;', '}')),
      exampleOutput: render({ page: TITULO }),
    },
    {
      title: 'El número con su unidad',
      visual: 'operaciones',
      analogy: 'Los tamaños llevan unidad pegada al número: 24px. Sin unidad, CSS no sabe qué medida es.',
      comparison: cmp('h1 {\n  font-size: 24;\n}', 'Sin px: no se aplica.', 'h1 {\n  font-size: 24px;\n}', 'Número y unidad juntos.'),
    },
  ],
  'c-debug-pasteleria': [
    {
      title: 'Estilos que no llegan',
      visual: 'lupa',
      analogy: 'Cuando un estilo no se aplica, revisa tres cosas: el ; al final de cada línea, la propiedad bien escrita y un valor que CSS conozca.',
      comparison: cmp('p {\n  colr: navy;\n}', 'La propiedad tiene una letra de menos.', 'p {\n  color: navy;\n}', 'Bien escrita, letra por letra.'),
      tip: 'La Lupa te dice la línea: compárala con un bloque de la lección que sí funcione.',
    },
    {
      title: 'Valores en inglés',
      visual: 'pincel',
      analogy: 'Los valores también tienen que existir en CSS: los colores con nombre van en inglés.',
      comparison: cmp('h2 {\n  color: azul;\n}', 'azul no es un color de CSS.', 'h2 {\n  color: blue;\n}', 'blue sí lo es.'),
    },
  ],
  'c-extra-poster': [
    {
      title: 'Diseña con lo que sabes',
      visual: 'pincel',
      analogy: 'Un póster combina todo: fondo de color, un título grande y centrado, y una clase para destacar algo.',
      example: ex(code('body {', '  background-color: midnightblue;', '  color: white;', '}', '.destacado {', '  color: gold;', '}')),
      exampleOutput: render({ page: '<h1>Gran concierto</h1><p class="destacado">Sábado en la plaza</p>' }),
    },
    {
      title: 'Una regla para cada cosa',
      visual: 'capas',
      analogy: 'Escribe una regla para la página (body), otra para el título y otra para la clase de la fecha.',
      tip: 'Mira el HTML de la lección para saber qué clases existen.',
    },
  ],

  // ── Modelo de caja ───────────────────────────────────────────
  'c-caja': [
    {
      title: 'Cada elemento es una caja',
      visual: 'capas',
      analogy: 'Cada elemento de la página es una caja: adentro está el contenido, alrededor el relleno (padding) y afuera el borde (border).',
      syntaxParts: [
        part('padding: 16px;', 'relleno', 'Espacio entre el contenido y el borde.', 'number'),
        part('border:', 'borde', 'La línea que rodea la caja.', 'action'),
        part('2px solid teal;', 'grosor, estilo y color', 'En ese orden.', 'string'),
      ],
      terms: [term('padding', 'relleno: espacio de adentro'), term('border', 'la línea del borde')],
      example: ex(code('.tarjeta {', '  background-color: lavender;', '  padding: 16px;', '  border: 2px solid slateblue;', '}')),
      exampleOutput: render({ page: TARJETA }),
    },
    {
      title: 'El borde tiene tres partes',
      visual: 'etiqueta',
      analogy: 'border lleva grosor, estilo y color. Los estilos más usados: solid (línea), dashed (rayitas) y dotted (puntitos).',
      example: ex(code('.tarjeta {', '  border: 4px dashed tomato;', '}')),
      exampleOutput: render({ page: TARJETA }),
      comparison: cmp('.tarjeta {\n  border: 4px tomato;\n}', 'Falta el estilo: el borde no aparece.', '.tarjeta {\n  border: 4px solid tomato;\n}', 'Grosor, estilo y color.'),
    },
    {
      title: 'Esquinas redondas',
      visual: 'ficha',
      analogy: 'border-radius redondea las esquinas de la caja. Mientras más grande el número, más redonda.',
      example: ex(code('.tarjeta {', '  border: 2px solid teal;', '  border-radius: 12px;', '}')),
      exampleOutput: render({ page: TARJETA }),
    },
  ],
  'c-margenes': [
    {
      title: 'El espacio de afuera',
      visual: 'capas',
      analogy: 'margin es el espacio de afuera de la caja: la separa de las demás. padding es adentro; margin, afuera.',
      syntaxParts: [
        part('margin', 'margen', 'Espacio alrededor, por fuera.', 'action'),
        part(': 20px;', 'cuánto', 'Hacia los cuatro lados.', 'number'),
      ],
      terms: [term('margin', 'margen: espacio de afuera')],
      example: ex(code('.tarjeta {', '  border: 2px solid teal;', '  padding: 8px;', '  margin: 20px;', '}')),
      exampleOutput: render({ page: TARJETA }),
    },
    {
      title: 'Un solo lado',
      visual: 'flecha',
      analogy: 'margin-left, margin-right, margin-top y margin-bottom cambian un solo lado.',
      example: ex(code('.tarjeta {', '  border: 2px solid teal;', '  margin-left: 40px;', '}')),
      exampleOutput: render({ page: TARJETA }),
      comparison: cmp('.tarjeta {\n  margin left: 40px;\n}', 'Con espacio, CSS no reconoce la propiedad.', '.tarjeta {\n  margin-left: 40px;\n}', 'Con guion: margin-left.'),
    },
    {
      title: '¿Adentro o afuera?',
      visual: 'capas',
      analogy: 'Si quieres más espacio entre el texto y su borde, usa padding. Si quieres separar dos cajas, usa margin.',
      comparison: cmp('.tarjeta {\n  border: 2px solid teal;\n  padding: 30px;\n}', 'Las cajas siguen pegadas: el padding crece hacia adentro.', '.tarjeta {\n  border: 2px solid teal;\n  margin: 30px;\n}', 'El margin las separa.'),
    },
  ],
  'c-anchos': [
    {
      title: 'Ancho y alto',
      visual: 'pantallas',
      analogy: 'width fija el ancho de la caja y height su alto. Pero ojo: el padding y el borde se suman por fuera.',
      syntaxParts: [
        part('width: 200px;', 'ancho', 'Lo ancho de la caja.', 'number'),
        part('height: 80px;', 'alto', 'Lo alto de la caja.', 'number'),
      ],
      example: ex(code('.tarjeta {', '  width: 200px;', '  height: 60px;', '  border: 2px solid teal;', '}')),
      exampleOutput: render({ page: TARJETA }),
    },
    {
      title: 'box-sizing: el ancho incluye todo',
      visual: 'capas',
      analogy: 'Con box-sizing: border-box, el ancho ya incluye el relleno y el borde. Así 200px mide 200px de verdad.',
      comparison: cmp('.tarjeta {\n  width: 200px;\n  padding: 20px;\n}', 'Mide 240px: el padding se suma.', '.tarjeta {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 20px;\n}', 'Mide 200px con todo adentro.'),
    },
  ],
  'c-proyecto-colores': [
    {
      title: 'Tarjetas para tu proyecto',
      visual: 'ficha',
      analogy: 'Cada <article> de tu proyecto puede ser una tarjeta: fondo, relleno, borde y esquinas redondas.',
      example: ex(code('article {', '  background-color: white;', '  padding: 12px;', '  border: 2px solid orchid;', '  border-radius: 10px;', '}')),
      exampleOutput: render({ page: '<article><h2>Ajedrez</h2><p>Estrategia</p></article>' }),
    },
    {
      title: 'Una paleta de colores',
      visual: 'pincel',
      analogy: 'Elige 2 o 3 colores que combinen y úsalos en todo el proyecto: uno para el fondo, otro para el título y otro para los bordes.',
      tip: 'Tu styles.css se guarda con el proyecto: en las próximas lecciones lo sigues mejorando.',
    },
  ],
  'c-extra-boton': [
    {
      title: 'Un botón que dan ganas de tocar',
      visual: 'clic',
      analogy: 'Un botón grande y redondo invita a tocarlo: mucho relleno, borde grueso, esquinas redondas y un color alegre.',
      example: ex(code('.jugar {', '  padding: 12px;', '  border: 3px solid darkgreen;', '  border-radius: 12px;', '  background-color: limegreen;', '}')),
      exampleOutput: render({ page: '<button class="jugar">¡Jugar!</button>' }),
    },
    {
      title: 'Más relleno, más grande',
      visual: 'capas',
      analogy: 'El relleno hace crecer el botón sin cambiar el tamaño de la letra.',
      tip: 'Prueba con números distintos y mira la vista previa después de cada cambio.',
    },
  ],

  // ── Flexbox ──────────────────────────────────────────────────
  'c-flex-activar': [
    {
      title: 'Flexbox: madre e hijas',
      visual: 'fila',
      analogy: 'display: flex se pone en la caja madre, y entonces acomoda a sus hijas una al lado de la otra, en fila.',
      syntaxParts: [
        part('.fila', 'la madre', 'La caja que contiene a las otras.', 'var'),
        part('display: flex;', 'activar', 'Sus hijas se ponen en fila.', 'action'),
      ],
      terms: [term('Flexbox', 'una forma de acomodar cajas en fila o en columna'), term('madre / hijas', 'la caja de afuera y las de adentro')],
      example: ex(code('.fila {', '  display: flex;', '}', '.caja {', '  background-color: gold;', '  padding: 20px;', '  margin: 4px;', '}')),
      exampleOutput: render({ page: FILA }),
    },
    {
      title: 'Fila o columna',
      visual: 'capas',
      analogy: 'flex-direction elige la dirección: row pone a las hijas en fila y column, una debajo de otra.',
      syntaxParts: [
        part('flex-direction', 'dirección', 'Hacia dónde se acomodan.', 'action'),
        part('row', 'fila', 'Lo normal, de izquierda a derecha.', 'string'),
        part('column', 'columna', 'De arriba hacia abajo.', 'string'),
      ],
      example: ex(code('.fila {', '  display: flex;', '  flex-direction: column;', '}', '.caja {', '  background-color: gold;', '  margin: 4px;', '}')),
      exampleOutput: render({ page: FILA }),
    },
    {
      title: 'En la madre, no en las hijas',
      visual: 'arbol',
      analogy: 'display: flex acomoda a las hijas, así que se escribe en la regla de la madre.',
      comparison: cmp('.caja {\n  display: flex;\n}', 'En las hijas no las pone en fila.', '.fila {\n  display: flex;\n}', 'En la madre: sus hijas se alinean.'),
    },
  ],
  'c-flex-principal': [
    {
      title: 'El eje principal',
      visual: 'fila',
      analogy: 'Cuando las hijas van en fila, justify-content las reparte a lo largo de esa fila: al inicio, al centro, al final o con espacio entre ellas.',
      syntaxParts: [
        part('justify-content', 'repartir', 'A lo largo de la fila.', 'action'),
        part(': center;', 'cómo', 'flex-start, center, flex-end, space-between…', 'string'),
      ],
      terms: [term('eje principal', 'la dirección de la fila (o de la columna)')],
      example: ex(code('.fila {', '  display: flex;', '  justify-content: center;', '}', '.caja {', '  background-color: gold;', '  padding: 12px;', '  margin: 4px;', '}')),
      exampleOutput: render({ page: FILA }),
    },
    {
      title: 'Espacio entre las hijas',
      visual: 'fila',
      analogy: 'space-between pone la primera hija al inicio, la última al final y reparte el espacio que sobra entre ellas.',
      example: ex(code('.fila {', '  display: flex;', '  justify-content: space-between;', '}', '.caja {', '  background-color: gold;', '  padding: 12px;', '}')),
      exampleOutput: render({ page: FILA }),
    },
    {
      title: 'Primero flex, después repartir',
      visual: 'lupa',
      analogy: 'justify-content solo funciona si la madre ya tiene display: flex.',
      comparison: cmp('.fila {\n  justify-content: center;\n}', 'Sin display: flex no pasa nada.', '.fila {\n  display: flex;\n  justify-content: center;\n}', 'Las dos, en la madre.'),
    },
  ],
  'c-flex-cruzado': [
    {
      title: 'El eje cruzado',
      visual: 'fila',
      analogy: 'align-items alinea a las hijas en la otra dirección: de arriba hacia abajo cuando van en fila.',
      syntaxParts: [
        part('align-items', 'alinear', 'En el eje cruzado.', 'action'),
        part(': center;', 'cómo', 'flex-start, center o flex-end.', 'string'),
      ],
      example: ex(code('.fila {', '  display: flex;', '  height: 100px;', '  align-items: center;', '  background-color: honeydew;', '}', '.caja {', '  background-color: gold;', '}')),
      exampleOutput: render({ page: FILA }),
    },
    {
      title: 'gap: espacio entre hijas',
      visual: 'fila',
      analogy: 'gap deja el mismo espacio entre cada hija, sin márgenes en las orillas.',
      example: ex(code('.fila {', '  display: flex;', '  gap: 16px;', '}', '.caja {', '  background-color: gold;', '  padding: 8px;', '}')),
      exampleOutput: render({ page: FILA }),
      comparison: cmp('.caja {\n  gap: 16px;\n}', 'gap va en la madre, no en las hijas.', '.fila {\n  display: flex;\n  gap: 16px;\n}', 'En la madre: separa a sus hijas.'),
    },
  ],
  'c-flex-wrap': [
    {
      title: 'Bajar al siguiente renglón',
      visual: 'pantallas',
      analogy: 'Si las hijas no caben en la fila, se aprietan. flex-wrap: wrap las deja bajar a un renglón nuevo, como las palabras de un texto.',
      syntaxParts: [
        part('flex-wrap', 'envolver', '¿Pueden bajar de renglón?', 'action'),
        part(': wrap;', 'sí', 'nowrap = no (lo normal).', 'string'),
      ],
      example: ex(code('.fila {', '  display: flex;', '  flex-wrap: wrap;', '  width: 160px;', '  gap: 4px;', '}', '.caja {', '  width: 60px;', '  background-color: skyblue;', '}')),
      exampleOutput: render({ page: FILA }),
    },
    {
      title: 'Sin wrap, se aprietan',
      visual: 'fila',
      analogy: 'Sin flex-wrap, todas las hijas se quedan en la misma fila aunque no quepan.',
      comparison: cmp('.fila {\n  display: flex;\n  flex-wrap: nowrap;\n}', 'Todas en una fila, apretadas.', '.fila {\n  display: flex;\n  flex-wrap: wrap;\n}', 'Las que no caben, bajan.'),
    },
  ],
  'c-debug-flex': [
    {
      title: '¿Quién es la madre?',
      visual: 'lupa',
      analogy: 'Cuando la fila no se forma y el CSS no tiene errores, el problema es de lógica: ¿pusiste display: flex en la caja que contiene a las otras?',
      tip: 'Abre el HTML de la lección y busca qué etiqueta envuelve a los elementos que quieres en fila: esa es la madre.',
    },
    {
      title: 'Seguir el árbol',
      visual: 'arbol',
      analogy: 'Las propiedades de flex que acomodan (display, gap, justify-content) van en la madre. Las de cada hija (color, padding) van en las hijas.',
      comparison: cmp('.foto {\n  display: flex;\n  gap: 8px;\n}', 'En cada hija: no las pone en fila.', '.galeria {\n  display: flex;\n  gap: 8px;\n}', 'En la madre que las contiene.'),
    },
  ],
  'c-tarjetas': [
    {
      title: 'Junta lo que sabes',
      visual: 'fila',
      analogy: 'Una galería de tarjetas usa flex en la madre y modelo de caja en cada tarjeta.',
      example: ex(code('.galeria {', '  display: flex;', '  gap: 8px;', '}', '.tarjeta {', '  padding: 8px;', '  border: 2px solid teal;', '  border-radius: 8px;', '}')),
      exampleOutput: render({ page: '<div class="galeria"><div class="tarjeta">Uno</div><div class="tarjeta">Dos</div></div>' }),
    },
    {
      title: 'Dos reglas',
      visual: 'capas',
      analogy: 'Una regla para la galería (cómo se acomodan) y otra para la tarjeta (cómo se ve cada una).',
      tip: 'Para elegir las imágenes dentro de una tarjeta, usa dos selectores con espacio: .tarjeta img.',
    },
  ],

  // ── Adaptarse a pantallas ────────────────────────────────────
  'c-unidades': [
    {
      title: 'Tamaños que se adaptan',
      visual: 'pantallas',
      analogy: 'px es un tamaño fijo. % es una parte de la caja madre: 50% es la mitad. Así la caja crece o se achica con la pantalla.',
      syntaxParts: [
        part('width: 50%;', 'porcentaje', 'La mitad de la madre.', 'number'),
        part('font-size: 1.5rem;', 'rem', '1.5 veces la letra normal.', 'number'),
      ],
      terms: [term('%', 'una parte de la caja madre'), term('rem', 'medida que parte de la letra normal (1rem)')],
      example: ex(code('.panel {', '  width: 50%;', '  font-size: 1.5rem;', '  background-color: wheat;', '}')),
      exampleOutput: render({ page: '<div class="panel">Mitad de ancho</div>' }),
    },
    {
      title: 'flex: 1 reparte por igual',
      visual: 'fila',
      analogy: 'flex: 1 en cada hija reparte el espacio de la fila en partes iguales, sin importar el ancho de la pantalla.',
      syntaxParts: [
        part('flex', 'crecer', 'Cuánto espacio toma cada hija.', 'action'),
        part(': 1;', 'una parte', 'Todas iguales.', 'number'),
      ],
      example: ex(code('.fila {', '  display: flex;', '  gap: 4px;', '}', '.caja {', '  flex: 1;', '  background-color: wheat;', '}')),
      exampleOutput: render({ page: FILA }),
      comparison: cmp('.caja {\n  width: 300px;\n}', 'Fijo: en una pantalla chica no cabe.', '.caja {\n  flex: 1;\n}', 'Se reparte el espacio que haya.'),
    },
    {
      title: 'rem: letras proporcionales',
      visual: 'operaciones',
      analogy: 'Si alguien agranda la letra del navegador, los tamaños en rem crecen con ella. En px, no.',
      comparison: cmp('.panel {\n  font-size: 1.5 rem;\n}', 'Con espacio entre número y unidad, no funciona.', '.panel {\n  font-size: 1.5rem;\n}', 'Número y unidad, pegados.'),
    },
  ],
  'c-responsivo': [
    {
      title: 'Reglas para pantallas pequeñas',
      visual: 'pantallas',
      analogy: '@media aplica reglas solo cuando se cumple una condición, como "la pantalla mide 500px o menos". Así tu página se adapta a un celular.',
      syntaxParts: [
        part('@media', 'si la pantalla…', 'Empieza la condición.', 'action'),
        part('(max-width: 500px)', 'condición', 'Mide 500px o menos.', 'number'),
        part('{ … }', 'reglas', 'Solo valen si se cumple.', 'punctuation'),
      ],
      terms: [term('@media', 'reglas que solo valen en ciertas pantallas'), term('max-width', 'como máximo este ancho')],
      example: ex(code('.fila {', '  display: flex;', '}', '@media (max-width: 500px) {', '  .fila {', '    flex-direction: column;', '  }', '}')),
      exampleOutput: render({ page: FILA, caption: 'La vista previa es angosta: ya se ve en columna' }),
    },
    {
      title: 'Una regla dentro de otra',
      visual: 'capas',
      analogy: 'Dentro de @media van reglas completas, con su selector y sus llaves. Por eso al final hay dos llaves que cierran.',
      comparison: cmp('@media (max-width: 500px) {\n  flex-direction: column;\n}', 'Falta el selector: ¿a quién se aplica?', '@media (max-width: 500px) {\n  .fila {\n    flex-direction: column;\n  }\n}', 'Una regla completa adentro.'),
    },
    {
      title: 'Probar el tamaño',
      visual: 'fila',
      analogy: 'Cambia el número de max-width para decidir desde qué tamaño de pantalla se aplican las reglas.',
      tip: 'En la vista previa, el botón de tamaño de pantalla te deja ver tu página como en un celular.',
    },
  ],
  'c-extra-perfil': [
    {
      title: 'Fila o columna según la pantalla',
      visual: 'pantallas',
      analogy: 'Un perfil se ve en fila en pantallas grandes y en columna en un celular: display: flex afuera y flex-direction: column dentro de @media.',
      example: ex(code('.perfil {', '  display: flex;', '  gap: 8px;', '}', '@media (max-width: 500px) {', '  .perfil {', '    flex-direction: column;', '  }', '}')),
      exampleOutput: render({ page: '<div class="perfil"><strong>Foto</strong><span>Sol, 11 años</span></div>' }),
    },
    {
      title: 'Lo de afuera vale siempre',
      visual: 'capas',
      analogy: 'Las reglas fuera de @media valen en todas las pantallas; las de adentro solo cambian lo necesario.',
      tip: 'Dentro de @media escribe solo lo que cambia.',
    },
  ],
  'c-jefe-proyecto': [
    {
      title: 'Todo lo que ya sabes',
      visual: 'trofeo',
      analogy: 'Tu proyecto con estilo usa todas las piezas de la etapa. Ve por partes: colores, tarjetas, filas y, al final, la versión para celular.',
      terms: [
        term('color / background-color', 'letras y fondo'),
        term('padding / border / margin', 'la caja de cada elemento'),
        term('display: flex + gap', 'en fila y separados'),
        term('@media', 'reglas para pantallas pequeñas'),
      ],
      tip: 'Después de cada regla, mira la vista previa: si algo no cambia, revisa el selector.',
    },
  ],
}
