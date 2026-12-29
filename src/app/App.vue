<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppNav from '@/components/ui/AppNav.vue'

const route = useRoute()
</script>

<template>
  <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 rounded-md bg-accent px-3 py-2 text-accent-fg">
    Saltar al contenido
  </a>
  <div class="flex h-full flex-col">
    <AppNav v-if="!route.meta.bare" />
    <main id="main" class="min-h-0 flex-1" :class="route.meta.bare ? '' : 'overflow-y-auto'">
      <RouterView />
    </main>
  </div>
</template>
