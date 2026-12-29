import type { ErrorRule } from '@/core/curriculum/schema'

/** Traductor humano del servidor (Express simulado). Marcadores: {where}, {line}, {word}. */
const r = (code: string, title: string, explanation: string, expected: string, hint: string): ErrorRule => ({ code, title, explanation, expected, hint })

export const HTTP_ERROR_CATALOG: ErrorRule[] = [
  r('http-require', 'No conozco el paquete «{word}»', '{where} pides require("{word}"), pero este taller solo trae express (y better-sqlite3 cuando el servidor tiene base de datos).', 'const express = require("express")', 'Revisa cómo escribiste el nombre: va entre comillas y en minúsculas.'),
  r('http-ruta-sin-barra', 'La ruta debe empezar con /', '{where} creaste la ruta «{word}», pero toda ruta empieza con una barra /.', 'Una ruta como "/tareas" o "/tareas/:id".', 'Agrega / al inicio del texto de la ruta.'),
  r('http-sin-funcion', 'La ruta {word} no sabe qué hacer', '{where} creaste la ruta {word}, pero le falta la función que responde.', 'app.get("/ruta", function (req, res) { … })', 'Después de la ruta, escribe una coma y function (req, res) { … }.'),
  r('http-sin-respuesta', 'La ruta {word} no respondió', 'La petición llegó a {word}, pero su función terminó sin res.send, res.json ni res.end. El cliente se quedaría esperando para siempre.', 'Que cada camino de la función termine con una respuesta.', 'Revisa los if: ¿hay algún caso que no llega a res.json(…)?'),
  r('http-doble-respuesta', 'Respondiste dos veces', '{where} la función ya había respondido y vuelve a responder. Cada petición recibe una sola respuesta.', 'Una sola respuesta por petición.', 'Usa if / else para que solo se ejecute una de las respuestas.'),
  r('http-estado-invalido', '{word} no es un código de estado', '{where} usas res.status({word}), pero los códigos HTTP son números entre 100 y 599.', 'Un código como 200, 201, 400 o 404.', 'Escribe el número sin comillas: res.status(404).'),
  r('http-apagado', 'Tu servidor no está escuchando', 'El servidor no puede recibir peticiones: falta encenderlo con app.listen, o se detuvo por un error al arrancar.', 'app.listen(3000) al final del archivo.', 'Revisa que la última línea sea app.listen(3000) y que no haya errores más arriba.'),
  // ── Base de datos en el servidor (better-sqlite3 simulado, Etapa 7) ──
  r('db-sql', 'La base de datos no entendió tu consulta', '{where} SQLite no pudo ejecutar la consulta que preparaste.', 'Una consulta que funcione en el laboratorio de Tablas de la Etapa 6.', 'Prueba la consulta sola: revisa nombres de tablas, columnas y comillas simples.'),
  r('db-parametros', 'Faltan o sobran datos para los ?', '{where} la consulta tiene {word} signo(s) ?, y cada ? necesita un dato en .all(…), .get(…) o .run(…).', 'Un dato por cada ?, en orden: .get(id) o .run(nombre, precio).', 'Cuenta los ? de la consulta y los datos entre paréntesis: deben ser la misma cantidad.'),
  r('db-tipo', 'SQLite no puede guardar ese dato', '{where} le pasaste a la consulta un dato de tipo {word}. SQLite solo guarda números, textos y null.', 'Números o textos, como .run(req.body.nombre, 5).', 'Si es undefined, ese dato no llegó: revisa el nombre en req.body o req.params. Para sí/no, usa 1 o 0.'),
  r('db-sin-datos', 'Esa consulta no devuelve filas', '{where} usaste .{word}() con una consulta que cambia la base (INSERT, UPDATE o DELETE). Esas no devuelven filas.', 'db.prepare("INSERT …").run(…) para cambiar; .all() o .get() solo con SELECT.', 'Cambia .{word}() por .run(…).'),
  r('http-tiempo', 'Tu servidor tardó demasiado', 'El taller esperó dos segundos y tu servidor no respondió, así que lo apagó para que nada se congele.', 'Que cada petición termine rápido.', 'Busca un ciclo que nunca termina o una función que se llama a sí misma sin parar.'),
]
