# DOWNWEGO

Juego 3D de minería en primera persona (Three.js). Primer prototipo jugable.

Doble clic en `JUGAR.bat`, o:

```
npm install
npm run dev
```

## Publicar

Es un Worker de Cloudflare que sirve `dist` (`wrangler.jsonc`). `npm run probar-worker` lo abre en la compu, en `localhost:5183`; cada commit que llega a `main` se publica solo (`.github/workflows/publicar.yml`), salvo que toque nada más que documentación o `herramientas`. Usa los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` del repositorio. `npm run publicar` lo publica a mano.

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
| R | Sacar mineral de un almacén |
| B | En el galpón, armar cintas, almacenes y ventanillas |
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

Más abajo hay cobre, hierro, oro y amatista. La rastra empareja el piso y arma rampas para que ruede el carro.

El banco es una red de mejoras: cada nodo tiene niveles y se abre al tener un vecino. El carro también sube de nivel y conserva la carga.

En el galpón se arma el circuito: lo que se guarda en un almacén sale por las cintas que nacen en él, y cada ventanilla vende un mineral por segundo. Una cinta también puede llevar a otro almacén o cerrarse sobre sí misma.

Se juega en pantalla completa para que Ctrl+W y otros atajos no cierren el juego (Chrome o Edge). En ventana, el navegador pide confirmar antes de cerrar.
