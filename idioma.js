// Español es el idioma base. Cada texto en español es la clave de su traducción.
import { EN } from './en.js';

let guardado = null;
try { guardado = localStorage.getItem('idioma'); } catch { /* almacenamiento bloqueado: queda en español */ }
export const idioma = guardado === 'en' ? 'en' : 'es';

// Traduce un texto fijo; {0}, {1}… se reemplazan por los valores.
export const _ = (texto, ...valores) => ((idioma === 'en' && EN[texto]) || texto).replace(/\{(\d)\}/g, (m, i) => valores[i] ?? m);

export function cambiarIdioma(a) {
  try { localStorage.setItem('idioma', a); } catch { /* no se puede recordar */ }
  location.reload();
}

// Traduce lo que ya viene escrito en index.html. Se llama antes de mostrar contenido de usuarios.
export function traducirPagina() {
  document.documentElement.lang = idioma;
  if (idioma === 'es') return;
  const paseo = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (paseo.nextNode()) {
    const n = paseo.currentNode;
    const limpio = n.data.trim().replace(/\s+/g, ' ');
    if (EN[limpio]) n.data = n.data.match(/^\s*/)[0] + EN[limpio] + n.data.match(/\s*$/)[0];
  }
  for (const atributo of ['aria-label', 'placeholder', 'alt']) {
    for (const e of document.querySelectorAll(`[${atributo}]`)) e.setAttribute(atributo, _(e.getAttribute(atributo)));
  }
  for (const e of document.querySelectorAll('[data-href-en]')) e.href = e.dataset.hrefEn;
}

const EN_CODIGO = [
  ['oeste, sur, este, norte', 'west, south, east, north'], ['corre en segundo plano', 'runs in the background'],
  ['RAM que puede usar', 'RAM it may use'], ['Corrige copas.geojson en QGIS y entrena con tus polígonos', 'Correct crowns.geojson in QGIS, then train with your polygons'],
  ['256 MB y 2 núcleos', '256 MB and 2 cores'], ['la mitad de la RAM disponible', 'half of the available RAM'],
  ['más caché, menos descargas', 'more cache, fewer downloads'], ['O con números exactos', 'Or with exact numbers'],
  ['ndvi_por_potrero', 'ndvi_by_paddock'], ['potreros', 'paddocks'], ['predio', 'farm'], ['ndvi_verano', 'ndvi_summer'],
  ['entrega_dron', 'drone_delivery'], ['ortomosaico', 'orthomosaic'], ['nube.laz', 'cloud.laz'], ['campo_5m', 'field_5m'],
  ['otra_orto', 'other_ortho'], ['orto.tif', 'ortho.tif'], ['copas_clases', 'crown_classes'], ['copas', 'crowns'],
  ['fila', 'row'], ['motor', 'engine'],
];
export const codigo = (k) => (idioma === 'en' ? EN_CODIGO.reduce((s, [a, b]) => s.replaceAll(a, b), k) : k);
