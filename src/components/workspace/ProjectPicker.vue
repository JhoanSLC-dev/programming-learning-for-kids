<script setup lang="ts">
import { ref, watch } from 'vue'
import { Sparkles } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import StageIcon from '@/components/ui/StageIcon.vue'
import { SPIRAL_TEMPLATES, type SpiralTemplate } from '@/data/projects'

/** Elección inicial del proyecto en espiral: lo que construyas en HTML y CSS crecerá sobre él. */
const emit = defineEmits<{ choose: [template: SpiralTemplate['id'], name: string] }>()
const picked = ref<SpiralTemplate['id']>('catalogo')
const name = ref(SPIRAL_TEMPLATES[0]!.name)
watch(picked, (id) => (name.value = SPIRAL_TEMPLATES.find((t) => t.id === id)!.name))
</script>

<template>
  <div class="grid h-full place-items-center overflow-auto p-6">
    <form class="w-full max-w-2xl space-y-5" @submit.prevent="emit('choose', picked, name)">
      <header class="space-y-1 text-center">
        <Sparkles class="mx-auto size-7 text-accent" aria-hidden="true" />
        <h1 class="text-xl font-semibold">Elige tu proyecto</h1>
        <p class="text-sm text-muted">Lo construirás lección a lección: primero su estructura con HTML, luego su diseño con CSS. Tu código se conserva entre lecciones.</p>
      </header>
      <fieldset class="grid gap-3 sm:grid-cols-2">
        <legend class="sr-only">Plantilla del proyecto</legend>
        <label
          v-for="t in SPIRAL_TEMPLATES"
          :key="t.id"
          class="flex cursor-pointer gap-3 rounded-[var(--radius-panel)] border p-4 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
          :class="picked === t.id ? 'border-accent bg-accent/10' : 'border-border bg-surface hover:border-accent/60'"
        >
          <input v-model="picked" type="radio" name="plantilla" :value="t.id" class="sr-only" />
          <StageIcon :name="t.icon" class="mt-0.5 size-5 shrink-0 text-accent" />
          <span class="space-y-1">
            <span class="block font-medium">{{ t.name }}</span>
            <span class="block text-sm text-muted">{{ t.blurb }}</span>
          </span>
        </label>
      </fieldset>
      <label class="block space-y-1">
        <span class="text-sm font-medium">Nombre de tu proyecto</span>
        <input v-model="name" maxlength="60" required class="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-text" />
      </label>
      <div class="flex items-center justify-between">
        <RouterLink to="/" class="text-sm text-muted underline hover:text-text">Volver al mapa de ruta</RouterLink>
        <BaseButton type="submit" variant="primary">Empezar mi proyecto</BaseButton>
      </div>
    </form>
  </div>
</template>
