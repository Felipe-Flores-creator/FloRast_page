import { PASOS, RECETAS, ERRORES, LIMITES } from './aprender.js';
import { fuenteGitHub, enlaceNuevo } from './github.js';

// En GitHub Pages el sitio vive en una subcarpeta y los datos son issues. El empaquetado agrega esta etiqueta.
const RAIZ = new URL('.', import.meta.url).pathname.slice(0, -1);
const REPO = document.querySelector('meta[name="github-repo"]')?.content;
const leerGitHub = REPO && fuenteGitHub(REPO);
const urlImagen = (x) => (x.startsWith('https:') ? x : `/imagen/${x}`);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Crea elementos. Todo texto entra como texto, nunca como HTML.
function h(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'color') e.style.setProperty('--c', `var(--${v})`);
    else e.setAttribute(k, v === true ? '' : (k === 'href' || k === 'src') && v[0] === '/' ? RAIZ + v : v);
  }
  e.append(...hijos.flat().filter((x) => x != null && x !== false));
  return e;
}

const CATS = {
  resultado: { n: 'Resultado', p: 'Resultados', b: 'Muestra un resultado', d: 'Un mapa, un mosaico o una medición, con sus imágenes.', ph: '¿Qué hiciste, con qué datos y qué obtuviste? Si algo no salió bien, cuéntalo también.' },
  duda: { n: 'Duda', p: 'Dudas', b: 'Pregunta', d: 'Cómo instalarla, qué función usar, por qué no corre.', ph: '¿Qué intentas hacer y dónde te quedaste? Pega el código que probaste.' },
  bug: { n: 'Bug', p: 'Bugs', b: 'Reporta un bug', d: 'Qué hiciste, qué esperabas y qué pasó.', ph: 'Qué hice:\n\nQué esperaba:\n\nQué pasó (mensaje completo del error):' },
  critica: { n: 'Crítica', p: 'Críticas', b: 'Critica', d: 'Lo que sobra, lo que falta o lo que otra herramienta hace mejor.', ph: '¿Qué no te convence y cómo te afectó? Mientras más concreto, más fácil de corregir.' },
  discusion: { n: 'Discusión', p: 'Discusiones', b: 'Abre una discusión', d: 'Métodos, comparaciones, GDAL, QGIS, GeoIA.', ph: '¿Qué tema quieres poner sobre la mesa?' },
  idea: { n: 'Idea', p: 'Ideas', b: 'Propón una idea', d: 'Una función nueva o una forma más simple de usarla.', ph: '¿Qué te gustaría que hiciera FloRast y para qué lo usarías?' },
  novedad: { n: 'Novedad', p: 'Novedades', b: 'Novedad', d: '', ph: '¿Qué cambió en esta versión?' },
};
const ESTADO = { abierto: 'Abierto', revision: 'En revisión', resuelto: 'Resuelto' };

let yo = null;
let alEntrar = null;
const filtro = { categoria: '', buscar: '', orden: 'actividad', pagina: 0 };

async function api(ruta, metodo = 'GET', cuerpo) {
  if (leerGitHub) return leerGitHub(ruta);
  const op = { method: metodo, headers: {} };
  if (cuerpo instanceof Blob) op.body = cuerpo;
  else if (cuerpo) { op.body = JSON.stringify(cuerpo); op.headers['Content-Type'] = 'application/json'; }
  let r;
  try { r = await fetch('/api' + ruta, op); } catch { throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && yo) ponerUsuario(null);
    throw new Error(d.error || 'Algo falló. Intenta de nuevo.');
  }
  return d;
}

let relojAviso;
function avisar(t) {
  $('#aviso').textContent = t;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => { $('#aviso').textContent = ''; }, 3800);
}
async function copiar(t) {
  try { await navigator.clipboard.writeText(t); avisar('Copiado'); } catch { avisar('No se pudo copiar. Selecciona el texto a mano.'); }
}

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
function hace(ms) {
  const s = (ms - Date.now()) / 1000;
  for (const [u, n] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(s) >= n) return rtf.format(Math.trunc(s / n), u);
  }
  return 'recién';
}
const fecha = (ms) => h('time', { datetime: new Date(ms).toISOString(), title: new Date(ms).toLocaleString('es') }, hace(ms));

// Texto con bloques ```código```, `código` y enlaces.
function enriquecer(t) {
  const caja = h('div', { class: 'texto' });
  t.split(/```(?:[a-z]*\n)?([\s\S]*?)```/).forEach((parte, i) => {
    if (i % 2) return caja.append(h('pre', { tabindex: 0 }, h('code', {}, parte.replace(/\n$/, ''))));
    for (const par of parte.split(/\n{2,}/)) {
      if (!par.trim()) continue;
      const p = h('p');
      par.trim().split(/(`[^`\n]+`|https?:\/\/[^\s<>"'`]+)/).forEach((x, j) => {
        if (!(j % 2)) p.append(x);
        else if (x[0] === '`') p.append(h('code', {}, x.slice(1, -1)));
        else {
          const fin = x.match(/[.,;:!?)]+$/)?.[0] ?? '';
          const url = x.slice(0, x.length - fin.length);
          p.append(h('a', { href: url, rel: 'nofollow ugc noopener', target: '_blank' }, url), fin);
        }
      });
      caja.append(p);
    }
  });
  return caja;
}

const firma = (x) => [h('b', {}, x.alias), x.autorAdmin && h('span', { class: 'creador' }, 'Equipo FloRast')];

/* ---------- Diálogos y cuenta ---------- */
$$('dialog').forEach((d) => d.addEventListener('click', (e) => {
  if (e.target.closest('[data-cerrar]') || (e.target === d && d.id === 'dlg-foto')) d.close();
}));

function enviar(form, fn) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('[type=submit]', form);
    const err = $('.error', form);
    if (b.disabled) return;
    b.disabled = true; err.textContent = '';
    try { await fn(); } catch (x) { err.textContent = x.message; } finally { b.disabled = false; }
  });
}

function ponerUsuario(u) {
  yo = u;
  $('#btn-cuenta').textContent = u ? u.alias : 'Entrar';
  $('#btn-admin').textContent = u?.admin ? 'Ver reportes' : 'Administrar';
}
function conAlias(fn) {
  if (yo || REPO) return fn();
  alEntrar = fn;
  $$('#dlg-entrar .error').forEach((e) => { e.textContent = ''; });
  $('#dlg-entrar').showModal();
}
$('#dlg-entrar').addEventListener('close', () => { if (!yo) alEntrar = null; });
function entrado(u) {
  ponerUsuario(u);
  $('#dlg-entrar').close();
  $('#f-alias').reset(); $('#f-codigo').reset();
}
function seguir() { const f = alEntrar; alEntrar = null; f?.(); }

enviar($('#f-alias'), async () => {
  const d = await api('/usuarios', 'POST', { alias: $('#e-alias').value, web: $('#e-web').value });
  entrado(d.usuario);
  $('#codigo').textContent = d.codigo;
  $('#dlg-codigo').showModal();
});
$('#dlg-codigo').addEventListener('close', () => { $('#codigo').textContent = ''; seguir(); });
$('#copiar-codigo').onclick = () => copiar($('#codigo').textContent);
enviar($('#f-codigo'), async () => {
  entrado((await api('/entrar', 'POST', { codigo: $('#e-codigo').value.trim() })).usuario);
  if (alEntrar) seguir(); else mostrar();
});

let alPreguntar = null;
function preguntar({ titulo, detalle = '', etiqueta, tipo = 'text', ok }, fn) {
  $('#t-pregunta').textContent = titulo;
  $('#d-pregunta').textContent = detalle;
  $('#l-pregunta').textContent = etiqueta || '';
  $('#l-pregunta').hidden = $('#i-pregunta').hidden = !etiqueta;
  $('#i-pregunta').type = tipo; $('#i-pregunta').value = '';
  $('#ok-pregunta').textContent = ok;
  $('#f-pregunta .error').textContent = '';
  alPreguntar = fn;
  $('#dlg-pregunta').showModal();
}
enviar($('#f-pregunta'), async () => { await alPreguntar($('#i-pregunta').value); $('#dlg-pregunta').close(); });

$('#btn-cuenta').onclick = () => (yo
  ? preguntar({ titulo: `Eres ${yo.alias}`, detalle: 'Si cierras la sesión, necesitarás tu código para volver a entrar.', ok: 'Cerrar sesión' }, async () => {
    await api('/salir', 'POST'); ponerUsuario(null); mostrar();
  })
  : conAlias(() => mostrar()));
$('#btn-normas').onclick = () => $('#dlg-normas').showModal();
$('#btn-admin').onclick = () => conAlias(() => (yo.admin ? ir('/reportes')
  : preguntar({ titulo: 'Administrar la comunidad', detalle: 'La clave la define quien publica el sitio.', etiqueta: 'Clave', tipo: 'password', ok: 'Entrar' }, async (clave) => {
    ponerUsuario((await api('/admin', 'POST', { clave })).usuario); avisar('Ahora administras la comunidad'); mostrar();
  })));

/* ---------- Imágenes ---------- */
// Se reduce en el navegador: pesa menos y se pierden los metadatos (GPS incluido).
async function reducir(archivo) {
  if (/tiff?$/i.test(archivo.type) || /\.tiff?$/i.test(archivo.name)) throw new Error('Los navegadores no muestran GeoTIFF. Exporta la vista desde QGIS como PNG o JPG.');
  let bmp;
  try { bmp = await createImageBitmap(archivo); } catch { throw new Error(`No se pudo leer ${archivo.name}. Usa JPG, PNG o WebP.`); }
  let lado = 1800;
  for (let i = 0; i < 6; i++) {
    const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
    const c = h('canvas', { width: Math.max(1, Math.round(bmp.width * k)), height: Math.max(1, Math.round(bmp.height * k)) });
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    const q = 0.88 - i * 0.06;
    let b = await new Promise((r) => c.toBlob(r, 'image/webp', q));
    if (b?.type !== 'image/webp') b = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
    if (b && b.size < 950_000) return b;
    lado *= 0.85;
  }
  throw new Error('La imagen pesa demasiado, incluso reducida.');
}

let nSubida = 0;
function subida(zona, form) {
  const id = `archivos-${++nSubida}`;
  let fotos = [];
  let pendientes = 0;
  const err = $('.error', form);
  const minis = h('div', { class: 'fila' });
  const entrada = h('input', { type: 'file', id, accept: 'image/jpeg,image/png,image/webp', multiple: true });
  const estado = h('span', {}, 'o arrástralas y pégalas aquí. Hasta 4.');
  const caja = h('div', { class: 'subida' }, minis, h('div', {}, entrada, h('label', { for: id }, 'Agregar imágenes'), ' ', estado));
  zona.replaceChildren(caja);
  const pintar = () => minis.replaceChildren(...fotos.map((f, i) => h('div', { class: 'mini' }, h('img', { src: f.url, alt: `Imagen ${i + 1}` }),
    h('button', { type: 'button', 'aria-label': `Quitar imagen ${i + 1}`, onclick: () => { URL.revokeObjectURL(f.url); fotos = fotos.filter((x) => x !== f); pintar(); } }, '×'))));
  async function agregar(lista) {
    err.textContent = '';
    for (const a of lista) {
      if (fotos.length + pendientes >= 4) { err.textContent = 'Máximo 4 imágenes.'; break; }
      pendientes++; estado.textContent = 'Subiendo…';
      try {
        const b = await reducir(a);
        const { id: img } = await api('/imagenes', 'POST', b);
        fotos.push({ id: img, url: URL.createObjectURL(b) }); pintar();
      } catch (x) { err.textContent = x.message; }
      pendientes--;
    }
    estado.textContent = 'o arrástralas y pégalas aquí. Hasta 4.';
  }
  entrada.onchange = () => { agregar([...entrada.files]); entrada.value = ''; };
  caja.ondragover = (e) => { e.preventDefault(); caja.classList.add('encima-de'); };
  caja.ondragleave = () => caja.classList.remove('encima-de');
  caja.ondrop = (e) => { e.preventDefault(); caja.classList.remove('encima-de'); agregar([...e.dataTransfer.files]); };
  form.addEventListener('paste', (e) => {
    const f = [...e.clipboardData.files];
    if (f.length && zona.contains(caja)) { e.preventDefault(); agregar(f); }
  });
  return {
    ids() { if (pendientes) throw new Error('Espera a que terminen de subir las imágenes.'); return fotos.map((f) => f.id); },
    vaciar() { fotos.forEach((f) => URL.revokeObjectURL(f.url)); fotos = []; pintar(); },
  };
}

function galeria(ids, titulo) {
  return ids.length > 0 && h('div', { class: 'fotos' }, ids.map((id, i) => {
    const alt = `Imagen ${i + 1} de ${titulo}`;
    return h('button', { type: 'button', 'aria-label': `Ampliar imagen ${i + 1}`, onclick: () => {
      Object.assign($('#dlg-foto img'), { src: urlImagen(id), alt }); $('#dlg-foto').showModal();
    } }, h('img', { src: urlImagen(id), alt, loading: 'lazy' }));
  }));
}

/* ---------- Publicar ---------- */
let catNueva = 'resultado';
const fotosTema = subida($('#dlg-publicar [data-subida]'), $('#f-publicar'));
function pintarCats() {
  const claves = Object.keys(CATS).filter((k) => k !== 'novedad' || yo?.admin);
  $('#cat-publicar').replaceChildren(...claves.map((k) => h('button', {
    type: 'button', role: 'radio', 'aria-checked': String(k === catNueva), color: k, onclick: () => { catNueva = k; pintarCats(); $('#cat-publicar [aria-checked=true]').focus(); },
  }, CATS[k].n)));
  $('#p-texto').placeholder = CATS[catNueva].ph;
}
function publicar(cat = 'resultado', titulo = '') {
  conAlias(() => {
    catNueva = cat; pintarCats();
    if (titulo) $('#p-titulo').value = titulo;
    $('#f-publicar .error').textContent = '';
    $('#dlg-publicar').showModal();
    $('#p-titulo').focus();
  });
}
$('#btn-publicar').onclick = () => publicar(filtro.categoria && filtro.categoria !== 'novedad' ? filtro.categoria : 'resultado');
document.addEventListener('click', (e) => { const b = e.target.closest('[data-publicar]'); if (b) publicar(b.dataset.publicar, b.dataset.titulo); });
enviar($('#f-publicar'), async () => {
  if (REPO) {
    const titulo = $('#p-titulo').value.trim(); const texto = $('#p-texto').value.trim();
    if (titulo.length < 5) throw new Error('Escribe al menos 5 caracteres en el título.');
    if (texto.length < 10) throw new Error('Escribe al menos 10 caracteres en el texto.');
    const d = enlaceNuevo(REPO, { categoria: catNueva, titulo, texto, version: $('#p-version').value.trim() });
    if (d.copiar) await copiar(d.copiar);
    open(d.url, '_blank', 'noopener');
    $('#dlg-publicar').close();
    return avisar('Termina en GitHub: agrega tus imágenes y publica');
  }
  const { id } = await api('/temas', 'POST', {
    categoria: catNueva, titulo: $('#p-titulo').value, texto: $('#p-texto').value, version: $('#p-version').value, imagenes: fotosTema.ids(),
  });
  $('#f-publicar').reset(); fotosTema.vaciar();
  $('#dlg-publicar').close();
  ir(`/tema/${id}`);
});

/* ---------- Lista ---------- */
$('#bloques').append(...Object.entries(CATS).filter(([k]) => k !== 'novedad').map(([k, c]) =>
  h('button', { type: 'button', color: k, 'data-publicar': k }, h('b', {}, c.b), h('span', {}, c.d))));

function pintarFiltros(conteo) {
  const total = Object.values(conteo).reduce((a, b) => a + b, 0);
  const uno = (k, n, cant) => h('button', { type: 'button', 'aria-pressed': String(filtro.categoria === k), color: k || null, onclick: () => { filtro.categoria = k; cargar(); } }, n, cant > 0 && h('small', {}, String(cant)));
  $('#filtros').replaceChildren(uno('', 'Todo', total), ...Object.entries(CATS).map(([k, c]) => uno(k, c.p, conteo[k] || 0)));
}
function tarjeta(t) {
  return h('article', { class: 'tarjeta', color: t.categoria },
    t.imagenes[0] && h('img', { class: 'foto', src: urlImagen(t.imagenes[0]), alt: '', loading: 'lazy' }),
    h('div', { class: 'cuerpo' },
      h('div', { class: 'meta' }, h('span', { class: 'cat' }, CATS[t.categoria].n), t.fijado && h('span', { class: 'estado' }, 'Fijado'), t.estado !== 'abierto' && h('span', { class: 'estado' }, ESTADO[t.estado])),
      h('h3', {}, h('a', { href: `/tema/${t.id}`, 'data-ruta': true }, t.titulo)),
      h('p', { class: 'extracto' }, t.texto.replace(/```[a-z]*\n?/g, '').replace(/\s+/g, ' ')),
      h('div', { class: 'meta fin' }, firma(t), fecha(t.creado), h('span', {}, cuenta(t.comentarios, 'respuesta')), t.votos > 0 && h('span', {}, `Le sirvió a ${t.votos}`))));
}
const cuenta = (n, s) => (n === 1 ? `1 ${s}` : `${n} ${s}s`);

let pedido = 0;
async function cargar(sumar = false) {
  const este = ++pedido;
  filtro.pagina = sumar ? filtro.pagina + 1 : 0;
  try {
    const d = await api('/temas?' + new URLSearchParams(filtro));
    if (este !== pedido) return;
    pintarFiltros(d.conteo);
    const lista = $('#lista');
    if (!sumar) lista.replaceChildren();
    lista.append(...d.temas.map(tarjeta));
    $('#mas').hidden = !d.mas;
    if (!lista.children.length) lista.append(vacio());
  } catch (x) {
    if (este !== pedido) return;
    if (sumar) { filtro.pagina--; return avisar(x.message); }
    $('#lista').replaceChildren(h('div', { class: 'vacio' }, h('h3', {}, 'No se pudieron cargar las conversaciones'), h('p', {}, x.message), h('button', { class: 'boton', type: 'button', onclick: () => cargar() }, 'Reintentar')));
  }
}
function vacio() {
  if (filtro.buscar) return h('div', { class: 'vacio' }, h('h3', {}, `Nada coincide con «${filtro.buscar}»`), h('p', {}, 'Prueba con otra palabra o pregúntalo directamente.'), h('button', { class: 'boton', type: 'button', 'data-publicar': 'duda', 'data-titulo': filtro.buscar }, 'Preguntarlo'));
  const c = filtro.categoria;
  if (c === 'novedad') return h('div', { class: 'vacio' }, h('h3', {}, 'Todavía no hay novedades'), h('p', {}, 'Aquí aparecerán los cambios de cada versión.'));
  return h('div', { class: 'vacio' }, h('h3', {}, c ? `Todavía no hay ${CATS[c].p.toLowerCase()}` : 'La primera conversación puede ser la tuya'),
    h('p', {}, c ? CATS[c].d : 'Nadie ha publicado todavía. Cuenta para qué usas FloRast, qué te costó o qué mapa lograste.'),
    h('button', { class: 'boton', type: 'button', 'data-publicar': c || 'discusion' }, c ? CATS[c].b : 'Empezar'));
}
$('#mas').onclick = () => cargar(true);
$('#orden').onchange = (e) => { filtro.orden = e.target.value; cargar(); };
let relojBusca;
$('#buscar').oninput = (e) => { clearTimeout(relojBusca); relojBusca = setTimeout(() => { filtro.buscar = e.target.value.trim(); cargar(); }, 250); };
$('#buscador').onsubmit = (e) => e.preventDefault();

/* ---------- Tema ---------- */
function editorTexto(texto, ruta) {
  const area = h('textarea', { rows: 7, 'aria-label': 'Editar texto', maxlength: 10000 });
  area.value = texto;
  const f = h('form', { class: 'editor', novalidate: true }, area, h('p', { class: 'error', role: 'alert' }), h('div', { class: 'fila' },
    h('button', { class: 'boton', type: 'submit' }, 'Guardar'), h('button', { class: 'boton fantasma', type: 'button', onclick: mostrar }, 'Cancelar')));
  enviar(f, async () => { await api(ruta, 'PATCH', { texto: area.value }); await mostrar(); });
  return f;
}
function reportar(tema, comentario) {
  conAlias(() => preguntar({ titulo: 'Reportar', detalle: 'Lo revisará quien administra la comunidad.', etiqueta: '¿Qué problema tiene?', ok: 'Enviar reporte' }, async (motivo) => {
    await api('/reportes', 'POST', { tema, comentario, motivo }); avisar('Reporte enviado');
  }));
}
function acciones(x, ruta, tema, comentario, alBorrar) {
  if (REPO) return [h('a', { class: 'enlace', href: x.url, target: '_blank', rel: 'noopener' }, 'Editar o reportar en GitHub')];
  const enlace = (t, fn) => h('button', { type: 'button', class: 'enlace', onclick: fn }, t);
  return [
    x.mio && enlace('Editar', (e) => { const c = e.target.closest('[data-item]'); const t = $('.texto', c); if (t) { const f = editorTexto(x.texto, ruta); t.replaceWith(f); $('textarea', f).focus(); } }),
    (x.mio || yo?.admin) && enlace('Borrar', () => preguntar({ titulo: '¿Borrar esto?', detalle: comentario ? 'El comentario se borra para siempre.' : 'Se borra para siempre, con sus imágenes y todas las respuestas.', ok: 'Borrar' }, async () => { await api(ruta, 'DELETE'); alBorrar(); })),
    !x.mio && enlace('Reportar', () => reportar(tema, comentario)),
  ];
}

async function verTema(id, vista) {
  const { tema: t, comentarios } = await api(`/temas/${id}`);
  document.title = `${t.titulo} · Comunidad FloRast`;
  const cambiar = (c) => async () => { try { await api(`/temas/${id}`, 'PATCH', c); await mostrar(); } catch (x) { avisar(x.message); } };
  const conEstado = ['bug', 'duda', 'critica', 'idea'].includes(t.categoria);
  const textoVoto = () => (t.votos ? `Me sirvió · ${t.votos}` : 'Me sirvió');
  const voto = h('button', { type: 'button', class: 'boton fantasma', 'aria-pressed': String(t.votado), onclick: () => conAlias(async () => {
    try { Object.assign(t, await api(`/temas/${id}/voto`, 'POST')); voto.textContent = textoVoto(); voto.setAttribute('aria-pressed', String(t.votado)); } catch (x) { avisar(x.message); }
  }) }, textoVoto());

  const area = h('textarea', { id: 'c-texto', rows: 5, maxlength: 5000, placeholder: 'Responde, corrige o cuenta cómo te fue a ti.' });
  const zona = h('div');
  const form = h('form', { class: 'editor', novalidate: true }, h('label', { for: 'c-texto' }, h('h3', {}, 'Tu respuesta')), area, zona, h('p', { class: 'error', role: 'alert' }),
    h('div', {}, h('button', { class: 'boton grande', type: 'submit' }, 'Responder')));
  const fotos = subida(zona, form);
  enviar(form, async () => {
    const datos = { texto: area.value, imagenes: fotos.ids() };
    const mandar = async () => { await api(`/temas/${id}/comentarios`, 'POST', datos); await mostrar(); avisar('Respuesta publicada'); };
    if (yo) await mandar(); else conAlias(() => mandar().catch((x) => { $('.error', form).textContent = x.message; }));
  });
  const enGitHub = REPO && h('div', { class: 'editor' }, h('h3', {}, 'Tu respuesta'), h('p', { class: 'intro' }, 'Se escribe en GitHub, con tu cuenta. Ahí puedes pegar o arrastrar imágenes.'),
    h('div', {}, h('a', { class: 'boton grande', href: `${t.url}#issue-comment-box`, target: '_blank', rel: 'noopener' }, 'Responder en GitHub')));
  // Subir una imagen exige alias, así que se pide antes de abrir el selector.
  $('input[type=file]', zona).addEventListener('click', (e) => { if (!yo) { e.preventDefault(); conAlias(() => {}); } });

  vista.replaceChildren(
    h('a', { class: 'volver', href: '/', 'data-ruta': true }, 'Volver a la comunidad'),
    h('article', { class: 'hilo', color: t.categoria, 'data-item': true },
      h('div', { class: 'meta' }, h('span', { class: 'cat' }, CATS[t.categoria].n), t.fijado && h('span', { class: 'estado' }, 'Fijado'), conEstado && h('span', { class: 'estado' }, ESTADO[t.estado])),
      h('h1', {}, t.titulo),
      h('div', { class: 'meta' }, firma(t), fecha(t.creado), t.editado && h('span', {}, 'editado'), t.version && h('span', {}, `FloRast ${t.version}`)),
      enriquecer(t.texto), galeria(t.imagenes, t.titulo),
      h('div', { class: 'acciones' }, REPO ? h('a', { class: 'boton fantasma', href: t.url, target: '_blank', rel: 'noopener' }, t.votos ? `Me sirvió · ${t.votos}` : 'Me sirvió') : voto,
        conEstado && (t.mio || yo?.admin) && h('button', { type: 'button', class: 'enlace', onclick: cambiar({ estado: t.estado === 'resuelto' ? 'abierto' : 'resuelto' }) }, t.estado === 'resuelto' ? 'Reabrir' : 'Marcar como resuelto'),
        conEstado && yo?.admin && t.estado === 'abierto' && h('button', { type: 'button', class: 'enlace', onclick: cambiar({ estado: 'revision' }) }, 'Poner en revisión'),
        yo?.admin && h('button', { type: 'button', class: 'enlace', onclick: cambiar({ fijado: !t.fijado }) }, t.fijado ? 'Desfijar' : 'Fijar arriba'),
        acciones(t, `/temas/${id}`, t.id, null, () => { avisar('Publicación borrada'); ir('/'); }))),
    h('section', { class: 'comentarios' }, h('h2', {}, comentarios.length ? cuenta(comentarios.length, 'respuesta') : 'Sin respuestas todavía'),
      comentarios.map((c) => h('article', { class: 'comentario', 'data-item': true },
        h('div', { class: 'meta' }, firma(c), fecha(c.creado), c.editado && h('span', {}, 'editado')),
        enriquecer(c.texto), galeria(c.imagenes, `la respuesta de ${c.alias}`),
        h('div', { class: 'acciones' }, acciones(c, `/comentarios/${c.id}`, t.id, c.id, mostrar)))),
      enGitHub || form));
}

async function verReportes(vista) {
  const { reportes } = await api('/reportes');
  vista.replaceChildren(h('h1', {}, 'Reportes'), h('div', { class: 'comentarios' }, reportes.length ? reportes.map((r) => h('article', { class: 'comentario' },
    h('div', { class: 'meta' }, h('b', {}, r.alias), fecha(r.creado), h('span', {}, r.comentario ? 'sobre una respuesta en' : 'sobre'), h('a', { href: `/tema/${r.tema}`, 'data-ruta': true }, r.titulo)),
    h('p', {}, r.motivo), h('div', { class: 'acciones' }, h('button', { type: 'button', class: 'enlace', onclick: async () => { try { await api(`/reportes/${r.id}`, 'DELETE'); await mostrar(); } catch (x) { avisar(x.message); } } }, 'Marcar como revisado'))))
    : h('p', { class: 'intro' }, 'No hay reportes pendientes.')));
}

/* ---------- Aprender ---------- */
const conCopia = (k) => h('div', { class: 'con-copia' }, h('pre', { tabindex: 0 }, h('code', {}, k)), h('button', { type: 'button', class: 'copiar', onclick: () => copiar(k) }, 'Copiar'));
$('#pasos').append(...PASOS.map(([t, k]) => h('li', {}, h('h3', {}, t), conCopia(k))));
$('#errores').append(...ERRORES.map(([t, d]) => h('div', {}, h('dt', {}, t), h('dd', {}, d))));
$('#limites').append(...LIMITES.map((t) => h('li', {}, t)));
function verReceta(i) {
  const r = RECETAS[i];
  $('#menu-recetas').replaceChildren(...RECETAS.map((x, j) => h('button', { type: 'button', color: x.c, 'aria-pressed': String(i === j), onclick: () => { verReceta(j); $$('#menu-recetas button')[j].focus({ preventScroll: true }); } }, x.n)));
  const a = $('#receta');
  a.style.setProperty('--c', `var(--${r.c})`);
  a.className = 'receta-codigo';
  a.replaceChildren(h('h3', {}, r.n), h('p', {}, r.t), conCopia(r.k),
    ...(r.img ? [h('figure', {}, h('img', { src: r.img, alt: r.alt, loading: 'lazy' }), h('figcaption', {}, r.pie))] : []),
    h('div', {}, h('button', { type: 'button', class: 'boton fantasma', 'data-publicar': 'duda', 'data-titulo': `${r.n}: ` }, 'Preguntar sobre esto')));
}
verReceta(0);
$$('.corte input').forEach((i) => i.addEventListener('input', () => i.parentElement.style.setProperty('--x', `${i.value}%`)));

/* ---------- Mapa de la portada ---------- */
// El archivo trae valores de NDVI (0 a 255), no colores: cada paleta se aplica aquí, bloque por bloque, como trabaja FloRast.
const PALETAS = {
  NDVI: ['#8c510a', '#d8b365', '#f6e8c3', '#9ad49f', '#3ba459', '#005a2d'],
  Viridis: ['#440154', '#472d7b', '#3b528b', '#2c728e', '#21918c', '#28ae80', '#5ec962', '#addc30', '#fde725'],
  Inferno: ['#000004', '#210c4a', '#57106e', '#8a226a', '#bc3754', '#e45a31', '#f98e09', '#f9cb35', '#fcffa4'],
  Turbo: ['#30123b', '#466be3', '#28bceb', '#32f298', '#a4fc3c', '#eecf3a', '#fb7e21', '#d02f05', '#7a0403'],
  Espectral: ['#9e0142', '#dd4a4c', '#f98e52', '#fed481', '#ffffbe', '#d6ee9b', '#86cfa5', '#3d95b8', '#5e4fa2'],
};
function lut(cols) {
  const c = cols.map((x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)));
  return Array.from({ length: 256 }, (_, i) => {
    const p = (i / 255) * (c.length - 1); const a = Math.min(Math.floor(p), c.length - 2);
    return c[a].map((v, k) => v + (c[a + 1][k] - v) * (p - a));
  });
}
const lienzo = $('#mapa');
const gm = lienzo.getContext('2d');
const T = 66;
let valores = null;
let paleta = 'NDVI';
let cuadro;
function colorear(nombre, animar) {
  paleta = nombre;
  $$('#paletas button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === nombre)));
  if (!valores) return;
  const { width: W, height: H } = lienzo;
  const L = lut(PALETAS[nombre]);
  const img = new ImageData(W, H);
  for (let i = 0, j = 0; j < valores.length; j += 4, i += 4) {
    const c = L[valores[j]];
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  }
  const bloques = [];
  for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) {
    const col = x / T; const fila = y / T;
    const r = Math.abs(Math.sin(col * 127.1 + fila * 311.7) * 43758.5453) % 1;
    // El borde izquierdo queda como un trabajo a medio terminar.
    if (col < 4 && r > 0.3 + col * 0.2) continue;
    bloques.push([x, y, (W - x) / W + r * 0.55]);
  }
  bloques.sort((a, b) => a[2] - b[2]);
  cancelAnimationFrame(cuadro);
  const poner = (n) => { for (const [x, y] of bloques.splice(0, n)) gm.putImageData(img, 0, 0, x, y, T, T); };
  if (!animar || matchMedia('(prefers-reduced-motion: reduce)').matches) return poner(Infinity);
  const paso = () => { poner(4); if (bloques.length) cuadro = requestAnimationFrame(paso); };
  paso();
}
$('#paletas').append(...Object.entries(PALETAS).map(([n, c]) => {
  const i = h('i'); i.style.background = `linear-gradient(90deg,${c})`;
  return h('button', { type: 'button', 'data-p': n, 'aria-pressed': String(n === paleta), onclick: () => colorear(n, true) }, i, n);
}));
{
  const im = new Image();
  im.onload = () => {
    const c = h('canvas', { width: lienzo.width, height: lienzo.height });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    valores = g.getImageData(0, 0, c.width, c.height).data;
    colorear(paleta, true);
  };
  im.src = `${RAIZ}/img/ndvi_valores.webp`;
}

/* ---------- Rutas ---------- */
async function mostrar() {
  const actual = location.pathname;
  const ruta = actual.slice(RAIZ.length).replace(/^\/index\.html$/, '/') || '/';
  const id = ruta.match(/^\/tema\/(\d+)$/)?.[1];
  const nombre = id ? 'tema' : { '/aprender': 'aprender', '/reportes': 'reportes' }[ruta] || 'inicio';
  const vista = $(`#vista-${nombre}`);
  document.title = { aprender: 'Aprender FloRast', reportes: 'Reportes · Comunidad FloRast' }[nombre] || 'Comunidad FloRast';
  $$('.barra nav a').forEach((a) => (a.getAttribute('href') === RAIZ + (nombre === 'aprender' ? '/aprender' : '/') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  try {
    if (id) await verTema(id, vista);
    if (nombre === 'reportes') await verReportes(vista);
    if (nombre === 'inicio') await cargar();
  } catch (x) {
    vista.replaceChildren(h('div', { class: 'vacio' }, h('h2', {}, 'No se pudo abrir'), h('p', {}, x.message), h('a', { class: 'boton', href: '/', 'data-ruta': true }, 'Volver a la comunidad')));
  }
  if (location.pathname !== actual) return;
  for (const v of ['inicio', 'tema', 'aprender', 'reportes']) $(`#vista-${v}`).hidden = v !== nombre;
}
async function ir(ruta, nueva = true) {
  if (nueva) history.pushState(null, '', RAIZ + ruta);
  const cambio = async () => { await mostrar(); if (nueva) scrollTo(0, 0); };
  if (document.startViewTransition && !document.hidden) await document.startViewTransition(cambio).updateCallbackDone; else await cambio();
  $('#principal').focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-ruta]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault(); ir(a.getAttribute('href').slice(RAIZ.length));
});
addEventListener('popstate', () => ir(null, false));

if (REPO) {
  $('#btn-cuenta').hidden = $('#btn-admin').hidden = true;
  $('#dlg-publicar [data-subida]').replaceChildren(h('p', { class: 'ayuda' }, 'El último paso es en GitHub, con tu cuenta. Ahí pegas o arrastras tus imágenes y publicas.'));
  $('#f-publicar [type=submit]').textContent = 'Continuar en GitHub';
  $('#dlg-normas ul').replaceChildren(...['Critica el software con toda la dureza que haga falta. A las personas, con respeto.',
    'Sube solo imágenes que puedas compartir, y cita la fuente de los datos.',
    'No publiques datos personales ni claves. Una foto puede llevar su ubicación GPS en los metadatos: quítala antes de subirla.',
    'Lo que publicas es público y queda en GitHub, con tu nombre de usuario y bajo sus condiciones. Se edita allí mismo.',
    'Esta página no usa cookies ni rastreadores.'].map((t) => h('li', {}, t)));
} else try { ponerUsuario((await api('/yo')).usuario); } catch { /* sin conexión: se navega sin cuenta */ }
mostrar();
