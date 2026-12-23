// Ningún texto visible puede quedar sin traducir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN } from '../public/en.js';
import { INSTALAR, LINEAS, INDICES, MUESTRAS, NIVELES, RECETAS, TROPIEZOS, ERRORES, LIMITES, VER, GLOSARIO } from '../public/aprender.js';
import { armarGuion } from '../public/generador.js';
import { aIngles } from '../public/idioma.js';
import { aTema, enlaceNuevo } from '../public/github.js';

const IGUALES = /^(FloRast|FloRast_pruebas|GitHub|PyPI|Alias|ES|EN|Español|English|20 m|5 m|super_resolve|except|florast\.FloRastError|```|×|\.|0\.0\.6|Bugs?|qgis\.org|\w+Error)$/;
const faltan = (l) => [...new Set(l)].filter((x) => x && !EN[x] && !IGUALES.test(x));

test('index.html', () => {
  const s = readFileSync('public/index.html', 'utf8').split('<body>')[1].replace(/<script.*?<\/script>/gs, '');
  const textos = [...s.matchAll(/>([^<>]+)</g), ...s.matchAll(/(?:aria-label|placeholder|alt)="([^"]+)"/g)].map((m) => m[1].trim().replace(/\s+/g, ' '));
  assert.deepEqual(faltan(textos), []);
});
test('app.js', () => {
  const s = readFileSync('public/app.js', 'utf8');
  assert.deepEqual(faltan([...s.matchAll(/\b_\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replaceAll('\\n', '\n'))), []);
  const sueltos = [...s.replace(/\b_\('(?:[^'\\]|\\.)*'/g, '').replace(/^\s*\/\/.*$|\/\*.*?\*\//gm, '').matchAll(/'([^'\n]*)'|`([^`\n]*)`/g)].map((m) => m[1] ?? m[2]);
  assert.deepEqual(sueltos.filter((x) => /[áéíóúñ¿¡]|^[A-ZÁÉÍÓÚ][a-z]+ [a-z]/.test(x)), []);
});
test('aprender.js', () => {
  assert.deepEqual(faltan([...INSTALAR.flatMap((p) => [p.t, p.d, p.v]), ...LINEAS.map((l) => l[1]), ...INDICES.map((x) => x[1]), ...MUESTRAS.map((x) => x[0]), ...NIVELES,
    ...RECETAS.flatMap((r) => [r.n, r.t, r.q, r.o, r.alt, r.pie, ...(r.p || [])]), ...[TROPIEZOS, ERRORES, VER, GLOSARIO].flat(2), ...LIMITES]), []);
  for (const r of RECETAS) assert.ok(NIVELES[r.v] && (r.k || r.p), r.n);
  const sinTraducir = [...RECETAS.map((r) => r.k || ''), ...LINEAS.map((l) => l[0])].map(aIngles).join('\n').match(/[áéíóúñ]|(?<!\p{L})(predio|potrero|copas|antes|nombre|fin|agua)(?!\p{L})/gu);
  assert.equal(sinTraducir, null);
  assert.match(aIngles('profile="ahorro"'), /ahorro/); // valor de la API: no se traduce
});
test('generador de script', () => {
  const base = { centro: '-34.49, -72.00', ancho: 6, inicio: '2025-12-01', fin: '2026-02-28', indice: 'ndvi' };
  const hoy = new Date('2026-12-23');
  const b = armarGuion(base, hoy).guion.match(/bbox=\((.*?)\)/)[1].split(', ').map(Number);
  assert.ok(b[0] < -72 && b[2] > -72 && b[1] < -34.49 && b[3] > -34.49);
  assert.ok(Math.abs((b[3] - b[1]) * 111.32 - 6) < 0.05);
  for (const mal of [{ centro: 'hola' }, { centro: '-34,49, -72,00' }, { centro: '-172, -34' }, { ancho: 0 }, { ancho: '' }, { fin: '2025-01-01' }, { inicio: '2010-01-01' }, { inicio: '' }, { inicio: '2027-01-01', fin: '2027-02-01' }]) {
    const e = armarGuion({ ...base, ...mal }, hoy).error;
    assert.ok(e && EN[e], JSON.stringify(mal));
  }
});
test('una publicación escrita en inglés cae en la misma categoría', () => {
  const title = new URL(enlaceNuevo('a/b', { categoria: 'duda', titulo: 'Clip', texto: 'x', idioma: 'en' }).url).searchParams.get('title');
  assert.equal(title, '[Question] Clip');
  assert.equal(aTema({ number: 1, title, body: '', labels: [], created_at: 0, updated_at: 0 }).categoria, 'duda');
});
