// Cómo se ve el minero. Es solo estético: no cambia nada del juego. Se recuerda entre partidas.
const PIELES = ['#f0c9a8', '#dda67f', '#c48a62', '#a06a45', '#754a30', '#4e3022']
const PELOS = ['#17110e', '#3a2418', '#6b4326', '#a8743c', '#8f3d1e', '#8c8780', '#d9d2c4']
const TELAS = ['#4b5240', '#5a3b2a', '#37475a', '#6e2f28', '#77613c', '#33302e', '#6f6a60']
const CUEROS = ['#6b452b', '#8a6236', '#3a2a20', '#4a4b4d']
// t: 'color' o 'forma'. vista: qué parte del cuerpo mira la cámara.
export const SECCIONES = [
  { nombre: 'Cuerpo', vista: 'cuerpo', campos: [
    { k: 'cuerpo', et: 'Contextura', op: { medio: 'Media', menudo: 'Menuda', fornido: 'Fornida', curvo: 'Curvas', robusto: 'Robusta' } },
    { k: 'piel', et: 'Piel', color: PIELES }] },
  { nombre: 'Cara', vista: 'cara', campos: [
    { k: 'cara', et: 'Rostro', op: { angulosa: 'Anguloso', redonda: 'Redondo', fina: 'Fino', curtida: 'Curtido' } },
    { k: 'nariz', et: 'Nariz', op: { media: 'Media', chica: 'Chica', ancha: 'Ancha', larga: 'Larga' } },
    { k: 'ojos', et: 'Ojos', color: ['#4a2f1c', '#7a5a2c', '#4c6b43', '#47708c', '#6f7a80'] },
    { k: 'cejas', et: 'Cejas', op: { rectas: 'Rectas', gruesas: 'Gruesas', arqueadas: 'Arqueadas' } }] },
  { nombre: 'Pelo', vista: 'cara', campos: [
    { k: 'pelo', et: 'Corte', op: { corto: 'Corto', costado: 'Al costado', melena: 'Melena', rodete: 'Rodete', rulos: 'Rulos', pelado: 'Pelado' } },
    { k: 'barba', et: 'Barba', op: { nada: 'Sin barba', sombra: 'De unos días', bigote: 'Bigote', corta: 'Corta', larga: 'Larga' } },
    { k: 'cPelo', et: 'Color', color: PELOS }] },
  { nombre: 'Ropa', vista: 'cuerpo', campos: [
    { k: 'abrigo', et: 'Abrigo', op: { campera: 'Campera', chaleco: 'Chaleco', jardinero: 'Jardinero' } },
    { k: 'cAbrigo', et: 'Color del abrigo', color: TELAS },
    { k: 'cCamisa', et: 'Camisa', color: ['#b7a88a', '#8b8f8c', '#7b4436', '#4f5f6e', '#d6cdb8', '#5b5a44'], si: (a) => a.abrigo !== 'campera' },
    { k: 'cPantalon', et: 'Pantalón', color: ['#3a332c', '#4a3a29', '#2f3a48', '#565046', '#26241f'], si: (a) => a.abrigo !== 'jardinero' },
    { k: 'cBotas', et: 'Botas', color: CUEROS }] },
  { nombre: 'Accesorios', vista: 'torso', campos: [
    { k: 'gorro', et: 'Cabeza', op: { casco: 'Casco de cuero', boina: 'Boina', lana: 'Gorro de lana', panuelo: 'Pañuelo', nada: 'Nada' } },
    { k: 'cGorro', et: 'Color', color: ['#6b452b', '#3a2a20', '#4b5240', '#6e2f28', '#37475a', '#77613c'], si: (a) => a.gorro !== 'nada' },
    { k: 'guantes', et: 'Guantes', op: { largos: 'De cuero', mitones: 'Mitones', nada: 'Sin guantes' } },
    { k: 'cGuantes', et: 'Color', color: CUEROS, si: (a) => a.guantes !== 'nada' },
    { k: 'cuello', et: 'Cuello', op: { panuelo: 'Pañuelo', nada: 'Nada' } },
    { k: 'cCuello', et: 'Color', color: ['#8c3227', '#3f5468', '#a5803d', '#4b5240', '#b7a88a'], si: (a) => a.cuello !== 'nada' }] }
]
export const CAMPOS = SECCIONES.flatMap((s) => s.campos)
const valores = (c) => c.color || Object.keys(c.op)
export const DE_FABRICA = { cuerpo: 'medio', piel: PIELES[1], cara: 'angulosa', nariz: 'media', ojos: '#4a2f1c', cejas: 'rectas', pelo: 'corto', barba: 'corta', cPelo: PELOS[1], abrigo: 'campera', cAbrigo: TELAS[0], cCamisa: '#b7a88a', cPantalon: '#3a332c', cBotas: CUEROS[0], gorro: 'casco', cGorro: '#6b452b', guantes: 'mitones', cGuantes: CUEROS[0], cuello: 'panuelo', cCuello: '#8c3227' }
/** Completa lo que falte y descarta lo que ya no exista */
export const revisar = (a) => Object.fromEntries(CAMPOS.map((c) => [c.k, valores(c).includes(a?.[c.k]) ? a[c.k] : DE_FABRICA[c.k]]))
export const alAzar = () => { const a = Object.fromEntries(CAMPOS.map((c) => { const v = valores(c); return [c.k, v[Math.floor(Math.random() * v.length)]] })); if (Math.random() < 0.4) a.barba = 'nada'; return a }
