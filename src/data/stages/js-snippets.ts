import type { Snippet } from '@/core/curriculum/schema'

/** Bloques del Modo Asistido para JavaScript. Cada lección elige los que ya presentó. */
export const J = {
  log: { label: 'console.log', code: 'console.log("Hola")', select: 'Hola' },
  let: { label: 'Caja que cambia (let)', code: 'let puntos = 0', select: 'puntos' },
  const: { label: 'Caja fija (const)', code: 'const nombre = "Ana"', select: 'nombre' },
  plantilla: { label: 'Plantilla de texto', code: 'console.log(`Tengo ${edad} años`)', select: 'edad' },
  si: { label: 'if / else', code: 'if (edad >= 12) {\n  console.log("sí")\n} else {\n  console.log("no")\n}', select: 'edad >= 12' },
  objeto: { label: 'Ficha (objeto)', code: 'const ficha = {\n  nombre: "Toby",\n  edad: 3,\n}', select: 'ficha' },
  clase: { label: 'Poner clase', code: 'elemento.classList.add("clase")', select: '"clase"' },
  funcion: { label: 'Función', code: 'function saludar(nombre) {\n  return "Hola, " + nombre\n}', select: 'saludar' },
  buscar: { label: 'Buscar elemento', code: 'const elemento = document.querySelector("#id")', select: '#id' },
  texto: { label: 'Cambiar texto', code: 'elemento.textContent = "Nuevo texto"', select: 'Nuevo texto' },
  clic: { label: 'Al hacer clic', code: 'boton.addEventListener("click", function () {\n  \n})' },
  enviar: { label: 'Al enviar formulario', code: 'formulario.addEventListener("submit", function (evento) {\n  evento.preventDefault()\n  \n})' },
  valor: { label: 'Leer un campo', code: 'const texto = campo.value', select: 'texto' },
  forEach: { label: 'Recorrer lista', code: 'lista.forEach(function (cosa) {\n  console.log(cosa)\n})' },
  crearLi: { label: 'Crear <li>', code: 'const li = document.createElement("li")\nli.textContent = "Texto"\nlista.append(li)', select: '"Texto"' },
  push: { label: 'Agregar a la lista', code: 'lista.push("nuevo")', select: '"nuevo"' },
  filter: { label: 'Filtrar', code: 'const elegidos = lista.filter(function (cosa) {\n  return cosa.tipo === "gato"\n})' },
  splice: { label: 'Quitar de la lista', code: 'lista.splice(posicion, 1)', select: 'posicion' },
  stringify: { label: 'Objeto → texto', code: 'const texto = JSON.stringify(objeto)', select: 'objeto' },
  parse: { label: 'Texto → objeto', code: 'const objeto = JSON.parse(texto)', select: 'texto' },
  guardar: { label: 'Guardar (setItem)', code: 'localStorage.setItem("clave", texto)', select: '"clave"' },
  leer: { label: 'Leer (getItem)', code: 'const guardado = localStorage.getItem("clave")', select: '"clave"' },
} satisfies Record<string, Snippet>
