import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { THEMES } from '@/app/themes'
import { AVATARS } from '@/data/avatars'
import { ACCESSORIES, DIPLOMA_FRAMES } from '@/data/shop'
import { STAGES } from '@/data/stages'
import { usePreferencesStore } from '@/stores/preferences'

describe('preferencesStore: tienda de temas', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('empieza sin estrellas: se ganan aprendiendo', () => {
    expect(usePreferencesStore().prefs.stars).toBe(0)
  })

  it('compra un tema si alcanza el saldo y descuenta estrellas', () => {
    const store = usePreferencesStore()
    store.addStars(30)
    expect(store.buyTheme('ambar')).toBe(true)
    expect(store.prefs.stars).toBe(20)
    expect(store.prefs.ownedThemes).toContain('ambar')
  })

  it('no compra dos veces, sin saldo, ni temas inexistentes', () => {
    const store = usePreferencesStore()
    store.addStars(12)
    store.buyTheme('ambar')
    expect(store.buyTheme('ambar')).toBe(false)
    expect(store.buyTheme('violeta')).toBe(false)
    expect(store.buyTheme('no-existe')).toBe(false)
    expect(store.prefs.stars).toBe(2)
  })

  it('compra un accesorio una sola vez y descuenta su precio', () => {
    const store = usePreferencesStore()
    store.addStars(25)
    expect(store.buyItem('accesorio:gafas', 20)).toBe(true)
    expect(store.buyItem('accesorio:gafas', 20)).toBe(false)
    expect(store.buyItem('accesorio:corona', 70)).toBe(false)
    expect(store.prefs).toMatchObject({ stars: 5, ownedItems: ['accesorio:gafas'] })
  })

  it('todo lo de la tienda se puede comprar con las estrellas del curso', () => {
    const cost = [...THEMES, ...AVATARS, ...ACCESSORIES, ...DIPLOMA_FRAMES].reduce((n, i) => n + i.price, 0)
    const earnable = STAGES.flatMap((s) => s.lessons).reduce((n, l) => n + l.rewardStars + l.challenges.reduce((m, c) => m + c.stars, 0), 0)
    expect(cost).toBeLessThanOrEqual(earnable)
    expect(cost).toBeGreaterThan(earnable * 0.7)
  })

  it('solo aplica temas comprados', () => {
    const store = usePreferencesStore()
    store.selectTheme('violeta')
    expect(store.prefs.themeId).toBe('turquesa')
  })
})
