<script setup lang="ts">
import { Brain, Database, Flag, LayoutTemplate, Palette, PawPrint, Rocket, Server, ShoppingBag, Star, Zap, Code } from 'lucide-vue-next'
import type { Component } from 'vue'

defineProps<{ name: string }>()
// Mapa explícito: el currículo guarda el nombre como dato, la UI decide el componente.
const ICONS: Record<string, Component> = { Brain, Database, Flag, LayoutTemplate, Palette, PawPrint, Rocket, Server, ShoppingBag, Star, Zap }
</script>

<template>
  <component :is="ICONS[name] ?? Code" aria-hidden="true" />
</template>
