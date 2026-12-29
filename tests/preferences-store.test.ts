import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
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

  it('solo aplica temas comprados', () => {
    const store = usePreferencesStore()
    store.selectTheme('violeta')
    expect(store.prefs.themeId).toBe('turquesa')
  })
})
