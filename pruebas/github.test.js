import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aTema, separar, filtrar, enlaceNuevo } from '../public/github.js';

const issue = (o) => ({ number: 1, title: '[Crítica] Faltan percentiles', body: 'texto', state: 'open', labels: [], comments: 0, user: { login: 'ana' }, author_association: 'NONE', created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-02T00:00:00Z', reactions: { '+1': 2 }, ...o });

test('un issue se convierte en publicación', () => {
  const t = aTema(issue());
  assert.equal(t.categoria, 'critica'); assert.equal(t.titulo, 'Faltan percentiles'); assert.equal(t.votos, 2);
  assert.equal(aTema(issue({ title: 'Sin prefijo' })).categoria, 'discusion');
  assert.equal(aTema(issue({ title: '[Novedad] x' })).categoria, 'discusion');
  assert.equal(aTema(issue({ title: '[Novedad] x', author_association: 'OWNER' })).categoria, 'novedad');
  assert.equal(aTema(issue({ state: 'closed' })).estado, 'resuelto');
  assert.equal(aTema(issue({ labels: [{ name: 'en revisión' }] })).estado, 'revision');
  assert.equal(aTema(issue({ body: null, user: null })).alias, 'ghost');
});
test('separa solo las imágenes alojadas en GitHub', () => {
  const u = 'https://github.com/user-attachments/assets/abc';
  assert.deepEqual(separar(`Hola\n<img width="9" alt="x" src="${u}" />\n![a](${u}2)`), { texto: 'Hola', imagenes: [`${u}2`, u] });
  assert.equal(separar('![a](https://malo.example/x.png)').imagenes.length, 0);
});
test('filtra, busca sin tildes y ordena', () => {
  const l = [aTema(issue()), aTema(issue({ number: 2, title: '[Bug] Falla', reactions: { '+1': 9 }, updated_at: '2026-12-01T00:00:00Z' }))];
  const f = (o) => filtrar(l, new URLSearchParams(o)).temas.map((t) => t.id);
  assert.deepEqual(f({}), [1, 2]); assert.deepEqual(f({ orden: 'utiles' }), [2, 1]);
  assert.deepEqual(f({ categoria: 'bug' }), [2]); assert.deepEqual(f({ buscar: 'PERCENTÍLES' }), [1]);
});
test('el enlace a GitHub lleva la categoría y no se pasa de largo', () => {
  const d = { categoria: 'bug', titulo: 'a & b', texto: 'ñ', version: '0.0.6' };
  assert.equal(new URL(enlaceNuevo('a/b', d).url).searchParams.get('title'), '[Bug] a & b');
  const largo = enlaceNuevo('a/b', { ...d, texto: 'ñ'.repeat(9000) });
  assert.ok(largo.url.length < 7000 && largo.copiar.startsWith('ñ'));
});
