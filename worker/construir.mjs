// Prepara la carpeta public/ y el contenido inicial. Uso: node construir.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import YAML from 'yaml';
import { limpiar } from './src/esquema.js';
const A = path.dirname(fileURLToPath(import.meta.url)), R = path.dirname(A), P = path.join(A, 'public');
fs.rmSync(P, { recursive: true, force: true }); fs.mkdirSync(path.join(P, 'editor'), { recursive: true });
for (const d of ['img', 'docs', 'assets']) fs.cpSync(path.join(R, d), path.join(P, d), { recursive: true });
for (const f of ['pagina.js', 'esquema.js']) fs.copyFileSync(path.join(A, 'src', f), path.join(P, 'editor', f));
for (const f of ['editor.js', 'editor.css', 'subir.js', 'icono-180.png', 'icono-512.png', 'app.webmanifest']) if (fs.existsSync(path.join(A, 'editor', f))) fs.copyFileSync(path.join(A, 'editor', f), path.join(P, 'editor', f));
fs.copyFileSync(path.join(A, 'editor', 'editar.html'), path.join(P, 'editar.html'));
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) fs.copyFileSync(path.join(A, 'node_modules/pdfjs-dist/build', f), path.join(P, 'editor', f));
const D = 'https://claudioarriagadaconsultor.cl';
fs.writeFileSync(path.join(P, 'robots.txt'), `User-agent: *\nDisallow: /editar\nDisallow: /api/\nSitemap: ${D}/sitemap.xml\n`);
fs.writeFileSync(path.join(P, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${D}/</loc></url></urlset>\n`);
fs.writeFileSync(path.join(P, '404.html'), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Página no encontrada</title><link rel="stylesheet" href="/assets/nueva.css"></head><body><main class="w" style="padding-block:18vh"><h1>Esta página no existe</h1><p style="margin:16px 0 28px">Puede que el enlace haya cambiado.</p><a class="btn" href="/">Ir al inicio</a></main></body></html>`);
fs.writeFileSync(path.join(P, '_headers'), `/img/*\n  Cache-Control: public, max-age=86400\n/editar\n  X-Robots-Tag: noindex\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n/editor/*\n  Cache-Control: no-cache\n`);

// Contenido inicial, tomado de los archivos _data del sitio (solo si todavía no existe)
const S = path.join(A, 'src', 'semilla.json');
if (!fs.existsSync(S)) {
  const y = n => YAML.parse(fs.readFileSync(path.join(R, '_data', n + '.yml'), 'utf8')), d = {};
  const pre = { charlas: 'ch', proyectos: 'pr', videos: 'vi', material: 'ma', ferias: 'fe', huerto: 'hu', servicios: 'se', trayectoria: 'tr', cifras: 'ci' };
  for (const [k, p] of Object.entries(pre)) d[k] = y(k).map((x, i) => ({ ...x, ...(x.fecha instanceof Date ? { fecha: x.fecha.toISOString().slice(0, 10) } : {}), id: p + (i + 1) }));
  d.charlas.find(c => c.foto?.includes('charla-freire')).foto = ''; // ya es la foto grande de la sección
  d.temporadas = y('temporadas');
  d.videos[0].foto = '/img/v2/hileras.jpg';
  d.general = { ...y('general'), foto_servicios: '/img/v2/servicios.jpg', foto_charlas: '/img/v3/charla.jpg', huerto_titulo: 'De la tierra a la cosecha en quince meses', huerto_texto: 'Un huerto de frambuesas en la Región de Los Ríos, visita a visita.' };
  fs.writeFileSync(S, JSON.stringify(limpiar(d), null, 1));
  console.log('semilla creada');
}
const v = JSON.stringify(JSON.parse(fs.readFileSync(S, 'utf8'))).replace(/'/g, "''");
fs.writeFileSync(path.join(A, 'semilla.sql'), `INSERT OR IGNORE INTO doc (clave, valor) VALUES ('publicado', '${v}');\nINSERT OR IGNORE INTO doc (clave, valor) VALUES ('borrador', '${v}');\n`);
console.log('listo');
