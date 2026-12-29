<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Globe, SquareTerminal, Trash2 } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import { isStageUnlocked } from '@/core/curriculum/mastery'
import type { Creation } from '@/core/curriculum/state-schema'
import { NEW_CREATION } from '@/data/creations'
import { OUTLINE } from '@/data/stages/outline'
import { useCreationsStore } from '@/stores/creations'
import { usePreferencesStore } from '@/stores/preferences'
import { useProgressStore } from '@/stores/progress'

/** Modo libre: sin objetivos ni revisión, solo crear. */
const router = useRouter()
const creations = useCreationsStore()
const progress = useProgressStore()
const prefs = usePreferencesStore()
const webOpen = computed(() => isStageUnlocked(OUTLINE, progress.state, 'stage-2', prefs.prefs.tutorMode))
const items = computed(() => [...creations.state.items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
const removing = ref<Creation | null>(null)
const removeOpen = ref(false)

function create(kind: Creation['kind']): void {
  const base = NEW_CREATION[kind]
  void router.push(`/libre/${creations.create(kind, base.title, { ...base.files }).id}`)
}
function askRemove(c: Creation): void {
  removing.value = c
  removeOpen.value = true
}
function confirmRemove(): void {
  if (removing.value) creations.remove(removing.value.id)
  removeOpen.value = false
}
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-8">
    <header class="flex items-center gap-5">
      <RobotTuerca class="w-20 shrink-0" />
      <div>
        <h1 class="text-2xl font-bold">Mis creaciones</h1>
        <p class="mt-1 text-muted">Aquí no hay objetivos: inventa, prueba y rompe cosas sin miedo. Todo se guarda solo.</p>
      </div>
    </header>
    <div class="mt-6 flex flex-wrap gap-3">
      <BaseButton variant="primary" size="lg" :icon="SquareTerminal" @click="create('pseint')">Nuevo programa</BaseButton>
      <BaseButton size="lg" :icon="Globe" :disabled="!webOpen" :title="webOpen ? undefined : 'Se abre al llegar a la Etapa 2 (HTML)'" @click="create('web')">Nueva página web</BaseButton>
    </div>
    <p v-if="!webOpen" class="mt-2 text-sm text-muted">Las páginas web se abren al llegar a la Etapa 2.</p>
    <ul class="mt-6 grid gap-3 sm:grid-cols-2">
      <li v-for="c in items" :key="c.id" class="tc-card flex items-center gap-3 rounded-2xl border border-border bg-surface p-3" :class="c.kind === 'web' ? 'stage-html' : 'stage-pseint'">
        <RouterLink :to="`/libre/${c.id}`" class="flex min-w-0 flex-1 items-center gap-3 rounded-xl">
          <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-stage-soft text-stage"><component :is="c.kind === 'web' ? Globe : SquareTerminal" class="size-6" aria-hidden="true" /></span>
          <span class="min-w-0">
            <span class="block truncate font-bold">{{ c.title }}</span>
            <span class="block text-sm text-muted">{{ c.kind === 'web' ? 'Página web' : 'Programa' }} · {{ new Date(c.updatedAt).toLocaleDateString('es', { day: 'numeric', month: 'short' }) }}</span>
          </span>
        </RouterLink>
        <button class="rounded-lg p-2 text-muted hover:text-danger" :aria-label="`Borrar ${c.title}`" @click="askRemove(c)"><Trash2 class="size-4" aria-hidden="true" /></button>
      </li>
    </ul>
    <BaseModal v-model="removeOpen" title="¿Borrar esta creación?">
      <p class="text-sm">«{{ removing?.title }}» se borrará de este equipo. No se puede deshacer.</p>
      <template #footer>
        <BaseButton variant="ghost" @click="removeOpen = false">Cancelar</BaseButton>
        <BaseButton variant="danger" @click="confirmRemove">Borrar</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>
