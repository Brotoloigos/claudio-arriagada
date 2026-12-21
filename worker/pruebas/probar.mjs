// Pruebas del editor contra el servidor local. Uso: npm run probar (con npm run local en otra ventana)
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import crypto from 'node:crypto';
const { chromium } = createRequire('D:/Proyectos/volcanes-patagonia-web/package.json')('playwright');
const A = path.dirname(path.dirname(fileURLToPath(import.meta.url))), U = process.env.U || 'http://127.0.0.1:8787', T = path.join(A, 'pruebas', 'tmp'); fs.mkdirSync(T, { recursive: true });
let mal = 0; const ok = (c, t, x = '') => { console.log(c ? 'OK  ' : 'MAL ', t, c ? '' : x); if (!c) mal++; };
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
const invita = () => { const k = crypto.randomBytes(24).toString('hex'), h = crypto.createHash('sha256').update(k).digest('hex'); execFileSync('npx', ['wrangler', 'd1', 'execute', 'claudio-arriagada', '--local', '--command', `"INSERT INTO invitaciones VALUES ('${h}','Prueba','2099-01-01')"`], { cwd: A, shell: true }); return k; };

ff('-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=4', '-f', 'lavfi', '-i', 'sine=440:d=4', '-c:v', 'libx264', '-b:v', '1500k', '-maxrate', '1500k', '-bufsize', '1500k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', T + '/chico.mp4');
ff('-f', 'lavfi', '-i', 'testsrc2=s=3840x2160:r=30:d=5', '-f', 'lavfi', '-i', 'sine=440:d=5', '-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '60M', '-minrate', '60M', '-maxrate', '60M', '-bufsize', '60M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', T + '/grande.mp4');
ff('-f', 'lavfi', '-i', 'testsrc2=s=4000x3000:d=1', '-frames:v', '1', T + '/base.jpg');
execFileSync('py', ['-3.12', '-c', `"from PIL import Image; im=Image.open(r'${T}/base.jpg'); e=im.getexif(); e[274]=6; g=e.get_ifd(34853); g[1]='S'; g[2]=(40.0,14.0,0.0); im.save(r'${T}/foto.jpg',exif=e)"`], { shell: true });

const b = await chromium.launch({ channel: 'msedge' }), pub = await b.newPage(); let r;
r = await pub.request.get(U + '/'); ok(r.status() === 200 && (await r.text()).includes('Que tu campo produzca mejor'), 'página pública');
r = await pub.request.get(U + '/api/estado'); ok(r.status() === 401, 'sin permiso no se lee', r.status());
r = await pub.request.put(U + '/api/borrador', { data: {}, headers: { origin: U } }); ok(r.status() === 401, 'sin permiso no se escribe', r.status());
r = await pub.request.post(U + '/api/entrar', { data: { clave: 'a'.repeat(48) }, headers: { origin: U } }); ok(r.status() === 403, 'invitación falsa rechazada');
r = await pub.request.get(U + '/no-existe'); ok(r.status() === 404 && (await r.text()).includes('Esta página no existe'), '404');
r = await pub.request.get(U + '/nueva/', { maxRedirects: 0 }); ok(r.status() === 301, 'dirección antigua redirige');

const clave = invita(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await c.newPage(), err = [];
p.on('pageerror', e => err.push('' + e)); p.on('dialog', d => d.accept());
await p.goto(U + '/editar'); await p.waitForSelector('#entrada:visible'); ok(await p.locator('#ent-boton').isHidden(), 'sin enlace no ofrece entrar');
await p.goto('about:blank'); await p.goto(U + '/editar#clave=' + clave); await p.locator('#ent-boton').click(); await p.waitForSelector('#app:visible'); ok(!p.url().includes('clave'), 'entra con el enlace y la clave sale de la barra');
r = await c.request.post(U + '/api/entrar', { data: { clave }, headers: { origin: U } }); ok(r.status() === 403, 'el enlace no sirve dos veces');
r = await c.request.put(U + '/api/borrador', { data: {}, headers: { origin: 'https://otro.cl' } }); ok(r.status() === 403, 'otro sitio no puede escribir');
const m = p.frameLocator('#marco'); await m.locator('.capa button').first().waitFor(); await p.waitForTimeout(900);
const nb = await m.locator('.capa button:visible').count(); ok(nb > 50, 'lápices en la página', nb); await p.screenshot({ path: T + '/e1.png' });
ok(await p.locator('#publicar').isDisabled(), 'nada que publicar al entrar');

// agregar una charla con foto
await p.locator('#agregar').click(); await p.screenshot({ path: T + '/e2.png' }); await p.getByRole('button', { name: /Charla, entrevista/ }).click();
await p.locator('#hoja-p .b').click(); ok(await p.locator('#hoja-e').isVisible(), 'avisa si falta el título');
await p.locator('[name=titulo]').fill('Charla <b>de prueba</b> & más'); await p.locator('[name=fecha]').fill('2026-12-20'); await p.locator('[name=lugar]').fill('Osorno');
await p.locator('[name=foto]').setInputFiles(T + '/foto.jpg'); await p.locator('#hoja img.vista').waitFor(); await p.waitForTimeout(400); await p.screenshot({ path: T + '/e3.png' });
const fu = await p.locator('#hoja img.vista').getAttribute('src'), fb = await (await c.request.get(U + fu)).body(); fs.writeFileSync(T + '/subida.jpg', fb);
const dim = execFileSync('py', ['-3.12', '-c', `"from PIL import Image; im=Image.open(r'${T}/subida.jpg'); print(im.size, len(im.getexif()))"`], { shell: true }).toString().trim(); ok(dim === '(1200, 1600) 0', 'foto derecha, achicada y sin ubicación', dim);
await p.locator('#hoja-p .b').click(); await p.waitForSelector('#hoja', { state: 'hidden' }); await m.getByText('Charla <b>de prueba</b> & más').waitFor(); ok(true, 'la charla aparece en el editor, con el texto tal cual');
let t = await (await pub.request.get(U + '/')).text(); ok(!t.includes('de prueba'), 'todavía no sale al público');
await p.locator('#publicar').click(); await p.getByText('Publicado.').waitFor(); t = await (await pub.request.get(U + '/')).text(); ok(t.includes('Charla &lt;b&gt;de prueba&lt;/b&gt; &amp; más'), 'publica, y el texto no puede romper la página');

// video chico, video pesado y PDF
for (const [f, seg] of [['chico', 4], ['grande', 5]]) {
  await p.locator('#agregar').click(); await p.getByRole('button', { name: 'Video', exact: true }).click(); await p.locator('[name=titulo]').fill('Video ' + f); const t0 = Date.now();
  await p.locator('[name=enlace]').setInputFiles(`${T}/${f}.mp4`); await p.locator('#hoja video.vista').waitFor({ timeout: 90000 }).catch(() => {}); const e = await p.locator('#hoja-e').textContent();
  const u = await p.locator('#hoja video.vista').getAttribute('src').catch(() => null); ok(!!u, `sube el video ${f} (${Math.round((Date.now() - t0) / 1000)} s)`, e); if (!u) { await p.locator('#hoja-x').click(); await p.locator('#hoja-x').click(); continue; }
  const h = await c.request.get(U + u, { headers: { range: 'bytes=0-99' } }); ok(h.status() === 206 && (await h.body()).length === 100, 'se puede adelantar y retroceder', h.status());
  const todo = await (await c.request.get(U + u)).body(); const ruta = T + '/' + path.basename(u); fs.writeFileSync(ruta, todo); const orig = fs.statSync(`${T}/${f}.mp4`).size;
  const inf = execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_name,width,height,nb_read_packets', '-of', 'csv=p=0', ruta]).toString().trim().replace(/\s+/g, ' | '); console.log('     ', f, Math.round(orig / 1e4) / 100, 'MB ->', Math.round(todo.length / 1e4) / 100, 'MB', inf);
  ok(f === 'chico' ? todo.length === orig : todo.length < orig / 4 && /1280,720/.test(inf), 'contenido correcto'); ok(await p.locator('[name=duracion]').inputValue() === '0:0' + seg, 'duración automática', await p.locator('[name=duracion]').inputValue());
  if (f === 'grande') await p.screenshot({ path: T + '/e4.png' });
  await p.locator('#hoja-p .b').click(); await p.waitForSelector('#hoja', { state: 'hidden' });
}
await p.locator('#agregar').click(); await p.getByRole('button', { name: 'Documento PDF' }).click(); await p.locator('[name=archivo]').setInputFiles(path.join(A, '../docs/protocolo-plantacion-frutales.pdf')); await p.locator('#hoja img.vista').waitFor({ timeout: 30000 });
ok((await p.locator('[name=detalle]').inputValue()).startsWith('11 páginas'), 'PDF: portada y páginas automáticas'); await p.locator('[name=titulo]').fill('Guía de prueba'); await p.locator('#hoja-p .b').click(); await p.waitForSelector('#hoja', { state: 'hidden' });

// editar, mover, ocultar, eliminar
const abre = async s => { await p.waitForTimeout(700); await m.locator(`.capa button[aria-label^="Editar ${s}"]`).first().evaluate(x => x.click()); await p.waitForSelector('#hoja[open]'); };
const orden = () => m.locator('.vid li b').allTextContents();
await abre('Video chico'); await p.getByRole('button', { name: 'Mover antes' }).click(); await p.waitForSelector('#hoja', { state: 'hidden' }); await p.waitForTimeout(600); ok((await orden())[0] === 'Video chico', 'mover');
await abre('Video grande'); await p.getByRole('button', { name: 'Ocultar' }).click(); await p.waitForSelector('#hoja', { state: 'hidden' });
await p.locator('#ver').click(); await p.waitForTimeout(900); ok(!(await orden()).includes('Video grande') && await m.locator('.capa').count() === 0, 'ocultar y ver cómo queda'); await p.locator('#ver').click();
await abre('portada'); await p.locator('[name=titular]').fill('Título de prueba'); await p.locator('#hoja-p .b').click(); await p.waitForSelector('#hoja', { state: 'hidden' });
await abre('Guía de prueba'); await p.getByRole('button', { name: 'Eliminar' }).click(); await p.getByRole('button', { name: 'Sí, eliminar' }).click(); await p.waitForSelector('#hoja', { state: 'hidden' });
await p.locator('#publicar').click(); await p.getByText('Publicado.').waitFor(); t = await (await pub.request.get(U + '/')).text(); ok(t.includes('Título de prueba') && t.includes('Video chico') && !t.includes('Video grande') && !t.includes('Guía de prueba'), 'el público ve los cambios y no lo oculto');
await pub.goto(U + '/'); await pub.locator('[data-video="Video chico"]').click(); ok(await pub.locator('#vd video').count() === 1, 'el video propio se reproduce en la página'); await pub.waitForTimeout(800); ok(await pub.locator('#vd video').evaluate(v => v.videoWidth > 0), 'y carga');

// enlaces peligrosos, dos equipos a la vez, volver atrás
const est = await (await c.request.get(U + '/api/estado')).json(); const malo = structuredClone(est.borrador); malo.charlas[0].enlace = 'javascript:alert(1)';
r = await c.request.put(U + '/api/borrador', { data: { rev: est.rev, datos: malo }, headers: { origin: U } }); ok(r.status() === 400, 'rechaza enlaces peligrosos', r.status());
r = await c.request.put(U + '/api/borrador', { data: { rev: est.rev - 1, datos: est.borrador }, headers: { origin: U } }); ok(r.status() === 409, 'no pisa cambios de otro equipo', r.status());
r = await c.request.post(U + '/api/archivos', { data: { nombre: 'x', ext: 'html', bytes: 10 }, headers: { origin: U } }); ok(r.status() === 400, 'no acepta otros tipos de archivo');
await p.locator('#mas').click(); await p.screenshot({ path: T + '/e5.png' }); await p.getByRole('button', { name: /Volver a una versión/ }).click(); await p.getByRole('button', { name: 'Usar esta' }).last().click(); await p.waitForSelector('#hoja', { state: 'hidden' }); await p.locator('#publicar').click(); await p.getByText('Publicado.').waitFor();
t = await (await pub.request.get(U + '/')).text(); ok(t.includes('Que tu campo produzca mejor') && !t.includes('de prueba') && !t.includes('Video chico'), 'volver a la versión original');
await p.locator('#mas').click(); await p.getByRole('button', { name: /Autorizar otro/ }).click(); await p.getByRole('button', { name: 'Crear enlace' }).click(); const en = await p.locator('#hoja input[readonly]').inputValue(); await p.screenshot({ path: T + '/e6.png' });
const c2 = await b.newContext({ viewport: { width: 1366, height: 768 } }), p2 = await c2.newPage(); p2.on('pageerror', e => err.push('' + e)); await p2.goto(en); await p2.locator('#ent-boton').click(); await p2.waitForSelector('#app:visible'); await p2.waitForTimeout(2000); await p2.screenshot({ path: T + '/pc.png' }); ok(true, 'segundo equipo autorizado');
await p.waitForTimeout(100); await p.locator('#hoja-x').click(); await p2.locator('#mas').click(); await p2.getByRole('button', { name: /Autorizar otro/ }).click(); await p2.locator('.lista li', { hasNotText: 'este equipo' }).getByRole('button', { name: 'Quitar' }).first().click(); await p2.waitForTimeout(800); r = await c.request.get(U + '/api/estado'); ok(r.status() === 401, 'quitar un equipo le corta el acceso', r.status());
ok(!err.length, 'sin errores de JavaScript', err.join('; '));
await b.close(); console.log(mal ? `${mal} pruebas fallaron` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
