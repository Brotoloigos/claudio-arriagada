// Qué se puede editar, con qué campos y en qué orden. Lo usan el editor (formularios) y el servidor (validación).
// Tipos: texto, parrafo, fecha, opcion, foto, video, pdf, enlace, fijo (se conserva, no se muestra).
export const SECCIONES = {
  charlas: { nombre: 'Charlas y prensa', uno: 'charla o nota', agregar: 'Charla, entrevista o nota de prensa', orden: 'fecha', campos: [
    { n: 'titulo', l: 'Título', t: 'texto', req: true },
    { n: 'fecha', l: 'Fecha', t: 'fecha', req: true },
    { n: 'lugar', l: 'Lugar o medio', t: 'texto', ej: 'Ej. Cooperativa Newen al Sur, Freire' },
    { n: 'foto', l: 'Foto (opcional)', t: 'foto' },
    { n: 'enlace', l: 'Enlace a la nota o al video (opcional)', t: 'enlace' },
    { n: 'tipo', l: 'Tipo', t: 'opcion', op: ['Charla', 'Ponencia', 'Presentación', 'Entrevista', 'Nota de prensa', 'Radio', 'Televisión', 'Podcast'] },
    { n: 'resumen', t: 'fijo' }] },
  proyectos: { nombre: 'Proyectos', uno: 'proyecto', agregar: 'Proyecto', campos: [
    { n: 'titulo', l: 'Nombre del proyecto', t: 'texto', req: true },
    { n: 'foto', l: 'Foto', t: 'foto', req: true },
    { n: 'cultivo', l: 'Cultivo', t: 'texto', ej: 'Ej. Frambuesas' },
    { n: 'comuna', l: 'Comuna o región', t: 'texto' },
    { n: 'resumen', l: 'Qué se hizo', t: 'parrafo', ej: 'Superficie, qué problema había, qué se hizo y qué resultado dio' },
    { n: 'enlace', l: 'Enlace a un video o página (opcional)', t: 'enlace' }] },
  videos: { nombre: 'Videos', uno: 'video', agregar: 'Video', campos: [
    { n: 'enlace', l: 'Video', t: 'video', req: true },
    { n: 'titulo', l: 'Título', t: 'texto', req: true },
    { n: 'foto', l: 'Imagen de portada', t: 'foto' },
    { n: 'duracion', l: 'Duración', t: 'texto', ej: 'Ej. 2:30' },
    { n: 'resumen', t: 'fijo' }] },
  material: { nombre: 'Material para descargar', uno: 'documento', agregar: 'Documento PDF', campos: [
    { n: 'archivo', l: 'Archivo PDF', t: 'pdf', req: true },
    { n: 'titulo', l: 'Título', t: 'texto', req: true },
    { n: 'resumen', l: 'De qué trata', t: 'texto' },
    { n: 'detalle', l: 'Páginas y año', t: 'texto', ej: 'Ej. 6 páginas, 2026' },
    { n: 'foto', l: 'Imagen de portada', t: 'foto' }] },
  ferias: { nombre: 'Ferias y visitas', uno: 'visita', agregar: 'Feria o visita', campos: [
    { n: 'foto', l: 'Foto', t: 'foto', req: true },
    { n: 'lugar', l: 'Lugar y año', t: 'texto', req: true, ej: 'Ej. Madrid, 2026' },
    { n: 'texto', l: 'Qué fue', t: 'texto' }] },
  huerto: { nombre: 'De la tierra a la cosecha', uno: 'etapa', campos: [
    { n: 'foto', l: 'Foto', t: 'foto', req: true },
    { n: 'fecha', l: 'Mes y año', t: 'texto', req: true },
    { n: 'texto', l: 'Texto', t: 'texto' }] },
  servicios: { nombre: 'Servicios', uno: 'servicio', agregar: 'Servicio', campos: [
    { n: 'titulo', l: 'Nombre del servicio', t: 'texto', req: true },
    { n: 'descripcion', l: 'Descripción', t: 'parrafo' }] },
  trayectoria: { nombre: 'Trayectoria', uno: 'cargo', agregar: 'Cargo o trabajo', campos: [
    { n: 'lugar', l: 'Empresa o institución', t: 'texto', req: true },
    { n: 'periodo', l: 'Período', t: 'texto', ej: 'Ej. 2014 – hoy' },
    { n: 'cargo', l: 'Cargo', t: 'texto' },
    { n: 'enlace', l: 'Página web (opcional)', t: 'enlace' }] },
  cifras: { nombre: 'Cifras', uno: 'cifra', fija: true, campos: [
    { n: 'numero', l: 'Número', t: 'texto', req: true },
    { n: 'texto', l: 'Texto', t: 'texto' }] },
  temporadas: { nombre: 'Las cuatro estaciones', uno: 'estación', fija: true, campos: [
    { n: 'labor', l: 'Labor principal', t: 'texto', req: true },
    { n: 'texto', l: 'Texto', t: 'parrafo' },
    { n: 'foto', l: 'Foto', t: 'foto', req: true },
    { n: 'foto_tel', l: 'Otra foto para el teléfono (opcional)', t: 'foto' },
    { n: 'boton', l: 'Texto del enlace', t: 'texto' },
    { n: 'enlace', l: 'A dónde lleva', t: 'opcion', op: ['#contacto', '#servicios', '#proyectos', '#charlas', '#videos', '#material', '#sobre-mi'] },
    { n: 'nombre', t: 'fijo' }, { n: 'meses', t: 'fijo' }] },
};

// Textos y fotos sueltos, agrupados como se editan en la página.
export const GRUPOS = {
  portada: { nombre: 'Portada', campos: [
    { n: 'titular', l: 'Frase principal', t: 'texto', req: true },
    { n: 'bajada', l: 'Texto que la acompaña', t: 'parrafo' }] },
  foto_servicios: { nombre: 'Foto de Servicios', campos: [{ n: 'foto_servicios', l: 'Foto (vertical)', t: 'foto', req: true }] },
  foto_charlas: { nombre: 'Foto grande de Charlas', campos: [{ n: 'foto_charlas', l: 'Foto', t: 'foto', req: true }] },
  titulo_huerto: { nombre: 'De la tierra a la cosecha', campos: [
    { n: 'huerto_titulo', l: 'Título', t: 'texto', req: true },
    { n: 'huerto_texto', l: 'Texto', t: 'texto' }] },
  sobre_mi: { nombre: 'Sobre mí', campos: [
    { n: 'sobre_mi', l: 'Texto (deja una línea en blanco entre párrafos)', t: 'parrafo', req: true, max: 6000 },
    { n: 'retrato', l: 'Foto', t: 'foto', req: true }] },
  contacto: { nombre: 'Contacto', campos: [
    { n: 'telefono', l: 'Teléfono con WhatsApp', t: 'texto', req: true, ej: 'Ej. +56 9 1234 5678' },
    { n: 'correo', l: 'Correo', t: 'texto', req: true },
    { n: 'zona', l: 'Zona de atención', t: 'texto' }] },
};

const enlaceOk = v => /^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test(v);
function campo(c, v) {
  if (v === undefined || v === null) return '';
  v = String(v).replace(/\r\n/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, c.max || (c.t === 'parrafo' ? 2000 : 400));
  if (['foto', 'video', 'pdf', 'enlace'].includes(c.t) && v && !enlaceOk(v)) throw new Error(`${c.l}: el enlace debe empezar con https://`);
  if (c.t === 'fecha' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('La fecha no es válida');
  if (c.t === 'opcion' && v && !c.op.includes(v)) v = '';
  return v;
}
/** Deja solo los campos conocidos, con largos y enlaces válidos. Lanza un error legible si algo no sirve. */
export function limpiar(d) {
  if (!d || typeof d !== 'object') throw new Error('Contenido vacío');
  const r = { general: {} };
  for (const g of Object.values(GRUPOS)) for (const c of g.campos) {
    r.general[c.n] = campo(c, d.general?.[c.n]);
    if (c.req && !r.general[c.n]) throw new Error(`Falta: ${g.nombre}, ${c.l.toLowerCase()}`);
  }
  const ids = new Set();
  for (const [k, s] of Object.entries(SECCIONES)) {
    if (!Array.isArray(d[k])) throw new Error(`Falta la sección ${s.nombre}`);
    if (d[k].length > 200) throw new Error(`Hay demasiados elementos en ${s.nombre}`);
    r[k] = d[k].map(x => {
      const id = String(x.id || '');
      if (!/^[a-z0-9]{2,20}$/.test(id) || ids.has(id)) throw new Error('Identificador repetido o no válido');
      ids.add(id);
      const y = { id };
      for (const c of s.campos) { const v = campo(c, x[c.n]); if (v) y[c.n] = v; if (c.req && !v) throw new Error(`Falta ${c.l.toLowerCase()} en ${s.nombre}`); }
      if (x.oculto && !s.fija) y.oculto = true;
      return y;
    });
  }
  return r;
}
