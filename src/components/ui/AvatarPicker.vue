<script setup lang="ts">
import { computed } from 'vue'
import AvatarIcon from './AvatarIcon.vue'
import { AVATARS } from '@/data/avatars'
import { usePreferencesStore } from '@/stores/preferences'

/** Avatares libres + los que ya desbloqueó en la Tienda (y el que esté usando). */
const avatar = defineModel<string>({ required: true })
const prefs = usePreferencesStore()
const options = computed(() => AVATARS.filter((a) => a.price === 0 || prefs.owns(`avatar:${a.id}`) || a.id === avatar.value))
</script>

<template>
  <fieldset>
    <legend class="mb-2 text-sm font-bold">Tu avatar</legend>
    <div class="flex flex-wrap gap-2">
      <label v-for="a in options" :key="a.id" class="cursor-pointer rounded-2xl border-2 p-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent" :class="avatar === a.id ? 'border-accent bg-accent/10' : 'border-transparent hover:border-border'" :title="a.label">
        <input v-model="avatar" type="radio" name="avatar" :value="a.id" class="sr-only" />
        <AvatarIcon :avatar="a.id" />
        <span class="sr-only">{{ a.label }}</span>
      </label>
    </div>
  </fieldset>
</template>
