# DOWNWEGO: guía para Claude

Juego de minería en primera persona. Three.js + Rapier + Vite, sin framework. Código e interfaz en español.

- `src/datos.js`: precios, herramientas, carros y medidas. El equilibrio del juego se ajusta ahí. `RED` son los nodos del árbol de mejoras (`rama`, `de`: el nodo que lo abre, `req`: en qué nivel, `pronto`: anunciado y sin hacer) y `RAMAS` las tres líneas; los niveles van en `juego.e` y se aplican con `herramienta()`, `capacidad()` y `efectos()` de `main.js`.
- `src/red.js`: dibuja el árbol del banco (se arrastra y se acerca) y el menú de desarrollador (F2, `juego.dev`). Un nodo nuevo se agrega en `RED`; su ícono va en `public/iconos/<clave>.webp` y en `ICONO`, o mientras tanto como trazo en `DIBUJOS`.
- `src/elevador.js`: plataforma, tranqueras, campanas y viaje. `paso` va antes que el del jugador y `tras` después de la física. El jugador pisa `losa`, un choque fijo aparte: sobre un cuerpo cinemático el control de Rapier se traba. `terreno.abrirPozo` cava el pozo y las galerías de cada piso; `hueco` no se puede rellenar.
- Inicio: solo pala y antorcha (`e.pico` 0 es no tenerlo; ver `tiene()`). `juntarTierra` saca un terrón (mineral 7) cada `TIERRA.cada` paladas.
- Antorchas de pared: `Paredes` en `antorcha.js`, tecla G.
- `src/terreno.js`: la mina es un campo de valores (v > 0 aire, v < 0 sólido) en una grilla de 0,2 m, de 38,4 m de hondo, con material por muestra (tierra, carbón, roca madre y los de `MINERALES`). `cavar`, `rellenar`, `alisar` y `nivelar` (rastra: lleva el piso a un plano, por columnas) la modifican. `cavar` acepta `piso(x, z)`, que no deja sacar nada por debajo, y `cara`, que hace la palada ancha y playa; `limar` y `despejar` sacan después los bordes que traban el paso. `malla-terreno.js` la convierte en caras planas y en choque, por trozos de 16³.
- `src/fisica.js`: Rapier a 60 pasos por segundo; `Pose` interpola para dibujar. Grupos de choque en `GR`.
- `src/carbon.js`: pedazos físicos. `meter` los acomoda en el primer lugar libre del carro (`lugares`), con E (`cargar` en `main.js`) o si caen adentro; con el cupo lleno (`cupoCarro`), rebalsan. El jugador no empuja el carro. `carro.js`: se tira con una soga atada a la punta más cercana al jugador, que con la soga floja frena el carro para que no lo pase; la soga dibujada son puntos con peso (`colgar`); mientras se tira, el jugador lo atraviesa para no quedar encerrado.
- `src/main.js`: clase `Juego`: entrada, golpes (`pegar`), venta, compras y guardado (IndexedDB, solo los trozos modificados).
- Modos de las herramientas (`CAVAR`, `NIVELAR` en `main.js`): `anclar` fija el plano que se sigue mientras se mantiene el clic y lo continúa si uno sigue parado sobre él. Todo lo que corta o rellena respeta ese plano.
- `src/sonido.js`: sintetizado, salvo lo de `public/audio`: la música (`TEMAS`, se turnan; `tema` la baja en la mina) y el crepitar de la antorcha, que viene de Into the darkness. Cuatro volúmenes: general (`vol`), música (`mus`), efectos (`efe`) y ambiente (`amb`). `aca(p, f)` ubica en el espacio los sonidos que arranca `f`; `cuadro` maneja lo continuo. El carro suena por metros recorridos, sin cambiar de tono con la velocidad. Se puede probar sin parlantes: `montar(new OfflineAudioContext(...))` y medir el resultado. Va a haber más temas, y otros según la profundidad.
- `src/sombra.js`: cuerpo invisible que hace la sombra en primera persona, con las manos donde se ven las del jugador.
- `src/mapa.js`: mapa (M) y brújula. Todo el aire de la mina está cavado o a la vista, así que el mapa no revela nada; si se agregan cuevas ocultas, hay que ocultarlas acá.
- Rescate (`volver` y `traerCarro` en `main.js`, desde la pausa): nunca suben mineral, porque acarrearlo es el juego.
- Agacharse: `Jugador.agachar` achica la cápsula hacia los pies; `pose` y `pies` no cambian.
- Teclas: el código usa siempre las de fábrica; `canon()` de `opciones.js` traduce la apretada y `nombreTecla()` da el texto. En el HTML, `data-t="KeyE"` escribe el nombre solo. Mensajes: `ui.aviso(t)` espera turno; `ui.aviso(t, true)` responde a algo recién hecho y pasa adelante.
- Personaje: `aspecto.js` (qué se puede elegir; es solo estético), `minero.js` (cuerpo, cabeza, ropa y manos según el aspecto) `costura.js` (tubos, paños y recortes con los que se cose la ropa) y `tallado.js` (malla lisa desde un campo de distancia: cabeza y manos; se guarda en memoria por rostro y por guantes, los colores van por punto). Las manos en primera persona salen de `coserMano`, la misma del cuerpo; la izquierda es su espejo.
- Pantallas: `juego.pantalla` es `menu`, `juego` o `pausa`. `vestidor.js` es la escena de la portada y de personalizar; `interfaz.js` maneja ventanas y HUD; `opciones.js` guarda preferencias y aspecto en localStorage, aparte de la partida. `atajos()` en `main.js` frena los del navegador; Ctrl+W solo se puede trabar en pantalla completa (`navigator.keyboard.lock`), en ventana pide confirmar. Las calidades de video son `CALIDADES`. Al agregar una opción de aspecto, sumar un valor de fábrica en `DE_FABRICA`.
- `src/galpon.js`: galpón armado por código. Se rehace al ampliarlo (`GALPONES`), al cambiar el piso, las luces o la plataforma del elevador; solo crece hacia -x y +z. `Carpintero` sirve para armar cualquier cosa de tablas.
- `src/obra.js`: ventanillas, almacenes y cintas del galpón, en una cuadrícula de 0,5 m (`OBRA` en `datos.js`). Los minerales de adentro son fichas, no cuerpos físicos, y los dibuja `Carbon` (`demas`). Una cinta saca de un almacén solo si nace pegada a él, de espaldas. El modo de armar está en `main.js` (`armar`, `colocar`, `sacarParte`). Son solo para el galpón: en la mina habrá otros sistemas más adelante.
- `src/nucleo/`: copia del núcleo del Taller 3D (`modelador-three.js`); no editar acá.
- Modelos: `public/modelos/*.modelo.json`, formato del Taller 3D. Los genera `npm run modelos` (`herramientas/modelos.mjs`); si se retoca uno en el Taller, no volver a generarlo encima. Las partes `metal...` toman el color de la mejora y las `rueda...` giran.
- Publicación: Worker con archivos estáticos (`wrangler.jsonc`, `public/_headers`). Está en https://downwego.gamingzone.workers.dev; subir a GitHub no lo actualiza.
- Todo usa el material de `material.js`: color por cara y atributo `info` (rugosidad, metal, emisión).

## Probar

En desarrollo, `window.juego` es la partida. `await import('/herramientas/ayuda-prueba.js')` da `ir(x, z)`, `mirar(x, y, z)`, `pega(n)`, `pas(segundos)`, `viaje([...])` y `ver()` para jugar por consola, sin mouse ni reloj real. El panel de vista previa limita los cuadros: medir el costo por cuadro, no los FPS.

## Reglas

- No agregar mecánicas que el usuario no pidió.
- Al terminar una tarea del juego, ya probada y subida a `main`, publicarla con `npm run publicar`, sin esperar a que lo pidan, y abrir el sitio para ver que ande. Si solo cambió documentación o `herramientas`, no hace falta.
- Si cambia la generación de la mina o el formato guardado, las partidas viejas se mezclan: subir `version` en `guardar()` de `main.js` y convertir al abrir, como se hace con la 1 (`trozoViejo`) y la 2 (`antes3`: tenía escalera y pico de entrada). Va por la 3. Los números de `MINERALES` están en las partidas: no cambiarlos. Lo nuevo se genera con un azar aparte, después de lo que ya había.
- Meta: menos de 6 ms por cuadro a 1920×1080 en la PC del usuario (RTX 4060 Ti, 164 Hz).
