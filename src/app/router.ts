import { createRouter, createWebHashHistory } from 'vue-router'
import { useProfilesStore } from '@/stores/profiles'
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
    { path: '/bienvenida', name: 'welcome', component: () => import('@/views/WelcomeView.vue'), meta: { title: 'Bienvenida', bare: true } },
    { path: '/perfiles', name: 'profiles', component: () => import('@/views/ProfilesView.vue'), meta: { title: 'Perfiles' } },
    { path: '/progreso', name: 'progress', component: () => import('@/views/ProgressView.vue'), meta: { title: 'Mi progreso' } },
    { path: '/repaso', name: 'warmup', component: () => import('@/views/WarmupView.vue'), meta: { title: 'Calentamiento' } },
    { path: '/libre', name: 'free', component: () => import('@/views/FreeView.vue'), meta: { title: 'Mis creaciones' } },
    { path: '/libre/:id', name: 'free-editor', component: () => import('@/views/FreeEditorView.vue'), meta: { title: 'Mis creaciones', bare: true } },
    { path: '/adultos', name: 'adults', component: () => import('@/views/AdultsView.vue'), meta: { title: 'Para familias y docentes' } },
    { path: '/diploma/:id', name: 'diploma', component: () => import('@/views/DiplomaView.vue'), meta: { title: 'Diploma' } },
    { path: '/tienda', name: 'shop', component: () => import('@/views/ShopView.vue'), meta: { title: 'Tienda' } },
    { path: '/ajustes', name: 'settings', component: () => import('@/views/SettingsView.vue'), meta: { title: 'Ajustes y respaldo' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

/** Primera visita (sin perfil): empieza por la bienvenida. */
router.beforeEach((to) => {
  const known = useProfilesStore().active !== null
  if (to.name === 'map' && !known) return { name: 'welcome' }
  if (to.name === 'welcome' && known) return { name: 'map' }
})

router.afterEach((to) => {
  document.title = `${to.meta.title} · Taller de Código`
})
