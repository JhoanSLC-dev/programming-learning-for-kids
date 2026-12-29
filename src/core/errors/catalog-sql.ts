import type { ErrorRule } from '@/core/curriculum/schema'

/** Traductor humano de SQL (mensajes de SQLite). Marcadores: {where}, {line}, {word}. */
const r = (code: string, title: string, explanation: string, expected: string, hint: string): ErrorRule => ({ code, title, explanation, expected, hint })

export const SQL_ERROR_CATALOG: ErrorRule[] = [
  r('sql-tabla', 'No existe la tabla «{word}»', '{where} pides la tabla «{word}», pero tu base de datos no tiene ninguna con ese nombre.', 'El nombre exacto de una tabla que aparece en «Tus tablas».', 'Compara letra por letra con el nombre de la tabla: ¿le falta o le sobra una s?'),
  r('sql-columna', 'No existe la columna «{word}»', '{where} usas «{word}», pero la tabla no tiene una columna con ese nombre. Si es un texto, va entre comillas simples.', 'El nombre de una columna, o un texto entre comillas simples: \'gato\'.', 'Mira los títulos de la tabla. Si querías escribir un dato, ponlo así: \'{word}\'.'),
  r('sql-sintaxis', 'Algo no encaja cerca de «{word}»', '{where}, justo antes de «{word}» o en esa misma palabra, la computadora se confundió: quizá falta una coma, sobra una palabra o una orden está mal escrita.', 'Las piezas en orden: SELECT columnas FROM tabla WHERE condición;', 'Revisa la palabra «{word}» y lo que está justo antes: ¿está bien escrita? ¿falta una coma?'),
  r('sql-incompleto', 'La instrucción quedó a medias', '{where} la instrucción termina antes de tiempo: falta cerrar un paréntesis o completar una parte.', 'Cada ( con su ) y cada orden completa.', 'Cuenta los paréntesis y revisa que la última línea termine la idea.'),
  r('sql-simbolo', 'Hay un texto sin cerrar: {word}', '{where} empieza un texto con comilla, pero no termina.', 'Textos entre dos comillas simples: \'gato\'.', 'Busca la comilla que abre {word} y agrégale su comilla de cierre.'),
  r('sql-ya-existe', 'La tabla «{word}» ya existe', '{where} intentas crear «{word}», pero ya hay una tabla con ese nombre.', 'Un nombre nuevo para la tabla.', 'Elige otro nombre, o usa la tabla que ya existe.'),
  r('sql-repetido', 'Ese {word} ya está en la tabla', '{where} agregas un valor de «{word}» que ya tiene otra fila, y esa columna no admite repetidos.', 'Un valor distinto para «{word}».', 'Mira la tabla: si es el id, cámbialo por uno que no exista (o no lo escribas y se pone solo).'),
  r('sql-vacio', 'Falta el dato de «{word}»', '{where} la fila nueva no trae «{word}», y esa columna no puede quedar vacía.', 'Un valor para «{word}» en el INSERT.', 'Agrega {word} a la lista de columnas y su valor entre los VALUES.'),
  r('sql-valores', 'No coinciden columnas y valores', '{where} la cantidad de valores no es igual a la cantidad de columnas.', 'Tantos valores como columnas, en el mismo orden.', 'Cuenta: columnas entre los primeros paréntesis, valores en VALUES (…). ¿Faltó una coma?'),
  r('sql-ambigua', '¿«{word}» de cuál tabla?', '{where} usas «{word}», pero esa columna está en las dos tablas del JOIN.', 'El nombre de la tabla y un punto: mascotas.{word}', 'Escribe tabla.columna para decir de qué tabla viene.'),
  r('sql-funcion', 'No conozco «{word}»', '{where} usas {word}(…), pero no es una función de SQL.', 'Una función como COUNT(*), o el nombre de una columna sin paréntesis.', 'Revisa cómo está escrito: COUNT va en inglés.'),
  r('sql-agregado', 'COUNT no va en WHERE', '{where} pusiste {word} dentro del WHERE. WHERE mira las filas de una en una, y COUNT cuenta todas juntas.', 'COUNT(*) después del SELECT: SELECT COUNT(*) FROM tabla WHERE …', 'Mueve COUNT(*) al principio, justo después de SELECT.'),
  r('sql-tiempo', 'Tu consulta tardó demasiado', 'El taller esperó tres segundos y tu consulta no terminó, así que la detuvo para que nada se congele.', 'Consultas que terminan.', 'Busca una consulta que se repite sin fin (por ejemplo, un WITH RECURSIVE sin límite).'),
  r('sql-otro', 'SQL no pudo terminar', '{where} la base de datos encontró un problema y se detuvo.', 'Una instrucción como las de los ejemplos de la guía.', 'Compara tu línea con el ejemplo de la guía, pieza por pieza.'),
]
