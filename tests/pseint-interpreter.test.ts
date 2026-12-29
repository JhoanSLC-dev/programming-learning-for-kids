import { describe, expect, it } from 'vitest'
import { PseintRun, runPseint } from '@/core/engines/pseint'

const code = (...body: string[]): string => ['Algoritmo Prueba', ...body, 'FinAlgoritmo'].join('\n')
const out = (source: string, inputs: string[] = []): string[] => {
  const r = runPseint(source, { inputs })
  if (r.error) throw new Error(`${r.error.code} @${r.error.line}`)
  return r.output.filter((o) => !o.echo).map((o) => o.text)
}
const errCode = (source: string, inputs: string[] = []): string | undefined => runPseint(source, { inputs }).error?.code

describe('intérprete: valores y operaciones', () => {
  it('Escribir concatena sin espacios y formatea números y lógicos', () => {
    expect(out(code('Escribir "a", 1, " ", 2.5, " ", Verdadero'))).toEqual(['a1 2.5 VERDADERO'])
  })
  it('aritmética con precedencia, MOD y potencia', () => {
    expect(out(code('Escribir 2 + 3 * 4', 'Escribir 17 MOD 5', 'Escribir 2 ^ 3', 'Escribir (2 + 3) * 4', 'Escribir 7 / 2'))).toEqual(['14', '2', '8', '20', '3.5'])
  })
  it('evita errores de coma flotante al mostrar', () => {
    expect(out(code('Escribir 0.1 + 0.2'))).toEqual(['0.3'])
  })
  it('lógicos Y, O, NO y comparadores', () => {
    expect(out(code('Escribir 3 > 2 Y 1 = 1', 'Escribir NO (2 <> 2)', 'Escribir "a" < "b" O Falso'))).toEqual(['VERDADERO', 'VERDADERO', 'VERDADERO'])
  })
  it('+ une textos', () => {
    expect(out(code('n <- "Ana"', 'Escribir "Hola " + n'))).toEqual(['Hola Ana'])
  })
  it('Escribir Sin Saltar continúa en la misma línea', () => {
    expect(out(code('Escribir Sin Saltar "a"', 'Escribir Sin Saltar "b"', 'Escribir "c"', 'Escribir "d"'))).toEqual(['abc', 'd'])
  })
  it('funciones integradas', () => {
    expect(out(code('Escribir RAIZ(16), " ", ABS(-3), " ", TRUNC(2.7), " ", REDON(2.5), " ", LONGITUD("hola"), " ", MAYUSCULAS("si")'))).toEqual(['4 3 2 3 4 SI'])
  })
  it('las variables no distinguen mayúsculas', () => {
    expect(out(code('Total <- 3', 'Escribir total'))).toEqual(['3'])
  })
})

describe('intérprete: control de flujo', () => {
  it('Si / SiNo', () => {
    const p = code('Leer e', 'Si e >= 18 Entonces', 'Escribir "mayor"', 'SiNo', 'Escribir "menor"', 'FinSi')
    expect(out(p, ['20'])).toEqual(['mayor'])
    expect(out(p, ['9'])).toEqual(['menor'])
  })
  it('Mientras cuenta regresiva', () => {
    expect(out(code('n <- 3', 'Mientras n > 0 Hacer', 'Escribir n', 'n <- n - 1', 'FinMientras'))).toEqual(['3', '2', '1'])
  })
  it('Para con paso positivo, negativo y que no entra', () => {
    expect(out(code('Para i <- 1 Hasta 3 Hacer', 'Escribir i', 'FinPara'))).toEqual(['1', '2', '3'])
    expect(out(code('Para i <- 10 Hasta 0 Con Paso -5 Hacer', 'Escribir i', 'FinPara'))).toEqual(['10', '5', '0'])
    expect(out(code('Para i <- 5 Hasta 1 Hacer', 'Escribir i', 'FinPara', 'Escribir "fin"'))).toEqual(['fin'])
  })
  it('SubProceso con parámetros, retorno y variables locales', () => {
    const p = `SubProceso r <- Suma(a, b)
  r <- a + b
FinSubProceso
SubProceso Saludar(nombre)
  Escribir "Hola ", nombre
FinSubProceso
Algoritmo Main
  a <- 100
  Saludar("Ana")
  Escribir Suma(2, 3)
  Escribir a
FinAlgoritmo`
    expect(out(p)).toEqual(['Hola Ana', '5', '100'])
  })
})

describe('intérprete: tipos y Leer', () => {
  it('Leer convierte según el tipo definido', () => {
    expect(out(code('Definir n Como Entero', 'Definir t Como Cadena', 'Leer n, t', 'Escribir n + 1, t'), ['4', '42'])).toEqual(['542'])
  })
  it('Leer sin Definir detecta números', () => {
    expect(out(code('Leer x', 'Escribir x * 2'), ['21'])).toEqual(['42'])
  })
  it('Leer pide de nuevo si el dato no sirve', () => {
    const run = new PseintRun(code('Definir n Como Entero', 'Leer n', 'Escribir n'))
    run.runUntilBlocked()
    run.provideInput('hola')
    expect(run.status).toBe('waiting-input')
    expect(run.inputRequest?.retry).toMatch(/entero/)
    run.provideInput('7')
    run.runUntilBlocked()
    expect(run.output.filter((o) => !o.echo).map((o) => o.text)).toEqual(['7'])
  })
})

describe('intérprete: casos límite', () => {
  it.each([
    ['division-cero', code('x <- 5 / 0')],
    ['division-cero', code('x <- 5 MOD 0')],
    ['tipo-incompatible', code('Definir n Como Entero', 'n <- "hola"')],
    ['entero-con-decimales', code('Definir n Como Entero', 'n <- 2.5')],
    ['operacion-incompatible', code('x <- "a" + 1')],
    ['comparacion-incompatible', code('Si "5" = 5 Entonces', 'FinSi')],
    ['condicion-no-logica', code('Si 5 Entonces', 'FinSi')],
    ['variable-sin-valor', code('Definir x Como Entero', 'Escribir x')],
    ['variable-desconocida', code('Escribir zz')],
    ['variable-desconocida-sugerencia', code('total <- 1', 'Escribir totl')],
    ['variable-repetida', code('Definir a Como Entero', 'Definir a Como Real')],
    ['subproceso-desconocido', code('Volar()')],
    ['paso-cero', code('Para i <- 1 Hasta 3 Con Paso 0 Hacer', 'FinPara')],
    ['faltan-entradas', code('Leer x')],
    ['raiz-negativa', code('x <- RAIZ(-1)')],
  ])('%s', (expected, source) => {
    expect(errCode(source)).toBe(expected)
  })

  it('un bucle infinito se detiene en el límite de pasos', () => {
    const r = runPseint(code('x <- 1', 'Mientras x > 0 Hacer', 'x <- x + 1', 'FinMientras'), { maxSteps: 200 })
    expect(r.error).toMatchObject({ code: 'demasiados-pasos', data: { max: '200' } })
    expect([3, 4]).toContain(r.error?.line)
  })

  it('la recursión infinita se detiene', () => {
    const p = 'SubProceso Eco(n)\n  Eco(n)\nFinSubProceso\nAlgoritmo A\n  Eco(1)\nFinAlgoritmo'
    expect(errCode(p)).toBe('recursion-profunda')
  })

  it('el error en tiempo de ejecución conserva la salida previa', () => {
    const r = runPseint(code('Escribir "antes"', 'x <- 1 / 0'))
    expect(r.output.map((o) => o.text)).toEqual(['antes'])
    expect(r.error?.line).toBe(3)
  })
})

describe('runner paso a paso', () => {
  it('se detiene antes de cada línea y muestra el estado de las variables', () => {
    const run = new PseintRun(code('a <- 1', 'a <- a + 1'))
    run.step()
    expect(run.line).toBe(1)
    run.step()
    expect(run.line).toBe(2)
    expect(run.frames()[0]?.vars).toEqual([])
    run.step()
    expect(run.line).toBe(3)
    expect(run.frames()[0]?.vars[0]).toMatchObject({ name: 'a', value: '1' })
    run.step()
    run.step()
    expect(run.status).toBe('done')
    expect(run.trace).toEqual([1, 2, 3, 4])
  })

  it('muestra los marcos de SubProceso', () => {
    const run = new PseintRun('SubProceso S(x)\n  z <- x\nFinSubProceso\nAlgoritmo A\n  S(9)\nFinAlgoritmo')
    for (let i = 0; i < 4; i++) run.step()
    expect(run.frames().map((f) => f.name)).toEqual(['A', 'S'])
    expect(run.frames()[1]?.vars[0]).toMatchObject({ name: 'x', value: '9', type: 'número' })
  })

  it('un error de sintaxis deja la ejecución en estado error sin ejecutar nada', () => {
    const run = new PseintRun(code('Escribir "x'))
    expect(run.status).toBe('error')
    expect(run.output).toEqual([])
  })
})

describe('robot', () => {
  const robot = { cols: 4, rows: 1, start: { x: 0, y: 0, dir: 'E' as const }, goal: { x: 3, y: 0 }, walls: [] }
  it('llega a la meta con un Para', () => {
    const r = runPseint(code('Para i <- 1 Hasta 3 Hacer', 'Avanzar', 'FinPara'), { robot })
    expect(r.stage).toMatchObject({ x: 3, reachedGoal: true, crashed: false })
  })
  it('choca con el borde', () => {
    expect(runPseint(code('GirarIzquierda', 'Avanzar'), { robot }).error?.code).toBe('robot-borde')
  })
  it('choca con un muro', () => {
    expect(runPseint(code('Avanzar'), { robot: { ...robot, walls: [{ x: 1, y: 0 }] } }).error?.code).toBe('robot-muro')
  })
  it('sin escenario, Avanzar es desconocido', () => {
    expect(runPseint(code('Avanzar')).error?.code).toBe('subproceso-desconocido')
  })
})

describe('robot con configuración envuelta en Proxy (como la entrega Vue)', () => {
  it('no falla al copiar el tablero', () => {
    const cfg = { cols: 2, rows: 1, start: { x: 0, y: 0, dir: 'E' as const }, goal: { x: 1, y: 0 }, walls: [] }
    const proxied = new Proxy(cfg, {})
    expect(runPseint('Algoritmo A\nAvanzar\nFinAlgoritmo', { robot: proxied }).stage?.reachedGoal).toBe(true)
  })
})
