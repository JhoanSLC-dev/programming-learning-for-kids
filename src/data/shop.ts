/** Accesorios de Tuerca y marcos del diploma. Los temas están en src/app/themes.ts y los avatares en avatars.ts. */
export interface ShopItem {
  id: string
  label: string
  price: number
}
export const ACCESSORIES: ShopItem[] = [
  { id: 'ninguno', label: 'Sin accesorio', price: 0 },
  { id: 'mono', label: 'Moño', price: 15 },
  { id: 'gafas', label: 'Gafas', price: 20 },
  { id: 'gorra', label: 'Gorra', price: 25 },
  { id: 'bufanda', label: 'Bufanda', price: 35 },
  { id: 'audifonos', label: 'Audífonos', price: 45 },
  { id: 'corona', label: 'Corona', price: 70 },
]
export const DIPLOMA_FRAMES: ShopItem[] = [
  { id: 'sencillo', label: 'Sencillo', price: 0 },
  { id: 'estrellas', label: 'Estrellas', price: 50 },
  { id: 'dorado', label: 'Dorado', price: 80 },
]
