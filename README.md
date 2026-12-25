# DOWNWEGO

Juego 3D de minería en primera persona (Three.js). Primer prototipo jugable.

Doble clic en `JUGAR.bat`, o:

```
npm install
npm run dev
```

## Publicar

Es un Worker de Cloudflare que sirve `dist` (`wrangler.jsonc`). `npm run probar-worker` lo abre en la compu, en `localhost:5183`; `npm run publicar` lo compila y lo publica en https://downwego.gamingzone.workers.dev. En una compu nueva, antes: `npx wrangler login`.

Las partidas quedan atadas a la dirección del sitio: si cambia el dominio, los jugadores no las ven.

## Controles

| Tecla | Acción |
| --- | --- |
| W A S D, Shift, Espacio | Caminar, correr, saltar |
| Clic (mantener) | Golpear con la herramienta. Con carbón en la mano, tirarlo |
| Clic derecho | Cambiar el modo de la pala, el pico y la rastra: a nivel, rampa que baja, rampa que sube o libre. Con el pisón, alisar |
| 1 2 3 4 o rueda | Pala, pico, pisón, rastra |
| E | Agarrar mineral, tirar del carro, vender, comprar |
| Q (mantener) | Vaciar la mochila adelante |
| R | Sacar mineral de un almacén, una máquina, una vagoneta o un taladro. En un elevador de carga, mandarlo arriba |
| B | Armar. En el galpón: cintas, almacenes, ventanillas, máquinas y elevadores de carga. En la mina: rieles, vagonetas, cintas, taladros y focos |
| G | Clavar o sacar una antorcha de pared |
| F | Tomar o clavar la antorcha |
| C (mantener) | Agacharse para pasar por túneles bajos |
| M | Mapa de lo cavado |
| Esc | Pausa |
| F11 | Pantalla completa |
| F3 | Ver los FPS |
| F2 | Menú de desarrollador (solo con `npm run dev`, o con `?dev` en la dirección) |

Las teclas de letras, Shift y Espacio se cambian en Controles.

La pala y el pico cavan a nivel: el piso queda a la altura de los pies, así un túnel sale parejo. Para bajar a pique, mirar bien al suelo o usar el modo libre. El pisón tapa pozos hasta la altura de los pies.

En la pausa se puede volver al galpón o traer el carro. En los dos casos el mineral queda donde estaba.

Antes de entrar se puede personalizar al minero: contextura, cara, pelo, ropa y accesorios. La partida se guarda sola en el navegador; el aspecto y las opciones se conservan aunque se empiece de cero.

La mina mide 64 × 64 m y baja 76 m. Tiene siete zonas, cada una con sus colores y sus minerales: a los costados arcilla roja, arenisca y raíces; más abajo pizarra, cristal azul y roca de fuego. La rastra empareja el piso y arma rampas para que ruede el carro.

Se empieza con una pala y una antorcha. Cada cinco paladas sale un montón de tierra, que se vende a $ 1; con $ 5 se compra el pico. A la mina se baja en un elevador rústico, que se mejora en motor, tamaño y pisos.

En el carro entra una cantidad fija de minerales: 15 en el primero, más con cada carro y con las barandas del árbol. La E los acomoda sola. Chocarlo no lo mueve: solo se lleva con la soga.

El banco abre el árbol de mejoras, con tres líneas: Personal, Superficie y Mina. Cada nodo tiene niveles y abre los que siguen. Se arrastra para recorrerlo y se acerca con la rueda.

En el galpón se arma el circuito: lo que se guarda en un almacén sale por las cintas que nacen en él, y cada ventanilla de venta despacha de a un mineral. Los almacenes, las cintas y las ventanillas extra se abren en el árbol. Una cinta también puede llevar a otro almacén o cerrarse sobre sí misma.

El horno hace lingotes. Las gemas pasan por la prensa y después por la pulidora, y salen como joyas. Las cintas les llevan y les sacan solas.

En la mina las vías llevan vagonetas que descargan en los elevadores de carga, los taladros cavan hacia donde se los apunta y los focos se cablean de uno a otro desde la caja del elevador. Un elevador de carga sube solo cuando se llena y baja cuando se vacía. Se pueden tener hasta cinco.

En la oficina del jefe se guardan copias de la partida y se ven los logros y los números.

Se juega en pantalla completa para que Ctrl+W y otros atajos no cierren el juego (Chrome o Edge). En ventana, el navegador pide confirmar antes de cerrar.
