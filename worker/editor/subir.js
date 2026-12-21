// Prepara fotos, videos y PDF en el propio teléfono y los sube por trozos.
export async function api(ruta, op = {}) {
  let r;
  try { r = await fetch('/api/' + ruta, { ...op, headers: op.cuerpo ? { 'content-type': 'application/json' } : undefined, body: op.cuerpo ? JSON.stringify(op.cuerpo) : op.body }); }
  catch { throw Object.assign(new Error('No hay conexión. Revisa la señal y prueba otra vez.'), { red: true }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'No se pudo completar'), { status: r.status });
  return d;
}

async function subir(blob, nombre, ext, avance = () => {}) {
  const { id, partes, parte } = await api('archivos', { method: 'POST', cuerpo: { nombre, ext, bytes: blob.size } });
  let url;
  for (let i = 0; i < partes; i++) {
    for (let n = 0; ; n++) {
      try { ({ url } = await api(`archivos/${id}/${i}`, { method: 'PUT', body: blob.slice(i * parte, (i + 1) * parte) })); break; }
      catch (x) { if (n >= 4 || !(x.red || x.status >= 500)) throw x; await new Promise(s => setTimeout(s, 1500 * (n + 1))); }
    }
    avance((i + 1) / partes);
  }
  return url;
}
const aBlob = (c, q = .82) => new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('No se pudo preparar la imagen')), 'image/jpeg', q));

/** Endereza, achica a 1600 px y quita la ubicación y demás datos de la foto. */
export async function foto(f, avance) {
  let im; try { im = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch { throw new Error('No pude abrir esa foto. Prueba con otra o envíala como JPG.'); }
  const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); im.close();
  return subir(await aBlob(c), f.name, 'jpg', avance);
}

export async function pdf(f, avance) {
  const lib = await import('/editor/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = '/editor/pdf.worker.min.mjs';
  let d; try { d = await lib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise; } catch { throw new Error('Ese archivo no es un PDF que se pueda abrir'); }
  const p = await d.getPage(1), v = p.getViewport({ scale: 480 / p.getViewport({ scale: 1 }).width }), c = document.createElement('canvas');
  c.width = v.width; c.height = v.height; await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
  const url = await subir(f, f.name, 'pdf', n => avance(n * .9)), portada = await subir(await aBlob(c), 'portada.jpg', 'jpg');
  return { url, foto: portada, detalle: `${d.numPages} ${d.numPages === 1 ? 'página' : 'páginas'}, ${new Date().getFullYear()}` };
}

const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const evento = (o, ok) => new Promise((si, no) => { o.addEventListener(ok, si, { once: true }); o.addEventListener('error', () => no(new Error('No pude abrir ese video. Prueba subiéndolo a YouTube y pega el enlace.')), { once: true }); });

/** Los videos livianos en MP4 suben tal cual. Los demás se convierten a 720p en el teléfono, lo que tarda lo mismo que dura el video. */
export async function video(f, avance, decir = () => {}) {
  const v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(f);
  try {
    await evento(v, 'loadeddata');
    if (!isFinite(v.duration)) { v.currentTime = 1e7; await evento(v, 'seeked'); }
    const dur = v.duration;
    if (dur > 600) throw new Error('El video dura más de 10 minutos. Súbelo a YouTube y pega el enlace.');
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k / 2) * 2; c.height = Math.round(v.videoHeight * k / 2) * 2; const x = c.getContext('2d');
    v.currentTime = Math.min(1.5, dur / 3); await evento(v, 'seeked'); x.drawImage(v, 0, 0, c.width, c.height);
    const cuadro = await aBlob(c);
    let blob = f, ext = 'mp4';
    if (f.type !== 'video/mp4' || f.size > 45e6 || f.size / dur > 6e5) {
      const tipo = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
      if (!tipo) { if (f.type !== 'video/mp4' || f.size > 150 * 1048576) throw new Error('Este teléfono no puede achicar el video. Súbelo a YouTube y pega el enlace.'); }
      else { decir('Preparando el video. Deja esta pantalla abierta.'); blob = await achicar(v, c, x, tipo, n => avance(n * .6)); ext = tipo.startsWith('video/mp4') ? 'mp4' : 'webm'; }
    }
    decir('Subiendo el video');
    const desde = blob === f ? 0 : .6, url = await subir(blob, f.name, ext, n => avance(desde + n * (1 - desde))), portada = await subir(cuadro, 'portada.jpg', 'jpg');
    return { url, foto: portada, duracion: mmss(dur) };
  } finally { URL.revokeObjectURL(v.src); v.removeAttribute('src'); }
}

async function achicar(v, c, x, tipo, avance) {
  const luz = await navigator.wakeLock?.request('screen').catch(() => null), au = new AudioContext(); await au.resume();
  const flujo = c.captureStream(30);
  try { const s = au.createMediaElementSource(v), d = au.createMediaStreamDestination(); s.connect(d); flujo.addTrack(d.stream.getAudioTracks()[0]); } catch { /* sin sonido */ }
  const r = new MediaRecorder(flujo, { mimeType: tipo, videoBitsPerSecond: 2200000, audioBitsPerSecond: 96000 }), trozos = [];
  r.ondataavailable = e => e.data.size && trozos.push(e.data);
  let sigue = true, corte;
  const oculta = () => { if (document.hidden) corte = new Error('Se interrumpió al salir de la pantalla. Prueba de nuevo y déjala abierta.'), v.pause(), v.dispatchEvent(new Event('ended')); };
  document.addEventListener('visibilitychange', oculta);
  try {
    v.currentTime = 0; await evento(v, 'seeked');
    const pinta = () => { if (!sigue) return; x.drawImage(v, 0, 0, c.width, c.height); avance(v.currentTime / v.duration); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(pinta) : requestAnimationFrame(pinta); };
    const fin = new Promise(s => v.addEventListener('ended', s, { once: true })); r.start(1000); await v.play(); pinta(); await fin;
    const alto = new Promise(s => r.onstop = s); r.stop(); await alto;
    if (corte) throw corte;
    return new Blob(trozos, { type: tipo.split(';')[0] });
  } finally { sigue = false; document.removeEventListener('visibilitychange', oculta); au.close(); luz?.release(); }
}
