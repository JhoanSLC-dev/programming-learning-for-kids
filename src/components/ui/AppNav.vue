<script setup lang="ts">
import { ChartBar, Map, Settings, Sparkles, Star, Store, Code } from 'lucide-vue-next'
import ThemeToggle from './ThemeToggle.vue'
import AvatarIcon from './AvatarIcon.vue'
import { useProfilesStore } from '@/stores/profiles'
import { usePreferencesStore } from '@/stores/preferences'

const store = usePreferencesStore()
const profiles = useProfilesStore()
const links = [
  { to: '/', label: 'Ruta', icon: Map },
  { to: '/libre', label: 'Crear', icon: Sparkles },
  { to: '/progreso', label: 'Progreso', icon: ChartBar },
  { to: '/tienda', label: 'Tienda', icon: Store },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]
</script>

<template>
  <nav class="flex items-center gap-1 border-b border-border bg-surface px-3 py-2 sm:px-5" aria-label="Navegación principal">
    <RouterLink to="/" class="mr-3 hidden items-center gap-2 font-semibold sm:flex">
      <span class="grid size-7 place-items-center rounded-lg bg-accent text-accent-fg"><Code class="size-4" aria-hidden="true" /></span>
      <span class="hidden sm:inline">Taller de Código</span>
    </RouterLink>
    <RouterLink
      v-for="l in links"
      :key="l.to"
      :to="l.to"
      class="inline-flex flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-xs font-semibold text-muted transition hover:text-text sm:flex-row sm:gap-1.5 sm:px-2.5 sm:py-1.5 sm:text-sm sm:font-normal max-sm:min-w-12"
      exact-active-class="!text-text bg-surface-2"
    >
      <component :is="l.icon" class="size-4" aria-hidden="true" />
      <span class="sm:hidden md:inline">{{ l.label }}</span>
    </RouterLink>
    <span class="ml-auto inline-flex items-center gap-1 text-sm text-muted" :aria-label="`${store.prefs.stars} estrellas`">
      <Star class="size-4 text-warning" aria-hidden="true" />{{ store.prefs.stars }}
    </span>
    <ThemeToggle class="max-sm:hidden" />
    <RouterLink v-if="profiles.active" to="/perfiles" class="ml-1 inline-flex items-center gap-2 rounded-xl p-1 text-sm font-bold hover:bg-surface-2 sm:pr-2.5" :aria-label="`Perfil de ${profiles.active.name}: cambiar de persona`">
      <AvatarIcon :avatar="profiles.active.avatar" size="sm" /><span class="hidden max-w-28 truncate lg:inline">{{ profiles.active.name }}</span>
    </RouterLink>
  </nav>
</template>
