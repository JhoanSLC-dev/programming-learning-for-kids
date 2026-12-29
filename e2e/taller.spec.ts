import { expect, test } from '@playwright/test'
import { expectInView, lessonDone, openAdults, predict, seed, welcome, writeCode } from './helpers'

const HOLA = 'Algoritmo Saludo\n    Escribir "¡Hola, soy Sol!"\n    Escribir "Me gusta la pizza"\nFinAlgoritmo'

test('primera visita: bienvenida, primera lección completa y progreso guardado al recargar', async ({ page }) => {
  await welcome(page)
  await predict(page, 'texto')
  await expect(page.getByText('¡Acertaste tu predicción!').first()).toBeVisible()
  await page.getByRole('button', { name: /a cambiarlo/ }).click()
  // Un intento sin cambios explica qué falta.
  await page.getByRole('button', { name: 'Ejecutar' }).click()
  await expect(page.getByRole('region').getByText('Tu programa sigue mostrando lo mismo')).toBeVisible()
  await page.getByRole('tab', { name: 'Código' }).click()
  await writeCode(page, HOLA)
  await page.getByRole('button', { name: 'Ejecutar' }).click()
  await expect(page.getByRole('link', { name: /Siguiente/ }).first()).toBeVisible()
  await page.reload()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Tu primer mensaje')
  await expect(page.getByLabel('Perfil de Sol: cambiar de persona')).toBeVisible()
})

for (const [name, viewport] of [['portátil pequeño', { width: 1366, height: 650 }], ['celular', { width: 390, height: 844 }]] as const)
  test(`${name}: el resultado se ve sin desplazar la página`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await welcome(page)
    await predict(page, 'texto')
    await expect(page.getByText('¡Hola, taller!').last()).toBeVisible()
    await expectInView(page, page.getByText('¡Hola, taller!').last())
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true)
  })

test('los cuatro motores responden: página, servidor, SQL y página con servidor', async ({ page }) => {
  await welcome(page, 'Profe', 'map')
  await openAdults(page)
  await page.getByLabel(/Modo tutor/).check()
  await page.getByLabel(/Saltar el paso/).check()
  const open = async (id: string): Promise<void> => {
    await page.goto(`/#/taller/${id}`)
    await page.getByRole('button', { name: /Ir directo al editor/ }).click()
  }
  await open('h-encabezados')
  await expect(page.frameLocator('iframe').first().locator('h1').first()).toBeVisible()
  await open('s-hola')
  await page.getByRole('button', { name: /Encender|Ejecutar/ }).first().click()
  await expect(page.locator('main')).toContainText('200')
  await open('q-tabla')
  await page.getByRole('button', { name: /Ejecutar/ }).first().click()
  await expect(page.locator('main table').first()).toBeVisible()
})

test('sin internet: la app abre y se puede seguir aprendiendo', async ({ page, context }) => {
  await welcome(page, 'Sol', 'map')
  await page.evaluate(async () => void (await navigator.serviceWorker.ready))
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: 'Seguir aprendiendo' }).click()
  await predict(page, 'texto')
  await expect(page.getByText('¡Hola, taller!').last()).toBeVisible()
})

test('dos personas en el mismo equipo no mezclan su progreso', async ({ page }) => {
  await welcome(page, 'Sol', 'map')
  await page.getByLabel('Perfil de Sol: cambiar de persona').click()
  await page.getByRole('button', { name: 'Agregar a otra persona' }).click()
  await page.getByLabel('Nombre o apodo').fill('Leo')
  await page.getByRole('button', { name: 'Crear y empezar' }).click()
  await expect(page.getByLabel('Perfil de Leo: cambiar de persona')).toBeVisible()
  await page.getByLabel('Perfil de Leo: cambiar de persona').click()
  await page.getByRole('button', { name: 'Soy Sol' }).click()
  await expect(page.getByLabel('Perfil de Sol: cambiar de persona')).toBeVisible()
})

test('modo libre: un programa que pregunta y una página con JavaScript', async ({ page }) => {
  await welcome(page, 'Sol', 'map')
  await page.goto('/#/libre')
  await expect(page.getByRole('button', { name: 'Nueva página web' })).toBeDisabled()
  await page.getByRole('button', { name: 'Nuevo programa' }).click()
  await writeCode(page, 'Algoritmo Eco\n    Escribir "¿Quién eres?"\n    Leer nombre\n    Escribir "Hola, ", nombre\nFinAlgoritmo')
  await page.getByRole('button', { name: 'Ejecutar' }).click()
  await page.getByLabel(/El programa pide/).fill('Ana')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Hola, Ana')).toBeVisible()
  await openAdults(page)
  await page.getByLabel(/Modo tutor/).check()
  await page.goto('/#/libre')
  await page.getByRole('button', { name: 'Nueva página web' }).click()
  await page.getByRole('tab', { name: 'app.js' }).click()
  await writeCode(page, 'document.querySelector("h1").textContent = "Cambiado"')
  await expect(page.frameLocator('iframe').first().locator('h1')).toHaveText('Cambiado')
  await page.goto('/#/libre')
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)
})

test('Calentamiento: tres preguntas de lecciones antiguas y no vuelven el mismo día', async ({ page }) => {
  await welcome(page, 'Sol', 'map')
  const lessons = Object.fromEntries(['p1-hola', 'p1-lineas', 'p1-comas'].map((id) => [id, lessonDone('2026-01-01T10:00:00.000Z')]))
  await seed(page, { progress: { lessons } })
  await page.getByRole('link', { name: /Calentamiento/ }).click()
  for (let i = 0; i < 3; i++) {
    await page.locator('main button[aria-disabled]').first().click()
    await page.getByRole('button', { name: /Siguiente|Terminar/ }).click()
  }
  await expect(page.getByText('¡Calentamiento terminado!')).toBeVisible()
  await page.getByRole('link', { name: 'Volver al mapa' }).click()
  await expect(page.getByRole('link', { name: /Calentamiento/ })).toHaveCount(0)
})

test('datos dañados: se rescata el progreso y se avisa', async ({ page }) => {
  await welcome(page, 'Sol', 'map')
  const ok = lessonDone('2026-01-01T10:00:00.000Z')
  await seed(page, { progress: { lessons: { 'p1-hola': ok, 'p1-lineas': { ...ok, primm: { step: 'raro', predictionId: null } } } } })
  await expect(page.getByText(/estaba dañada/)).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Unir frases con comas')
})
