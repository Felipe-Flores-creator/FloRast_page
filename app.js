import { INSTALAR, LINEAS, INDICES, MUESTRAS, NIVELES, RECETAS, TROPIEZOS, ERRORES, LIMITES, VER, GLOSARIO } from './aprender.js?v=ee2bbcbead';
import { armarGuion } from './generador.js?v=ee2bbcbead';
import { enlaceIssue } from './enlaces.js?v=ee2bbcbead';
import { PRUEBAS, RESULTADOS } from './resultados.js?v=ee2bbcbead';
import { _, idioma, cambiarIdioma, traducirPagina, codigo } from './idioma.js?v=ee2bbcbead';

traducirPagina();

// En GitHub Pages el sitio vive en una subcarpeta.
const RAIZ = new URL('.', import.meta.url).pathname.slice(0, -1);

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

let relojAviso;
function avisar(t) {
  $('#aviso').textContent = t;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => { $('#aviso').textContent = ''; }, 3800);
}
async function copiar(t) {
  try { await navigator.clipboard.writeText(t); avisar(_('Copiado')); } catch { avisar(_('No se pudo copiar. Selecciona el texto a mano.')); }
}

/* ---------- Participar ---------- */
$$('[data-abrir]').forEach((x) => { x.href = enlaceIssue(x.dataset.abrir, idioma); });

/* ---------- Aprender ---------- */
const conCopia = (k) => h('div', { class: 'con-copia' }, h('pre', { tabindex: 0 }, h('code', {}, k)), h('button', { type: 'button', class: 'copiar', onclick: () => copiar(k) }, _('Copiar')));
const COLORES = ['resultado', 'duda', 'critica', 'discusion', 'idea', 'bug', 'novedad'];
const lista = (id, datos) => $(id).append(...datos.map(([t, d]) => h('div', {}, h('dt', {}, _(t)), h('dd', {}, _(d)))));
lista('#errores', ERRORES); lista('#tropiezos', TROPIEZOS); lista('#terminos', GLOSARIO);
$('#limites').append(...LIMITES.map((t) => h('li', {}, _(t))));
$('#pasos').append(...INSTALAR.map((p, i) => h('li', { color: COLORES[i] }, h('span', { class: 'num' }, String(i + 1)),
  h('div', {}, h('h3', {}, _(p.t)), h('p', {}, _(p.d))),
  h('div', {}, p.k && conCopia(codigo(p.k)), h('p', { class: 'veras' }, h('b', {}, _('Qué esperar:')), ' ', _(p.v))))));
$('#explicado').append(...LINEAS.map(([k, d], i) => h('div', { color: COLORES[i % 5] }, h('pre', { tabindex: 0 }, h('code', {}, codigo(k))), h('p', {}, _(d)))));
$('#explicado').after(h('div', { class: 'fila' }, h('button', { type: 'button', class: 'boton', onclick: () => copiar(codigo(LINEAS.map((l) => l[0]).join('\n'))) }, _('Copiar el código completo'))));
$('#pasos-ver').append(...VER.map(([t, d], i) => h('li', { color: COLORES[i] }, h('h3', {}, _(t)), h('p', {}, _(d)))));
const irA = (id) => $(`#${id}`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
$$('[data-ir]').forEach((b) => { b.onclick = () => irA(b.dataset.ir); });
$('#indice').append(...[['instalar', _('Instalar')], ['lineas', _('Entender el código')], ['generador', _('Tu terreno')], ['recetas', _('Recetas')], ['ver', _('Ver en QGIS')], ['glosario', _('Glosario')], ['fallas', _('Si algo falla')]]
  .map(([id, n]) => h('button', { type: 'button', onclick: () => irA(id) }, n)));

function verReceta(i) {
  const r = RECETAS[i];
  $('#menu-recetas').replaceChildren(...NIVELES.flatMap((n, v) => [h('h3', {}, _(n)), ...RECETAS.map((x, j) => x.v === v && h('button', { type: 'button', color: x.c, 'data-r': j, 'aria-pressed': String(i === j), onclick: () => { verReceta(j); $(`#menu-recetas [data-r="${j}"]`).focus({ preventScroll: true }); } }, _(x.n))).filter(Boolean)]));
  const a = $('#receta');
  a.style.setProperty('--c', `var(--${r.c})`);
  a.className = 'receta-codigo';
  a.replaceChildren(h('h3', {}, _(r.n)), h('p', {}, _(r.t)),
    h('dl', { class: 'ficha' }, h('div', {}, h('dt', {}, _('Necesitas')), h('dd', {}, _(r.q))), h('div', {}, h('dt', {}, _('Obtienes')), h('dd', {}, _(r.o)))),
    r.k ? conCopia(codigo(r.k)) : h('ol', {}, r.p.map((x) => h('li', {}, _(x)))),
    ...(r.img ? [h('figure', {}, h('img', { src: r.img, alt: _(r.alt), loading: 'lazy' }), h('figcaption', {}, _(r.pie)))] : []),
    h('div', {}, h('a', { class: 'boton fantasma', href: enlaceIssue('duda', idioma, `${_(r.n)}: `), target: '_blank', rel: 'noopener' }, _('Preguntar en GitHub'))));
}
verReceta(0);
$$('.corte input').forEach((i) => i.addEventListener('input', () => i.parentElement.style.setProperty('--x', `${i.value}%`)));

/* ---------- Cinta de resultados ---------- */
{
  const cinta = $('#cinta');
  const boton = $('#cinta-pausa');
  // La segunda copia permite que la vuelta no tenga corte; no existe para el teclado ni los lectores de pantalla.
  const tanda = (copia) => h('div', { class: 'tanda', 'aria-hidden': copia && 'true', inert: copia }, RESULTADOS.map((r) => h('a', { href: PRUEBAS + r.u, target: '_blank', rel: 'noopener', color: r.c, draggable: 'false' },
    h('img', { src: r.i, width: r.w, height: 480, alt: '', loading: 'lazy', draggable: 'false' }), h('b', {}, _(r.n)), h('span', {}, _(r.d)))));
  cinta.append(tanda(false), tanda(true));
  // El ancho se fija antes de cargar las imágenes, para que la cinta no salte.
  $$('a', cinta).forEach((a, i) => a.style.setProperty('--w', RESULTADOS[i % RESULTADOS.length].w / 480));
  let pausada = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let encima = false; let visible = false; let x = 0; let antes = 0; let cuadroCinta = 0;
  const paso = (t) => {
    cuadroCinta = 0;
    if (pausada || encima || !visible) return;
    const vuelta = cinta.children[1].offsetLeft - cinta.children[0].offsetLeft;
    if (Math.abs(cinta.scrollLeft - x) > 2) x = cinta.scrollLeft; // alguien la movió a mano
    x += Math.min(t - antes, 50) * 0.04; antes = t;
    if (x >= vuelta) x -= vuelta;
    cinta.scrollLeft = x;
    cuadroCinta = requestAnimationFrame(paso);
  };
  const seguir = () => { if (!cuadroCinta) { antes = performance.now(); cuadroCinta = requestAnimationFrame(paso); } };
  const quieta = (v) => () => { encima = v; if (!v) seguir(); };
  cinta.addEventListener('pointerenter', quieta(true)); cinta.addEventListener('pointerleave', quieta(false));
  cinta.addEventListener('focusin', quieta(true)); cinta.addEventListener('focusout', quieta(false));
  const rotular = () => { boton.textContent = pausada ? _('Reanudar') : _('Pausar'); };
  boton.onclick = () => { pausada = !pausada; rotular(); seguir(); };
  rotular();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) seguir(); }).observe(cinta);
}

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
  return h('button', { type: 'button', 'data-p': n, 'aria-pressed': String(n === paleta), onclick: () => colorear(n, true) }, i, _(n));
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

$$('#idioma button').forEach((b) => {
  b.setAttribute('aria-pressed', String(b.lang === idioma));
  b.onclick = () => b.lang !== idioma && cambiarIdioma(b.lang);
});

/* ---------- Simulador de NDVI ---------- */
const decimal = (n, d) => n.toLocaleString(idioma, { minimumFractionDigits: d, maximumFractionDigits: d });
function simular() {
  const rojo = Number($('#luz-roja').value); const nir = Number($('#luz-nir').value);
  const v = (nir - rojo) / (nir + rojo);
  const c = lut(PALETAS.NDVI)[Math.round(255 * Math.min(1, Math.max(0, (v + 0.2) / 1.1)))];
  const p = $('#pixel');
  p.style.background = `rgb(${c.map(Math.round)})`;
  p.style.color = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 125 ? '#000' : '#fff';
  $('#ndvi-valor').textContent = decimal(v, 2);
  $('#ndvi-texto').textContent = v < 0 ? _('Agua, nieve o nubes') : v < 0.2 ? _('Suelo desnudo, roca o ciudad') : v < 0.5 ? _('Vegetación escasa o seca') : _('Vegetación densa y sana');
  $('#v-roja').textContent = `${rojo} %`; $('#v-nir').textContent = `${nir} %`;
  $('#formula').textContent = `(${nir} − ${rojo}) / (${nir} + ${rojo}) = ${decimal(v, 2)}`;
  $$('#muestras button').forEach((b, i) => b.setAttribute('aria-pressed', String(MUESTRAS[i][1] === rojo && MUESTRAS[i][2] === nir)));
}
$('#muestras').append(...MUESTRAS.map(([n, a, b]) => h('button', { type: 'button', onclick: () => { $('#luz-roja').value = a; $('#luz-nir').value = b; simular(); } }, _(n))));
$('#luz-roja').oninput = $('#luz-nir').oninput = simular;
simular();

/* ---------- Generador de script ---------- */
$('#g-indice').append(...INDICES.map(([k, d]) => h('option', { value: k }, `${_(d)} (${k})`)));
let guion = '';
function generar() {
  const r = armarGuion({ centro: $('#g-centro').value, ancho: $('#g-ancho').value, inicio: $('#g-inicio').value, fin: $('#g-fin').value, indice: $('#g-indice').value });
  $('#g-error').textContent = r.error ? _(r.error) : '';
  $('#g-bajar').disabled = !!r.error;
  if (r.error) { $('#g-resumen').textContent = ''; $('#g-codigo').replaceChildren(); return; }
  guion = codigo(r.guion);
  $('#g-codigo').replaceChildren(conCopia(guion));
  $('#g-resumen').textContent = _('El mapa tendrá unos {0} píxeles de 10 metros.', Math.round((r.ancho * 100) ** 2).toLocaleString(idioma));
}
$('#f-generador').oninput = generar;
$('#f-generador').onsubmit = (e) => e.preventDefault();
$('#g-bajar').onclick = () => {
  const url = URL.createObjectURL(new Blob([guion], { type: 'text/x-python' }));
  const a = h('a', { download: codigo('mi_mapa.py') }); a.href = url; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
generar();

/* ---------- Rutas ---------- */
function mostrar() {
  const ruta = location.pathname.slice(RAIZ.length);
  // Las publicaciones antiguas eran issues del repositorio de esta página: sus enlaces siguen funcionando.
  const id = ruta.match(/^\/tema\/(\d+)$/)?.[1];
  if (id) return location.replace(`https://github.com/Felipe-Flores-creator/FloRast_page/issues/${id}`);
  const nombre = ruta === '/aprender' ? 'aprender' : 'inicio';
  document.title = nombre === 'aprender' ? _('Aprender FloRast') : 'FloRast';
  $$('.barra nav a').forEach((a) => (a.getAttribute('href') === RAIZ + (nombre === 'aprender' ? '/aprender' : '/') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  for (const v of ['inicio', 'aprender']) $(`#vista-${v}`).hidden = v !== nombre;
}
async function ir(ruta, nueva = true) {
  if (nueva) history.pushState(null, '', RAIZ + ruta);
  const cambio = () => { mostrar(); if (nueva) scrollTo(0, 0); };
  if (document.startViewTransition && !document.hidden) await document.startViewTransition(cambio).updateCallbackDone; else cambio();
  $('#principal').focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-ruta]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault(); ir(a.getAttribute('href').slice(RAIZ.length));
});
$$('[data-participar]').forEach((b) => { b.onclick = async () => { if ($('#vista-inicio').hidden) await ir('/'); irA('participar'); }; });
addEventListener('popstate', () => ir(null, false));
mostrar();
