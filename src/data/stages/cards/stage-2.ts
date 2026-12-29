import { cmp, code, ex, part, render, term, type Cards } from './helpers'

/**
 * Etapa 2 · HTML: tarjetas "Aprende primero".
 * `exampleOutput` (render) dibuja la página real del ejemplo en un iframe sin scripts.
 * Cero adelantos: CSS y JavaScript no se mencionan.
 */
export const CARDS_2: Cards = {
  // ── Textos y listas ──────────────────────────────────────────
  'h-encabezados': [
    {
      title: 'Etiquetas: carteles para el navegador',
      visual: 'etiqueta',
      analogy: 'HTML usa etiquetas para decirle al navegador qué es cada texto. Una etiqueta abre, después va el texto y otra etiqueta cierra.',
      syntaxParts: [
        part('<h1>', 'abre', 'Empieza el título.', 'action'),
        part('Mi diario', 'el contenido', 'El texto que se ve.', 'string'),
        part('</h1>', 'cierra', 'Igual que la de abrir, con /.', 'structure'),
      ],
      terms: [term('etiqueta', 'una palabra entre < > que dice qué es cada cosa'), term('navegador', 'el programa que muestra páginas')],
      example: ex('<h1>Mi diario</h1>'),
      exampleOutput: render({ caption: 'Así se ve en la página' }),
    },
    {
      title: 'Título, subtítulo y párrafo',
      visual: 'capas',
      analogy: '<h1> es el título más importante, <h2> un subtítulo y <p> un párrafo de texto normal. Van uno debajo del otro, en el orden en que los escribes.',
      syntaxParts: [
        part('<h1>', 'título', 'El más grande. Uno por página.', 'action'),
        part('<h2>', 'subtítulo', 'Para cada parte.', 'action'),
        part('<p>', 'párrafo', 'Texto normal.', 'action'),
      ],
      terms: [term('<h1> … <h6>', 'títulos, del más importante al menos'), term('<p>', 'un párrafo')],
      example: ex(code('<h1>Mi diario</h1>', '<h2>Lunes</h2>', '<p>Hoy fui al parque.</p>')),
      exampleOutput: render(),
    },
    {
      title: 'Cada etiqueta, con su cierre',
      visual: 'etiqueta',
      analogy: 'La etiqueta de cierre es igual a la de abrir, con una barra / adelante. Sin ella, el navegador no sabe dónde termina el título.',
      comparison: cmp('<h2>Martes<h2>', 'Falta la barra: son dos títulos abiertos.', '<h2>Martes</h2>', 'La segunda lleva / y cierra.'),
      tip: 'Las etiquetas de la parte de arriba (<head>, <title>) preparan la página: lo que escribes para verse va dentro de <body>.',
    },
  ],
  'h-texto': [
    {
      title: 'Destacar palabras',
      visual: 'etiqueta',
      analogy: '<strong> marca algo importante (se ve en negrita) y <em> le da énfasis (se ve inclinado). Van dentro del párrafo, alrededor de la palabra.',
      syntaxParts: [
        part('<strong>', 'importante', 'Abre la parte destacada.', 'action'),
        part('muy', 'la palabra', 'Lo que se destaca.', 'string'),
        part('</strong>', 'cierra', 'Termina lo destacado.', 'structure'),
      ],
      example: ex('<p>Es <strong>muy</strong> importante y <em>divertido</em>.</p>'),
      exampleOutput: render({ caption: '«muy» en negrita, «divertido» inclinado' }),
    },
    {
      title: 'Saltar de línea con <br>',
      visual: 'renglones',
      analogy: '<br> parte la línea en ese lugar, como presionar Enter. Es una etiqueta sola: no tiene cierre.',
      example: ex('<p>Rosas rojas,<br>cielo azul.</p>'),
      exampleOutput: render(),
      comparison: cmp('<p>Es <strong>muy</p></strong>', 'Se cierran en desorden: primero hay que cerrar la de adentro.', '<p>Es <strong>muy</strong></p>', 'La última que abriste es la primera que cierras.'),
    },
  ],
  'h-listas': [
    {
      title: 'Listas con viñetas',
      visual: 'lista',
      analogy: '<ul> es una lista con viñetas, y cada cosa va en su propio <li>, dentro de la lista.',
      syntaxParts: [
        part('<ul>', 'la lista', 'Abre la lista con viñetas.', 'action'),
        part('<li>', 'un elemento', 'Una cosa de la lista.', 'action'),
        part('</ul>', 'cierra', 'Termina la lista.', 'structure'),
      ],
      example: ex(code('<ul>', '  <li>Cuaderno</li>', '  <li>Lápiz</li>', '</ul>')),
      exampleOutput: render(),
    },
    {
      title: 'Listas numeradas',
      visual: 'contador',
      analogy: '<ol> hace una lista con números: el navegador los pone solo, en orden. Por dentro, los elementos también van en <li>.',
      example: ex(code('<ol>', '  <li>Lavar la fruta</li>', '  <li>Cortarla</li>', '</ol>')),
      exampleOutput: render(),
      comparison: cmp('<ol>\n  <li>Lavar</li>\n</ol>\n<li>Cortar</li>', 'El último <li> quedó fuera de la lista.', '<ol>\n  <li>Lavar</li>\n  <li>Cortar</li>\n</ol>', 'Todos los <li> van entre <ol> y </ol>.'),
    },
  ],
  'h-debug-texto': [
    {
      title: 'Abrir y cerrar en orden',
      visual: 'lupa',
      analogy: 'Las etiquetas se cierran al revés de como se abren, como cajas una dentro de otra: la última que abriste es la primera que cierras.',
      comparison: cmp('<p>Mi <em>gato</p></em>', 'Se cerró el párrafo antes que la de adentro.', '<p>Mi <em>gato</em></p>', 'Primero cierra la de adentro.'),
      tip: 'La Lupa de errores te dice la línea. Ahí, busca cada etiqueta que abre y su pareja que cierra.',
    },
    {
      title: 'Parejas que coinciden',
      visual: 'etiqueta',
      analogy: 'La etiqueta que cierra debe tener el mismo nombre que la que abre. Si abre <h2>, cierra </h2>; si abre <li>, cierra </li>.',
      comparison: cmp('<h2>Recreo</h3>', 'Abre h2 y cierra h3: no son pareja.', '<h2>Recreo</h2>', 'Mismo nombre al abrir y al cerrar.'),
    },
  ],
  'h-extra-receta': [
    {
      title: 'Listas para todo',
      visual: 'lista',
      analogy: 'Una receta usa los dos tipos de lista: viñetas para los ingredientes (el orden no importa) y números para los pasos (el orden sí importa).',
      example: ex(code('<h2>Ingredientes</h2>', '<ul>', '  <li>Pan</li>', '</ul>', '<h2>Pasos</h2>', '<ol>', '  <li>Tostar el pan</li>', '</ol>')),
      exampleOutput: render(),
    },
    {
      title: 'Un título para cada parte',
      visual: 'capas',
      analogy: 'Pon un <h2> antes de cada lista para que se sepa qué es cada una.',
      tip: 'Copia un <li> entero y cambia solo el texto para agregar más elementos.',
    },
  ],

  // ── Enlaces e imágenes ───────────────────────────────────────
  'h-enlaces': [
    {
      title: 'Atributos: datos extra',
      visual: 'etiqueta',
      analogy: 'Un atributo le da un dato extra a una etiqueta. Se escribe dentro de la etiqueta que abre, así: nombre="valor".',
      syntaxParts: [
        part('href', 'el atributo', 'Su nombre: dice a dónde lleva.', 'var'),
        part('=', 'igual', 'Une el nombre con su valor.', 'operator'),
        part('"https://…"', 'el valor', 'Entre comillas.', 'string'),
      ],
      terms: [term('atributo', 'un dato extra dentro de la etiqueta: nombre="valor"')],
      example: ex('<a href="https://es.wikipedia.org">Enciclopedia</a>'),
      exampleOutput: render({ caption: 'Se ve el texto; la dirección no' }),
    },
    {
      title: 'Un enlace lleva a otra página',
      visual: 'flecha',
      analogy: 'La etiqueta <a> crea un enlace: al tocarlo, el navegador va a la dirección de href. El texto de adentro es lo que se ve.',
      syntaxParts: [
        part('<a href="…">', 'abre', 'Con la dirección adentro.', 'action'),
        part('Ver planetas', 'el texto', 'Lo que se toca.', 'string'),
        part('</a>', 'cierra', 'Termina el enlace.', 'structure'),
      ],
      terms: [term('<a>', 'enlace'), term('href', 'la dirección a donde lleva')],
      example: ex('<p><a href="https://es.wikipedia.org/wiki/Planeta">Ver planetas</a></p>'),
      exampleOutput: render(),
      comparison: cmp('<a href=https://es.wikipedia.org>Ir</a>', 'La dirección sin comillas puede romperse.', '<a href="https://es.wikipedia.org">Ir</a>', 'El valor del atributo, entre comillas.'),
    },
    {
      title: 'Direcciones completas',
      visual: 'servidor',
      analogy: 'Para ir a otro sitio, la dirección empieza con https://. Sin eso, el navegador la busca dentro de tu propia página.',
      comparison: cmp('<a href="es.wikipedia.org">Ir</a>', 'Sin https:// no sale de tu página.', '<a href="https://es.wikipedia.org">Ir</a>', 'Con https://, va al otro sitio.'),
    },
  ],
  'h-imagenes': [
    {
      title: 'Mostrar una imagen',
      visual: 'pantallas',
      analogy: '<img> pone una imagen en la página. src dice qué archivo mostrar. Es una etiqueta sola: no lleva cierre.',
      syntaxParts: [
        part('<img', 'la etiqueta', 'Imagen.', 'action'),
        part('src="img/luna.svg"', 'qué archivo', 'La dirección de la imagen.', 'string'),
        part('alt="…"', 'descripción', 'Qué muestra la imagen.', 'var'),
        part('>', 'cierra', 'Sin </img>.', 'punctuation'),
      ],
      terms: [term('src', 'el archivo de la imagen'), term('alt', 'la descripción de la imagen')],
      example: ex('<img src="img/estrella.svg" alt="Una estrella amarilla">'),
      exampleOutput: render(),
    },
    {
      title: 'alt: la imagen contada con palabras',
      visual: 'pregunta',
      analogy: 'alt describe la imagen para quien no puede verla: una persona ciega que usa un lector de pantalla, o si la imagen no carga.',
      example: ex('<img src="img/no-existe.svg" alt="Un perro jugando con una pelota">'),
      exampleOutput: render({ caption: 'Si la imagen no carga, se lee el alt' }),
      comparison: cmp('<img src="img/planta.svg">', 'Sin alt, quien no ve la imagen no sabe qué es.', '<img src="img/planta.svg" alt="Una planta en su maceta">', 'alt cuenta lo que muestra.'),
    },
    {
      title: '<img> no se cierra',
      visual: 'etiqueta',
      analogy: '<img> no tiene contenido adentro: todo lo que necesita va en sus atributos. Por eso no lleva etiqueta de cierre.',
      comparison: cmp('<img src="img/corazon.svg" alt="Corazón"></img>', 'Sobra </img>: el navegador avisa.', '<img src="img/corazon.svg" alt="Corazón">', 'Una sola etiqueta, con sus atributos.'),
      tip: 'Las imágenes de muestra están en la carpeta img: estrella, planta, corazón, cohete…',
    },
  ],
  'h-proyecto-portada': [
    {
      title: 'Tu proyecto empieza aquí',
      visual: 'etiqueta',
      analogy: 'Este código te acompañará varias lecciones. Empieza con lo básico: un título con el nombre, un párrafo que lo presente y una lista.',
      example: ex(code('<h1>Mis juegos favoritos</h1>', '<p>Aquí guardo los juegos que más me gustan.</p>', '<ul>', '  <li>Ajedrez</li>', '</ul>')),
      exampleOutput: render(),
    },
    {
      title: 'Un párrafo que cuente',
      visual: 'capas',
      analogy: 'Un buen párrafo de presentación dice de qué trata tu proyecto y por qué te gusta, en una o dos frases.',
      tip: 'Tu proyecto se guarda solo. En las próximas lecciones lo seguirás mejorando: nunca empieza de cero.',
    },
  ],
  'h-extra-galeria': [
    {
      title: 'Imágenes y enlaces juntos',
      visual: 'pantallas',
      analogy: 'Una galería es varias imágenes, una tras otra, cada una con su alt. Al final, un enlace para saber más.',
      example: ex(code('<img src="img/cohete.svg" alt="Un cohete">', '<img src="img/estrella.svg" alt="Una estrella">', '<p><a href="https://es.wikipedia.org/wiki/Espacio">Más del espacio</a></p>')),
      exampleOutput: render(),
    },
    {
      title: 'Cada imagen con su alt',
      visual: 'pregunta',
      analogy: 'Revisa que ninguna imagen se quede sin descripción.',
      comparison: cmp('<img src="img/planta.svg" alt="">', 'alt vacío no describe nada.', '<img src="img/planta.svg" alt="Una planta verde">', 'Una descripción corta y clara.'),
    },
  ],

  // ── Cajas y significado ──────────────────────────────────────
  'h-anidacion': [
    {
      title: 'Cajas dentro de cajas',
      visual: 'arbol',
      analogy: 'Una etiqueta puede tener otras adentro, como una caja con cajitas. La de afuera es la madre; las de adentro, sus hijas.',
      syntaxParts: [
        part('<section>', 'la madre', 'Abre una sección.', 'action'),
        part('<h2> … </h2>', 'hija', 'Va adentro.', 'string'),
        part('<ul> … </ul>', 'hija', 'También va adentro.', 'string'),
        part('</section>', 'cierra', 'Después de todas sus hijas.', 'structure'),
      ],
      terms: [term('<section>', 'una sección: agrupa cosas que van juntas'), term('árbol DOM', 'cómo el navegador ordena las etiquetas: madres e hijas')],
      example: ex(code('<section>', '  <h2>Aves</h2>', '  <ul>', '    <li>Loro</li>', '  </ul>', '</section>'), [2, 'Hija de section.'], [4, 'Hija de ul, nieta de section.']),
      exampleOutput: render(),
    },
    {
      title: 'La sangría muestra la familia',
      visual: 'capas',
      analogy: 'Corre a la derecha las etiquetas hijas. No cambia cómo se ve la página, pero tú ves de un vistazo qué está dentro de qué.',
      comparison: cmp('<section>\n<h2>Peces</h2>\n<ul>\n<li>Tiburón</li>\n</ul>\n</section>', 'Todo pegado a la izquierda: cuesta ver quién está adentro.', '<section>\n  <h2>Peces</h2>\n  <ul>\n    <li>Tiburón</li>\n  </ul>\n</section>', 'Cada nivel, un poco más adentro.'),
    },
    {
      title: 'Cerrar a la hija antes que a la madre',
      visual: 'arbol',
      analogy: 'La madre se cierra después de todas sus hijas. Si cierras la madre antes, la hija queda afuera.',
      comparison: cmp('<section>\n  <h2>Aves</h2>\n</section>\n<ul><li>Loro</li></ul>', 'La lista quedó fuera de la sección.', '<section>\n  <h2>Aves</h2>\n  <ul><li>Loro</li></ul>\n</section>', 'La lista, dentro de su sección.'),
    },
  ],
  'h-semantica': [
    {
      title: 'Partes con nombre',
      visual: 'arbol',
      analogy: 'Una página tiene partes, como un libro: la portada, el contenido y el final. Estas etiquetas le dicen al navegador qué parte es cada una.',
      syntaxParts: [
        part('<header>', 'cabecera', 'Arriba: el título y el menú.', 'action'),
        part('<main>', 'principal', 'El contenido importante.', 'action'),
        part('<footer>', 'pie', 'Abajo: quién lo hizo.', 'action'),
        part('<nav>', 'menú', 'Los enlaces para moverse.', 'action'),
      ],
      terms: [term('semántica', 'etiquetas que dicen qué significa cada parte')],
      example: ex(code('<header>', '  <h1>Club de cómics</h1>', '</header>', '<main>', '  <p>Nos vemos el viernes.</p>', '</main>', '<footer>', '  <p>Hecho por el club</p>', '</footer>')),
      exampleOutput: render(),
    },
    {
      title: 'Se ven igual, significan más',
      visual: 'capas',
      analogy: 'Un <main> se ve igual que un <div> (una caja sin significado). La diferencia: los lectores de pantalla y los buscadores entienden qué es cada parte.',
      comparison: cmp('<div>\n  <h1>Club</h1>\n</div>', 'Un div no dice que es la cabecera.', '<header>\n  <h1>Club</h1>\n</header>', 'header dice: esta es la parte de arriba.'),
    },
    {
      title: 'El menú va en la cabecera',
      visual: 'fila',
      analogy: '<nav> agrupa los enlaces para moverse por la página. Suele ir dentro del <header>, debajo del título.',
      example: ex(code('<header>', '  <h1>Club</h1>', '  <nav>', '    <a href="https://es.wikipedia.org">Inicio</a>', '    <a href="https://es.wikipedia.org/wiki/Cómic">Cómics</a>', '  </nav>', '</header>')),
      exampleOutput: render(),
      tip: 'Un solo <main> por página; <header> y <footer> pueden repetirse dentro de un <article>.',
    },
  ],
  'h-debug-receta': [
    {
      title: 'El navegador adivina (y a veces mal)',
      visual: 'lupa',
      analogy: 'Si falta un cierre, el navegador intenta adivinar dónde va y a veces la página parece estar bien. La Lupa sí lo nota: te dice la línea.',
      comparison: cmp('<ul>\n  <li>Pan\n  <li>Queso</li>\n</ul>', 'Al primer <li> le falta su cierre.', '<ul>\n  <li>Pan</li>\n  <li>Queso</li>\n</ul>', 'Cada <li> con su </li>.'),
    },
    {
      title: 'Cierres en orden inverso',
      visual: 'arbol',
      analogy: 'Cuando hay etiquetas una dentro de otra, dibuja con el dedo el camino: abre la grande, abre la chica, cierra la chica, cierra la grande.',
      comparison: cmp('<p><em>muy <strong>rico</em></strong></p>', 'Se cruzan: em se cerró antes que strong.', '<p><em>muy <strong>rico</strong></em></p>', 'La de más adentro se cierra primero.'),
    },
  ],
  'h-proyecto-secciones': [
    {
      title: 'Ordena tu proyecto',
      visual: 'arbol',
      analogy: 'Tu proyecto se organiza en tres partes: <header> con el título, <main> con el contenido y <footer> al final.',
      example: ex(code('<header>', '  <h1>Mis juegos</h1>', '</header>', '<main>', '  <p>Mis favoritos.</p>', '</main>', '<footer>', '  <p>Hecho por mí</p>', '</footer>')),
      exampleOutput: render(),
    },
    {
      title: 'Una tarjeta para cada elemento',
      visual: 'ficha',
      analogy: '<article> es una tarjeta que se entiende sola: lleva su propio <h2> y su texto. Van dentro de <main>, una por cada elemento.',
      syntaxParts: [
        part('<article>', 'la tarjeta', 'Abre una tarjeta.', 'action'),
        part('<h2>Ajedrez</h2>', 'su título', 'El nombre del elemento.', 'string'),
        part('</article>', 'cierra', 'Termina la tarjeta.', 'structure'),
      ],
      example: ex(code('<main>', '  <article>', '    <h2>Ajedrez</h2>', '    <p>Un juego de estrategia.</p>', '  </article>', '</main>')),
      exampleOutput: render(),
    },
  ],
  'h-extra-ficha': [
    {
      title: 'Una tarjeta con todo adentro',
      visual: 'ficha',
      analogy: 'Una ficha es un <article> con su título y sus datos. Puede tener una lista adentro.',
      example: ex(code('<article>', '  <h2>Pulpo</h2>', '  <ul>', '    <li>Tiene ocho brazos</li>', '  </ul>', '</article>')),
      exampleOutput: render(),
    },
    {
      title: 'Dentro de main',
      visual: 'arbol',
      analogy: 'El <article> va dentro de <main>: es parte del contenido principal.',
      tip: 'Busca datos curiosos de verdad sobre tu animal: así tu ficha también enseña.',
    },
  ],

  // ── Formularios ──────────────────────────────────────────────
  'h-form-campos': [
    {
      title: 'Un formulario junta campos',
      visual: 'formulario',
      analogy: 'Un formulario es como una ficha de inscripción: tiene espacios para escribir y un botón para enviar.',
      syntaxParts: [
        part('<form>', 'el formulario', 'Agrupa los campos.', 'action'),
        part('<input>', 'un campo', 'Un espacio para escribir.', 'action'),
        part('<button>', 'el botón', 'Envía el formulario.', 'action'),
      ],
      terms: [term('<form>', 'formulario'), term('<input>', 'un campo para escribir')],
      example: ex(code('<form>', '  <input name="nombre">', '  <button>Enviar</button>', '</form>')),
      exampleOutput: render(),
    },
    {
      title: 'name: el nombre del dato',
      visual: 'etiqueta',
      analogy: 'Cada campo lleva name: es la etiqueta del dato cuando se envía. Sin name, lo que escribieron no se manda.',
      syntaxParts: [
        part('<input', 'campo', 'Un espacio para escribir.', 'action'),
        part('id="correo"', 'su id', 'Para que la etiqueta lo encuentre.', 'var'),
        part('name="correo"', 'su nombre', 'Cómo se llama el dato.', 'var'),
        part('type="email"', 'tipo', 'Pide un correo.', 'string'),
      ],
      comparison: cmp('<input id="edad">', 'Sin name: el dato no se envía.', '<input id="edad" name="edad">', 'Con name, el dato viaja con su nombre.'),
    },
    {
      title: '<label>: qué escribir',
      visual: 'formulario',
      analogy: '<label> es el texto que dice qué va en el campo. Su for tiene el mismo valor que el id del campo: así quedan conectados.',
      syntaxParts: [
        part('<label for="nombre">', 'etiqueta', 'for apunta al campo.', 'action'),
        part('<input id="nombre">', 'campo', 'Mismo valor en id.', 'action'),
      ],
      example: ex(code('<label for="color">Color favorito</label>', '<input id="color" name="color">')),
      exampleOutput: render({ caption: "El texto dice qué escribir en el campo" }),
      comparison: cmp('<label for="color">Color</label>\n<input id="colores" name="color">', 'for y id no coinciden: no se conectan.', '<label for="color">Color</label>\n<input id="color" name="color">', 'Mismo valor: color y color.'),
    },
  ],
  'h-form-botones': [
    {
      title: 'Una caja grande para escribir',
      visual: 'formulario',
      analogy: '<textarea> es un campo grande para textos largos, como un mensaje. A diferencia de <input>, sí tiene cierre.',
      syntaxParts: [
        part('<textarea', 'texto largo', 'Un campo grande.', 'action'),
        part('name="idea"', 'su nombre', 'Como en input.', 'var'),
        part('</textarea>', 'cierra', 'Sí lleva cierre.', 'structure'),
      ],
      example: ex(code('<label for="idea">Tu idea</label>', '<textarea id="idea" name="idea"></textarea>')),
      exampleOutput: render(),
      comparison: cmp('<textarea id="idea" name="idea">', 'Sin </textarea>, todo lo que sigue queda adentro.', '<textarea id="idea" name="idea"></textarea>', 'Abre y cierra.'),
    },
    {
      title: 'Elegir entre opciones',
      visual: 'lista',
      analogy: '<select> muestra una lista desplegable. Cada <option> es una opción que se puede elegir.',
      syntaxParts: [
        part('<select name="sabor">', 'el menú', 'Con su name.', 'action'),
        part('<option>Fresa</option>', 'una opción', 'Una por línea.', 'string'),
        part('</select>', 'cierra', 'Termina el menú.', 'structure'),
      ],
      example: ex(code('<select id="sabor" name="sabor">', '  <option>Fresa</option>', '  <option>Chocolate</option>', '</select>')),
      exampleOutput: render({ caption: "Al tocarlo se despliegan las opciones" }),
    },
    {
      title: 'El botón envía',
      visual: 'clic',
      analogy: 'Un <button> dentro del <form> envía todo lo escrito en el formulario.',
      comparison: cmp('<form>\n  <input name="idea">\n</form>\n<button>Enviar</button>', 'El botón quedó fuera del formulario: no envía nada.', '<form>\n  <input name="idea">\n  <button>Enviar</button>\n</form>', 'El botón, dentro del form.'),
    },
  ],
  'h-debug-formulario': [
    {
      title: 'Nombres mal escritos',
      visual: 'lupa',
      analogy: 'El navegador solo conoce las etiquetas bien escritas. Una letra cambiada y la etiqueta no existe: la Lupa te avisa.',
      comparison: cmp('<imagen src="img/estrella.svg" alt="Estrella">', 'imagen no es una etiqueta de HTML.', '<img src="img/estrella.svg" alt="Estrella">', 'La etiqueta se llama img.'),
      tip: 'Lee letra por letra el nombre de la etiqueta de la línea que marca la Lupa.',
    },
    {
      title: 'Cada label con su campo',
      visual: 'formulario',
      analogy: 'Compara el for de cada label con el id de su campo: tienen que ser iguales, letra por letra.',
      comparison: cmp('<label for="mascota">Mascota</label>\n<input id="masc" name="mascota">', 'for y id distintos.', '<label for="mascota">Mascota</label>\n<input id="mascota" name="mascota">', 'Iguales: mascota y mascota.'),
    },
  ],
  'h-extra-encuesta': [
    {
      title: 'Todos los controles juntos',
      visual: 'formulario',
      analogy: 'Una encuesta mezcla campos: uno corto con su label, un select para elegir y un textarea para opinar.',
      example: ex(code('<form>', '  <label for="curso">Curso</label>', '  <input id="curso" name="curso">', '  <button>Enviar</button>', '</form>')),
      exampleOutput: render(),
    },
    {
      title: 'Preguntas claras',
      visual: 'pregunta',
      analogy: 'El texto de cada label es la pregunta. Si es clara, la gente responde mejor.',
      tip: 'Dale a cada campo un name distinto: así cada respuesta llega con su propio nombre.',
    },
  ],
  'h-jefe-proyecto': [
    {
      title: 'Todo lo que ya sabes',
      visual: 'trofeo',
      analogy: 'Tu página completa usa todas las piezas de la etapa. Arma primero el esqueleto (cabecera, principal, pie) y después llénalo.',
      terms: [
        term('<header> <nav> <main> <footer>', 'las partes de la página'),
        term('<article> + <h2>', 'una tarjeta'),
        term('<img alt>', 'imagen con descripción'),
        term('<form> <label> <input> <button>', 'el formulario'),
      ],
      tip: 'Revisa la Lupa después de cada parte: es más fácil encontrar un error recién escrito.',
    },
  ],
}
