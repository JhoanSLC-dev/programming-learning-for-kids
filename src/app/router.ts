import { createRouter, createWebHashHistory } from 'vue-router'
import RouteMapView from '@/views/RouteMapView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    title: string
    /** El workspace usa su propia barra compacta en vez de la navegación global. */
    bare?: boolean
  }
}

export const router = createRouter({
  // Hash: funciona en cualquier hosting estático sin reescrituras (local-first).
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'map', component: RouteMapView, meta: { title: 'Mapa de ruta' } },
    {
      path: '/taller/:lessonId',
      name: 'workspace',
      component: () => import('@/views/WorkspaceView.vue'),
      meta: { title: 'Taller', bare: true },
    },
    { path: '/progreso', name: 'progress', component: () => import('@/views/ProgressView.vue'), meta: { title: 'Mi progreso' } },
    { path: '/tienda', name: 'shop', component: () => import('@/views/ShopView.vue'), meta: { title: 'Tienda de temas' } },
    { path: '/ajustes', name: 'settings', component: () => import('@/views/SettingsView.vue'), meta: { title: 'Ajustes y respaldo' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.afterEach((to) => {
  document.title = `${to.meta.title} · Taller de Código`
})
