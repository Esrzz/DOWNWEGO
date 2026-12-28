// Lo que comparten las ventanas de salas y de amigos
export const crear = (t, a = {}, ...h) => { const e = Object.assign(document.createElement(t), a); e.append(...h); return e }
export const decirEn = (q) => (t) => { document.querySelector(q).textContent = t || '' }
export const leerNombre = () => { try { return localStorage.getItem('downwego.nombre') || '' } catch { return '' } }, anotarNombre = (n) => { try { localStorage.setItem('downwego.nombre', n) } catch { /* sin permiso: se vuelve a escribir */ } }
