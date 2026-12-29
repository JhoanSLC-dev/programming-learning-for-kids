import type { Snippet } from '@/core/curriculum/schema'

/** Bloques del Modo Asistido para SQL. Cada lección elige los que ya presentó. */
export const Q = {
  todo: { label: 'Ver una tabla', code: 'SELECT * FROM tabla;', select: 'tabla' },
  columnas: { label: 'Elegir columnas', code: 'SELECT columna1, columna2 FROM tabla;', select: 'columna1, columna2' },
  where: { label: 'Filtrar (WHERE)', code: 'WHERE edad > 3', select: 'edad > 3' },
  texto: { label: 'Filtrar por texto', code: "WHERE especie = 'gato'", select: 'gato' },
  orden: { label: 'Ordenar (ORDER BY)', code: 'ORDER BY columna', select: 'columna' },
  contar: { label: 'Contar filas', code: 'SELECT COUNT(*) FROM tabla;', select: 'tabla' },
  insert: { label: 'Agregar una fila', code: "INSERT INTO tabla (columna1, columna2) VALUES ('texto', 1);", select: 'tabla' },
  update: { label: 'Cambiar filas', code: "UPDATE tabla SET columna = 1 WHERE nombre = 'texto';", select: 'tabla' },
  delete: { label: 'Borrar filas', code: "DELETE FROM tabla WHERE nombre = 'texto';", select: 'tabla' },
  create: { label: 'Crear una tabla', code: 'CREATE TABLE tabla (\n  id INTEGER PRIMARY KEY,\n  nombre TEXT\n);', select: 'tabla' },
  join: { label: 'Unir dos tablas', code: 'SELECT a.columna, b.columna\nFROM a\nJOIN b ON a.b_id = b.id;', select: 'a' },
} satisfies Record<string, Snippet>
