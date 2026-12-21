// Capturas de la página y del editor, para revisar a ojo y para la guía.
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import crypto from 'node:crypto';
const { chromium } = createRequire('D:/Proyectos/volcanes-patagonia-web/package.json')('playwright');
const A = path.dirname(path.dirname(fileURLToPath(import.meta.url))), U = process.env.U || 'http://127.0.0.1:8787', T = path.join(A, 'pruebas', 'tmp');
const k = crypto.randomBytes(24).toString('hex'), h = crypto.createHash('sha256').update(k).digest('hex');
execFileSync('npx', ['wrangler', 'd1', 'execute', 'claudio-arriagada', '--local', '--command', `"INSERT INTO invitaciones VALUES ('${h}','Prueba','2099-01-01')"`], { cwd: A, shell: true });
const b = await chromium.launch({ channel: 'msedge' }), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage();
await p.goto(U + '/editar#clave=' + k); await p.locator('#ent-boton').waitFor(); await p.waitForTimeout(500); await p.screenshot({ path: T + '/g1.png' });
await p.locator('#ent-boton').click(); await p.waitForTimeout(2500); await p.screenshot({ path: T + '/g2.png' });
await p.locator('#agregar').click(); await p.waitForTimeout(300); await p.screenshot({ path: T + '/g3.png' }); await p.locator('#hoja-x').click();
const w = p.frames().find(f => f !== p.mainFrame());
for (const [n, s] of [['g4', '#proyectos'], ['g5', '#charlas h2'], ['g6', '#videos'], ['g7', '#servicios h2'], ['g8', '#sobre-mi h2']]) { await w.evaluate(s => document.querySelector(s).scrollIntoView({ behavior: 'instant' }), s); await p.waitForTimeout(500); await p.screenshot({ path: `${T}/${n}.png` }); }
const q = await b.newPage({ viewport: { width: 1440, height: 1000 } }); await q.goto(U + '/'); await q.evaluate(() => document.querySelector('#charlas').scrollIntoView({ behavior: 'instant' })); await q.waitForTimeout(1200); await q.screenshot({ path: T + '/pub.png' });
await b.close();
