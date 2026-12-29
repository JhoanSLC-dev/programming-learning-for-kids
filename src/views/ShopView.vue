<script setup lang="ts">
import { Check, Star } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import { THEMES } from '@/app/themes'
import { useColorMode } from '@/composables/useColorMode'
import { usePreferencesStore } from '@/stores/preferences'

const store = usePreferencesStore()
const mode = useColorMode()
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-8">
    <div class="flex flex-wrap items-end gap-4">
      <div>
        <h1 class="text-2xl font-bold">Tienda de temas</h1>
        <p class="mt-1 text-muted">Personaliza tu taller con las estrellas que ganas al completar objetivos y retos.</p>
      </div>
      <p class="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 font-semibold">
        <Star class="size-4 text-warning" aria-hidden="true" />{{ store.prefs.stars }} estrellas
      </p>
    </div>
    <p class="mt-2 text-xs text-muted">Gana estrellas completando objetivos base (+5 a +10) y retos opcionales (+3).</p>

    <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <article v-for="theme in THEMES" :key="theme.id" class="overflow-hidden rounded-[var(--radius-panel)] border border-border bg-surface">
        <!-- Muestra de la paleta en el modo de color actual -->
        <div class="flex h-24 gap-2 p-4" :style="{ background: theme.palettes[mode].bg }" aria-hidden="true">
          <div class="flex-1 rounded-lg p-2" :style="{ background: theme.palettes[mode].surface }">
            <div class="h-2 w-2/3 rounded" :style="{ background: theme.palettes[mode].text }" />
            <div class="mt-2 h-2 w-1/2 rounded" :style="{ background: theme.palettes[mode].muted }" />
          </div>
          <div class="w-10 rounded-lg" :style="{ background: theme.palettes[mode].accent }" />
        </div>
        <div class="space-y-3 p-4">
          <div class="flex items-center gap-2">
            <h2 class="font-semibold">{{ theme.name }}</h2>
            <BaseBadge v-if="store.prefs.themeId === theme.id" tone="success" class="ml-auto"><Check class="size-3" aria-hidden="true" /> En uso</BaseBadge>
          </div>
          <p class="text-sm text-muted">{{ theme.description }}</p>
          <BaseButton
            v-if="store.prefs.ownedThemes.includes(theme.id)"
            class="w-full"
            :variant="store.prefs.themeId === theme.id ? 'ghost' : 'secondary'"
            :disabled="store.prefs.themeId === theme.id"
            :title="store.prefs.themeId === theme.id ? 'Ya es tu tema' : undefined"
            @click="store.selectTheme(theme.id)"
          >
            {{ store.prefs.themeId === theme.id ? 'Aplicado' : 'Aplicar' }}
          </BaseButton>
          <BaseButton
            v-else
            class="w-full"
            variant="primary"
            :icon="Star"
            :disabled="store.prefs.stars < theme.price"
            :title="store.prefs.stars < theme.price ? 'Gana estrellas completando lecciones y retos' : undefined"
            @click="store.buyTheme(theme.id) && store.selectTheme(theme.id)"
          >
            {{ store.prefs.stars < theme.price ? `Te faltan ${theme.price - store.prefs.stars}` : `Desbloquear por ${theme.price}` }}
          </BaseButton>
        </div>
      </article>
    </div>
  </div>
</template>
