import type { Stage } from '@/core/curriculum/schema'

/** Avatares: icono + color de etapa. Los que tienen precio se desbloquean con estrellas en la Tienda. */
export interface AvatarDef {
  id: string
  label: string
  tone: Stage['theme']
  price: number
}
export const DEFAULT_AVATAR = 'gato'
export const AVATARS: AvatarDef[] = [
  { id: 'gato', label: 'Gato', tone: 'pseint', price: 0 },
  { id: 'perro', label: 'Perro', tone: 'html', price: 0 },
  { id: 'conejo', label: 'Conejo', tone: 'fullstack', price: 0 },
  { id: 'tortuga', label: 'Tortuga', tone: 'node', price: 0 },
  { id: 'pez', label: 'Pez', tone: 'css', price: 0 },
  { id: 'ave', label: 'Ave', tone: 'js', price: 0 },
  { id: 'cohete', label: 'Cohete', tone: 'pseint', price: 0 },
  { id: 'planta', label: 'Planta', tone: 'db', price: 0 },
  { id: 'caracol', label: 'Caracol', tone: 'html', price: 20 },
  { id: 'fantasma', label: 'Fantasma', tone: 'pseint', price: 30 },
  { id: 'pizza', label: 'Pizza', tone: 'js', price: 30 },
  { id: 'gema', label: 'Gema', tone: 'db', price: 45 },
  { id: 'corona', label: 'Corona', tone: 'js', price: 60 },
]
export const findAvatar = (id: string): AvatarDef => AVATARS.find((a) => a.id === id) ?? AVATARS[0]!
