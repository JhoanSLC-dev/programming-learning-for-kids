<script setup lang="ts">
import type { ConceptVisual } from '@/core/curriculum/schema'

/** Micro-esquemas geométricos de las tarjetas "Aprende primero". Colores por rol (tokens del tema). */
defineProps<{ kind: ConceptVisual }>()
</script>

<template>
  <svg viewBox="0 0 120 64" class="h-24 w-full" aria-hidden="true" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <!-- consola: pantalla con líneas de texto -->
    <g v-if="kind === 'consola'">
      <rect x="22" y="6" width="76" height="46" rx="6" class="fill-surface-2 stroke-border" />
      <path d="M32 20h8M46 20h30" class="stroke-action" />
      <path d="M32 30h40" class="stroke-string" />
      <path d="M32 40h24" class="stroke-string" />
      <path d="M50 58h20" class="stroke-border" />
    </g>
    <!-- caja: caja con etiqueta y valor -->
    <g v-else-if="kind === 'caja'">
      <rect x="34" y="20" width="52" height="34" rx="5" class="fill-surface-2 stroke-variable" />
      <rect x="44" y="8" width="32" height="14" rx="3" class="fill-surface stroke-variable" />
      <path d="M50 15h20" class="stroke-variable" />
      <text x="60" y="43" text-anchor="middle" class="fill-number font-mono text-[14px]" stroke="none">10</text>
    </g>
    <!-- flecha: valor entra en la caja -->
    <g v-else-if="kind === 'flecha'">
      <rect x="10" y="24" width="38" height="22" rx="5" class="stroke-variable fill-surface-2" />
      <text x="29" y="40" text-anchor="middle" class="fill-variable font-mono text-[11px]" stroke="none">edad</text>
      <path d="M86 35H58M64 29l-6 6 6 6" class="stroke-action" />
      <text x="100" y="40" text-anchor="middle" class="fill-number font-mono text-[14px]" stroke="none">10</text>
    </g>
    <!-- comillas: globo de diálogo frente a caja -->
    <g v-else-if="kind === 'comillas'">
      <path d="M8 12h44a5 5 0 0 1 5 5v18a5 5 0 0 1-5 5H28l-8 8v-8h-7a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5z" class="fill-surface-2 stroke-string" />
      <text x="32" y="31" text-anchor="middle" class="fill-string font-mono text-[10px]" stroke="none">"nombre"</text>
      <rect x="70" y="18" width="42" height="28" rx="5" class="fill-surface-2 stroke-variable" />
      <text x="91" y="36" text-anchor="middle" class="fill-variable font-mono text-[10px]" stroke="none">nombre</text>
    </g>
    <!-- pregunta: globo con ? y teclado -->
    <g v-else-if="kind === 'pregunta'">
      <circle cx="34" cy="28" r="18" class="fill-surface-2 stroke-action" />
      <path d="M28 23a6 6 0 1 1 8 5.5V32M34 38v.5" class="stroke-action" />
      <rect x="62" y="30" width="48" height="24" rx="4" class="fill-surface-2 stroke-border" />
      <path d="M68 38h4M76 38h4M84 38h4M92 38h4M100 38h4M72 46h28" class="stroke-muted" />
    </g>
    <!-- operaciones: + − × ÷ -->
    <g v-else-if="kind === 'operaciones'">
      <rect x="10" y="12" width="40" height="40" rx="8" class="fill-surface-2 stroke-number" />
      <path d="M30 22v20M20 32h20" class="stroke-number" />
      <rect x="70" y="12" width="40" height="40" rx="8" class="fill-surface-2 stroke-action" />
      <path d="M82 24l16 16M98 24L82 40" class="stroke-action" />
    </g>
    <!-- camino: bifurcación sí / no -->
    <g v-else-if="kind === 'camino'">
      <path d="M60 58V34M60 34L30 10M60 34l30-24" class="stroke-border" />
      <circle cx="60" cy="34" r="6" class="fill-surface stroke-action" />
      <circle cx="30" cy="10" r="5" class="fill-success stroke-success" />
      <circle cx="90" cy="10" r="5" class="fill-rescue stroke-rescue" />
    </g>
    <!-- logica: dos interruptores que se unen -->
    <g v-else-if="kind === 'logica'">
      <rect x="10" y="10" width="36" height="16" rx="8" class="fill-surface-2 stroke-success" />
      <circle cx="38" cy="18" r="5" class="fill-success" stroke="none" />
      <rect x="10" y="38" width="36" height="16" rx="8" class="fill-surface-2 stroke-success" />
      <circle cx="38" cy="46" r="5" class="fill-success" stroke="none" />
      <path d="M48 18h18v28H48M66 32h16" class="stroke-action" />
      <circle cx="92" cy="32" r="9" class="fill-surface stroke-action" />
      <text x="92" y="36" text-anchor="middle" class="fill-action text-[10px] font-bold" stroke="none">Y</text>
    </g>
    <!-- bucle: flecha circular -->
    <g v-else-if="kind === 'bucle'">
      <path d="M78 14a22 22 0 1 0 6 26" class="stroke-action" />
      <path d="M86 6l-8 8 9 6" class="stroke-action" />
      <text x="60" y="37" text-anchor="middle" class="fill-number font-mono text-[13px]" stroke="none">n</text>
    </g>
    <!-- contador: vueltas numeradas -->
    <g v-else-if="kind === 'contador'">
      <circle v-for="(cx, k) in [20, 45, 70, 95]" :key="cx" :cx="cx" cy="32" r="10" class="stroke-number" :class="k < 2 ? 'fill-surface-2' : 'fill-surface'" />
      <text v-for="(cx, k) in [20, 45, 70, 95]" :key="`t${cx}`" :x="cx" y="36" text-anchor="middle" class="fill-number font-mono text-[11px]" stroke="none">{{ k + 1 }}</text>
      <path d="M30 32h5M55 32h5M80 32h5" class="stroke-border" />
    </g>
    <!-- robot: cuadrícula con robot y meta -->
    <g v-else-if="kind === 'robot'">
      <rect x="10" y="12" width="100" height="40" rx="4" class="fill-surface-2 stroke-border" />
      <path d="M30 12v40M50 12v40M70 12v40M90 12v40M10 32h100" class="stroke-border" stroke-width="1" />
      <rect x="14" y="16" width="12" height="12" rx="3" class="fill-action" stroke="none" />
      <circle cx="100" cy="42" r="6" class="fill-success" stroke="none" />
    </g>
    <!-- receta: tarjeta con pasos y nombre -->
    <g v-else-if="kind === 'receta'">
      <rect x="30" y="6" width="60" height="52" rx="6" class="fill-surface-2 stroke-action" />
      <path d="M40 18h40" class="stroke-action" />
      <path d="M40 30h28M40 40h34M40 50h20" class="stroke-muted" />
    </g>
    <!-- maquina: entra un número, sale otro -->
    <g v-else-if="kind === 'maquina'">
      <text x="14" y="37" text-anchor="middle" class="fill-number font-mono text-[13px]" stroke="none">4</text>
      <path d="M22 33h12" class="stroke-number" />
      <rect x="36" y="14" width="48" height="38" rx="6" class="fill-surface-2 stroke-action" />
      <text x="60" y="37" text-anchor="middle" class="fill-action font-mono text-[9px]" stroke="none">Doble</text>
      <path d="M86 33h12" class="stroke-number" />
      <text x="108" y="37" text-anchor="middle" class="fill-number font-mono text-[13px]" stroke="none">8</text>
    </g>
    <!-- lupa: rescate -->
    <g v-else-if="kind === 'lupa'">
      <rect x="10" y="12" width="56" height="40" rx="5" class="fill-surface-2 stroke-border" />
      <path d="M18 24h30M18 34h20M18 44h34" class="stroke-muted" />
      <path d="M18 34h20" class="stroke-rescue" />
      <circle cx="78" cy="30" r="14" class="fill-surface stroke-rescue" />
      <path d="M88 40l14 14" class="stroke-rescue" stroke-width="4" />
    </g>
    <!-- trofeo -->
    <!-- etiqueta: <p> abre y </p> cierra -->
    <g v-else-if="kind === 'etiqueta'">
      <text x="22" y="38" text-anchor="middle" class="fill-stage font-mono text-[14px]" stroke="none">&lt;p&gt;</text>
      <rect x="40" y="22" width="40" height="22" rx="4" class="fill-surface-2 stroke-border" />
      <path d="M48 33h24" class="stroke-string" />
      <text x="100" y="38" text-anchor="middle" class="fill-stage font-mono text-[14px]" stroke="none">&lt;/p&gt;</text>
    </g>
    <!-- arbol: una caja con dos dentro -->
    <g v-else-if="kind === 'arbol'">
      <rect x="20" y="6" width="80" height="52" rx="6" class="fill-surface-2 stroke-stage" />
      <rect x="30" y="16" width="60" height="12" rx="3" class="fill-surface stroke-stage" />
      <rect x="30" y="34" width="27" height="16" rx="3" class="fill-surface stroke-border" />
      <rect x="63" y="34" width="27" height="16" rx="3" class="fill-surface stroke-border" />
    </g>
    <!-- formulario: etiqueta, campo y botón -->
    <g v-else-if="kind === 'formulario'">
      <path d="M24 14h28" class="stroke-muted" />
      <rect x="24" y="20" width="72" height="14" rx="4" class="fill-surface stroke-stage" />
      <path d="M30 27h2" class="stroke-text" />
      <rect x="24" y="42" width="36" height="14" rx="5" class="fill-stage stroke-stage" />
    </g>
    <!-- pincel: regla que pinta un elemento -->
    <g v-else-if="kind === 'pincel'">
      <rect x="62" y="16" width="48" height="32" rx="5" class="fill-stage/20 stroke-stage" />
      <path d="M70 32h32" class="stroke-stage" />
      <rect x="18" y="8" width="10" height="26" rx="3" transform="rotate(-35 23 21)" class="fill-variable/20 stroke-variable" />
      <path d="M34 34l20 4" class="stroke-stage" stroke-width="4" />
    </g>
    <!-- capas: contenido, relleno, borde, margen -->
    <g v-else-if="kind === 'capas'">
      <rect x="14" y="4" width="92" height="56" rx="5" class="stroke-border" stroke-dasharray="4 3" />
      <rect x="24" y="12" width="72" height="40" rx="4" class="stroke-stage" stroke-width="3" />
      <rect x="36" y="20" width="48" height="24" rx="3" class="fill-stage/15 stroke-stage" />
    </g>
    <!-- fila: cajas en fila con flechas -->
    <g v-else-if="kind === 'fila'">
      <rect x="8" y="12" width="104" height="40" rx="6" class="stroke-border" />
      <rect x="16" y="20" width="24" height="24" rx="3" class="fill-stage/20 stroke-stage" />
      <rect x="48" y="20" width="24" height="24" rx="3" class="fill-stage/20 stroke-stage" />
      <rect x="80" y="20" width="24" height="24" rx="3" class="fill-stage/20 stroke-stage" />
    </g>
    <!-- pantallas: grande y pequeña -->
    <g v-else-if="kind === 'pantallas'">
      <rect x="10" y="10" width="62" height="38" rx="4" class="fill-surface-2 stroke-stage" />
      <path d="M34 56h14M41 48v8" class="stroke-stage" />
      <rect x="86" y="14" width="24" height="40" rx="4" class="fill-surface-2 stroke-stage" />
      <path d="M92 24h12M92 32h12" class="stroke-muted" />
    </g>
    <!-- lista: renglones con viñetas -->
    <g v-else-if="kind === 'lista'">
      <circle cx="34" cy="16" r="3" class="fill-stage" stroke="none" />
      <path d="M44 16h46" class="stroke-text" />
      <circle cx="34" cy="32" r="3" class="fill-stage" stroke="none" />
      <path d="M44 32h38" class="stroke-text" />
      <circle cx="34" cy="48" r="3" class="fill-stage" stroke="none" />
      <path d="M44 48h30" class="stroke-success" stroke-dasharray="3 3" />
    </g>
    <!-- ficha: tarjeta con clave y valor -->
    <g v-else-if="kind === 'ficha'">
      <rect x="22" y="6" width="76" height="52" rx="6" class="fill-surface-2 stroke-stage" />
      <text x="30" y="24" class="fill-variable font-mono text-[9px]" stroke="none">nombre:</text>
      <text x="72" y="24" class="fill-string font-mono text-[9px]" stroke="none">"Toby"</text>
      <text x="30" y="40" class="fill-variable font-mono text-[9px]" stroke="none">edad:</text>
      <text x="72" y="40" class="fill-number font-mono text-[9px]" stroke="none">3</text>
    </g>
    <!-- clic: cursor sobre botón -->
    <g v-else-if="kind === 'clic'">
      <rect x="18" y="14" width="62" height="24" rx="7" class="fill-stage/20 stroke-stage" />
      <path d="M32 26h34" class="stroke-stage" />
      <path d="M76 30l24 9-10 3-4 10z" class="fill-surface stroke-text" />
      <path d="M96 16l4-6M104 26l7-2" class="stroke-warning" />
    </g>
    <!-- servidor: el cliente pide, el servidor responde -->
    <g v-else-if="kind === 'servidor'">
      <rect x="6" y="14" width="34" height="24" rx="4" class="fill-surface-2 stroke-border" />
      <path d="M16 46h14" class="stroke-border" />
      <rect x="82" y="8" width="32" height="44" rx="5" class="fill-surface-2 stroke-stage" />
      <path d="M89 20h18M89 30h18M89 40h18" class="stroke-stage" />
      <path d="M46 20h28M68 15l6 5-6 5" class="stroke-action" />
      <path d="M74 38H46M52 33l-6 5 6 5" class="stroke-string" />
    </g>
    <!-- semaforo: códigos de estado -->
    <g v-else-if="kind === 'semaforo'">
      <rect x="8" y="20" width="30" height="22" rx="5" class="fill-surface-2 stroke-success" />
      <text x="23" y="35" text-anchor="middle" class="fill-success font-mono text-[10px]" stroke="none">200</text>
      <rect x="45" y="20" width="30" height="22" rx="5" class="fill-surface-2 stroke-warning" />
      <text x="60" y="35" text-anchor="middle" class="fill-warning font-mono text-[10px]" stroke="none">404</text>
      <rect x="82" y="20" width="30" height="22" rx="5" class="fill-surface-2 stroke-danger" />
      <text x="97" y="35" text-anchor="middle" class="fill-danger font-mono text-[10px]" stroke="none">500</text>
    </g>
    <!-- mensaje: el texto entra con comillas y sale en pantalla sin ellas -->
    <g v-else-if="kind === 'mensaje'">
      <rect x="4" y="20" width="44" height="22" rx="5" class="fill-surface-2 stroke-string" />
      <text x="26" y="35" text-anchor="middle" class="fill-string font-mono text-[10px]" stroke="none">"¡Hola!"</text>
      <path d="M52 31h12M59 26l5 5-5 5" class="stroke-action" />
      <rect x="68" y="10" width="48" height="38" rx="6" class="fill-surface stroke-border" />
      <text x="92" y="33" text-anchor="middle" class="fill-text text-[11px] font-bold" stroke="none">¡Hola!</text>
      <path d="M84 54h16" class="stroke-border" />
    </g>
    <!-- marco: Algoritmo … FinAlgoritmo envuelve las órdenes -->
    <g v-else-if="kind === 'marco'">
      <rect x="14" y="6" width="92" height="52" rx="6" class="fill-surface-2 stroke-action" />
      <text x="22" y="17" class="fill-action font-mono text-[8px] font-bold" stroke="none">Algoritmo</text>
      <path d="M28 27h50M28 36h38" class="stroke-string" />
      <text x="22" y="53" class="fill-action font-mono text-[8px] font-bold" stroke="none">FinAlgoritmo</text>
    </g>
    <!-- renglones: cada orden, su renglón -->
    <g v-else-if="kind === 'renglones'">
      <path d="M8 18h34M8 32h26" class="stroke-action" />
      <path d="M48 18h14M57 13l5 5-5 5M48 32h14M57 27l5 5-5 5" class="stroke-border" />
      <rect x="68" y="6" width="48" height="40" rx="6" class="fill-surface stroke-border" />
      <path d="M76 18h30" class="stroke-string" />
      <path d="M76 32h22" class="stroke-string" />
      <text x="72" y="21" class="fill-muted text-[6px]" stroke="none">1</text>
      <text x="72" y="35" class="fill-muted text-[6px]" stroke="none">2</text>
    </g>
    <!-- tabla: hoja con títulos y filas -->
    <g v-else-if="kind === 'tabla'">
      <rect x="22" y="8" width="76" height="48" rx="5" class="fill-surface-2 stroke-border" />
      <path d="M22 20h76" class="stroke-stage" />
      <path d="M48 8v48M74 8v48" class="stroke-border" />
      <path d="M28 14h12M54 14h14M80 14h12" class="stroke-stage" />
      <path d="M28 30h12M54 30h14M80 30h8" class="stroke-string" />
      <path d="M28 42h12M54 42h10M80 42h10" class="stroke-number" />
    </g>
    <g v-else>
      <path d="M44 10h32v14a16 16 0 0 1-32 0z" class="fill-surface-2 stroke-warning" />
      <path d="M44 14H34a8 8 0 0 0 10 12M76 14h10a8 8 0 0 1-10 12M60 40v8M48 56h24M52 48h16" class="stroke-warning" />
    </g>
  </svg>
</template>
