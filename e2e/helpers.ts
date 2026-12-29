import { expect, type Locator, type Page } from '@playwright/test'

/** Primera visita: nombre y directo a la primera lección. */
export async function welcome(page: Page, name = 'Sol', to: 'lesson' | 'map' = 'lesson'): Promise<void> {
  await page.goto('/')
  await page.getByLabel('Tu nombre o apodo').fill(name)
  await page.getByRole('button', { name: 'Seguir' }).click()
  await page.getByRole('button', { name: to === 'lesson' ? 'Empezar mi primera lección' : 'Ver el mapa' }).click()
}
export async function predict(page: Page, option: string): Promise<void> {
  await page.getByRole('tab', { name: 'Reto: adivina' }).click()
  await page.locator(`[data-option=${option}]`).click()
  await page.getByRole('button', { name: 'Comprobar y probar' }).click()
}
/** Escribe en el editor reemplazando todo. */
export async function writeCode(page: Page, code: string): Promise<void> {
  const editor = page.locator('.cm-content').first()
  await editor.click()
  await page.keyboard.press('ControlOrMeta+a')
  await editor.fill(code)
}
/** El elemento se ve entero dentro de la ventana. */
export async function expectInView(page: Page, target: Locator): Promise<void> {
  const box = await target.boundingBox()
  const size = page.viewportSize()!
  expect(box).not.toBeNull()
  expect(box!.y).toBeGreaterThanOrEqual(0)
  expect(box!.y + Math.min(box!.height, 40)).toBeLessThanOrEqual(size.height)
}
/** Panel para personas adultas: resuelve la multiplicación. */
export async function openAdults(page: Page): Promise<void> {
  await page.goto('/#/adultos')
  const [, a, b] = /(\d+) × (\d+)/.exec(await page.getByText(/cuánto es/).innerText())!
  await page.getByLabel(/cuánto es/).fill(String(Number(a) * Number(b)))
  await page.getByRole('button', { name: 'Entrar' }).click()
}
/** Escribe directamente en el almacén de la app (y recarga para que lo lea). */
export async function seed(page: Page, entries: Record<string, unknown>): Promise<void> {
  await page.waitForTimeout(400) // deja terminar el guardado en curso
  await page.evaluate(
    (data) =>
      new Promise<void>((done) => {
        const open = indexedDB.open('taller-codigo')
        open.onsuccess = () => {
          const tx = open.result.transaction('kv', 'readwrite')
          for (const [k, v] of Object.entries(data)) tx.objectStore('kv').put(v, k)
          tx.oncomplete = () => done()
        }
      }),
    entries,
  )
  await page.reload()
}
export const lessonDone = (completedAt: string) => ({ baseDone: true, criteriaMet: [], challengesDone: [], primm: { step: 'done', predictionId: null }, completedAt })
