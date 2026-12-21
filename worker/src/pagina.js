// Dibuja la página pública a partir del contenido. La usan el servidor y la vista previa del editor.
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const may = s => s.charAt(0).toUpperCase() + s.slice(1);
const mesAno = f => { const [a, m] = String(f || '').split('-'); return m ? `${may(MESES[m - 1] || '')} de ${a}` : e(a); };
const esVideo = u => /drive\.google\.com|youtu|\/media\/[^/]+\.(mp4|webm)$/.test(u || '');
const PLAY = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#fff"/><path d="M19 15l15 9-15 9z" fill="#14532D"/></svg>';

export function pagina(d, { editar = false, dominio = 'https://claudioarriagadaconsultor.cl', v = '1' } = {}) {
  const g = d.general, wa = g.telefono.replace(/\D/g, '');
  const L = k => d[k].filter(x => editar || !x.oculto);
  const ed = (k, x) => editar ? ` data-ed="${k}:${x.id}" data-nombre="${e(x.titulo || x.labor || x.lugar || x.numero || x.fecha)}"${x.oculto ? ' data-oculto' : ''}` : '';
  const gr = k => editar ? ` data-ed="general:${k}" data-nombre="${k.replace(/_/g, ' ')}"` : '';
  const ad = k => editar ? ` data-add="${k}"` : '';
  const abs = u => /^https?:/.test(u) ? u : dominio + u;
  const ext = u => /^#/.test(u) ? '' : ' target="_blank" rel="noopener"';
  const tit = 'Claudio Arriagada · Ingeniero Agrónomo · Berries, frutales y riego';
  const charlas = L('charlas').sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0);
  const estacion = (() => { const m = new Date().getMonth(); return m === 11 || m < 2 ? 'verano' : m < 5 ? 'otono' : m < 8 ? 'invierno' : 'primavera'; })();
  const charla = c => `<li${ed('charlas', c)}${c.foto ? ' class="cf"' : ''}>${c.foto ? `<img src="${e(c.foto)}" alt="" loading="lazy" decoding="async">` : ''}<div><span>${mesAno(c.fecha)}</span><b>${c.enlace ? `<a${esVideo(c.enlace) ? ` data-video="${e(c.titulo)}"` : ''} href="${e(c.enlace)}"${ext(c.enlace)}>${e(c.titulo)}</a>` : e(c.titulo)}</b><span>${e(c.lugar)}</span></div></li>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Person', name: 'Claudio Arriagada Bustamante', jobTitle: 'Ingeniero Agrónomo', alumniOf: 'Universidad Austral de Chile', workLocation: ['Región del Biobío, Chile', 'Región de La Araucanía, Chile', 'Región de Los Ríos, Chile', 'Región de Los Lagos, Chile'].map(name => ({ '@type': 'Place', name })), url: dominio + '/', image: abs(g.retrato), telephone: g.telefono, email: g.correo, knowsAbout: ['Frambuesas', 'Arándanos', 'Avellano europeo', 'Maqui', 'Riego tecnificado', 'Fertirriego', 'Viveros', 'Manejo agroecológico'] };
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${tit}</title>
<meta name="description" content="${e(g.bajada)}">
<link rel="canonical" href="${dominio}/">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_CL">
<meta property="og:title" content="Claudio Arriagada · Ingeniero Agrónomo">
<meta property="og:description" content="${e(g.bajada)}">
<meta property="og:url" content="${dominio}/">
<meta property="og:image" content="${dominio}/img/subidas/portada-ancha.jpg">
<meta name="theme-color" content="#14532D">
<link rel="icon" href="/assets/icono.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Besley:wght@500..800&family=Hanken+Grotesk:wght@400..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/nueva.css?v=${v}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body${editar ? ' class="editando"' : ''}>
<a class="salta" href="#servicios">Ir al contenido</a>
<header class="top"><nav class="w" aria-label="Principal"><a class="marca" href="#inicio">Claudio Arriagada</a>
<button class="mb" type="button" aria-expanded="false" aria-controls="menu">Menú</button>
<div class="lk" id="menu"><a href="#servicios">Servicios</a><a href="#proyectos">Proyectos</a><a href="#charlas">Charlas</a><a href="#videos">Videos</a><a href="#material">Material</a><a href="#sobre-mi">Sobre mí</a><a class="btn" href="#contacto">Contacto</a></div></nav></header>
<main>
<section class="hero" id="inicio">
<div class="w cab"${gr('portada')}><h1>${e(g.titular)}</h1><div><p>${e(g.bajada)}</p><a class="btn" href="#contacto">Agenda una visita</a></div></div>
<div class="tem" role="group" aria-label="El año del huerto, por estación">${d.temporadas.map(t => { const on = t.id === estacion; return `
<article class="${t.id}${on ? ' on' : ''}"${ed('temporadas', t)}><picture>${t.foto_tel ? `<source media="(max-width:900px)" srcset="${e(t.foto_tel)}">` : ''}<img src="${e(t.foto)}" alt="" decoding="async"></picture>
<button type="button" aria-expanded="${on}" aria-controls="t-${t.id}">${e(t.nombre)}</button>
<div class="ficha" id="t-${t.id}"><p class="me">${e(t.nombre)}, ${e((t.meses || '').toLowerCase())}</p><h2>${e(t.labor)}</h2><p>${e(t.texto)}</p>${t.enlace && t.boton ? `<a href="${e(t.enlace)}">${e(t.boton)}</a>` : ''}</div></article>`; }).join('')}
</div></section>

<section class="cif w" aria-label="Experiencia"><dl>${d.cifras.map(c => `<div${ed('cifras', c)}><dt>${e(c.numero)}</dt><dd>${e(c.texto)}</dd></div>`).join('')}</dl></section>

<section id="servicios" class="serv"><img src="${e(g.foto_servicios)}" alt="" loading="lazy" decoding="async"${gr('foto_servicios')}>
<div><h2${ad('servicios')}>En qué te puedo ayudar</h2><ul>${L('servicios').map(s => `<li${ed('servicios', s)}><h3><a href="#contacto" data-servicio="${e(s.titulo)}">${e(s.titulo)}</a></h3><p>${e(s.descripcion)}</p></li>`).join('')}</ul></div></section>

<section id="proyectos" class="proy w"><h2${ad('proyectos')}>Proyectos</h2>
<div class="vis">${L('proyectos').map((p, i) => `<article${i ? '' : ' class="on"'}><h3${ed('proyectos', p)}><button type="button" aria-expanded="${!i}" aria-controls="p-${p.id}"><img class="mini" src="${e(p.foto)}" alt="" loading="lazy" decoding="async"><span>${e(p.titulo)}</span><small>${e(p.comuna)}</small></button></h3>
<div class="det" id="p-${p.id}"><img src="${e(p.foto)}" alt="${e(p.titulo)}" loading="lazy" decoding="async"><p>${p.cultivo ? `<b>${e(p.cultivo)}.</b> ` : ''}${e(p.resumen)}</p>${p.enlace ? (esVideo(p.enlace) ? `<a class="mas" data-video="${e(p.titulo)}" href="${e(p.enlace)}" target="_blank" rel="noopener">Ver el video</a>` : `<a class="mas" href="${e(p.enlace)}"${ext(p.enlace)}>Visitar el sitio</a>`) : ''}</div></article>`).join('')}</div></section>

${L('huerto').length ? `<section class="hue"><div class="w"${gr('titulo_huerto')}><h2>${e(g.huerto_titulo)}</h2><p>${e(g.huerto_texto)}</p></div>
<ol>${L('huerto').map(x => `<li${ed('huerto', x)}><img src="${e(x.foto)}" alt="${e(x.texto)}" width="900" height="900" loading="lazy" decoding="async"><b>${e(x.fecha)}</b><span>${e(x.texto)}</span></li>`).join('')}</ol></section>` : ''}

<section id="charlas" class="cha"><img src="${e(g.foto_charlas)}" alt="Claudio Arriagada en una charla con agricultores" loading="lazy" decoding="async"${gr('foto_charlas')}>
<div><h2${ad('charlas')}>Charlas y prensa</h2><ul>${charlas.slice(0, 5).map(charla).join('')}</ul>${charlas.length > 5 ? `<details${editar ? ' open' : ''}><summary>Ver las anteriores y la prensa</summary><ul>${charlas.slice(5).map(charla).join('')}</ul></details>` : ''}
<p class="inv">¿Organizas un día de campo o una capacitación? <a href="#contacto" data-servicio="Poda y capacitación en terreno">Invítame a exponer</a></p></div></section>

${L('videos').length || editar ? `<section id="videos" class="vid"><div class="w"><h2${ad('videos')}>Aprende a podar y plantar en video</h2>
<ul class="n${L('videos').length}">${L('videos').map(x => `<li${ed('videos', x)}><a data-video="${e(x.titulo)}" href="${e(x.enlace)}" target="_blank" rel="noopener"><span class="th">${x.foto ? `<img src="${e(x.foto)}" alt="" loading="lazy" decoding="async">` : ''}${PLAY}</span><b>${e(x.titulo)}</b><span>${x.duracion ? e(x.duracion) + ' min' : ''}</span></a></li>`).join('')}</ul></div></section>` : ''}

${L('material').length || editar ? `<section id="material" class="mat w"><div><h2${ad('material')}>Material para descargar</h2><p>Guías que uso en terreno con productores, gratis y en PDF. Las dosis son de referencia: ajústalas con tu análisis de suelo.</p></div>
<ul>${L('material').map(m => `<li${ed('material', m)}><a href="${e(m.archivo)}" target="_blank" rel="noopener">${m.foto ? `<img src="${e(m.foto)}" alt="" loading="lazy" decoding="async">` : ''}<b>${e(m.titulo)}</b><span>${e(m.resumen)}</span><small>PDF${m.detalle ? ', ' + e(m.detalle) : ''}</small></a></li>`).join('')}</ul></section>` : ''}

<section id="sobre-mi" class="yo"><div class="tx"><h2${gr('sobre_mi')}>Sobre mí</h2>
${g.sobre_mi.split(/\n\s*\n|\n/).filter(p => p.trim()).map(p => `<p>${e(p.trim()).replace('Volcanes Patagonia SpA', '<a href="https://volcanespatagonia.cl/" target="_blank" rel="noopener">Volcanes Patagonia SpA</a>')}</p>`).join('')}
<details${editar ? ' open' : ''}><summary${ad('trayectoria')}>Ver mi trayectoria completa</summary><ul class="tray"${editar ? ad('trayectoria') : ''}>${L('trayectoria').map(t => `<li${ed('trayectoria', t)}><span>${e(t.periodo)}</span><b>${t.enlace ? `<a href="${e(t.enlace)}"${ext(t.enlace)}>${e(t.lugar)}</a>` : e(t.lugar)}</b><span>${e(t.cargo)}</span></li>`).join('')}</ul></details></div>
<img src="${e(g.retrato)}" alt="Claudio Arriagada en terreno" loading="lazy" decoding="async"></section>

${L('ferias').length || editar ? `<section class="fer w"><h2${ad('ferias')}>Mercados y cultivos que he visitado</h2><ul>${L('ferias').map(f => `<li${ed('ferias', f)}><img src="${e(f.foto)}" alt="${e(f.texto)}, ${e(f.lugar)}" width="800" height="800" loading="lazy" decoding="async"><b>${e(f.lugar)}</b><span>${e(f.texto)}</span></li>`).join('')}</ul></section>` : ''}

<section id="contacto" class="con"><div class="w"><div class="iz"${gr('contacto')}><h2>Conversemos de tu campo</h2>
<p>${e(g.zona)}.</p>
<ol aria-label="Ciudades de norte a sur"><li style="--p:0">Los Ángeles</li><li style="--p:.32">Temuco</li><li style="--p:.585">Valdivia</li><li style="--p:.775">Osorno</li><li style="--p:1">Puerto Montt</li></ol>
<a href="https://wa.me/${wa}" target="_blank" rel="noopener">${e(g.telefono)}</a><a href="mailto:${e(g.correo)}">${e(g.correo)}</a></div>
<form id="f" data-wa="${wa}" data-correo="${e(g.correo)}">
<label for="n">Nombre<input id="n" name="Nombre" autocomplete="name" required></label>
<label for="c">Comuna del campo<input id="c" name="Comuna" placeholder="Ej. Osorno"></label>
<label for="s">Servicio<select id="s" name="Servicio"><option value="">Elige uno</option>${L('servicios').map(s => `<option>${e(s.titulo)}</option>`).join('')}<option>Otro</option></select></label>
<label for="h">Superficie aproximada<input id="h" name="Superficie" placeholder="Ej. 3 ha"></label>
<label for="m" class="full">Mensaje<textarea id="m" name="Mensaje" rows="5" required placeholder="Qué quieres plantar, en qué etapa estás, qué te preocupa"></textarea></label>
<div class="full fila"><button class="btn" type="submit" value="wa">Enviar por WhatsApp</button><button class="btn cl" type="submit" value="correo">Enviar por correo</button></div>
<p class="full nota">Se abre tu WhatsApp o tu correo con el mensaje escrito. Solo falta que lo envíes. Después visito tu campo y te propongo un plan con etapas y costo.</p></form></div></section>
</main>
<a class="wsp" href="https://wa.me/${wa}?text=Hola%20Claudio%2C%20te%20escribo%20desde%20tu%20sitio%20web." target="_blank" rel="noopener" hidden>Escríbeme por WhatsApp</a>
<footer><div class="w">© ${new Date().getFullYear()} Claudio Arriagada, ingeniero agrónomo</div></footer>
<dialog id="vd" aria-labelledby="vdt"><div class="vh"><b id="vdt"></b><button type="button" id="vx">Cerrar</button></div><div class="vf"></div></dialog>
<script src="/assets/pagina-publica.js?v=${v}"></script>
</body>
</html>`;
}
