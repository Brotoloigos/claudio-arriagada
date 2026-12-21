// Servidor de claudioarriagadaconsultor.cl: página pública, archivos subidos y API del editor.
import { pagina } from './pagina.js';
import { limpiar } from './esquema.js';
import semilla from './semilla.json';

const VERSION = '1';
const PARTE = 8 * 1024 * 1024;              // los archivos se guardan en trozos de 8 MB
const TOPE_TOTAL = 950 * 1024 * 1024;       // el plan gratuito permite 1 GB
const TIPOS = {
  jpg: { mime: 'image/jpeg', max: 6 }, webp: { mime: 'image/webp', max: 6 }, png: { mime: 'image/png', max: 6 },
  pdf: { mime: 'application/pdf', max: 30 }, mp4: { mime: 'video/mp4', max: 150 }, webm: { mime: 'video/webm', max: 150 },
};
const SEGURIDAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN' };
const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEGURIDAD, ...h } });
class Falla extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const azar = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const ahora = () => new Date().toISOString();

const doc = (env, clave) => env.DB.prepare('SELECT valor, rev FROM doc WHERE clave=?').bind(clave).first();

async function portada(req, env, url) {
  let datos = semilla;                       // si la base fallara, la página sigue en pie con el contenido original
  try { const d = await doc(env, 'publicado'); if (d) datos = JSON.parse(d.valor); } catch (x) { console.error('base', x); }
  return new Response(pagina(datos, { dominio: `https://${env.DOMINIO}`, v: VERSION }), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate', ...SEGURIDAD } });
}

async function archivo(req, env, ctx, ruta) {
  const m = ruta.match(/^\/media\/([a-f0-9]{16})\.(\w+)$/), t = m && TIPOS[m[2]];
  if (!t) return new Response('No existe', { status: 404 });
  const guardado = !req.headers.has('range') && await caches.default.match(req.url);
  if (guardado) return guardado;
  const f = await env.DB.prepare('SELECT bytes, partes FROM archivos WHERE id=? AND ext=? AND listo=1').bind(m[1], m[2]).first();
  if (!f) return new Response('No existe', { status: 404 });
  const h = { 'content-type': t.mime, 'cache-control': 'public, max-age=31536000, immutable', 'accept-ranges': 'bytes', 'content-disposition': 'inline', ...SEGURIDAD };
  let ini = 0, fin = f.bytes - 1, status = 200;
  const r = (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (r && (r[1] || r[2])) {
    if (r[1]) { ini = +r[1]; if (r[2]) fin = Math.min(+r[2], fin); } else ini = Math.max(0, f.bytes - +r[2]);
    if (ini > fin || ini >= f.bytes) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${f.bytes}` } });
    status = 206; h['content-range'] = `bytes ${ini}-${fin}/${f.bytes}`;
  }
  h['content-length'] = String(fin - ini + 1);
  if (req.method === 'HEAD') return new Response(null, { status, headers: h });
  let p = Math.floor(ini / PARTE); const ult = Math.floor(fin / PARTE);
  const cuerpo = new ReadableStream({ async pull(c) {
    if (p > ult) return c.close();
    const b = await env.ARCHIVOS.get(`${m[1]}/${p}`, 'arrayBuffer');
    if (!b) return c.error(new Error('Falta un trozo del archivo'));
    c.enqueue(new Uint8Array(b).slice(Math.max(0, ini - p * PARTE), Math.min(b.byteLength, fin - p * PARTE + 1))); p++;
  } });
  const { readable, writable } = new FixedLengthStream(fin - ini + 1); ctx.waitUntil(cuerpo.pipeTo(writable).catch(() => {}));
  const res = new Response(readable, { status, headers: h });
  if (status === 200 && f.bytes < 6e6) ctx.waitUntil(caches.default.put(req.url, res.clone()));
  return res;
}

async function equipo(req, env) {
  const c = (req.headers.get('cookie') || '').match(/(?:^|;\s*)editor=([a-f0-9]{64})/);
  if (!c) return null;
  const q = await env.DB.prepare('SELECT id, nombre, visto FROM equipos WHERE huella=?').bind(await huella(c[1])).first();
  if (q && q.visto.slice(0, 10) !== ahora().slice(0, 10)) await env.DB.prepare('UPDATE equipos SET visto=? WHERE id=?').bind(ahora(), q.id).run();
  return q;
}
const cookie = (v, url, dias = 400) => `editor=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${dias * 86400}${url.protocol === 'https:' ? '; Secure' : ''}`;

/** Borra los archivos que ya no usa ni la página, ni el borrador, ni las versiones guardadas. */
async function ordenar(env) {
  const viejos = (await env.DB.prepare('SELECT id, partes FROM archivos WHERE creado<?').bind(new Date(Date.now() - 7 * 864e5).toISOString()).all()).results;
  if (!viejos.length) return;
  const usos = (await env.DB.prepare('SELECT valor FROM doc UNION ALL SELECT valor FROM versiones').all()).results.map(x => x.valor).join('\n');
  for (const a of viejos.filter(a => !usos.includes(`/media/${a.id}.`)).slice(0, 10)) {
    for (let i = 0; i < a.partes; i++) await env.ARCHIVOS.delete(`${a.id}/${i}`);
    await env.DB.prepare('DELETE FROM archivos WHERE id=?').bind(a.id).run();
  }
}

async function api(req, env, ctx, url) {
  const ruta = url.pathname.slice(5), M = req.method;
  if (M !== 'GET' && req.headers.get('origin') !== url.origin) throw new Falla('Origen no permitido', 403);
  const cuerpo = () => req.json().catch(() => { throw new Falla('Solicitud no válida'); });

  if (ruta === 'entrar' && M === 'POST') {
    const { clave } = await cuerpo();
    if (!/^[a-f0-9]{48}$/.test(clave || '')) throw new Falla('El enlace no está completo. Ábrelo de nuevo desde el mensaje original.', 403);
    const inv = await env.DB.prepare('DELETE FROM invitaciones WHERE huella=? AND vence>? RETURNING nombre').bind(await huella(clave), ahora()).first();
    if (!inv) throw new Falla('Este enlace ya se usó o venció. Pide uno nuevo.', 403);
    const llave = azar(32);
    await env.DB.prepare('INSERT INTO equipos (huella, nombre, creado, visto) VALUES (?,?,?,?)').bind(await huella(llave), inv.nombre, ahora(), ahora()).run();
    return json({ nombre: inv.nombre }, 200, { 'set-cookie': cookie(llave, url) });
  }

  const yo = await equipo(req, env);
  if (!yo) throw new Falla('Este equipo no está autorizado', 401);

  if (ruta === 'estado' && M === 'GET') {
    const [b, p] = await Promise.all([doc(env, 'borrador'), doc(env, 'publicado')]);
    return json({ nombre: yo.nombre, rev: b.rev, borrador: JSON.parse(b.valor), publicado: JSON.parse(p.valor) });
  }
  if (ruta === 'borrador' && M === 'PUT') {
    const { rev, datos } = await cuerpo();
    let limpio; try { limpio = limpiar(datos); } catch (x) { throw new Falla(x.message); }
    const r = await env.DB.prepare("UPDATE doc SET valor=?, rev=rev+1 WHERE clave='borrador' AND rev=?").bind(JSON.stringify(limpio), rev).run();
    if (!r.meta.changes) throw new Falla('Hay cambios hechos desde otro equipo. Se cargó la última versión; repite tu cambio.', 409);
    return json({ rev: rev + 1, borrador: limpio });
  }
  if (ruta === 'publicar' && M === 'POST') {
    const { rev } = await cuerpo(); const b = await doc(env, 'borrador'), p = await doc(env, 'publicado');
    if (b.rev !== rev) throw new Falla('Hay cambios hechos desde otro equipo. Revísalos antes de publicar.', 409);
    if (b.valor !== p.valor) await env.DB.batch([
      env.DB.prepare('INSERT INTO versiones (fecha, quien, valor) VALUES (?,?,?)').bind(ahora(), yo.nombre, p.valor),
      env.DB.prepare("UPDATE doc SET valor=?, rev=rev+1 WHERE clave='publicado'").bind(b.valor),
      env.DB.prepare('DELETE FROM versiones WHERE id NOT IN (SELECT id FROM versiones ORDER BY id DESC LIMIT 40)')]);
    ctx.waitUntil(ordenar(env).catch(x => console.error('ordenar', x)));
    return json({ ok: true });
  }
  if (ruta === 'versiones' && M === 'GET') return json((await env.DB.prepare('SELECT id, fecha, quien FROM versiones ORDER BY id DESC').all()).results);
  let m = ruta.match(/^versiones\/(\d+)$/);
  if (m && M === 'GET') { const v = await env.DB.prepare('SELECT valor FROM versiones WHERE id=?').bind(+m[1]).first(); if (!v) throw new Falla('Esa versión ya no está', 404); return json(JSON.parse(v.valor)); }

  if (ruta === 'archivos' && M === 'GET') return json({ ...(await env.DB.prepare('SELECT COALESCE(SUM(bytes),0) usado FROM archivos').first()), tope: TOPE_TOTAL });
  if (ruta === 'archivos' && M === 'POST') {
    const { nombre, ext, bytes } = await cuerpo(); const t = TIPOS[ext];
    if (!t || !Number.isInteger(bytes) || bytes < 1) throw new Falla('Ese tipo de archivo no se puede subir');
    if (bytes > t.max * 1048576) throw new Falla(`El archivo pesa más de ${t.max} MB`);
    const { usado } = await env.DB.prepare('SELECT COALESCE(SUM(bytes),0) usado FROM archivos').first();
    if (usado + bytes > TOPE_TOTAL) throw new Falla('No queda espacio. Sube el video a YouTube y pega el enlace.');
    const id = azar(8), partes = Math.ceil(bytes / PARTE);
    await env.DB.prepare('INSERT INTO archivos (id, ext, nombre, bytes, partes, creado, listo) VALUES (?,?,?,?,?,?,0)').bind(id, ext, String(nombre || '').slice(0, 120), bytes, partes, ahora()).run();
    return json({ id, partes, parte: PARTE });
  }
  m = ruta.match(/^archivos\/([a-f0-9]{16})\/(\d+)$/);
  if (m && M === 'PUT') {
    const f = await env.DB.prepare('SELECT ext, bytes, partes FROM archivos WHERE id=? AND listo=0').bind(m[1]).first(), n = +m[2];
    if (!f || n >= f.partes) throw new Falla('La subida ya no existe. Empieza de nuevo.', 404);
    const b = await req.arrayBuffer(), debe = n < f.partes - 1 ? PARTE : f.bytes - PARTE * n;
    if (b.byteLength !== debe) throw new Falla('El archivo llegó incompleto. Prueba otra vez.');
    if (n === 0 && !firma(new Uint8Array(b, 0, Math.min(16, b.byteLength)), f.ext)) throw new Falla('El archivo no es del tipo que dice su nombre');
    await env.ARCHIVOS.put(`${m[1]}/${n}`, b);
    if (n === f.partes - 1) await env.DB.prepare('UPDATE archivos SET listo=1 WHERE id=?').bind(m[1]).run();
    return json({ url: `/media/${m[1]}.${f.ext}` });
  }

  if (ruta === 'equipos' && M === 'GET') return json((await env.DB.prepare('SELECT id, nombre, creado, visto FROM equipos ORDER BY visto DESC').all()).results.map(q => ({ ...q, yo: q.id === yo.id })));
  if (ruta === 'invitaciones' && M === 'POST') {
    const { nombre } = await cuerpo(); const clave = azar(24);
    await env.DB.batch([env.DB.prepare('DELETE FROM invitaciones WHERE vence<?').bind(ahora()),
      env.DB.prepare('INSERT INTO invitaciones (huella, nombre, vence) VALUES (?,?,?)').bind(await huella(clave), String(nombre || 'Equipo nuevo').slice(0, 40), new Date(Date.now() + 7 * 864e5).toISOString())]);
    return json({ enlace: `${url.origin}/editar#clave=${clave}` });
  }
  m = ruta.match(/^equipos\/(\d+)$/);
  if (m && M === 'DELETE') { await env.DB.prepare('DELETE FROM equipos WHERE id=?').bind(+m[1]).run(); return json({ ok: true }, 200, +m[1] === yo.id ? { 'set-cookie': cookie('', url, 0) } : {}); }
  throw new Falla('No existe', 404);
}

function firma(b, ext) {
  const t = String.fromCharCode(...b);
  return ext === 'jpg' ? b[0] === 0xff && b[1] === 0xd8 : ext === 'png' ? t.startsWith('\x89PNG') : ext === 'webp' ? t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP'
    : ext === 'pdf' ? t.startsWith('%PDF') : ext === 'mp4' ? t.slice(4, 8) === 'ftyp' : b[0] === 0x1a && b[1] === 0x45;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), r = url.pathname;
    try {
      if (url.hostname === `www.${env.DOMINIO}`) return Response.redirect(`https://${env.DOMINIO}${r}${url.search}`, 301);
      if (r.startsWith('/api/')) return await api(req, env, ctx, url);
      if (!['GET', 'HEAD'].includes(req.method)) return new Response(null, { status: 405 });
      if (r === '/' || r === '/index.html') return await portada(req, env, url);
      if (r.startsWith('/media/')) return await archivo(req, env, ctx, r);
      if (r === '/editar/') return Response.redirect(url.origin + '/editar', 302);
      if (/^\/(nueva|alternativa|intermedia)\/?$/.test(r)) return Response.redirect(url.origin + '/', 301);
      const f = await env.ASSETS.fetch(new URL('/404', url));
      return new Response(f.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', ...SEGURIDAD } });
    } catch (x) {
      if (x instanceof Falla) return json({ error: x.message }, x.status);
      console.error(x); return json({ error: 'Algo falló en el servidor. Prueba de nuevo en un minuto.' }, 500);
    }
  },
};
