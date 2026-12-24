import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REPO, enlaceIssue } from '../public/enlaces.js';

const html = readFileSync('public/index.html', 'utf8');
const js = readFileSync('public/app.js', 'utf8');

test('cada botón de la página abre un issue preparado, en los dos idiomas', () => {
  const tipos = [...html.matchAll(/data-abrir="(\w+)"/g)].map((m) => m[1]);
  assert.ok(tipos.length >= 5);
  for (const t of tipos) for (const i of ['es', 'en']) {
    const u = new URL(enlaceIssue(t, i));
    assert.ok(u.href.startsWith(`${REPO}/issues/new?`) && u.searchParams.get('body').length > 20);
    assert.match(u.searchParams.get('title'), /^\[\p{L}+\] $/u);
  }
  assert.equal(new URL(enlaceIssue('duda', 'es', 'a & b')).searchParams.get('title'), '[Duda] a & b');
});
test('la página no consulta la API de GitHub ni un servidor propio', () => {
  assert.doesNotMatch(js, /api\.github\.com|fetch\(|\/api\//);
});
test('todo id que usa app.js existe en index.html', () => {
  const ids = new Set([...js.matchAll(/\$\('#([\w-]+)/g)].map((m) => m[1]));
  assert.deepEqual([...ids].filter((i) => !html.includes(`id="${i}"`)), []);
});
