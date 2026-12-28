## Reglas

- No agregar mecánicas que el usuario no pidió.
- Al terminar una tarea del juego, ya probada y subida a `main`, publicarla con `npm run publicar`, sin esperar a que lo pidan, y abrir el sitio para ver que ande. Si solo cambió documentación o `herramientas`, no hace falta.
- Los commits van firmados solo por misundevelopment, sin `Co-Authored-By` ni otra atribución.
- Si cambia la generación de la mina o el formato guardado, las partidas viejas se mezclan: subir `version` en `guardar()` de `main.js` y convertir al abrir, como se hace con la 1 (`trozoViejo`), la 2 (`antes3`: tenía escalera y pico de entrada) y la 3 (`trozo3`: mina más chica, con otra numeración de trozos). Va por la 8 (hasta la 7 las menas de roca madre iban en otro lugar: `menas` dice cuáles se quedaron ahí por tener un taladro; `mundo` dice qué mina usa; la actual es `MUNDO.v` en `datos.js`, y las de antes siguen con la suya). Los números de `MINERALES` están en las partidas: no cambiarlos. Lo nuevo se genera con un azar aparte, después de lo que ya había.
- En una sala todo pasa en la compu del anfitrión: una acción nueva que cambie la partida va también en `ACCIONES` (`src/juntos/protocolo.js`), con sus límites. Si cambian los mensajes, subir `PROTOCOLO`.
- Meta: menos de 6 ms por cuadro a 1920×1080 en la PC del usuario (RTX 4060 Ti, 164 Hz).
