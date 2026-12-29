import type { ZipEntry } from './zip'

/** Lo que el alumno construyó: los archivos del proyecto en espiral y los datos iniciales de su base. */
export interface ProjectBundleInput {
  name: string
  files: Partial<Record<'index.html' | 'styles.css' | 'app.js' | 'server.js', string>>
  /** index.html si el proyecto aún no tiene uno. */
  baseHtml: string
  /** CREATE + INSERT con que arranca la base (la del Jefe de la Etapa 7). */
  dbSetup: string
}

/** Servidor mínimo para quien todavía no llegó a la Etapa 7: solo entrega la página. */
const STATIC_SERVER = `const express = require("express")
const app = express()
app.use(express.static("public"))

app.listen(3000, function () {
  console.log("Abre http://localhost:3000")
})
`

/** En el taller, styles.css y app.js se unen solos a la página. En tu compu, el index.html los enlaza. */
export function linkAssets(html: string, hasCss: boolean, hasJs: boolean): string {
  let out = html
  if (hasCss && !/href\s*=\s*["']?styles\.css/i.test(out)) {
    const link = '  <link rel="stylesheet" href="styles.css">\n'
    out = /<\/head\s*>/i.test(out) ? out.replace(/<\/head\s*>/i, (m) => `${link}${m}`) : `${link}${out}`
  }
  if (hasJs && !/src\s*=\s*["']?app\.js/i.test(out)) {
    const script = '  <script src="app.js"></script>\n'
    out = /<\/body\s*>/i.test(out) ? out.replace(/<\/body\s*>/i, (m) => `${script}${m}`) : `${out}\n${script}`
  }
  return out
}

/** Nombre de la carpeta y del paquete: minúsculas, sin acentos ni espacios. */
export function slugify(name: string): string {
  const s = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return s || 'mi-proyecto'
}

export function projectBundle(input: ProjectBundleInput): ZipEntry[] {
  const slug = slugify(input.name)
  const css = input.files['styles.css'] ?? ''
  const js = input.files['app.js'] ?? ''
  const server = input.files['server.js']?.trim() ? input.files['server.js']! : STATIC_SERVER
  const dbFile = /new\s+Database\(\s*["']([^"']+)["']/.exec(server)?.[1] ?? 'proyecto.db'
  const usesDb = /better-sqlite3/.test(server)
  const deps: Record<string, string> = { express: '^5.1.0', ...(usesDb ? { 'better-sqlite3': '^12.0.0' } : {}) }
  const pkg = {
    name: slug,
    version: '1.0.0',
    private: true,
    description: `${input.name}: hecho en el Taller de Código`,
    scripts: { ...(usesDb ? { 'crear-base': 'node crear-base.js' } : {}), start: 'node server.js' },
    dependencies: deps,
  }
  const crearBase = `// Crea la base de datos ${dbFile} con las tablas y datos de database.sql.
// Si ya existe, la borra y empieza de cero.
const fs = require("fs")
const Database = require("better-sqlite3")

if (fs.existsSync("${dbFile}")) fs.unlinkSync("${dbFile}")
const db = new Database("${dbFile}")
db.exec(fs.readFileSync("database.sql", "utf8"))
console.log("Base lista: ${dbFile}")
`
  const readme = `# ${input.name}

Hecho en el Taller de Código: página, servidor${usesDb ? ' y base de datos' : ''}.

## Qué hay en esta carpeta

- \`public/\`: tu página (index.html, styles.css y app.js).
- \`server.js\`: tu servidor con Express.${usesDb ? '\n- `database.sql`: las tablas y los datos con que empieza tu base.\n- `crear-base.js`: crea el archivo de la base a partir de database.sql.' : ''}
- \`package.json\`: el nombre del proyecto y los paquetes que necesita.

## Cómo abrirlo en tu compu

Pide ayuda a una persona adulta la primera vez.

1. Instala Node.js desde nodejs.org (la versión LTS).
2. Abre una terminal en esta carpeta.
3. Escribe \`npm install\` para descargar los paquetes.${usesDb ? '\n4. Escribe `npm run crear-base` para crear tu base de datos.\n5. Escribe `npm start` para encender el servidor.\n6. Abre http://localhost:3000 en tu navegador.' : '\n4. Escribe `npm start` para encender el servidor.\n5. Abre http://localhost:3000 en tu navegador.'}

Para apagar el servidor, vuelve a la terminal y pulsa Ctrl + C.

## Si algo no funciona

- «npm no se reconoce»: Node.js no quedó instalado. Instálalo y abre otra terminal.
- «address already in use»: ya hay un servidor encendido en el puerto 3000. Apágalo con Ctrl + C.${usesDb ? '\n- «no such table»: falta crear la base. Escribe `npm run crear-base`.' : ''}
`
  return [
    { path: `${slug}/README.md`, content: readme },
    { path: `${slug}/package.json`, content: `${JSON.stringify(pkg, null, 2)}\n` },
    { path: `${slug}/server.js`, content: server },
    ...(usesDb ? [{ path: `${slug}/crear-base.js`, content: crearBase }, { path: `${slug}/database.sql`, content: input.dbSetup }] : []),
    { path: `${slug}/public/index.html`, content: linkAssets(input.files['index.html'] ?? input.baseHtml, css.trim() !== '', js.trim() !== '') },
    ...(css.trim() ? [{ path: `${slug}/public/styles.css`, content: css }] : []),
    ...(js.trim() ? [{ path: `${slug}/public/app.js`, content: js }] : []),
  ]
}
