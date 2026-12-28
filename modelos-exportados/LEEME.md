# Modelos en .glb

Copias de los modelos del juego para abrir en Blender o en otro programa. El juego no lee esta carpeta: lee `public/modelos/*.modelo.json`. Los `.glb` no se guardan en git; se rehacen con `npm run exportar`.

## Cambiar un modelo

- **Con el Taller 3D:** abrí `public/modelos/<nombre>.modelo.json`, retocalo y guardalo en el mismo lugar con el mismo nombre. Al recargar, el juego ya lo usa.
- **Con Blender u otro programa:** retocá el `.glb`, exportalo como `.glb` y traelo con `node herramientas/importar.mjs mi-archivo.glb <nombre>`. Eso pisa `public/modelos/<nombre>.modelo.json`.

`npm run modelos` no pisa lo que hayas retocado (con `-- --todo`, sí).

## Para que siga funcionando

- Medidas en metros, sin mover el origen: ahí se apoya, se agarra o gira. Los choques y las distancias del juego no cambian con el modelo.
- El color va por punto (color de vértice) o en el color del material. Al traer un `.glb`, las texturas no se leen.
- No cambies los nombres que empiezan con `rueda`: esas partes giran.
- `minero-…`: dejá los huesos con sus nombres (`cadera`, `pecho`, `brazoI`…; I es izquierda y D, derecha). Una parte sin huesos se ata sola al más cercano. Las partes `(oculta)` son la mano derecha cerrada, solo para la sombra.
- `manos-…`: es la mano derecha en primera persona; la izquierda es su espejo. Los nombres tienen que empezar con `puño`, `mano abierta` o `antebrazo`.

## Qué es cada uno

| Archivo | Qué es |
| --- | --- |
| `minero-elvira`, `-bruno`, `-nina`, `-anselmo` | Los cuatro personajes, con huesos |
| `manos-elvira`, `-bruno`, `-nina`, `-anselmo` | Sus manos y mangas en primera persona |
| `pala-1` a `4`, `pico-1` a `6`, `pison-1` y `2` | Herramientas, una por nivel |
| `antorcha` | La de la mano y la de pared |
| `trineo`, `carro`, `vagoneta`, `vagon` | Los carros que se tiran a mano; los niveles de más usan los dos últimos |
| `riel`, `riel-tope`, `palanca` | Vía derecha (las curvas y los desvíos salen de doblarla), tope y palanca del desvío |
| `vagoneta-mina`, `-2`, `-3`, `-4` | Vagoneta sobre rieles, por nivel |
| `cinta-mina`, `cinta-pata` | Cinta de la mina y la pata que la sostiene en las rampas |
| `taladro-1` a `5`, `broca` | Taladro por nivel y la parte que gira |
| `foco`, `caja-corriente` | Luz de la mina y caja de donde sale el cable |
| `cinta`, `cinta-izquierda`, `cinta-derecha` | Cintas del galpón |
| `almacen-1` a `7`, `ventanilla` | Almacenes por nivel y ventanilla de venta |
| `contenedor-1` a `4` | Containers por nivel |
| `compactador-1` a `3`, `pison-compactador` | Compactador por nivel y la parte que baja |
| `escalera-galpon` | Escalera al segundo piso |
| `horno-1` a `3`, `brasa` | Horno por nivel y su fuego |
| `prensa-1` a `3`, `cabezal` | Prensa por nivel y la parte que baja |
| `pulidora-1` a `3`, `rueda` | Pulidora por nivel y su piedra |
| `montacargas-arriba`, `-abajo`, `-forro`, `-polea`, `-cajon-1` a `4` | Elevador de carga, por partes; el cajón, por nivel |

Los brazos de carga, la empaquetadora, la entrega de paquetes y las menas se arman por código: no tienen archivo.
