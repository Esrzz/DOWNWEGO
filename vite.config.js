import { defineConfig } from 'vite'
import paquete from './herramientas/paquete.mjs'
/** Para jugar juntos los dos tienen que tener la misma versión: cada `build` lleva su marca */
export default defineConfig(({ command }) => ({ base: './', plugins: [paquete()], define: { __HECHO__: JSON.stringify(command === 'build' ? Date.now().toString(36) : 'dev') }, server: { port: 5180, proxy: { '/api': { target: 'http://localhost:' + (process.env.PUERTO_SALAS || 5183), ws: true } } }, build: { target: 'es2022', chunkSizeWarningLimit: 4000 } }))
