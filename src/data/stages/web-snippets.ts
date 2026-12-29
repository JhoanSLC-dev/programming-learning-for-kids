import type { Snippet } from '@/core/curriculum/schema'

/** Bloques del Modo Asistido para HTML. Cada lección elige los que ya presentó. */
export const H = {
  h1: { label: '<h1>', code: '<h1>Título</h1>', select: 'Título' },
  h2: { label: '<h2>', code: '<h2>Subtítulo</h2>', select: 'Subtítulo' },
  p: { label: '<p>', code: '<p>Escribe aquí tu texto.</p>', select: 'Escribe aquí tu texto.' },
  strong: { label: '<strong>', code: '<strong>importante</strong>', select: 'importante' },
  em: { label: '<em>', code: '<em>énfasis</em>', select: 'énfasis' },
  br: { label: '<br>', code: '<br>' },
  a: { label: 'Enlace', code: '<a href="https://es.wikipedia.org">Texto del enlace</a>', select: 'Texto del enlace' },
  img: { label: 'Imagen', code: '<img src="img/estrella.svg" alt="Describe la imagen">', select: 'Describe la imagen' },
  ul: { label: 'Lista', code: '<ul>\n  <li>Primero</li>\n  <li>Segundo</li>\n  <li>Tercero</li>\n</ul>', select: 'Primero' },
  ol: { label: 'Lista numerada', code: '<ol>\n  <li>Paso uno</li>\n  <li>Paso dos</li>\n  <li>Paso tres</li>\n</ol>', select: 'Paso uno' },
  li: { label: '<li>', code: '<li>Elemento</li>', select: 'Elemento' },
  section: { label: 'Sección', code: '<section>\n  <h2>Título de la sección</h2>\n  <p>Contenido</p>\n</section>', select: 'Título de la sección' },
  semantica: { label: 'Cabecera + principal + pie', code: '<header>\n  <h1>Mi página</h1>\n</header>\n<main>\n  <p>Contenido</p>\n</main>\n<footer>\n  <p>Hecho por mí</p>\n</footer>', select: 'Mi página' },
  nav: { label: 'Menú', code: '<nav>\n  <a href="#inicio">Inicio</a>\n  <a href="#contacto">Contacto</a>\n</nav>' },
  tarjeta: { label: 'Tarjeta', code: '<article>\n  <img src="img/estrella.svg" alt="Describe la imagen">\n  <h2>Nombre</h2>\n  <p>Descripción</p>\n</article>', select: 'Nombre' },
  form: { label: 'Formulario', code: '<form>\n  <label for="nombre">Tu nombre</label>\n  <input id="nombre" name="nombre">\n  <button>Enviar</button>\n</form>', select: 'Tu nombre' },
  campo: { label: 'Campo', code: '<label for="dato">Dato</label>\n<input id="dato" name="dato">', select: 'dato' },
  textarea: { label: 'Texto largo', code: '<label for="idea">Tu idea</label>\n<textarea id="idea" name="idea"></textarea>', select: 'Tu idea' },
  select: { label: 'Opciones', code: '<select name="opcion">\n  <option>Uno</option>\n  <option>Dos</option>\n  <option>Tres</option>\n</select>' },
} satisfies Record<string, Snippet>

/** Bloques del Modo Asistido para CSS, incluidos presets de Flexbox. */
export const C = {
  regla: { label: 'Regla', code: 'selector {\n  propiedad: valor;\n}', select: 'selector' },
  color: { label: 'color', code: 'color: teal;', select: 'teal' },
  fondo: { label: 'Fondo', code: 'background-color: lightyellow;', select: 'lightyellow' },
  tamano: { label: 'Tamaño de letra', code: 'font-size: 24px;', select: '24px' },
  centrar: { label: 'Centrar texto', code: 'text-align: center;' },
  padding: { label: 'padding', code: 'padding: 16px;', select: '16px' },
  margin: { label: 'margin', code: 'margin: 12px;', select: '12px' },
  border: { label: 'border', code: 'border: 2px solid teal;', select: '2px' },
  radius: { label: 'Esquinas', code: 'border-radius: 12px;', select: '12px' },
  flexFila: { label: 'Flex: fila centrada', code: 'display: flex;\njustify-content: center;\nalign-items: center;\ngap: 12px;' },
  flexColumna: { label: 'Flex: columna', code: 'display: flex;\nflex-direction: column;\ngap: 8px;' },
  flexEntre: { label: 'Flex: espacio entre', code: 'display: flex;\njustify-content: space-between;' },
  wrap: { label: 'Flex: envolver', code: 'flex-wrap: wrap;' },
  media: { label: '@media', code: '@media (max-width: 600px) {\n  selector {\n    flex-direction: column;\n  }\n}', select: 'selector' },
} satisfies Record<string, Snippet>
