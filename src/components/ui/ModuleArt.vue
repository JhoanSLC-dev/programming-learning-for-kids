<script setup lang="ts">
import type { StageModule } from '@/core/curriculum/schema'

/** Cabecera ilustrada (geométrica) de cada bloque del mapa. Usa el color de la etapa (--stage) y los de rol. */
defineProps<{ art: StageModule['art'] }>()
</script>

<template>
  <svg viewBox="0 0 160 64" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <!-- palabras: globos de diálogo -->
    <g v-if="art === 'palabras'">
      <rect x="16" y="10" width="64" height="30" rx="10" class="fill-stage/15 stroke-stage" />
      <path d="M30 40l-4 12 14-12" class="fill-stage/15 stroke-stage" />
      <path d="M28 25h20M54 25h14" class="stroke-stage" />
      <rect x="88" y="24" width="56" height="26" rx="10" class="fill-string/15 stroke-string" />
      <path d="M130 50l6 9-14-9" class="fill-string/15 stroke-string" />
      <path d="M100 37h32" class="stroke-string" />
    </g>
    <!-- cajas: cajas apiladas con etiqueta -->
    <g v-else-if="art === 'cajas'">
      <rect x="20" y="22" width="40" height="32" rx="5" class="fill-variable/15 stroke-variable" />
      <rect x="28" y="14" width="24" height="10" rx="3" class="fill-surface stroke-variable" />
      <rect x="68" y="14" width="40" height="40" rx="5" class="fill-stage/15 stroke-stage" />
      <rect x="76" y="6" width="24" height="10" rx="3" class="fill-surface stroke-stage" />
      <rect x="116" y="28" width="28" height="26" rx="5" class="fill-number/15 stroke-number" />
      <path d="M124 41h12M130 35v12" class="stroke-number" />
    </g>
    <!-- decisiones: bifurcación -->
    <g v-else-if="art === 'decisiones'">
      <path d="M20 32h40M60 32l30-18h40M60 32l30 18h40" class="stroke-border" />
      <rect x="50" y="22" width="20" height="20" rx="3" transform="rotate(45 60 32)" class="fill-stage/15 stroke-stage" />
      <circle cx="134" cy="14" r="7" class="fill-success/20 stroke-success" />
      <circle cx="134" cy="50" r="7" class="fill-rescue/20 stroke-rescue" />
    </g>
    <!-- repetir: ciclo con contador -->
    <g v-else-if="art === 'repetir'">
      <path d="M96 14a22 22 0 1 0 8 26" class="stroke-stage" />
      <path d="M104 6l-8 8 10 6" class="stroke-stage" />
      <circle cx="30" cy="32" r="8" class="fill-number/15 stroke-number" />
      <circle cx="140" cy="32" r="8" class="fill-number/15 stroke-number" />
      <path d="M40 32h12M118 32h12" class="stroke-border" />
    </g>
    <!-- maquinas: engranaje que recibe y entrega -->
    <g v-else-if="art === 'maquinas'">
      <rect x="56" y="12" width="48" height="40" rx="8" class="fill-stage/15 stroke-stage" />
      <circle cx="80" cy="32" r="9" class="stroke-stage" />
      <path d="M80 19v4M80 41v4M67 32h4M89 32h4" class="stroke-stage" />
      <path d="M18 32h30M42 26l6 6-6 6" class="stroke-number" />
      <path d="M112 32h30M136 26l6 6-6 6" class="stroke-string" />
    </g>
    <!-- texto: hoja con título y párrafos -->
    <g v-else-if="art === 'texto'">
      <rect x="44" y="6" width="72" height="52" rx="6" class="fill-surface stroke-border" />
      <path d="M54 18h36" class="stroke-stage" stroke-width="4" />
      <path d="M54 30h52M54 38h44M54 46h48" class="stroke-muted" />
      <circle cx="28" cy="30" r="3" class="fill-stage" stroke="none" />
      <circle cx="28" cy="42" r="3" class="fill-stage" stroke="none" />
      <path d="M126 18l8 6-8 6M144 18l-8 6" class="stroke-stage" />
    </g>
    <!-- enlaces: cadena y foto -->
    <g v-else-if="art === 'enlaces'">
      <rect x="14" y="24" width="30" height="16" rx="8" class="stroke-stage" />
      <rect x="36" y="24" width="30" height="16" rx="8" class="stroke-stage" />
      <rect x="86" y="10" width="58" height="44" rx="6" class="fill-stage/10 stroke-stage" />
      <circle cx="102" cy="24" r="5" class="fill-warning/30 stroke-warning" />
      <path d="M90 50l18-16 12 10 8-6 14 12" class="stroke-success" />
    </g>
    <!-- arbol: cajas dentro de cajas -->
    <g v-else-if="art === 'arbol'">
      <rect x="20" y="6" width="120" height="52" rx="8" class="fill-stage/10 stroke-stage" />
      <rect x="30" y="14" width="100" height="10" rx="3" class="stroke-stage" />
      <rect x="30" y="30" width="46" height="20" rx="4" class="fill-surface stroke-border" />
      <rect x="84" y="30" width="46" height="20" rx="4" class="fill-surface stroke-border" />
    </g>
    <!-- formulario: campos y botón -->
    <g v-else-if="art === 'formulario'">
      <rect x="40" y="6" width="80" height="52" rx="6" class="fill-surface stroke-border" />
      <path d="M50 14h22" class="stroke-muted" />
      <rect x="50" y="18" width="60" height="10" rx="3" class="stroke-stage" />
      <path d="M50 34h18" class="stroke-muted" />
      <rect x="50" y="38" width="28" height="12" rx="4" class="fill-stage stroke-stage" />
    </g>
    <!-- pincel: brocha pintando -->
    <g v-else-if="art === 'pincel'">
      <path d="M20 46c20-14 40 6 60-6s30-18 60-4" class="stroke-stage" stroke-width="7" />
      <rect x="104" y="6" width="12" height="26" rx="3" transform="rotate(35 110 19)" class="fill-variable/20 stroke-variable" />
      <path d="M96 32l-6 10" class="stroke-variable" stroke-width="5" />
    </g>
    <!-- capas: modelo de caja (margen, borde, relleno, contenido) -->
    <g v-else-if="art === 'capas'">
      <rect x="30" y="4" width="100" height="56" rx="6" class="stroke-border" stroke-dasharray="4 4" />
      <rect x="42" y="12" width="76" height="40" rx="5" class="stroke-stage" stroke-width="4" />
      <rect x="54" y="20" width="52" height="24" rx="3" class="fill-stage/15 stroke-stage" />
      <path d="M68 32h24" class="stroke-stage" />
    </g>
    <!-- fila: flexbox, cajas alineadas -->
    <g v-else-if="art === 'fila'">
      <rect x="10" y="10" width="140" height="44" rx="8" class="stroke-border" />
      <rect x="20" y="18" width="30" height="28" rx="4" class="fill-stage/20 stroke-stage" />
      <rect x="64" y="18" width="30" height="28" rx="4" class="fill-stage/20 stroke-stage" />
      <rect x="108" y="18" width="30" height="28" rx="4" class="fill-stage/20 stroke-stage" />
      <path d="M52 32h10M96 32h10" class="stroke-muted" />
    </g>
    <!-- pantallas: computadora y celular -->
    <g v-else-if="art === 'pantallas'">
      <rect x="20" y="8" width="76" height="44" rx="5" class="fill-stage/10 stroke-stage" />
      <path d="M48 58h20M58 52v6" class="stroke-stage" />
      <rect x="112" y="14" width="28" height="44" rx="5" class="fill-stage/10 stroke-stage" />
      <path d="M120 24h12M120 32h12M120 40h12" class="stroke-muted" />
    </g>
    <!-- consola: terminal con cursor -->
    <g v-else-if="art === 'consola'">
      <rect x="30" y="6" width="100" height="52" rx="7" class="fill-surface stroke-stage" />
      <path d="M42 22l8 6-8 6" class="stroke-stage" />
      <path d="M56 34h18" class="stroke-string" />
      <path d="M42 46h40" class="stroke-muted" />
    </g>
    <!-- fichas: lista de fichas con datos -->
    <g v-else-if="art === 'fichas'">
      <rect x="22" y="14" width="44" height="40" rx="6" class="fill-stage/10 stroke-stage" />
      <rect x="58" y="10" width="44" height="40" rx="6" class="fill-surface stroke-stage" />
      <path d="M66 22h20M66 30h28M66 38h14" class="stroke-muted" />
      <path d="M112 18h28M112 30h28M112 42h28" class="stroke-number" />
    </g>
    <!-- clic: cursor tocando un botón -->
    <g v-else-if="art === 'clic'">
      <rect x="30" y="14" width="70" height="26" rx="8" class="fill-stage/20 stroke-stage" />
      <path d="M46 27h38" class="stroke-stage" />
      <path d="M98 30l26 10-11 3-4 11z" class="fill-surface stroke-text" />
      <path d="M118 16l4-6M128 24l7-2" class="stroke-warning" />
    </g>
    <!-- catalogo: álbum con tarjetas -->
    <g v-else-if="art === 'catalogo'">
      <rect x="14" y="8" width="132" height="48" rx="7" class="fill-surface stroke-border" />
      <rect x="24" y="16" width="32" height="32" rx="4" class="fill-stage/15 stroke-stage" />
      <rect x="64" y="16" width="32" height="32" rx="4" class="fill-stage/15 stroke-stage" />
      <rect x="104" y="16" width="32" height="32" rx="4" class="stroke-stage" stroke-dasharray="4 4" />
      <path d="M120 26v12M114 32h12" class="stroke-stage" />
    </g>
    <!-- servidor: cliente y servidor conversando -->
    <g v-else-if="art === 'servidor'">
      <rect x="14" y="16" width="44" height="30" rx="4" class="fill-surface stroke-border" />
      <path d="M26 54h20" class="stroke-border" />
      <rect x="104" y="10" width="40" height="44" rx="5" class="fill-stage/15 stroke-stage" />
      <path d="M112 22h24M112 32h24M112 42h24" class="stroke-stage" />
      <path d="M64 24h32M90 18l6 6-6 6" class="stroke-action" />
      <path d="M96 42H64M70 36l-6 6 6 6" class="stroke-string" />
    </g>
    <!-- rutas: señales de camino -->
    <g v-else-if="art === 'rutas'">
      <path d="M80 60V10" class="stroke-border" />
      <path d="M80 14h44l8 7-8 7H80z" class="fill-stage/15 stroke-stage" />
      <path d="M80 34H36l-8 7 8 7h44z" class="fill-variable/15 stroke-variable" />
      <path d="M92 21h22M44 41h24" class="stroke-text" />
    </g>
    <!-- codigos: semáforo de respuestas -->
    <g v-else-if="art === 'codigos'">
      <rect x="20" y="20" width="34" height="24" rx="6" class="fill-success/20 stroke-success" />
      <rect x="63" y="20" width="34" height="24" rx="6" class="fill-warning/20 stroke-warning" />
      <rect x="106" y="20" width="34" height="24" rx="6" class="fill-danger/15 stroke-danger" />
      <path d="M30 32h14M73 32h14M116 32h14" class="stroke-text" />
    </g>
    <!-- api: cuatro llaves (leer, crear, cambiar, borrar) -->
    <g v-else-if="art === 'api'">
      <rect x="12" y="18" width="30" height="28" rx="6" class="fill-stage/15 stroke-stage" />
      <rect x="48" y="18" width="30" height="28" rx="6" class="fill-success/20 stroke-success" />
      <rect x="84" y="18" width="30" height="28" rx="6" class="fill-warning/20 stroke-warning" />
      <rect x="120" y="18" width="30" height="28" rx="6" class="fill-danger/15 stroke-danger" />
      <path d="M22 32h10M58 32h10M63 27v10M94 32h10M130 32h10" class="stroke-text" />
    </g>
    <!-- tablas: hoja con filas y columnas, y una lupa -->
    <g v-else-if="art === 'tablas'">
      <rect x="26" y="10" width="84" height="44" rx="5" class="fill-surface stroke-stage" />
      <path d="M26 22h84" class="stroke-stage" />
      <path d="M54 10v44M82 10v44" class="stroke-stage/60" />
      <path d="M26 33h84M26 44h84" class="stroke-border" />
      <circle cx="122" cy="40" r="10" class="fill-stage/15 stroke-text" />
      <path d="M129 47l9 9" class="stroke-text" />
    </g>
    <!-- contar: barras ordenadas y un número -->
    <g v-else-if="art === 'contar'">
      <rect x="22" y="40" width="14" height="14" rx="3" class="fill-stage/15 stroke-stage" />
      <rect x="42" y="30" width="14" height="24" rx="3" class="fill-stage/15 stroke-stage" />
      <rect x="62" y="20" width="14" height="34" rx="3" class="fill-stage/15 stroke-stage" />
      <rect x="82" y="10" width="14" height="44" rx="3" class="fill-stage/15 stroke-stage" />
      <rect x="110" y="18" width="32" height="28" rx="8" class="fill-number/15 stroke-number" />
      <path d="M122 26l4-2v14" class="stroke-number" />
    </g>
    <!-- cambiar: fila nueva, fila cambiada y fila borrada -->
    <g v-else-if="art === 'cambiar'">
      <rect x="28" y="8" width="104" height="14" rx="4" class="fill-success/20 stroke-success" />
      <rect x="28" y="26" width="104" height="14" rx="4" class="fill-warning/20 stroke-warning" />
      <rect x="28" y="44" width="104" height="14" rx="4" class="fill-danger/15 stroke-danger" />
      <path d="M14 15h8M18 11v8" class="stroke-success" />
      <path d="M40 51h80" class="stroke-danger" />
      <path d="M142 29l6 6-10 4z" class="stroke-warning" />
    </g>
    <!-- relaciones: dos tablas unidas por una flecha -->
    <g v-else-if="art === 'relaciones'">
      <rect x="12" y="12" width="52" height="40" rx="5" class="fill-stage/15 stroke-stage" />
      <path d="M12 24h52M12 36h52" class="stroke-stage/60" />
      <rect x="96" y="12" width="52" height="40" rx="5" class="fill-variable/15 stroke-variable" />
      <path d="M96 24h52M96 36h52" class="stroke-variable/60" />
      <path d="M64 30h32M88 24l8 6-8 6" class="stroke-text" />
    </g>
    <!-- conexion: página ⇄ servidor ⇄ base -->
    <g v-else-if="art === 'conexion'">
      <rect x="8" y="16" width="40" height="30" rx="4" class="fill-stage/15 stroke-stage" />
      <path d="M8 24h40" class="stroke-stage/60" />
      <rect x="62" y="12" width="36" height="38" rx="4" class="fill-action/10 stroke-action" />
      <path d="M68 22h24M68 30h24M68 38h24" class="stroke-action/60" />
      <ellipse cx="132" cy="18" rx="18" ry="6" class="fill-variable/15 stroke-variable" />
      <path d="M114 18v24a18 6 0 0 0 36 0V18" class="fill-variable/15 stroke-variable" />
      <path d="M48 26h14M56 22l6 4-6 4M62 38H48M54 34l-6 4 6 4M98 26h16M108 22l6 4-6 4" class="stroke-text" />
    </g>
    <!-- cohete: tu app despega -->
    <g v-else-if="art === 'cohete'">
      <path d="M80 6c14 10 18 26 14 40H66c-4-14 0-30 14-40z" class="fill-stage/15 stroke-stage" />
      <circle cx="80" cy="24" r="6" class="fill-surface stroke-variable" />
      <path d="M66 36l-10 12h12M94 36l10 12H92" class="fill-stage/10 stroke-stage" />
      <path d="M72 50l8 8 8-8" class="stroke-warning" />
      <path d="M24 16l4 4M136 16l-4 4M30 44h8M122 44h8" class="stroke-warning" />
    </g>
    <!-- memoria: cofre que guarda -->
    <g v-else>
      <rect x="44" y="24" width="72" height="32" rx="5" class="fill-stage/15 stroke-stage" />
      <path d="M44 24a36 14 0 0 1 72 0" class="fill-stage/10 stroke-stage" />
      <rect x="74" y="30" width="12" height="12" rx="2" class="fill-surface stroke-warning" />
      <path d="M20 14l6 6M140 14l-6 6M80 6v6" class="stroke-warning" />
    </g>
  </svg>
</template>
