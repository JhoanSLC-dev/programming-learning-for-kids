<script setup lang="ts">
import { ref } from 'vue'
import { Download, Upload } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { createBackup, parseBackup, type Backup } from '@/core/storage/backup'
import { usePreferencesStore } from '@/stores/preferences'
import { useProgressStore } from '@/stores/progress'
import { useWorkspaceStore } from '@/stores/workspace'
import { useProjectStore } from '@/stores/project'
import { flushPersistence, getKV } from '@/stores/persistence'

const prefs = usePreferencesStore()
const progress = useProgressStore()
const ws = useWorkspaceStore()
const project = useProjectStore()

const STORAGE_LABEL = { indexeddb: 'IndexedDB de este navegador', localstorage: 'localStorage (respaldo)', memory: 'memoria temporal: se perderá al cerrar' }
const storageKind = getKV().kind
const message = ref<{ tone: 'success' | 'danger'; text: string }>()
const pending = ref<Backup>()
const confirmOpen = ref(false)
const fileInput = ref<HTMLInputElement>()

function exportBackup(): void {
  const backup = createBackup({ preferences: prefs.prefs, progress: progress.state, workspace: ws.state, project: project.state })
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `taller-respaldo-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
  message.value = { tone: 'success', text: 'Respaldo descargado.' }
}

async function onFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const result = parseBackup(await file.text())
  if (!result.ok) {
    message.value = { tone: 'danger', text: result.message }
    return
  }
  pending.value = result.backup
  confirmOpen.value = true
}

async function confirmRestore(): Promise<void> {
  const b = pending.value
  if (b) {
    prefs.replace(b.preferences)
    progress.replace(b.progress)
    ws.replace(b.workspace)
    project.replace(b.project)
    await flushPersistence()
  }
  confirmOpen.value = false
  message.value = { tone: 'success', text: 'Respaldo restaurado.' }
}

const lessonCount = (b: Backup): number => Object.values(b.progress.lessons).filter((l) => l.baseDone).length
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-8 px-4 py-8">
    <h1 class="text-2xl font-bold">Ajustes y respaldo</h1>

    <section class="space-y-4 rounded-[var(--radius-panel)] border border-border bg-surface p-5">
      <h2 class="font-semibold">Apariencia</h2>
      <label class="flex items-center justify-between gap-4 text-sm">
        Modo de color
        <select v-model="prefs.prefs.colorMode" class="rounded-lg border border-border bg-surface-2 px-3 py-1.5">
          <option value="light">Claro (cálido)</option>
          <option value="dark">Oscuro</option>
        </select>
      </label>
      <label class="flex items-center justify-between gap-4 text-sm">
        Tamaño de letra del editor
        <input v-model.number="prefs.prefs.editorFontSize" type="range" min="12" max="24" class="accent-[var(--c-accent)]" />
      </label>
      <label class="flex items-center justify-between gap-4 text-sm">
        Reducir movimiento
        <input v-model="prefs.prefs.reduceMotion" type="checkbox" class="size-4 accent-[var(--c-accent)]" />
      </label>
      <label class="flex items-center justify-between gap-4 text-sm">
        Confeti al completar retos
        <input v-model="prefs.prefs.confetti" type="checkbox" class="size-4 accent-[var(--c-accent)]" />
      </label>
    </section>

    <section class="space-y-3 rounded-[var(--radius-panel)] border border-border bg-surface p-5">
      <h2 class="font-semibold">Para familias y docentes</h2>
      <label class="flex items-start justify-between gap-4 text-sm">
        <span>
          Modo tutor (desbloquear todas las lecciones)
          <span class="mt-0.5 block text-xs text-muted">Permite saltar o repasar libremente según la edad del estudiante. El progreso logrado no cambia.</span>
        </span>
        <input v-model="prefs.prefs.tutorMode" type="checkbox" role="switch" class="mt-1 size-4 shrink-0 accent-[var(--c-accent)]" />
      </label>
      <label v-if="prefs.prefs.tutorMode" class="ml-6 flex items-start justify-between gap-4 border-l-2 border-border pl-4">
        <span>
          Saltar el paso «1. Adivina»
          <span class="mt-0.5 block text-xs text-muted">Las lecciones empiezan directo en «2. Pruébalo». Útil para repasar con estudiantes mayores.</span>
        </span>
        <input v-model="prefs.prefs.tutorSkipPredict" type="checkbox" role="switch" class="mt-1 size-4 shrink-0 accent-[var(--c-accent)]" />
      </label>
    </section>

    <section class="space-y-3 rounded-[var(--radius-panel)] border border-border bg-surface p-5">
      <h2 class="font-semibold">Respaldo</h2>
      <p class="text-sm text-muted">
        Todo se guarda en {{ STORAGE_LABEL[storageKind] }}. Descarga un respaldo para llevar tu progreso, tu código y tus temas a otro equipo.
      </p>
      <div class="flex flex-wrap gap-2">
        <BaseButton variant="primary" :icon="Download" @click="exportBackup">Descargar respaldo</BaseButton>
        <BaseButton :icon="Upload" @click="fileInput?.click()">Restaurar respaldo</BaseButton>
        <input ref="fileInput" type="file" accept="application/json,.json" class="hidden" @change="onFile" />
      </div>
      <p v-if="message" role="status" class="text-sm" :class="message.tone === 'success' ? 'text-success' : 'text-danger'">{{ message.text }}</p>
    </section>

    <BaseModal v-model="confirmOpen" title="¿Restaurar este respaldo?">
      <p v-if="pending" class="text-sm text-muted">
        Del {{ new Date(pending.exportedAt).toLocaleString('es') }}: {{ lessonCount(pending) }} lecciones completadas y {{ pending.preferences.stars }} estrellas.
        Lo que tienes ahora en este navegador se reemplazará.
      </p>
      <template #footer>
        <BaseButton variant="ghost" @click="confirmOpen = false">Cancelar</BaseButton>
        <BaseButton variant="primary" @click="confirmRestore">Restaurar</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>
