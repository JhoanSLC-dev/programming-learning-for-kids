import type { SpiralProjectState } from '@/core/curriculum/state-schema'

/** Plantillas del proyecto en espiral. Las lecciones del proyecto usan {{nombre}}, {{item}}, {{items}} y {{ejemplo1..3}}. */
export interface SpiralTemplate {
  id: SpiralProjectState['template']
  name: string
  blurb: string
  icon: string
  item: string
  items: string
  examples: [string, string, string]
}

export const SPIRAL_TEMPLATES: SpiralTemplate[] = [
  { id: 'catalogo', name: 'Mi Catálogo de Favoritos', blurb: 'Reúne y reseña las cosas que más te gustan.', icon: 'Star', item: 'favorito', items: 'favoritos', examples: ['Mi libro favorito', 'Mi juego favorito', 'Mi comida favorita'] },
  { id: 'tienda', name: 'Tienda Virtual', blurb: 'Una tienda con productos, precios y un formulario de pedido.', icon: 'ShoppingBag', item: 'producto', items: 'productos', examples: ['Mochila espacial', 'Lápices de colores', 'Peluche de dragón'] },
  { id: 'refugio', name: 'Refugio de Criaturas', blurb: 'Fichas de criaturas fantásticas que buscan un hogar.', icon: 'PawPrint', item: 'criatura', items: 'criaturas', examples: ['Dragón bebé', 'Gato con alas', 'Pez luminoso'] },
  { id: 'misiones', name: 'Tablero de Misiones', blurb: 'Misiones por cumplir, con su estado y su recompensa.', icon: 'Flag', item: 'misión', items: 'misiones', examples: ['Ordenar mi cuarto', 'Leer 20 páginas', 'Regar las plantas'] },
]

export const templateOf = (id: SpiralProjectState['template']): SpiralTemplate => SPIRAL_TEMPLATES.find((t) => t.id === id) ?? SPIRAL_TEMPLATES[0]!

/** Rellena los marcadores de una lección del proyecto con la plantilla elegida. */
export function fillTemplate(text: string, project: Pick<SpiralProjectState, 'template' | 'name'>): string {
  const t = templateOf(project.template)
  const vars: Record<string, string> = { nombre: project.name, item: t.item, items: t.items, ejemplo1: t.examples[0], ejemplo2: t.examples[1], ejemplo3: t.examples[2] }
  return text.replace(/\{\{(\w+)\}\}/g, (m, k: string) => vars[k] ?? m)
}

/** index.html mínimo cuando el proyecto aún no tiene uno (p. ej. lecciones abiertas con el modo tutor). */
export const PROJECT_BASE_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>{{nombre}}</title>
</head>
<body>
  <h1>{{nombre}}</h1>
</body>
</html>
`

/** Zona del catálogo que usa app.js en la Etapa 4 (se agrega al index.html del proyecto con un botón). */
export const CATALOG_ZONE = `<section id="catalogo">
  <h2>Mis {{items}}</h2>
  <form id="form-item">
    <input id="campo-nombre" placeholder="Nombre de tu {{item}}" required>
    <button type="submit">Agregar</button>
  </form>
  <ul id="lista-items"></ul>
</section>`
