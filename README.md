# DOWNWEGO

Juego 3D de minería en primera persona (Three.js y Rapier), para uno o hasta cuatro jugadores.

Doble clic en `JUGAR.bat`, o:

```
npm install
npm run dev
```

## Publicar

Es un Worker de Cloudflare que sirve `dist` (`wrangler.jsonc`). `npm run probar-worker` lo abre en la compu, en `localhost:5183`; `npm run publicar` lo compila y lo publica en https://downwego.gamingzone.workers.dev. En una compu nueva, antes: `npx wrangler login`.

`npm run modelos` rehace los modelos 3D que no se retocaron a mano y `npm run exportar` los pasa a `.glb` (ver `modelos-exportados/LEEME.md`).

Las partidas quedan atadas a la dirección del sitio: si cambia el dominio, los jugadores no las ven.

## Jugar con otros

En la portada o en la pausa, **Jugar con otros**: uno crea la sala y pasa el código o el enlace; entran hasta tres más. Cada uno pone **Listo** y, cuando están todos, quien la creó elige la partida: la mina se carga para todos y arrancan juntos. También se puede entrar con la partida empezada. Se juega en la partida de quien la creó, con la misma mina, dinero, mejoras y logros, y se guarda en su compu. La partida propia de quien entra queda como estaba. Lo que lleva cada invitado queda guardado para cuando vuelva.

A cada invitado le queda una copia de la partida, en un lugar libre de los cinco; se renueva sola mientras juega y nunca pisa otra partida. Si después la juega por su cuenta, pasa a ser suya y la próxima vez se guarda una nueva.

**Amigos**, en la portada o en la pausa: cada uno tiene un código de 8 letras. Cuando los dos se aceptan, se ve si el otro está jugando y, si está en una sala, **Unirse** entra directo. A los de la sala se los puede agregar desde la lista de jugadores. La cuenta queda en ese navegador: no hay contraseña ni se puede pasar a otro.

Los jugadores se conectan directo entre ellos (WebRTC); el Worker solo los presenta. Para probarlo en desarrollo, además de `npm run dev` tiene que estar abierto `npm run probar-worker` (o `npx wrangler dev --port N` y `PUERTO_SALAS=N`).

### Servidor de respaldo (TURN)

Algunas redes no dejan conectar directo. Para esas hace falta una clave TURN de Cloudflare; sin ella todo lo demás funciona igual.

1. En el panel de Cloudflare: **Realtime > TURN Server > Create**. Da un ID y un token, que se ve una sola vez.
2. Con el juego ya publicado, en esta carpeta, cargar cada valor cuando lo pida:

```
npx wrangler secret put TURN_KEY_ID
npx wrangler secret put TURN_KEY_API_TOKEN
```

No van en ningún archivo del repo.

## Controles

| Tecla | Acción |
| --- | --- |
| W A S D, Shift, Espacio | Caminar, correr, saltar |
| Clic (mantener) | Golpear con la herramienta. Con mineral en la mano, tirarlo |
| Clic derecho | Cambiar el modo del pisón: a nivel, libre o alisar. En una cinta, elegir su forma, los caminos y qué minerales salen por el costado; en un brazo, de dónde saca y dónde deja; en una vagoneta o un elevador de carga, cuándo sale (el primero muestra las opciones, los siguientes las cambian) |
| 1 a 6 o rueda | Lo que haya en ese lugar de la barra. Al armar, 1 a 9, 0 y las dos teclas que siguen eligen la pieza |
| I | Inventario: las herramientas y los minerales van en cualquier lugar de la barra o de la mochila. El mineral que se tiene en la mano es el único que se deja |
| Tab | Apretada: los jugadores de la sala, dónde están, a qué distancia y su ping |
| E | Usar lo que se mira: agarrar mineral, llamar el elevador y elegir a qué piso va (con la rueda, los números o la E), atar o soltar el carro, subirse a una vagoneta y bajarse, llamar un elevador de carga, desvíos, taladros, comprar |
| Q (mantener) | Dejar lo que se lleva en lo que se mira (carro, almacén, máquina, vagoneta, ventanilla) o en el piso |
| R | Sacar, y llevar encima, mineral de un almacén, una máquina, una cinta, una vagoneta, un taladro o un elevador de carga |
| T (mantener) | Con el carro atado, cargarlo con lo guardado en lo que se mira o, si no hay, con lo que se lleva |
| X | Mandar ya una vagoneta o un elevador de carga. En un taladro que terminó, correrlo hasta el fondo del túnel. Armando, cambiar la forma de la cinta: recta, F, T o +. En una de esas, cambiar el camino principal |
| W y S, arriba de una vagoneta | Ir hacia donde se mira; frenar o ir para atrás |
| B | Armar. En el galpón: cintas, almacenes, containers, máquinas, ventanillas, elevadores y brazos de carga. En la mina: rieles, vagonetas, cintas, almacenes, containers, taladros, brazos de carga y focos. Clic coloca, R gira, clic derecho saca (apretado, varios; lo que tiene mineral adentro pide mantenerlo un segundo) y E mueve una máquina con lo que tiene |
| Clic apretado, con rieles o cintas | Trazar: se ve el tramo entero, en verde o en rojo desde donde no se puede, con el precio y el motivo. Al soltar se construye; clic derecho lo cancela. Dobla en L, hasta 40 piezas; volver para atrás lo acorta y R fija la esquina para doblar otra vez. Con rieles, la rueda elige a qué altura arranca y hasta dónde sube o baja; donde la vía no llega al piso, la sostiene un andamio. En Opciones se puede trazar con dos clics, sin mantener apretado |
| O | Elegir qué hace lo que mirás, también armando: filtro y forma de una cinta, de dónde saca un brazo, nombre y uso de un contenedor |
| K | Copiar la pieza que mirás, con su giro, su forma y su filtro |
| Z | Armando, deshacer lo último |
| N / U | Armando, dar vuelta o sacar toda la línea que apuntás (U, dos veces) |
| Y | Armando en el galpón, mover varias cosas juntas: dos esquinas y dónde van |
| V | Armando, ver los recorridos: cada línea, de un color |
| P | Marcar un punto para seguirlo con la brújula. También con un clic en el mapa |
| J | Señalar lo que se mira: en una sala lo ven todos unos segundos |
| H | Manual: minerales, pedidos y, con la tablet, el árbol de mejoras |
| La de la izquierda del 1 | Mirar de cerca la herramienta o las manos |
| Rueda del mouse apretada | Elegir un gesto con el mouse: todo bien, señalar o saludar. Se hace al soltarla y en una sala lo ven todos |
| L | Apagar o prender la luz del casco |
| F | Tomar o clavar la antorcha. Las que se compran aparecen clavadas en el galpón: se sacan con E y se clavan con F |
| C (mantener) | Agacharse para pasar por túneles bajos |
| M | Mapa de lo cavado |
| Esc | Pausa |
| F11 | Pantalla completa |
| F3 | Ver los FPS |
| F2 | Menú de desarrollador (solo con `npm run dev`, o con `?dev` en la dirección) |

Las teclas y los botones del mouse se cambian en Opciones, Controles.

Con la pala y el pico se cava derecho: el piso queda siempre liso y no se puede romper. Al alejarse del elevador baja 40 cm en una rampa corta cada 12 metros. Para arriba se cava hasta unos 3 metros. Lo único que deja pozos son las vetas que están en el suelo: el pisón los tapa, o se les pasa un riel por arriba.

En la pausa se puede volver al galpón o traer el carro. En los dos casos el mineral queda donde estaba.

**Jugar** muestra las partidas guardadas, hasta cinco, y recién al elegir una se carga la mina. Al empezar una nueva se elige quién baja: Elvira, Bruno, Nina o Anselmo. Solo cambia lo que se ve. La partida se guarda sola en el navegador; el aspecto y las opciones se conservan aunque se empiece de cero.

La mina es un túnel de 28 m de ancho que sigue 280 m hacia adelante del elevador, con una zona de carga atrás, debajo del galpón. Tiene cuatro pisos, hasta 40 m de hondo. A cada uno se llega comprándolo para el elevador, y tiene sus zonas, de acá hacia el fondo: tierra, piedra y roca roja; roca con musgo, pizarra y arenisca; geoda y salina; roca de fuego y cristal azul. Cada piso tiene sus minerales, y los mejores aparecen más a medida que uno se aleja del elevador (`POZOS` en `src/datos.js`). La tierra es solo lo que rodea al elevador en el primero: ahí sirve la pala. Lo demás es piedra y se saca con pico o taladro. Las partidas empezadas antes de estos pisos siguen con su mina.

Se empieza con una pala y una antorcha. Cada cinco paladas sale un montón de tierra, que se vende a $ 1; con $ 5 se compra el pico. A la mina se baja en un elevador rústico, que se mejora en motor, tamaño y pisos. En el galpón no tiene baranda: se sube y se baja por cualquier lado, y dos tapas cierran el pozo cuando la plataforma no está.

En el carro entra una cantidad fija de minerales: 15 en el primero, más con cada carro y con las barandas del árbol. La E los acomoda sola. Chocarlo no lo mueve: solo se lleva con la soga.

El banco abre el árbol de mejoras, con cuatro ramas: Personal, Superficie, Mina y, abajo, Grandes obras. Cada nodo tiene niveles y abre los que siguen. Se arrastra para recorrerlo y se acerca con la rueda.

En el galpón se arma el circuito: lo que se guarda en un almacén sale por las cintas que nacen en él, y cada ventanilla de venta despacha de a un mineral. Lo que se puede armar se abre en el árbol. Una cinta también puede llevar a otro almacén o cerrarse sobre sí misma. En F, en T o en + reparte por varios caminos: primero el principal y, si está lleno o demorado, otro; o uno a cada uno (`src/ramales.js`). La empaquetadora arma paquetes de 20 del mismo mineral, que valen un 25 % más y se venden en la entrega de paquetes, un lugar marcado en el piso; entran dos en el galpón, y se elige qué minerales junta cada una. `src/cuellos.js` busca qué frena cada línea. Los pedidos del pueblo pagan un extra al completarlos (`src/pedidos.js`; se ven en el manual). Los brazos de carga pasan de a 100 minerales de un contenedor a otro, y cargan o vacían los elevadores de carga (`src/brazos.js`).

El compactador hace abono con la tierra y adoquines con la piedra. El horno hace lingotes. Las gemas pasan por la prensa y después por la pulidora, y salen como joyas. Las cintas les llevan y les sacan solas.

Las cintas, los containers y los almacenes son la misma pieza arriba y abajo: se levantan en el galpón, se ponen en la mina y solo cambia el modelo (`puestaEn` en `src/datos.js`); para armarlos en cada lugar hace falta la mejora de ese lugar. En cada piso de la mina entran 50 containers, 50 almacenes, 50 cintas y 8 brazos; en el galpón no hay tope.

Los taladros, los rieles, las cintas, los containers y los almacenes que se sacan van al inventario, no devuelven plata: con uno elegido en la barra se lo coloca con un clic. Se pueden tener seis taladros secuenciales y seis vagonetas en toda la partida (hasta diez con la cochera), y cada uno sale más caro que el anterior.

El taladro secuencial, si tiene una vía o una cinta pegada, al terminar su túnel se corre solo al costado, al primer lugar sin cavar (la celda de al lado, o más lejos si ahí hay otro taladro o ya está cavado), y arranca otro mientras la línea siga; si no hay lugar, queda en rojo; una flecha verde marca para dónde, y con clic derecho se cambia o se lo deja fijo. El automático va contra una de las 30 menas que brillan en las paredes de roca madre, repartidas al azar por cada zona (`src/menas.js`): no se mueve y la mena no se acaba. El primero sale $ 1.000 y cada uno, un 25 % más. Las mejoras de taladros sirven para los dos. Arriba a la derecha, y en el mapa, se ve qué porcentaje del piso está cavado.

En la mina las vías llevan vagonetas que descargan en los elevadores de carga o en una cinta pegada a la vía, los taladros abren túneles de piso liso, a la altura de los pies o de la vía de al lado, y cargan solos las vagonetas: si una pasa con lugar, para, carga y sigue. Los focos se cablean de uno a otro desde la caja del elevador. Una vía que llega a otra se empalma: con tres uniones es un desvío y con cuatro, un cruce. Un elevador de carga para en todos los pisos: va solo adonde hay carga esperando, sube cuando se llena y baja cuando se vacía; con E se lo llama. Se pueden tener hasta ocho. Debajo de cada pieza queda siempre una capa que no se puede cavar.

Cada máquina tiene una luz: verde, anda; amarilla, espera; roja, está frenada. En la oficina del jefe, el tablero dice cuánto entra por minuto, qué está frenado y dónde.

Ahí también se guardan copias de la partida y se ven los logros, los números y lo ganado con cada mineral.

Se juega en pantalla completa para que Ctrl+W y otros atajos no cierren el juego (Chrome o Edge). En ventana, el navegador pide confirmar antes de cerrar.
