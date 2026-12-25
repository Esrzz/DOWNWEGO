# DOWNWEGO: guía para Claude

Juego de minería en primera persona. Three.js + Rapier + Vite, sin framework. Código e interfaz en español.

- `src/datos.js`: precios, herramientas, carros y medidas. El equilibrio del juego se ajusta ahí.
- `src/terreno.js`: la mina es un campo de valores (v > 0 aire, v < 0 sólido) en una grilla de 0,2 m, con material por muestra (tierra, carbón, roca). `cavar`, `rellenar` y `alisar` la modifican. `malla-terreno.js` la convierte en caras planas y en choque, por trozos de 16³.
- `src/fisica.js`: Rapier a 60 pasos por segundo; `Pose` interpola para dibujar. Grupos de choque en `GR`.
- `src/carbon.js`: pedazos físicos. Los que quedan quietos dentro del carro se pegan a él (`meter`). `carro.js`: se tira con una soga atada a la punta más cercana al jugador; mientras se tira, el jugador lo atraviesa para no quedar encerrado.
- `src/main.js`: clase `Juego`: entrada, golpes (`pegar`), venta, compras y guardado (IndexedDB, solo los trozos modificados).
- Personaje: `aspecto.js` (qué se puede elegir; es solo estético), `minero.js` (cuerpo, cabeza, ropa y manos según el aspecto) y `costura.js` (tubos, paños y recortes con los que se cose). Las manos en primera persona salen de `coserMano`, la misma del cuerpo; la izquierda es su espejo.
- Pantallas: `juego.pantalla` es `menu`, `juego` o `pausa`. `vestidor.js` es la escena de la portada y de personalizar; `interfaz.js` maneja ventanas y HUD; `opciones.js` guarda preferencias y aspecto en localStorage, aparte de la partida. Al agregar una opción de aspecto, sumar un valor de fábrica en `DE_FABRICA`.
- `src/galpon.js`: galpón armado por código. `src/nucleo/`: copia del núcleo del Taller 3D (`modelador-three.js`); no editar acá.
- Modelos: `public/modelos/*.modelo.json`, formato del Taller 3D. Los genera `npm run modelos` (`herramientas/modelos.mjs`); si se retoca uno en el Taller, no volver a generarlo encima. Las partes `metal...` toman el color de la mejora y las `rueda...` giran.
- Todo usa el material de `material.js`: color por cara y atributo `info` (rugosidad, metal, emisión).

## Probar

En desarrollo, `window.juego` es la partida. `await import('/herramientas/ayuda-prueba.js')` da `ir(x, z)`, `mirar(x, y, z)`, `pega(n)`, `pas(segundos)`, `viaje([...])` y `ver()` para jugar por consola, sin mouse ni reloj real. El panel de vista previa limita los cuadros: medir el costo por cuadro, no los FPS.

## Reglas

- No agregar mecánicas que el usuario no pidió.
- Si cambia la generación de la mina o el formato guardado, las partidas viejas se mezclan: subir `VERSION` en `guardado.js` y borrar lo anterior.
- Meta: menos de 6 ms por cuadro a 1920×1080 en la PC del usuario (RTX 4060 Ti, 164 Hz).
