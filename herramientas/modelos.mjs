// Escribe public/modelos/*.modelo.json con lo que arma herramientas/taller. Son los que carga el juego y se abren en el Taller 3D.
//   npm run modelos                 rehace los que nadie retocó
//   npm run modelos -- horno pala   solo los que empiezan así
//   npm run modelos -- --todo       también pisa los retocados a mano
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { MODELOS } from './taller/lista.mjs'
const DIR = new URL('../public/modelos/', import.meta.url), HUELLAS = new URL('./taller/huellas.json', import.meta.url), args = process.argv.slice(2), todo = args.includes('--todo'), cual = args.filter((a) => !a.startsWith('--'))
const huella = (t) => createHash('sha1').update(t.replace(/\r/g, '')).digest('hex').slice(0, 16), H = existsSync(HUELLAS) ? JSON.parse(readFileSync(HUELLAS)) : {}
mkdirSync(DIR, { recursive: true }); let tri = 0, peso = 0; const quietos = [], hechas = {}
for (const [archivo, { nombre, uso, arma, ...o }] of Object.entries(MODELOS)) {
  if (cual.length && !cual.some((c) => archivo.startsWith(c))) continue
  const ruta = new URL(archivo + '.modelo.json', DIR); if (existsSync(ruta) && !todo && H[archivo] && huella(readFileSync(ruta, 'utf8')) !== H[archivo]) { quietos.push(archivo); continue }
  const f = arma(), partes = Array.isArray(f) ? f : f.salida(o), n = partes.reduce((a, p) => a + atob(p.params.malla.idx).length / 12, 0)
  const t = JSON.stringify({ formato: 'taller3d', version: 1, nombre, uso, colision: '', notas: 'Hecho por herramientas/modelos.mjs. Si se retoca y se guarda acá mismo, no se vuelve a pisar.', partes }).replace(/\{"id":/g, '\n{"id":'); writeFileSync(ruta, t); hechas[archivo] = huella(t); tri += n; peso += t.length; console.log(archivo.padEnd(24), String(n).padStart(6), 'triángulos', String(Math.round(t.length / 1024)).padStart(5), 'KB')
}
const ya = existsSync(HUELLAS) ? JSON.parse(readFileSync(HUELLAS)) : {}; writeFileSync(HUELLAS, JSON.stringify({ ...ya, ...hechas }, null, 1)) /* se relee: así se pueden rehacer varios a la vez */; console.log(`${tri} triángulos, ${(peso / 1048576).toFixed(1)} MB`); if (quietos.length) console.log('Retocados a mano, no se tocaron:', quietos.join(', '))
