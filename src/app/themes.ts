/**
 * Tokens de diseño: fuente única de verdad.
 * Cada tema define paletas para modo oscuro y claro. Se aplican como
 * variables CSS (--c-*) sobre <html>; Tailwind las expone como utilidades
 * (bg-surface, text-muted, …) vía @theme inline en tokens.css.
 * tests/themes.test.ts verifica contraste WCAG AA de todos los pares.
 */
export type ColorMode = 'dark' | 'light'

export interface Palette {
  bg: string
  surface: string
  surface2: string
  border: string
  text: string
  muted: string
  accent: string
  accentFg: string
  success: string
  warning: string
  danger: string
  info: string
  /** Roles del código y del currículo: instrucciones, cajas (variables), texto, números y misiones de rescate. */
  action: string
  variable: string
  string: string
  number: string
  rescue: string
}

export interface ThemeDef {
  id: string
  name: string
  description: string
  price: number
  palettes: Record<ColorMode, Palette>
}

const darkBase = {
  bg: '#0f1419',
  surface: '#161d26',
  surface2: '#1e2733',
  border: '#2c3846',
  text: '#e6edf3',
  muted: '#9aa7b4',
  success: '#4ade80',
  warning: '#fbbf24',
  danger: '#f87171',
  info: '#60a5fa',
  action: '#c4b5fd',
  variable: '#fbbf24',
  string: '#86efac',
  number: '#93c5fd',
  rescue: '#fda4af',
} as const

/** Claro cálido (modo por defecto): fondo marfil, tarjetas blancas, bordes suaves. */
const lightBase = {
  bg: '#faf6f0',
  surface: '#ffffff',
  surface2: '#f4eee5',
  border: '#e2d8ca',
  text: '#2b2520',
  muted: '#62584e',
  success: '#15803d',
  warning: '#a16207',
  danger: '#b91c1c',
  info: '#1d4ed8',
  action: '#6d28d9',
  variable: '#9a4a06',
  string: '#166534',
  number: '#1d4ed8',
  rescue: '#be123c',
} as const

export const THEMES: readonly ThemeDef[] = [
  {
    id: 'turquesa',
    name: 'Turquesa de taller',
    description: 'El tema base: limpio y tranquilo.',
    price: 0,
    palettes: {
      dark: { ...darkBase, accent: '#2dd4bf', accentFg: '#04201c' },
      light: { ...lightBase, accent: '#0f766e', accentFg: '#ffffff' },
    },
  },
  {
    id: 'ambar',
    name: 'Ámbar de forja',
    description: 'Cálido, como una lámpara de banco de trabajo.',
    price: 10,
    palettes: {
      dark: { ...darkBase, bg: '#14110d', surface: '#1c1813', surface2: '#26201a', border: '#3a3128', accent: '#fbbf24', accentFg: '#1f1300' },
      light: { ...lightBase, bg: '#faf7f2', surface2: '#f3ede4', border: '#d9cfc2', accent: '#b45309', accentFg: '#ffffff' },
    },
  },
  {
    id: 'violeta',
    name: 'Violeta nocturno',
    description: 'Para sesiones de código al atardecer.',
    price: 15,
    palettes: {
      dark: { ...darkBase, bg: '#110f1a', surface: '#181524', surface2: '#221e31', border: '#352f48', accent: '#a78bfa', accentFg: '#160b33' },
      light: { ...lightBase, bg: '#f7f6fb', surface2: '#efedf7', border: '#d3cfe3', accent: '#6d28d9', accentFg: '#ffffff' },
    },
  },
  {
    id: 'bosque',
    name: 'Bosque de helechos',
    description: 'Verde hoja y sombra fresca.',
    price: 40,
    palettes: {
      dark: { ...darkBase, bg: '#0d1510', surface: '#141e17', surface2: '#1c2920', border: '#2b3d31', accent: '#86efac', accentFg: '#06210f' },
      light: { ...lightBase, bg: '#f5f9f3', surface2: '#ebf2e7', border: '#cfdcc9', accent: '#166534', accentFg: '#ffffff' },
    },
  },
  {
    id: 'oceano',
    name: 'Océano profundo',
    description: 'Azul de mar abierto.',
    price: 50,
    palettes: {
      dark: { ...darkBase, bg: '#0a131f', surface: '#111c2b', surface2: '#192738', border: '#283a50', accent: '#7dd3fc', accentFg: '#04202f' },
      light: { ...lightBase, bg: '#f3f8fc', surface2: '#e8f0f7', border: '#c9d8e6', accent: '#075985', accentFg: '#ffffff' },
    },
  },
  {
    id: 'caramelo',
    name: 'Caramelo de fresa',
    description: 'Rosado, dulce y con energía.',
    price: 60,
    palettes: {
      dark: { ...darkBase, bg: '#180f15', surface: '#21161d', surface2: '#2c1f27', border: '#42303b', accent: '#f9a8d4', accentFg: '#3b0722' },
      light: { ...lightBase, bg: '#fdf6f9', surface2: '#f8ecf2', border: '#e6cfda', accent: '#9d174d', accentFg: '#ffffff' },
    },
  },
]

export const DEFAULT_THEME_ID = 'turquesa'

/**
 * Identidad de color por etapa ("Taller Indie Jugable"). No depende del tema comprado:
 * cada etapa conserva su color en todos los temas. `fg` = texto, bordes y rellenos;
 * `soft` = fondo tintado; `on` = texto sobre un relleno `fg`. AA verificado en tests/themes.test.ts.
 */
export type StageThemeKey = 'pseint' | 'html' | 'css' | 'js' | 'node' | 'db' | 'fullstack'
export interface StageColors {
  fg: string
  soft: string
  on: string
}
export const STAGE_COLORS: Record<ColorMode, Record<StageThemeKey, StageColors>> = {
  light: {
    pseint: { fg: '#6d28d9', soft: '#efe9fd', on: '#ffffff' },
    html: { fg: '#b93a0a', soft: '#fdebdc', on: '#ffffff' },
    css: { fg: '#0369a1', soft: '#e0f1fb', on: '#ffffff' },
    js: { fg: '#92400e', soft: '#fcefc9', on: '#ffffff' },
    node: { fg: '#047857', soft: '#dcf5ea', on: '#ffffff' },
    db: { fg: '#0e7490', soft: '#d9f3f7', on: '#ffffff' },
    fullstack: { fg: '#be185d', soft: '#fce4ef', on: '#ffffff' },
  },
  dark: {
    pseint: { fg: '#c4b5fd', soft: '#2a2447', on: '#130d2b' },
    html: { fg: '#fdba74', soft: '#3a2615', on: '#2a1405' },
    css: { fg: '#7dd3fc', soft: '#11304a', on: '#04202f' },
    js: { fg: '#fcd34d', soft: '#3a2f0e', on: '#2a1c02' },
    node: { fg: '#6ee7b7', soft: '#10352a', on: '#03241a' },
    db: { fg: '#67e8f9', soft: '#0e3138', on: '#032228' },
    fullstack: { fg: '#f9a8d4', soft: '#3b1a2c', on: '#2d0718' },
  },
}
export const STAGE_THEME_KEYS = Object.keys(STAGE_COLORS.light) as StageThemeKey[]

export function findTheme(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!
}

const VAR_NAMES: Record<keyof Palette, string> = {
  bg: '--c-bg',
  surface: '--c-surface',
  surface2: '--c-surface-2',
  border: '--c-border',
  text: '--c-text',
  muted: '--c-muted',
  accent: '--c-accent',
  accentFg: '--c-accent-fg',
  success: '--c-success',
  warning: '--c-warning',
  danger: '--c-danger',
  info: '--c-info',
  action: '--c-action',
  variable: '--c-variable',
  string: '--c-string',
  number: '--c-number',
  rescue: '--c-rescue',
}

export function applyTheme(root: HTMLElement, themeId: string, mode: ColorMode): void {
  const palette = findTheme(themeId).palettes[mode]
  for (const key of Object.keys(VAR_NAMES) as (keyof Palette)[]) {
    root.style.setProperty(VAR_NAMES[key], palette[key])
  }
  for (const key of STAGE_THEME_KEYS) {
    const c = STAGE_COLORS[mode][key]
    root.style.setProperty(`--c-stage-${key}`, c.fg)
    root.style.setProperty(`--c-stage-${key}-soft`, c.soft)
    root.style.setProperty(`--c-stage-${key}-on`, c.on)
  }
  root.style.colorScheme = mode
  root.dataset.mode = mode
}

/** Contraste WCAG 2.x entre dos colores hex (#rrggbb). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string): number => {
    const ch = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
