// Ningún texto visible puede quedar sin traducir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN } from '../public/en.js';
import { PASOS, RECETAS, ERRORES, LIMITES } from '../public/aprender.js';
import { aTema, enlaceNuevo } from '../public/github.js';

const IGUALES = /^(FloRast|FloRast_pruebas|GitHub|PyPI|Alias|ES|EN|Español|English|20 m|5 m|super_resolve|except|florast\.FloRastError|```|×|\.|0\.0\.6|Bugs?|\w+Error)$/;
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
  assert.deepEqual(faltan([...PASOS.map((p) => p[0]), ...RECETAS.flatMap((r) => [r.n, r.t, r.alt, r.pie]), ...ERRORES.flat(), ...LIMITES]), []);
});
test('una publicación escrita en inglés cae en la misma categoría', () => {
  const title = new URL(enlaceNuevo('a/b', { categoria: 'duda', titulo: 'Clip', texto: 'x', idioma: 'en' }).url).searchParams.get('title');
  assert.equal(title, '[Question] Clip');
  assert.equal(aTema({ number: 1, title, body: '', labels: [], created_at: 0, updated_at: 0 }).categoria, 'duda');
});
