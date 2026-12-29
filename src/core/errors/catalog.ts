import type { ErrorRule } from '@/core/curriculum/schema'
import { WEB_ERROR_CATALOG } from './catalog-web'
import { HTTP_ERROR_CATALOG } from './catalog-http'
import { SQL_ERROR_CATALOG } from './catalog-sql'

/**
 * Catálogo central del traductor humano (PSeInt; HTML/CSS en catalog-web.ts).
 * Marcadores disponibles: {line} y los `data` de cada error ({name}, {word}, {suggestion}…).
 * tests/errors.test.ts comprueba que todo código que lanza el motor tiene su regla.
 */
const r = (code: string, title: string, explanation: string, expected: string, hint: string): ErrorRule => ({ code, title, explanation, expected, hint })

export const ERROR_CATALOG: ErrorRule[] = [
  // ── Escritura del código ─────────────────────────────────────────────
  r('hueco', 'Queda un hueco por completar', 'En la línea {line} todavía está el hueco ___.', 'Que reemplaces ___ por el código que falta.', 'Lee la misión: te dice qué va en ese hueco.'),
  r('texto-sin-cerrar', 'Comillas sin cerrar', 'En la línea {line} abriste comillas pero no las cerraste.', 'Que el texto termine con otra comilla: "así".', 'Cuenta las comillas de la línea {line}: deben ir en pares.'),
  r('caracter-desconocido', 'Símbolo desconocido: {char}', 'En la línea {line} hay un {char} que PSeInt no entiende.', 'Solo letras, números, comillas y operadores como + - * / <-.', 'Borra el {char}. Si es parte de un texto, ponlo entre comillas.'),
  r('falta-algoritmo', 'Falta el inicio del algoritmo', 'Tu programa debe empezar con la palabra Algoritmo y un nombre.', 'Una primera línea como: Algoritmo MiPrograma', 'Escribe Algoritmo y un nombre arriba de todo, y FinAlgoritmo al final.'),
  r('falta-nombre-algoritmo', 'El algoritmo no tiene nombre', 'En la línea {line}, después de Algoritmo falta un nombre.', 'Algo como: Algoritmo Saludo', 'El nombre va pegado a Algoritmo, sin espacios dentro: MiJuego.'),
  r('algoritmo-repetido', 'Hay dos Algoritmo', 'En la línea {line} empieza otro Algoritmo, pero solo puede haber uno.', 'Un solo Algoritmo con su FinAlgoritmo.', 'Junta todo dentro del mismo Algoritmo, o conviértelo en un SubProceso.'),
  r('codigo-fuera-del-algoritmo', 'Código fuera del algoritmo', 'La línea {line} está después de FinAlgoritmo.', 'Que todo el código esté entre Algoritmo y FinAlgoritmo.', 'Mueve esa línea antes de FinAlgoritmo.'),
  r('falta-finalgoritmo', 'Falta cerrar el algoritmo', 'El Algoritmo de la línea {line} no tiene su FinAlgoritmo.', 'Una última línea que diga: FinAlgoritmo', 'Algoritmo y FinAlgoritmo son como abrir y cerrar una caja.'),
  r('cierre-sin-apertura', '{word} sin su pareja', 'En la línea {line} hay un {word}, pero no se abrió nada que cerrar ahí.', 'Que cada cierre tenga su apertura: Si…FinSi, Mientras…FinMientras.', 'Busca si falta el Si, Mientras o Para de arriba, o borra este {word}.'),
  r('sobra-texto', 'Sobra algo en la línea', 'En la línea {line}, después de la instrucción aparece {text} y la computadora no sabe qué hacer con eso.', 'Una sola instrucción por línea.', 'Si querías mostrar varias cosas, sepáralas con comas.'),
  r('palabra-fuera-de-lugar', '{word} fuera de lugar', 'En la línea {line} aparece {word}, pero no puede empezar una línea ahí.', 'Que {word} vaya dentro de una instrucción completa.', 'Revisa la línea anterior: quizá {word} debía ir junto a ella.'),
  r('no-soportado', '{word} todavía no está disponible', 'En la línea {line} usaste {word}. Esa instrucción llegará más adelante.', 'Usar las instrucciones que ya aprendiste.', 'Prueba con Mientras para repetir, o con Si para decidir.'),
  r('instruccion-desconocida-sugerencia', 'Palabra desconocida: {word}', 'En la línea {line} escribiste {word}. ¿Quisiste decir {suggestion}?', 'Una instrucción que la computadora conozca, como {suggestion}.', 'Revisa letra por letra: {word} → {suggestion}.'),
  r('instruccion-desconocida', 'No entiendo la línea {line}', 'La línea {line} empieza con {word}, y eso no es una instrucción conocida.', 'Una instrucción como Escribir, Leer, Si, Mientras o una asignación con <-.', 'Si querías guardar un valor, usa: variable <- valor.'),
  r('palabra-reservada', '{word} es una palabra reservada', 'En la línea {line} usas {word} como nombre de variable, pero PSeInt ya la usa para otra cosa.', 'Otro nombre, como {word}1 o mi{word}.', 'Y, O, NO y MOD son operadores; Si, Para, Leer… son instrucciones. Elige un nombre distinto.'),
  r('asignacion-con-igual', 'Usa <- para guardar', 'En la línea {line} usaste = para guardar un valor en {name}.', 'Una flecha: {name} <- valor', 'En PSeInt el = sirve para comparar. Para guardar se usa <- (menor que y guion).'),
  r('expresion-incompleta', 'Falta un valor', 'En la línea {line} la computadora esperaba un valor (un número, un texto o una variable), pero encontró {found}.', 'Algo como 5, "hola" o una variable.', 'Revisa si quedó un operador suelto, como + o *, sin nada a un lado.'),
  r('parentesis-sin-cerrar', 'Paréntesis sin cerrar', 'En la línea {line} abriste un paréntesis ( que no se cierra.', 'Que cada ( tenga su ).', 'Cuenta los paréntesis de la línea {line}.'),
  r('falta-coma', 'Falta una coma', 'En la línea {line} hay dos valores juntos sin coma entre ellos.', 'Valores separados por coma: Escribir "Hola ", nombre', 'Pon una coma entre cada texto o variable.'),
  r('escribir-vacio', 'Escribir sin nada que mostrar', 'En la línea {line} hay un Escribir, pero no le dijiste qué mostrar.', 'Algo después de Escribir, como: Escribir "Hola"', 'Pon un texto entre comillas o una variable después de Escribir.'),
  r('sin-saltar-incompleto', 'Falta "Saltar"', 'En la línea {line} escribiste Sin, pero la forma completa es Sin Saltar.', 'Escribir Sin Saltar "texto"', 'Agrega la palabra Saltar después de Sin.'),
  r('leer-sin-variable', 'Leer necesita una variable', 'En la línea {line}, después de Leer debe ir el nombre de una variable.', 'Algo como: Leer nombre', 'Leer guarda lo que escribe la persona en una variable.'),
  r('definir-sin-variable', 'Definir necesita un nombre', 'En la línea {line}, después de Definir debe ir el nombre de la variable.', 'Algo como: Definir edad Como Entero', 'Los nombres empiezan con letra y no llevan espacios.'),
  r('falta-como', 'Falta "Como"', 'En la línea {line} falta la palabra Como para decir el tipo de la variable.', 'Definir edad Como Entero', 'La forma es: Definir nombre Como Tipo.'),
  r('tipo-desconocido', 'Tipo desconocido: {word}', 'En la línea {line}, {word} no es un tipo de variable.', 'Uno de estos: Entero, Real, Cadena o Logico.', 'Entero = números sin decimales, Real = con decimales, Cadena = texto, Logico = Verdadero/Falso.'),
  r('falta-entonces', 'Falta "Entonces"', 'El Si de la línea {line} necesita la palabra Entonces después de la condición.', 'Si edad >= 18 Entonces', 'La forma es: Si condición Entonces … FinSi.'),
  r('falta-finsi', 'Falta cerrar el Si', 'El Si de la línea {line} no tiene su FinSi.', 'Un FinSi donde termina lo que se hace si la condición se cumple.', 'Cada Si se cierra con FinSi. Revisa la sangría para ver dónde termina.'),
  r('falta-hacer', 'Falta "Hacer"', 'El {word} de la línea {line} necesita la palabra Hacer.', 'Mientras condición Hacer   ó   Para i <- 1 Hasta 10 Hacer', 'Agrega Hacer al final de la línea {line}.'),
  r('falta-finmientras', 'Falta cerrar el Mientras', 'El Mientras de la línea {line} no tiene su FinMientras.', 'Un FinMientras donde termina lo que se repite.', 'Cada Mientras se cierra con FinMientras.'),
  r('para-sin-variable', 'Para necesita una variable', 'En la línea {line}, después de Para va la variable que cuenta.', 'Para i <- 1 Hasta 10 Hacer', 'Usa una letra o nombre como i, vuelta o numero.'),
  r('para-sin-flecha', 'Falta la flecha en el Para', 'En la línea {line} falta <- para dar el valor inicial.', 'Para {name} <- 1 Hasta 10 Hacer', 'La flecha <- se escribe con menor que y guion.'),
  r('falta-hasta', 'Falta "Hasta"', 'En el Para de la línea {line} falta la palabra Hasta.', 'Para i <- 1 Hasta 10 Hacer', 'Hasta dice dónde para de contar.'),
  r('con-paso-incompleto', 'Falta "Paso"', 'En la línea {line} escribiste Con, pero la forma completa es Con Paso.', 'Para i <- 0 Hasta 10 Con Paso 2 Hacer', 'Agrega Paso y el número de saltos.'),
  r('falta-finpara', 'Falta cerrar el Para', 'El Para de la línea {line} no tiene su FinPara.', 'Un FinPara donde termina lo que se repite.', 'Cada Para se cierra con FinPara.'),
  r('falta-nombre-subproceso', 'El SubProceso no tiene nombre', 'En la línea {line}, después de SubProceso falta su nombre.', 'SubProceso Saludar', 'El nombre es como vas a llamarlo después.'),
  r('parametro-invalido', 'Parámetro inválido', 'En la línea {line}, {text} no sirve como parámetro.', 'Nombres separados por comas: SubProceso Sumar(a, b)', 'Los parámetros son nombres de variables.'),
  r('falta-finsubproceso', 'Falta cerrar el SubProceso', 'El SubProceso de la línea {line} no tiene su FinSubProceso.', 'Un FinSubProceso al terminar sus instrucciones.', 'Cada SubProceso se cierra con FinSubProceso, fuera del Algoritmo.'),
  r('subproceso-repetido', 'SubProceso repetido', 'Ya existe otro SubProceso llamado {name}.', 'Nombres distintos para cada SubProceso.', 'Cambia el nombre de uno de los dos.'),

  // ── Mientras se ejecuta ──────────────────────────────────────────────
  r('variable-desconocida-sugerencia', 'No conozco la variable {name}', 'En la línea {line} usas {name}, pero no existe. ¿Quisiste decir {suggestion}?', 'Una variable creada antes, como {suggestion}.', 'Revisa cómo la escribiste: {name} → {suggestion}.'),
  r('variable-desconocida', 'No conozco la variable {name}', 'En la línea {line} usas {name}, pero todavía no existe.', 'Que antes le des un valor: {name} <- algo, o Leer {name}.', 'Si querías mostrar ese texto tal cual, ponlo entre comillas: "{name}".'),
  r('variable-sin-valor', '{name} está vacía', 'En la línea {line} usas {name}, pero todavía no le guardaste ningún valor.', 'Algo como {name} <- 0 o Leer {name} antes de usarla.', 'Definir crea la caja, pero la caja empieza vacía.'),
  r('variable-repetida', '{name} ya está definida', 'En la línea {line} defines {name} otra vez.', 'Definir cada variable una sola vez.', 'Borra el segundo Definir de {name}.'),
  r('tipo-incompatible', 'Tipo equivocado para {name}', 'En la línea {line} intentas guardar {got} ({value}) en {name}, que es de tipo {expected}.', 'Un valor de tipo {expected} para {name}.', 'Si {name} debe guardar otra cosa, cambia su Definir o usa otra variable.'),
  r('entero-con-decimales', '{name} no acepta decimales', 'En la línea {line} intentas guardar {value} en {name}, que es Entero.', 'Un número sin decimales, o definir {name} Como Real.', 'Si necesitas decimales, usa Real. Si no, prueba TRUNC() o REDON().'),
  r('operacion-incompatible', 'Esa operación no se puede hacer', 'En la línea {line} intentas usar {op} con {left} y {right}.', 'Operaciones entre números (o + entre dos textos).', 'Para mostrar texto y números juntos, sepáralos con coma en Escribir: Escribir "Total: ", total'),
  r('comparacion-incompatible', 'Comparas cosas distintas', 'En la línea {line} comparas {left} con {right}.', 'Comparar números con números, o textos con textos.', 'Si un número está entre comillas, es un texto: "5" no es lo mismo que 5.'),
  r('condicion-no-logica', 'La condición no es una pregunta', 'La condición del {where} de la línea {line} da {value}, pero debe ser Verdadero o Falso.', 'Una comparación como edad >= 18 o nombre = "Ana".', 'Usa un comparador: = , <> , < , > , <= o >=.'),
  r('logico-no-booleano', '{op} necesita Verdadero o Falso', 'En la línea {line}, {op} recibe {value}, que no es Verdadero ni Falso.', 'Comparaciones a cada lado: (edad > 5) Y (edad < 12)', 'Cada lado de Y / O debe ser una comparación completa.'),
  r('division-cero', 'División entre cero', 'En la línea {line} se intenta dividir entre 0, y eso no tiene resultado.', 'Un divisor distinto de cero.', 'Antes de dividir, revisa con Si que el divisor no sea 0.'),
  r('demasiados-pasos', 'El programa no termina', 'Después de {max} pasos el programa sigue en la línea {line}. Parece un ciclo que nunca acaba.', 'Que la condición del ciclo en algún momento sea Falso.', 'Revisa que la variable de la condición cambie dentro del ciclo (por ejemplo, contador <- contador + 1).'),
  r('para-no-numero', 'El Para necesita números', 'En la línea {line}, el Para recibe {value} en lugar de un número.', 'Para i <- 1 Hasta 10 Hacer', 'Desde y Hasta deben ser números o variables con números.'),
  r('paso-cero', 'Paso 0 no avanza', 'En la línea {line} usas Con Paso 0: el Para nunca avanzaría.', 'Un paso distinto de 0, como 1, 2 o -1.', 'Con Paso dice cuánto suma la variable en cada vuelta.'),
  r('faltan-entradas', 'Faltan datos', 'El programa pidió {name} en la línea {line}, pero no recibió un dato válido.', 'Un dato para cada Leer.', 'Escribe el dato en la consola y pulsa Enviar.'),
  r('subproceso-desconocido-sugerencia', 'No conozco {name}', 'En la línea {line} llamas a {name}, que no existe. ¿Quisiste decir {suggestion}?', 'Un SubProceso que hayas creado, como {suggestion}.', 'Revisa letra por letra: {name} → {suggestion}.'),
  r('subproceso-desconocido', 'No conozco {name}', 'En la línea {line} llamas a {name}, pero no existe ningún SubProceso con ese nombre.', 'Crear SubProceso {name} … FinSubProceso fuera del Algoritmo.', 'Si querías guardar un valor, usa <-.'),
  r('subproceso-sin-retorno', '{name} no devuelve nada', 'En la línea {line} usas {name} como si diera un valor, pero no devuelve ninguno.', 'Un SubProceso con retorno: SubProceso resultado <- {name}(…)', 'Llámalo en su propia línea, o agrégale un valor de retorno.'),
  r('retorno-sin-valor', '{name} no guardó su resultado', 'El SubProceso {name} terminó sin darle valor a {var}.', 'Que dentro del SubProceso hagas {var} <- algo.', 'La variable de retorno es la que el SubProceso entrega al terminar.'),
  r('argumentos-incorrectos', 'Cantidad de datos equivocada', 'En la línea {line} llamas a {name} con {got} dato(s), pero espera {expected}.', '{expected} dato(s) entre paréntesis, separados por comas.', 'Mira la línea del SubProceso: ahí dice cuántos parámetros recibe.'),
  r('recursion-profunda', '{name} se llama demasiadas veces', '{name} se llama a sí mismo una y otra vez sin parar.', 'Que el SubProceso termine en algún momento.', 'Revisa que tenga un caso en el que ya no se llame.'),
  r('funcion-sin-uso', 'El resultado de {name} se pierde', 'En la línea {line} llamas a {name}, pero no guardas ni muestras su resultado.', 'variable <- {name}(…)   o   Escribir {name}(…)', 'Las funciones como RAIZ o LONGITUD devuelven un valor: úsalo.'),
  r('argumento-tipo', '{name} recibió algo inesperado', 'En la línea {line}, {name} necesita {expected}.', '{expected} entre los paréntesis.', 'Revisa qué valor le estás pasando.'),
  r('raiz-negativa', 'Raíz de un número negativo', 'En la línea {line} se intenta sacar la raíz de un número negativo.', 'Un número mayor o igual a 0.', 'Revisa con Si que el número no sea negativo.'),
  r('robot-muro', '¡El robot chocó con un muro!', 'En la línea {line} el robot avanzó hacia un muro.', 'Girar antes de llegar al muro.', 'Cuenta las casillas en el escenario y gira con GirarDerecha o GirarIzquierda.'),
  r('robot-borde', '¡El robot se salió del tablero!', 'En la línea {line} el robot avanzó fuera del tablero.', 'Avanzar solo hasta el borde.', 'Cuenta cuántas casillas hay hasta la meta.'),
  r('error-interno', 'Algo falló dentro del taller', 'No es culpa de tu código: el intérprete tuvo un problema cerca de la línea {line}.', 'Volver a ejecutar.', 'Si se repite, reinicia la ejecución o recarga la página.'),
  ...WEB_ERROR_CATALOG,
  ...HTTP_ERROR_CATALOG,
  ...SQL_ERROR_CATALOG,
]

export const FALLBACK_RULE: ErrorRule = r(
  'unknown',
  'Algo no salió como esperaba la computadora',
  'Hubo un problema cerca de la línea {line}.',
  'Revisar esa línea con calma.',
  'Compara tu línea con el ejemplo de la misión, palabra por palabra.',
)
