<script setup lang="ts">
import { ref } from 'vue'
import { Check, PencilLine, Plus, Trash2, UserRound } from 'lucide-vue-next'
import AvatarIcon from '@/components/ui/AvatarIcon.vue'
import AvatarPicker from '@/components/ui/AvatarPicker.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import type { Profile } from '@/core/storage/profiles'
import { DEFAULT_AVATAR } from '@/data/avatars'
import { useProfilesStore } from '@/stores/profiles'

const profiles = useProfilesStore()
const formOpen = ref(false)
const editing = ref<Profile | null>(null)
const name = ref('')
const avatar = ref(DEFAULT_AVATAR)
const removing = ref<Profile | null>(null)
const removeOpen = ref(false)

function openForm(p: Profile | null): void {
  editing.value = p
  name.value = p?.name ?? ''
  avatar.value = p?.avatar ?? DEFAULT_AVATAR
  formOpen.value = true
}
/** Cambiar de persona recarga la app con sus datos. */
function reload(): void {
  location.hash = '#/'
  location.reload()
}
async function save(): Promise<void> {
  const info = { name: name.value, avatar: avatar.value }
  if (editing.value) {
    await profiles.update(editing.value.id, info)
    formOpen.value = false
    return
  }
  await profiles.create(info)
  reload()
}
async function use(p: Profile): Promise<void> {
  await profiles.activate(p.id)
  reload()
}
function askRemove(p: Profile): void {
  removing.value = p
  removeOpen.value = true
}
async function confirmRemove(): Promise<void> {
  if (removing.value) await profiles.remove(removing.value.id)
  removeOpen.value = false
}
</script>

<template>
  <div class="mx-auto max-w-2xl px-4 py-8">
    <h1 class="text-2xl font-bold">¿Quién va a programar?</h1>
    <p class="mt-1 text-muted">Cada persona tiene su propio progreso, sus códigos, su proyecto y sus estrellas.</p>
    <ul class="mt-6 space-y-3">
      <li v-for="p in profiles.state.list" :key="p.id" class="tc-card flex flex-wrap items-center gap-3 rounded-2xl border bg-surface p-3" :class="p.id === profiles.active?.id ? 'border-accent' : 'border-border'">
        <AvatarIcon :avatar="p.avatar" />
        <p class="min-w-0 flex-1 truncate text-lg font-bold">{{ p.name }}</p>
        <span v-if="p.id === profiles.active?.id" class="inline-flex items-center gap-1 text-sm font-bold text-success"><Check class="size-4" aria-hidden="true" />En uso</span>
        <BaseButton v-else variant="primary" :icon="UserRound" @click="use(p)">Soy {{ p.name }}</BaseButton>
        <BaseButton v-if="p.id === profiles.active?.id" :icon="PencilLine" @click="openForm(p)">Cambiar nombre o avatar</BaseButton>
        <BaseButton v-else variant="danger" :icon="Trash2" :aria-label="`Borrar el perfil de ${p.name}`" @click="askRemove(p)">Borrar</BaseButton>
      </li>
    </ul>
    <BaseButton class="mt-4" :icon="Plus" @click="openForm(null)">Agregar a otra persona</BaseButton>

    <BaseModal v-model="formOpen" :title="editing ? 'Tu perfil' : 'Nuevo perfil'">
      <form id="perfil" class="space-y-4" @submit.prevent="save">
        <label class="block">
          <span class="mb-1 block text-sm font-bold">Nombre o apodo</span>
          <input v-model="name" maxlength="24" required autocomplete="off" class="w-full rounded-xl border border-border bg-surface-2 px-3 py-2" />
        </label>
        <AvatarPicker v-model="avatar" />
      </form>
      <template #footer>
        <BaseButton variant="ghost" @click="formOpen = false">Cancelar</BaseButton>
        <button form="perfil" type="submit" class="tc-press inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg disabled:opacity-50" :disabled="!name.trim()">{{ editing ? 'Guardar' : 'Crear y empezar' }}</button>
      </template>
    </BaseModal>
    <BaseModal v-model="removeOpen" :title="`¿Borrar el perfil de ${removing?.name ?? ''}?`">
      <p class="text-sm">Se borrarán su progreso, sus códigos, su proyecto y sus creaciones de este equipo. No se puede deshacer. Si quieres conservarlos, entra primero con ese perfil y descarga un respaldo en Ajustes.</p>
      <template #footer>
        <BaseButton variant="ghost" @click="removeOpen = false">Cancelar</BaseButton>
        <BaseButton variant="danger" @click="confirmRemove">Borrar todo</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>
