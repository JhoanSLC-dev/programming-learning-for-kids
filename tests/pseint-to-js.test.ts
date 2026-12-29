import { describe, expect, it } from 'vitest'
import { parse, toJs } from '@/core/engines/pseint'

describe('puente ES → EN', () => {
  it('traduce las estructuras básicas', () => {
    const js = toJs(parse(`Algoritmo Demo
  Definir n Como Entero
  n <- 5
  Si n MOD 2 = 0 Y NO Falso Entonces
    Escribir "par"
  SiNo
    Escribir "impar"
  FinSi
  Mientras n > 0 Hacer
    n <- n - 1
  FinMientras
  Para i <- 1 Hasta 3 Hacer
    Escribir i
  FinPara
FinAlgoritmo`))
    expect(js).toContain('let n;')
    expect(js).toContain('n = 5;')
    expect(js).toContain('if (((n % 2) === 0) && !(false)) {')
    expect(js).toContain('} else {')
    expect(js).toContain('while (n > 0) {')
    expect(js).toContain('for (let i = 1; i <= 3; i += 1) {')
    expect(js).toContain('console.log("par");')
  })
  it('traduce SubProceso con retorno a function', () => {
    const js = toJs(parse('SubProceso r <- Doble(x)\n  r <- x * 2\nFinSubProceso\nAlgoritmo A\n  Escribir Doble(2)\nFinAlgoritmo'))
    expect(js).toContain('function Doble(x) {')
    expect(js).toContain('return r;')
  })
})
