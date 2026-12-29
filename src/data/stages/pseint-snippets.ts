import type { Snippet } from '@/core/curriculum/schema'

/**
 * Bloques del Modo Asistido para PSeInt. Cada lección elige los que ya presentó.
 * `guide`: el asistente pide los datos, arma la línea en vivo y explica cada pieza.
 */
export const S = {
  algoritmo: { label: 'Algoritmo', code: 'Algoritmo MiPrograma\n    Escribir "Hola"\nFinAlgoritmo', select: 'MiPrograma' },
  escribir: {
    label: 'Escribir',
    code: 'Escribir "texto"',
    guide: {
      template: 'Escribir "{texto}"',
      fields: [{ key: 'texto', label: '¿Qué quieres mostrar?', default: '¡Hola!' }],
      parts: [
        { code: 'Escribir', meaning: 'Muestra algo en la consola, en una línea nueva.' },
        { code: '"…"', meaning: 'Las comillas marcan un texto: se muestra tal cual, sin las comillas.' },
      ],
    },
  },
  comentario: {
    label: 'Comentario',
    code: '// nota para ti',
    guide: {
      template: '// {nota}',
      fields: [{ key: 'nota', label: 'Tu nota', default: 'nota para ti' }],
      parts: [{ code: '//', meaning: 'Todo lo que sigue es una nota para personas: la computadora la ignora.' }],
    },
  },
  definir: {
    label: 'Definir',
    code: 'Definir nombre Como Cadena',
    guide: {
      template: 'Definir {caja} Como {tipo}',
      fields: [
        { key: 'caja', label: 'Nombre de la caja', default: 'nombre' },
        { key: 'tipo', label: '¿Qué guardará?', default: 'Cadena', options: ['Cadena', 'Entero', 'Real', 'Logico'] },
      ],
      parts: [
        { code: 'Definir', meaning: 'Crea una caja de memoria nueva y vacía.' },
        { code: 'Como Cadena', meaning: 'Cadena = texto. Entero = número sin decimales. Real = con decimales. Logico = sí/no.' },
      ],
    },
  },
  asignar: {
    label: 'Guardar <-',
    code: 'variable <- 0',
    guide: {
      template: '{caja} <- {valor}',
      fields: [
        { key: 'caja', label: 'Caja', default: 'edad' },
        { key: 'valor', label: 'Valor (texto con comillas)', default: '10' },
      ],
      parts: [
        { code: '<-', meaning: 'La flecha guarda el valor de la derecha dentro de la caja de la izquierda.' },
        { code: '"Ana" o 10', meaning: 'Los textos van entre comillas; los números, sin comillas.' },
      ],
    },
  },
  leer: {
    label: 'Leer',
    code: 'Leer respuesta',
    guide: {
      template: 'Leer {caja}',
      fields: [{ key: 'caja', label: '¿En qué caja guardas la respuesta?', default: 'respuesta' }],
      parts: [{ code: 'Leer', meaning: 'Pausa el programa, espera que alguien escriba en la consola y lo guarda en la caja.' }],
    },
  },
  si: {
    label: 'Si',
    code: 'Si condicion Entonces\n    Escribir "sí"\nFinSi',
    guide: {
      template: 'Si {condicion} Entonces\n    Escribir "{mensaje}"\nFinSi',
      fields: [
        { key: 'condicion', label: 'Condición (pregunta de sí o no)', default: 'edad >= 12' },
        { key: 'mensaje', label: 'Mensaje si es verdad', default: 'Sí se cumple' },
      ],
      parts: [
        { code: 'Si … Entonces', meaning: 'Pregunta algo. Si la respuesta es verdadera, hace lo de adentro.' },
        { code: 'FinSi', meaning: 'Marca dónde termina lo que depende de la pregunta.' },
      ],
    },
  },
  sisino: {
    label: 'Si / SiNo',
    code: 'Si condicion Entonces\n    Escribir "sí"\nSiNo\n    Escribir "no"\nFinSi',
    guide: {
      template: 'Si {condicion} Entonces\n    Escribir "{si}"\nSiNo\n    Escribir "{no}"\nFinSi',
      fields: [
        { key: 'condicion', label: 'Condición', default: 'edad >= 12' },
        { key: 'si', label: 'Si es verdad', default: 'Puedes pasar' },
        { key: 'no', label: 'Si no', default: 'Todavía no' },
      ],
      parts: [
        { code: 'SiNo', meaning: 'El otro camino: se ejecuta solo cuando la condición es falsa.' },
        { code: 'FinSi', meaning: 'Solo uno de los dos caminos se ejecuta, nunca los dos.' },
      ],
    },
  },
  mientras: {
    label: 'Mientras',
    code: 'Mientras condicion Hacer\n    Escribir "otra vez"\nFinMientras',
    guide: {
      template: 'Mientras {condicion} Hacer\n    Escribir "otra vez"\nFinMientras',
      fields: [{ key: 'condicion', label: 'Repetir mientras…', default: 'n > 0' }],
      parts: [
        { code: 'Mientras … Hacer', meaning: 'Repite lo de adentro una y otra vez mientras la condición sea verdadera.' },
        { code: 'FinMientras', meaning: 'Vuelve arriba a revisar la condición. ¡Algo de adentro debe cambiarla!' },
      ],
    },
  },
  para: {
    label: 'Para',
    code: 'Para i <- 1 Hasta 10 Hacer\n    Escribir i\nFinPara',
    guide: {
      template: 'Para {caja} <- {desde} Hasta {hasta} Hacer\n    Escribir {caja}\nFinPara',
      fields: [
        { key: 'caja', label: 'Caja contadora', default: 'i' },
        { key: 'desde', label: 'Desde', default: '1' },
        { key: 'hasta', label: 'Hasta', default: '10' },
      ],
      parts: [
        { code: 'Para i <- 1 Hasta 10', meaning: 'Repite un número exacto de veces: i vale 1, luego 2… hasta 10.' },
        { code: 'FinPara', meaning: 'Suma 1 a i y vuelve a empezar, hasta pasar el límite.' },
      ],
    },
  },
  subproceso: {
    label: 'SubProceso',
    code: 'SubProceso Saludar\n    Escribir "Hola"\nFinSubProceso',
    guide: {
      template: 'SubProceso {nombre}\n    Escribir "Hola"\nFinSubProceso',
      fields: [{ key: 'nombre', label: 'Nombre de tu instrucción', default: 'Saludar' }],
      parts: [
        { code: 'SubProceso', meaning: 'Inventa una instrucción nueva con un nombre. Va fuera del Algoritmo.' },
        { code: 'Saludar()', meaning: 'Para usarla, escribe su nombre con paréntesis dentro del Algoritmo.' },
      ],
    },
  },
  funcion: {
    label: 'SubProceso con retorno',
    code: 'SubProceso resultado <- Doble(n)\n    resultado <- n * 2\nFinSubProceso',
    guide: {
      template: 'SubProceso resultado <- {nombre}(n)\n    resultado <- n * 2\nFinSubProceso',
      fields: [{ key: 'nombre', label: 'Nombre de la función', default: 'Doble' }],
      parts: [
        { code: 'resultado <-', meaning: 'La caja resultado es lo que la función devuelve al terminar.' },
        { code: '(n)', meaning: 'n es el dato que recibe: una caja que se llena al llamarla.' },
      ],
    },
  },
  avanzar: { label: 'Avanzar', code: 'Avanzar' },
  girarIzquierda: { label: 'GirarIzquierda', code: 'GirarIzquierda' },
  girarDerecha: { label: 'GirarDerecha', code: 'GirarDerecha' },
} satisfies Record<string, Snippet>

/** Arma la línea del asistente con los valores elegidos (vacío → valor por defecto). */
export function fillSnippet(snippet: Snippet, values: Record<string, string>): string {
  const g = snippet.guide
  if (!g) return snippet.code
  return g.fields.reduce((code, f) => code.replaceAll(`{${f.key}}`, values[f.key]?.trim() || f.default), g.template)
}
