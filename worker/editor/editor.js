import { pagina } from './pagina.js';
import { SECCIONES, GRUPOS, limpiar } from './esquema.js';
import { api, foto, pdf, video } from './subir.js';

const $ = s => document.querySelector(s), marco = $('#marco'), hoja = $('#hoja');
let datos, publicado, rev, soloVer = false, ocupado = 0;
const copia = o => JSON.parse(JSON.stringify(o));
const hay = () => JSON.stringify(datos) !== JSON.stringify(publicado);
const el = (t, p = {}, ...h) => { const n = Object.assign(document.createElement(t), p); n.append(...h.filter(x => x != null)); return n; };
const decir = t => { $('#aviso').textContent = t; };

/* ---------- entrada ---------- */
function entrada(texto, clave) {
  $('#app').hidden = true; $('#entrada').hidden = false; $('#ent-texto').textContent = texto; const b = $('#ent-boton'); b.hidden = !clave;
  b.onclick = async () => {
    b.disabled = true;
    try { await api('entrar', { method: 'POST', cuerpo: { clave } }); history.replaceState(null, '', '/editar'); await iniciar(); }
    catch (x) { b.hidden = x.status === 403; $('#ent-texto').textContent = x.message; } finally { b.disabled = false; }
  };
}
async function iniciar() {
  const clave = (location.hash.match(/clave=([a-f0-9]+)/) || [])[1];
  try {
    const e = await api('estado'); datos = e.borrador; publicado = e.publicado; rev = e.rev;
    if (clave) history.replaceState(null, '', '/editar');
    $('#entrada').hidden = true; $('#app').hidden = false; decir(hay() ? 'Tienes cambios sin publicar' : 'Toca el lápiz de lo que quieras cambiar'); pintar();
  } catch (x) {
    if (x.status === 401) entrada(clave ? 'Desde aquí vas a poder cambiar textos y subir fotos, videos y documentos a tu página. Este equipo quedará autorizado.' : 'Este equipo todavía no está autorizado. Abre el enlace de invitación que te enviaron.', clave);
    else entrada(x.message);
  }
}

/* ---------- la página con lápices ---------- */
function pintar(ir) {
  const w = marco.contentWindow, y = w?.scrollY || 0;
  $('#publicar').disabled = !hay();
  marco.onload = () => { const d = marco.contentDocument; if (!soloVer) lapices(d); if (ir) d.querySelector(`[data-ed="${ir}"]`)?.scrollIntoView({ block: 'center', behavior: 'instant' }); else marco.contentWindow.scrollTo({ top: y, behavior: 'instant' }); };
  marco.srcdoc = pagina(datos, { editar: !soloVer, v: Date.now() });
}
function lapices(d) {
  d.head.append(Object.assign(d.createElement('style'), { textContent: `
  .capa{position:absolute;left:0;top:0;width:0;height:0;z-index:15}
  .capa button{position:absolute;width:44px;height:44px;border-radius:50%;border:2px solid #fff;background:#A8123A;cursor:pointer;display:grid;place-items:center;box-shadow:0 1px 6px rgba(0,0,0,.35);padding:0}
  .capa button svg{width:20px;height:20px;fill:#fff}.capa button.mas{width:max-content;white-space:nowrap;border-radius:22px;padding:0 18px;color:#fff;font:700 16px "Hanken Grotesk",sans-serif;background:#0E3F22}
  .capa button:hover{background:#7E0C2B}.capa button:focus-visible{outline:3px solid #000;outline-offset:2px}
  [data-oculto]{opacity:.42}.wsp{display:none!important}html{scroll-behavior:auto}` }));
  const capa = d.body.appendChild(Object.assign(d.createElement('div'), { className: 'capa' })), L = [];
  d.querySelectorAll('[data-ed]').forEach(n => {
    const b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Editar ${n.dataset.nombre}${n.dataset.oculto != null ? ' (oculto)' : ''}`);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.2V21h3.8L17.8 10 14 6.2 3 17.2zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8L19 8.9 20.7 7z"/></svg>';
    b.onclick = () => { const [k, id] = n.dataset.ed.split(':'); k === 'general' ? editarGrupo(id) : editar(k, id); }; capa.append(b); L.push([n, b]);
  });
  d.querySelectorAll('[data-add]').forEach(n => { const b = d.createElement('button'); b.type = 'button'; b.className = 'mas'; b.textContent = 'Agregar ' + SECCIONES[n.dataset.add].uno; b.onclick = () => editar(n.dataset.add); capa.append(b); L.push([n, b, true]); });
  const ubicar = () => {
    const w = marco.contentWindow, an = d.documentElement.clientWidth, puestos = [];
    for (const [n, b, mas] of L) {
      const r = n.getBoundingClientRect(); b.hidden = !r.width || !r.height; b.style.display = b.hidden ? 'none' : ''; if (b.hidden) continue;
      let x, y;
      if (mas) { const enLista = n.tagName === 'UL'; x = r.left; y = enLista ? r.bottom + 6 : r.top - 50; }
      else { x = Math.min(r.right, an - 6) - 48; y = r.top + (r.height < 70 ? (r.height - 44) / 2 : 6); if (n.closest('.tem') && an <= 900) x -= 40; }
      y += w.scrollY; x = Math.max(4, x); for (const p of puestos) if (Math.abs(p[0] - x) < 44 && Math.abs(p[1] - y) < 44) y = p[1] + 48;
      puestos.push([x, y]); b.style.left = x + 'px'; b.style.top = y + 'px';
    }
  };
  ubicar(); new marco.contentWindow.ResizeObserver(ubicar).observe(d.body); d.addEventListener('click', () => setTimeout(ubicar, 30)); d.addEventListener('transitionend', ubicar); d.fonts?.ready.then(ubicar);
  d.addEventListener('click', e => { if (e.target.closest('a[href]:not([href^="#"])')) { e.preventDefault(); e.stopPropagation(); } }, true);
  d.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); }, true);
}

/* ---------- guardar y publicar ---------- */
async function guardar(nuevo, ir) {
  const limpio = limpiar(nuevo);
  try { const r = await api('borrador', { method: 'PUT', cuerpo: { rev, datos: limpio } }); datos = r.borrador; rev = r.rev; decir(hay() ? 'Cambio guardado. Falta publicar.' : 'Todo está publicado'); pintar(ir); }
  catch (x) { if (x.status === 409) await iniciar(); if (x.status === 401) entrada(x.message); throw x; }
}
$('#publicar').onclick = async () => {
  const b = $('#publicar'); b.disabled = true; decir('Publicando');
  try { await api('publicar', { method: 'POST', cuerpo: { rev } }); publicado = copia(datos); decir('Publicado. Tu página ya muestra los cambios.'); }
  catch (x) { decir(x.message); if (x.status === 409) await iniciar(); } finally { b.disabled = !hay(); }
};
$('#ver').onclick = () => { soloVer = !soloVer; $('#ver').setAttribute('aria-pressed', soloVer); $('#ver').textContent = soloVer ? 'Seguir editando' : 'Ver cómo queda'; $('#agregar').hidden = soloVer; pintar(); };

/* ---------- ventana de formularios ---------- */
function abrir(titulo, cont, pie = []) { $('#hoja-t').textContent = titulo; $('#hoja-c').replaceChildren(...cont); $('#hoja-p').replaceChildren(...pie); error(); if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
function error(t) { const e = $('#hoja-e'); e.hidden = !t; e.textContent = t || ''; if (t) e.scrollIntoView({ block: 'nearest' }); }
let tocado = false;
const cerrar = () => { if (ocupado) return error('Espera a que termine de subir el archivo.'); if (tocado && !confirmo) { confirmo = true; return error('Hay cambios sin guardar. Toca Cerrar otra vez para descartarlos.'); } tocado = confirmo = false; hoja.close(); };
let confirmo = false;
$('#hoja-x').onclick = cerrar; hoja.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
$('#hoja form').addEventListener('submit', e => { e.preventDefault(); $('#hoja-p .b')?.click(); });
const boton = (t, f, c = 'c') => { const b = el('button', { type: 'button', className: c, textContent: t }); b.onclick = async () => { if (ocupado) return error('Espera a que termine de subir el archivo.'); b.disabled = true; try { await f(b); } catch (x) { error(x.message); } finally { b.disabled = false; } }; return b; };

function campos(def, x) {
  const v = { ...x }, pone = {}; tocado = confirmo = false;
  const nodos = def.filter(c => c.t !== 'fijo').map(c => {
    const cambia = z => { v[c.n] = z; tocado = true; confirmo = false; };
    if (['texto', 'parrafo', 'fecha', 'opcion', 'enlace'].includes(c.t)) {
      const i = c.t === 'parrafo' ? el('textarea', { className: c.max ? 'alto' : '' }) : c.t === 'opcion' ? el('select', {}, ...(c.n === 'enlace' ? [] : [el('option', { value: '', textContent: 'Elige uno' })]), ...c.op.map(o => el('option', { value: o, textContent: o.startsWith('#') ? { '#sobre-mi': 'Sobre mí' }[o] || o[1].toUpperCase() + o.slice(2) : o }))) : el('input', { type: c.t === 'fecha' ? 'date' : 'text', inputMode: c.t === 'enlace' ? 'url' : '' });
      i.name = c.n; i.placeholder = c.ej || (c.t === 'enlace' ? 'https://' : ''); i.value = v[c.n] || ''; i.oninput = () => { let z = i.value; if (c.t === 'enlace' && /^[\w-]+(\.[\w-]+)+/.test(z)) z = 'https://' + z; cambia(z); }; pone[c.n] = z => { i.value = z; cambia(z); };
      return el('label', {}, c.l, i);
    }
    /* foto, video o PDF */
    const caja = el('div', { className: 'campo' }), vista = el('div'), av = el('progress', { max: 1, value: 0, hidden: true }), nota = el('small', { hidden: true });
    const f = el('input', { type: 'file', name: c.n, accept: { foto: 'image/*', video: 'video/*', pdf: 'application/pdf' }[c.t] }), txt = el('span', { className: 'c' });
    const muestra = () => {
      const u = v[c.n]; txt.textContent = { foto: u ? 'Cambiar foto' : 'Elegir foto', video: u ? 'Cambiar video' : 'Subir un video', pdf: u ? 'Cambiar PDF' : 'Elegir PDF' }[c.t];
      vista.replaceChildren(...(!u ? [] : c.t === 'foto' ? [el('img', { className: 'vista', src: u, alt: 'Foto elegida' })] : c.t === 'video' && u.startsWith('/media/') ? [el('video', { className: 'vista', src: u, controls: true, playsInline: true })] : [el('a', { href: u, target: '_blank', rel: 'noopener', textContent: c.t === 'pdf' ? 'Abrir el PDF actual' : 'Abrir el video actual' })]));
    };
    f.onchange = async () => {
      const a = f.files[0]; f.value = ''; if (!a) return; error(); ocupado++; av.hidden = nota.hidden = false; av.value = 0; nota.textContent = 'Subiendo'; f.disabled = true;
      try {
        const r = c.t === 'foto' ? { url: await foto(a, n => av.value = n) } : c.t === 'pdf' ? await pdf(a, n => av.value = n) : await video(a, n => av.value = n, t => nota.textContent = t);
        cambia(r.url); muestra(); for (const k of ['foto', 'duracion', 'detalle']) if (r[k] && pone[k]) pone[k](r[k]); if (pone.enlaceTexto) pone.enlaceTexto('');
      } catch (x) { error(x.message); } finally { ocupado--; av.hidden = nota.hidden = true; f.disabled = false; }
    };
    pone[c.n] = z => { cambia(z); muestra(); };
    caja.append(c.l, vista, el('div', { className: 'fila' }, el('label', { className: 'sube' }, f, txt), !c.req && c.t === 'foto' ? boton('Quitar', () => pone[c.n]('')) : null), av, nota);
    if (c.t === 'video') { const i = el('input', { type: 'text', inputMode: 'url', placeholder: 'https://youtu.be/', value: /^https/.test(v[c.n] || '') ? v[c.n] : '' }); i.oninput = () => { if (i.value.trim()) { cambia(i.value.trim()); muestra(); } }; pone.enlaceTexto = z => i.value = z; caja.append(el('label', { style: 'margin:14px 0 0' }, 'O pega un enlace de YouTube o Drive', i)); }
    muestra(); return caja;
  });
  return { v, nodos };
}
const revisar = (def, v) => { for (const c of def) if (c.req && !String(v[c.n] || '').trim()) throw new Error(`Falta: ${c.l.toLowerCase()}`); };
const listo = () => { tocado = confirmo = false; hoja.close(); };

function editar(k, id) {
  const s = SECCIONES[k], i = datos[k].findIndex(x => x.id === id), x = datos[k][i], nuevo = !x;
  const { v, nodos } = campos(s.campos, x || { fecha: s.orden ? new Date().toLocaleDateString('en-CA') : undefined, ...(k === 'charlas' ? { tipo: 'Charla' } : {}) });
  const cambiar = async (f, ir) => { const n = copia(datos); f(n[k], n); await guardar(n, ir); listo(); };
  const pie = [boton(nuevo ? 'Agregar' : 'Guardar', async () => {
    revisar(s.campos, v); const nid = id || 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    await cambiar(l => { if (nuevo) k === 'trayectoria' || k === 'servicios' ? l.push({ ...v, id: nid }) : l.unshift({ ...v, id: nid }); else l[i] = { ...v, id }; }, `${k}:${nid}`);
  }, 'b')];
  if (!nuevo && !s.fija) {
    if (!s.orden && i > 0) pie.push(boton('Mover antes', () => cambiar(l => l.splice(i - 1, 0, l.splice(i, 1)[0]), `${k}:${id}`)));
    if (!s.orden && i < datos[k].length - 1) pie.push(boton('Mover después', () => cambiar(l => l.splice(i + 1, 0, l.splice(i, 1)[0]), `${k}:${id}`)));
    pie.push(boton(x.oculto ? 'Mostrar en la página' : 'Ocultar', () => cambiar(l => { x.oculto ? delete l[i].oculto : l[i].oculto = true; }, `${k}:${id}`)));
    let seguro = false; pie.push(boton('Eliminar', async b => { if (!seguro) { seguro = true; b.textContent = 'Sí, eliminar'; return; } await cambiar(l => l.splice(i, 1)); }, 'c peligro'));
  }
  abrir(nuevo ? `Agregar ${s.uno}` : `Editar ${s.uno}`, nodos, pie);
}
function editarGrupo(g) {
  const G = GRUPOS[g], { v, nodos } = campos(G.campos, datos.general);
  abrir(G.nombre, nodos, [boton('Guardar', async () => { revisar(G.campos, v); const n = copia(datos); n.general = v; await guardar(n, `general:${g}`); listo(); }, 'b')]);
}
const opcion = (t, d, f) => el('li', {}, (() => { const b = el('button', { type: 'button' }, t, d ? el('small', { textContent: d }) : null); b.onclick = async () => { try { await f(); } catch (x) { error(x.message); } }; return b; })());
$('#agregar').onclick = () => { tocado = false; abrir('¿Qué quieres agregar?', [el('ul', { className: 'opciones' }, ...Object.entries(SECCIONES).filter(([, s]) => s.agregar).map(([k, s]) => opcion(s.agregar, '', () => editar(k))))]); };

const cuando = f => new Date(f).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
$('#mas').onclick = () => { tocado = false; abrir('Más opciones', [el('ul', { className: 'opciones' },
  opcion('Ver mi página', 'Abre la página como la ven todos', () => window.open('/', '_blank')),
  opcion('Volver a una versión anterior', 'Cada vez que publicas se guarda la que había', versiones),
  hay() ? opcion('Descartar lo que no he publicado', 'Deja el editor igual a la página', async () => { await guardar(copia(publicado)); listo(); }) : null,
  opcion('Autorizar otro equipo', 'Crea un enlace para tu computador u otro teléfono', equipos),
  opcion('Espacio usado', '', async () => { const e = await api('archivos'); abrir('Espacio usado', [el('p', { textContent: `Llevas ${Math.round(e.usado / 1048576)} MB de ${Math.round(e.tope / 1048576)} MB en archivos subidos.` }), el('progress', { max: e.tope, value: e.usado }), el('p', { className: 'nota', textContent: 'Los videos largos conviene subirlos a YouTube y pegar el enlace.' })]); }))]); };
async function versiones() {
  const l = await api('versiones');
  abrir('Versiones anteriores', l.length ? [el('p', { className: 'nota', style: 'margin:0 0 8px', textContent: 'Al elegir una la ves aquí primero. La página cambia solo cuando publicas.' }), el('ul', { className: 'lista' }, ...l.map(x => el('li', {}, el('span', {}, cuando(x.fecha), el('small', { textContent: x.quien ? `Reemplazada por ${x.quien}` : '' })), boton('Usar esta', async () => { await guardar(await api('versiones/' + x.id)); listo(); }))))] : [el('p', { textContent: 'Todavía no hay versiones anteriores. Aparecerán cuando publiques cambios.' })]);
}
async function equipos() {
  const l = await api('equipos'), n = el('input', { type: 'text', value: '', placeholder: 'Ej. Computador de la casa' }), sale = el('div');
  abrir('Equipos autorizados', [el('ul', { className: 'lista' }, ...l.map(q => el('li', {}, el('span', {}, q.nombre + (q.yo ? ' (este equipo)' : ''), el('small', { textContent: 'Último uso: ' + cuando(q.visto) })), boton(q.yo ? 'Salir' : 'Quitar', async () => { await api('equipos/' + q.id, { method: 'DELETE' }); if (q.yo) { listo(); await iniciar(); } else await equipos(); }, 'c peligro')))),
    el('label', {}, 'Nombre del equipo nuevo', n), sale], [boton('Crear enlace', async () => {
      const { enlace } = await api('invitaciones', { method: 'POST', cuerpo: { nombre: n.value.trim() || 'Equipo nuevo' } });
      const i = el('input', { type: 'text', readOnly: true, value: enlace }); sale.replaceChildren(el('label', {}, 'Ábrelo en el otro equipo. Sirve una sola vez y vence en 7 días.', i)); i.select();
      if (navigator.share) await navigator.share({ title: 'Editar mi página', url: enlace }).catch(() => {}); else await navigator.clipboard?.writeText(enlace).then(() => { decir('Enlace copiado'); }, () => {});
    }, 'b')]);
}
addEventListener('beforeunload', e => { if (ocupado || tocado && hoja.open) e.preventDefault(); });
iniciar();
