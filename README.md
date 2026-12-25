# DOWNWEGO

Juego 3D de minería en primera persona (Three.js). Primer prototipo jugable.

Doble clic en `JUGAR.bat`, o:

```
npm install
npm run dev
```

| Tecla | Acción |
| --- | --- |
| W A S D, Shift, Espacio | Caminar, correr, saltar |
| Clic (mantener) | Golpear con la herramienta. Con carbón en la mano, tirarlo |
| Clic derecho | Con el pisón, alisar. Con la rastra, elegir piso plano o rampa |
| 1 2 3 4 o rueda | Pala, pico, pisón, rastra |
| E | Agarrar mineral, tirar del carro, vender, comprar |
| Q (mantener) | Vaciar la mochila adelante |
| R | Sacar mineral de un almacén |
| B | En el galpón, armar cintas, almacenes y ventanillas |
| F | Tomar o clavar la antorcha |
| Esc | Pausa |
| F11 | Pantalla completa |
| F3 | Ver los FPS |
| F2 | Menú de desarrollador (solo con `npm run dev`, o con `?dev` en la dirección) |

Antes de entrar se puede personalizar al minero: contextura, cara, pelo, ropa y accesorios. La partida se guarda sola en el navegador; el aspecto y las opciones se conservan aunque se empiece de cero.

Más abajo hay cobre, hierro, oro y amatista. La rastra empareja el piso y arma rampas para que ruede el carro.

El banco es una red de mejoras: cada nodo tiene niveles y se abre al tener un vecino. El carro también sube de nivel y conserva la carga.

En el galpón se arma el circuito: lo que se guarda en un almacén sale por las cintas que nacen en él, y cada ventanilla vende un mineral por segundo. Una cinta también puede llevar a otro almacén o cerrarse sobre sí misma.

Se juega en pantalla completa para que Ctrl+W y otros atajos no cierren el juego (Chrome o Edge). En ventana, el navegador pide confirmar antes de cerrar.
