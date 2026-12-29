import type { Creation } from '@/core/curriculum/state-schema'

/** Punto de partida de cada tipo de creación del modo libre. */
export const NEW_CREATION: Record<Creation['kind'], { title: string; files: Record<string, string> }> = {
  pseint: { title: 'Mi programa', files: { main: 'Algoritmo MiPrograma\n    Escribir "¡Hola!"\nFinAlgoritmo\n' } },
  web: {
    title: 'Mi página',
    files: {
      'index.html': '<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <title>Mi página</title>\n</head>\n<body>\n  <h1>Mi página</h1>\n  <p>Escribe aquí lo que quieras contar.</p>\n</body>\n</html>\n',
      'styles.css': '',
      'app.js': '',
    },
  },
}
