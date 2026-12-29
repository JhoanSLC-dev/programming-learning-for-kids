<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, Eye, HelpCircle, PencilLine, Play } from 'lucide-vue-next'
import AvatarPicker from '@/components/ui/AvatarPicker.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import RobotTuerca from '@/components/ui/RobotTuerca.vue'
import { DEFAULT_AVATAR } from '@/data/avatars'
import { useProfilesStore } from '@/stores/profiles'

/** Primera visita: quién eres y cómo funciona. Dos pantallas cortas y a programar. */
const router = useRouter()
const profiles = useProfilesStore()
const page = ref<1 | 2>(1)
const name = ref('')
const avatar = ref(DEFAULT_AVATAR)
const title = ref<HTMLElement>()
const hello = computed(() => name.value.trim() || 'Hola')
const STEPS = [
  { icon: HelpCircle, name: 'Adivina', text: 'Lees un código corto y dices qué crees que hará.' },
  { icon: Play, name: 'Pruébalo', text: 'Lo ejecutas y ves qué pasó de verdad.' },
  { icon: PencilLine, name: 'Cámbialo', text: 'Le haces un cambio pequeño.' },
  { icon: Eye, name: 'Tu turno', text: 'Lo usas para crear algo tuyo.' },
]
async function next(): Promise<void> {
  page.value = 2
  await nextTick()
  title.value?.focus()
}
async function start(to: string): Promise<void> {
  if (!profiles.active) await profiles.create({ name: name.value, avatar: avatar.value })
  // Pide al navegador que no borre estos datos si le falta espacio.
  void navigator.storage?.persist?.().catch(() => undefined)
  await router.replace(to)
}
</script>

<template>
  <div class="stage-pseint grid min-h-full place-items-center overflow-y-auto p-4">
    <section class="tc-card w-full max-w-2xl rounded-3xl border border-border bg-surface p-6 sm:p-10">
      <form v-if="page === 1" class="space-y-6" @submit.prevent="next">
        <div class="flex items-center gap-5">
          <RobotTuerca class="w-24 shrink-0 sm:w-32" accessory="ninguno" />
          <div>
            <h1 class="text-2xl font-extrabold sm:text-3xl">¡Hola! Soy Tuerca</h1>
            <p class="mt-2 text-muted">Voy a acompañarte a crear tus propios programas y páginas web. ¿Cómo te llamas?</p>
          </div>
        </div>
        <label class="block">
          <span class="mb-1 block text-sm font-bold">Tu nombre o apodo</span>
          <input v-model="name" maxlength="24" autocomplete="off" placeholder="Ej.: Sol" class="w-full rounded-xl border border-border bg-surface-2 px-4 py-3 text-lg" />
          <span class="mt-1 block text-sm text-muted">Solo se guarda en este equipo.</span>
        </label>
        <AvatarPicker v-model="avatar" />
        <BaseButton type="submit" variant="stage" size="lg" class="w-full" :disabled="!name.trim()" :title="name.trim() ? undefined : 'Escribe tu nombre o apodo para seguir'">Seguir<ArrowRight class="size-5" aria-hidden="true" /></BaseButton>
      </form>
      <div v-else class="space-y-6">
        <div class="flex items-center gap-5">
          <RobotTuerca class="w-20 shrink-0 sm:w-28" mood="fiesta" accessory="ninguno" />
          <h1 ref="title" tabindex="-1" class="text-2xl font-extrabold outline-none sm:text-3xl">{{ hello }}, así se aprende aquí</h1>
        </div>
        <ol class="grid gap-3 sm:grid-cols-2">
          <li v-for="(s, i) in STEPS" :key="s.name" class="flex gap-3 rounded-2xl bg-stage-soft p-4">
            <component :is="s.icon" class="size-6 shrink-0 text-stage" aria-hidden="true" />
            <div><p class="font-bold">{{ i + 1 }}. {{ s.name }}</p><p class="text-sm text-muted">{{ s.text }}</p></div>
          </li>
        </ol>
        <p class="text-muted">Equivocarse es parte del juego: no hay vidas ni reloj, y siempre puedes volver a intentarlo.</p>
        <div class="flex flex-wrap gap-3">
          <BaseButton variant="stage" size="lg" @click="start('/taller/p1-hola')">Empezar mi primera lección</BaseButton>
          <BaseButton size="lg" @click="start('/')">Ver el mapa</BaseButton>
          <BaseButton variant="ghost" size="lg" @click="page = 1">Atrás</BaseButton>
        </div>
      </div>
    </section>
  </div>
</template>
