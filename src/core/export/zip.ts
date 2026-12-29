/** .zip mínimo sin compresión (método STORE) con nombres UTF-8: suficiente para unos pocos archivos de texto. */
export interface ZipEntry {
  path: string
  content: string
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** Fecha y hora en formato DOS (la que guardan los .zip). */
function dosTime(d: Date): [number, number] {
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)
  const date = ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  return [time, date]
}

export function makeZip(entries: ZipEntry[], now = new Date()): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder()
  const [time, date] = dosTime(now)
  const local: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const e of entries) {
    const name = enc.encode(e.path)
    const data = enc.encode(e.content)
    const crc = crc32(data)
    // Campos comunes: versión 2.0, bit 11 = nombre en UTF-8, STORE, fecha, CRC, tamaños, largo del nombre.
    const common = (v: DataView, at: number): void => {
      v.setUint16(at, 20, true)
      v.setUint16(at + 2, 0x0800, true)
      v.setUint16(at + 4, 0, true)
      v.setUint16(at + 6, time, true)
      v.setUint16(at + 8, date, true)
      v.setUint32(at + 10, crc, true)
      v.setUint32(at + 14, data.length, true)
      v.setUint32(at + 18, data.length, true)
      v.setUint16(at + 22, name.length, true)
    }
    const head = new Uint8Array(30 + name.length)
    const hv = new DataView(head.buffer)
    hv.setUint32(0, 0x04034b50, true)
    common(hv, 4)
    head.set(name, 30)
    local.push(head, data)

    const dir = new Uint8Array(46 + name.length)
    const dv = new DataView(dir.buffer)
    dv.setUint32(0, 0x02014b50, true)
    dv.setUint16(4, 20, true)
    common(dv, 6)
    dv.setUint32(42, offset, true)
    dir.set(name, 46)
    central.push(dir)
    offset += head.length + data.length
  }
  const dirSize = central.reduce((n, c) => n + c.length, 0)
  const end = new Uint8Array(22)
  const ev = new DataView(end.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(8, entries.length, true)
  ev.setUint16(10, entries.length, true)
  ev.setUint32(12, dirSize, true)
  ev.setUint32(16, offset, true)
  const parts = [...local, ...central, end]
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}
