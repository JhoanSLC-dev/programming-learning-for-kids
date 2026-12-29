/** Descarga un archivo creado en el navegador. */
export function download(content: BlobPart, name: string, type: string): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
export const downloadJson = (value: unknown, name: string): void => download(JSON.stringify(value, null, 2), name, 'application/json')
