<script setup lang="ts">
import type { Component } from 'vue'
import { Bird, Cat, Crown, Dog, Fish, Gem, Ghost, Pizza, Rabbit, Rocket, Snail, Sprout, Turtle } from 'lucide-vue-next'
import { findAvatar } from '@/data/avatars'

withDefaults(defineProps<{ avatar: string; size?: 'sm' | 'md' | 'lg' }>(), { size: 'md' })
const ICONS: Record<string, Component> = {
  gato: Cat, perro: Dog, conejo: Rabbit, tortuga: Turtle, pez: Fish, ave: Bird, cohete: Rocket, planta: Sprout,
  caracol: Snail, fantasma: Ghost, pizza: Pizza, gema: Gem, corona: Crown,
}
const box = { sm: 'size-7 rounded-lg', md: 'size-11 rounded-xl', lg: 'size-16 rounded-2xl' }
const glyph = { sm: 'size-4', md: 'size-6', lg: 'size-9' }
</script>

<template>
  <span class="grid shrink-0 place-items-center bg-stage text-stage-on" :class="[box[size], `stage-${findAvatar(avatar).tone}`]" aria-hidden="true">
    <component :is="ICONS[findAvatar(avatar).id]" :class="glyph[size]" />
  </span>
</template>
