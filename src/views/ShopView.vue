<script setup lang="ts">
import { Check, Star } from 'lucide-vue-next'
import AvatarIcon from '@/components/ui/AvatarIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import { THEMES } from '@/app/themes'
import { useColorMode } from '@/composables/useColorMode'
import { AVATARS } from '@/data/avatars'
import { ACCESSORIES, DIPLOMA_FRAMES } from '@/data/shop'
import { usePreferencesStore } from '@/stores/preferences'
import { useProfilesStore } from '@/stores/profiles'

const store = usePreferencesStore()
const profiles = useProfilesStore()
const mode = useColorMode()

interface Offer {
  key: string
  id: string
  label: string
  price: number
  owned: boolean
  active: boolean
  buy: () => boolean
  use: () => void
}
/** Todo lo que no es un tema se compra igual: `avatar:`, `accesorio:` o `marco:` + id. */
function offers(kind: string, items: readonly { id: string; label: string; price: number }[], activeId: string | undefined, use: (id: string) => void): Offer[] {
  return items.map((i) => {
    const key = `${kind}:${i.id}`
    return { key, id: i.id, label: i.label, price: i.price, owned: i.price === 0 || store.owns(key), active: activeId === i.id, buy: () => store.buyItem(key, i.price), use: () => use(i.id) }
  })
}
const sections = (): { id: string; title: string; text: string; offers: Offer[] }[] => [
  { id: 'accesorio', title: 'Accesorios de Tuerca', text: 'Tuerca lo lleva puesto en todo el taller.', offers: offers('accesorio', ACCESSORIES, store.prefs.accessory, (id) => (store.prefs.accessory = id)) },
  { id: 'avatar', title: 'Avatares', text: 'El dibujo de tu perfil.', offers: offers('avatar', AVATARS, profiles.active?.avatar, (id) => profiles.active && void profiles.update(profiles.active.id, { name: profiles.active.name, avatar: id })) },
  { id: 'marco', title: 'Marcos de diploma', text: 'Se ven en los diplomas de Mi progreso.', offers: offers('marco', DIPLOMA_FRAMES, store.prefs.diplomaFrame, (id) => (store.prefs.diplomaFrame = id)) },
]
const themeOffers = (): Offer[] =>
  THEMES.map((t) => ({ key: t.id, id: t.id, label: t.name, price: t.price, owned: store.prefs.ownedThemes.includes(t.id), active: store.prefs.themeId === t.id, buy: () => store.buyTheme(t.id), use: () => store.selectTheme(t.id) }))
const themeOf = (id: string) => THEMES.find((t) => t.id === id)!
function act(o: Offer): void {
  if (o.owned || o.buy()) o.use()
}
const label = (o: Offer): string => (o.active ? 'En uso' : o.owned ? 'Usar' : store.prefs.stars < o.price ? `Te faltan ${o.price - store.prefs.stars}` : `Desbloquear por ${o.price}`)
const reason = (o: Offer): string | undefined => (o.active ? 'Ya lo estás usando' : !o.owned && store.prefs.stars < o.price ? 'Gana estrellas completando lecciones y retos' : undefined)
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-10 px-4 py-8">
    <header>
      <div class="flex flex-wrap items-end gap-4">
        <div>
          <h1 class="text-2xl font-bold">Tienda</h1>
          <p class="mt-1 text-muted">Usa las estrellas que ganas al completar objetivos y retos.</p>
        </div>
        <p class="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 font-semibold">
          <Star class="size-4 text-warning" aria-hidden="true" />{{ store.prefs.stars }} estrellas
        </p>
      </div>
    </header>

    <section v-for="s in sections()" :key="s.id" :aria-labelledby="`tienda-${s.id}`">
      <h2 :id="`tienda-${s.id}`" class="text-lg font-extrabold">{{ s.title }}</h2>
      <p class="text-sm text-muted">{{ s.text }}</p>
      <ul class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <li v-for="o in s.offers" :key="o.key" class="flex flex-col items-center gap-2 rounded-2xl border bg-surface p-3 text-center" :class="o.active ? 'border-accent' : 'border-border'">
          <div class="grid h-24 place-items-center">
            <RobotTuerca v-if="s.id === 'accesorio'" class="h-24" :accessory="o.id" />
            <AvatarIcon v-else-if="s.id === 'avatar'" :avatar="o.id" size="lg" />
            <div
              v-else
              class="grid h-16 w-24 place-items-center rounded-lg bg-surface-2"
              :class="o.id === 'dorado' ? 'border-[6px] border-double border-warning' : o.id === 'estrellas' ? 'border-2 border-dashed border-accent' : 'border-2 border-accent'"
              aria-hidden="true"
            ><Star v-if="o.id === 'estrellas'" class="size-5 fill-current text-warning" /></div>
          </div>
          <h3 class="font-bold">{{ o.label }}</h3>
          <BaseButton class="mt-auto w-full" size="sm" :variant="o.owned ? (o.active ? 'ghost' : 'secondary') : 'primary'" :icon="o.active ? Check : o.owned ? undefined : Star" :disabled="reason(o) !== undefined" :title="reason(o)" @click="act(o)">
            <template v-if="!o.owned && !reason(o)">{{ o.price }}<span class="sr-only"> estrellas: desbloquear {{ o.label }}</span></template>
            <template v-else>{{ label(o) }}<span class="sr-only">: {{ o.label }}</span></template>
          </BaseButton>
        </li>
      </ul>
    </section>

    <section aria-labelledby="tienda-temas">
      <h2 id="tienda-temas" class="text-lg font-extrabold">Temas</h2>
      <p class="text-sm text-muted">Los colores de todo el taller, en claro y en oscuro.</p>
      <ul class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="o in themeOffers()" :key="o.key" class="overflow-hidden rounded-[var(--radius-panel)] border border-border bg-surface">
          <!-- Muestra de la paleta en el modo de color actual -->
          <div class="flex h-24 gap-2 p-4" :style="{ background: themeOf(o.id).palettes[mode].bg }" aria-hidden="true">
            <div class="flex-1 rounded-lg p-2" :style="{ background: themeOf(o.id).palettes[mode].surface }">
              <div class="h-2 w-2/3 rounded" :style="{ background: themeOf(o.id).palettes[mode].text }" />
              <div class="mt-2 h-2 w-1/2 rounded" :style="{ background: themeOf(o.id).palettes[mode].muted }" />
            </div>
            <div class="w-10 rounded-lg" :style="{ background: themeOf(o.id).palettes[mode].accent }" />
          </div>
          <div class="space-y-3 p-4">
            <div class="flex items-center gap-2">
              <h3 class="font-semibold">{{ o.label }}</h3>
              <BaseBadge v-if="o.active" tone="success" class="ml-auto"><Check class="size-3" aria-hidden="true" /> En uso</BaseBadge>
            </div>
            <p class="text-sm text-muted">{{ themeOf(o.id).description }}</p>
            <BaseButton class="w-full" :variant="o.owned ? (o.active ? 'ghost' : 'secondary') : 'primary'" :icon="o.owned ? undefined : Star" :disabled="reason(o) !== undefined" :title="reason(o)" @click="act(o)">{{ label(o) }}<span class="sr-only">: {{ o.label }}</span></BaseButton>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
