// Prueba la API de punta a punta en el motor de Cloudflare (workerd), dentro de este proceso y con una base en memoria.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const BASE = 'http://localhost';
const CLAVE = 'clave-solo-de-prueba';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let mf;

const pedir = async (ruta, metodo = 'GET', cuerpo, cookie, cab = {}) => {
  const r = await mf.dispatchFetch(BASE + ruta, {
    method: metodo,
    headers: { ...(metodo !== 'GET' && { Origin: BASE }), ...(cuerpo && !Buffer.isBuffer(cuerpo) && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }), ...cab },
    body: Buffer.isBuffer(cuerpo) ? cuerpo : cuerpo && JSON.stringify(cuerpo),
  });
  const tipo = r.headers.get('content-type') || '';
  return { s: r.status, h: r.headers, d: tipo.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) };
};
const alta = async (alias) => {
  const r = await pedir('/api/usuarios', 'POST', { alias });
  assert.equal(r.s, 201, JSON.stringify(r.d));
  assert.match(r.h.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  return { cookie: r.h.get('set-cookie').split(';')[0], codigo: r.d.codigo };
};
const tema = { categoria: 'bug', titulo: 'Falla al unir ortofotos', texto: 'El mosaico se corta en el 80 %.' };
let ana, beto;

before(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, scriptPath: 'src/servidor.js', compatibilityDate: '2026-06-01',
    d1Databases: ['DB'], bindings: { CLAVE_ADMIN: CLAVE },
  }));
  const db = await mf.getD1Database('DB');
  for (const f of readdirSync('migraciones').sort()) {
    const sql = readFileSync(`migraciones/${f}`, 'utf8').replace(/^--.*$/gm, '');
    await db.batch(sql.split(';').filter((x) => x.trim()).map((x) => db.prepare(x)));
  }
  ana = await alta('Ana Ríos'); beto = await alta('beto_gis');
});
after(() => mf?.dispose());

test('alias: no se repite, no se suplanta y se recupera con el código', async () => {
  assert.equal((await pedir('/api/usuarios', 'POST', { alias: 'ana.rios' })).s, 409);
  assert.equal((await pedir('/api/usuarios', 'POST', { alias: 'FloRast oficial' })).s, 400);
  assert.equal((await pedir('/api/usuarios', 'POST', { alias: '<b>x</b>' })).s, 400);
  assert.equal((await pedir('/api/entrar', 'POST', { codigo: 'malo' })).s, 401);
  const r = await pedir('/api/entrar', 'POST', { codigo: ana.codigo });
  assert.equal(r.d.usuario.alias, 'Ana Ríos');
  const c = r.h.get('set-cookie').split(';')[0];
  await pedir('/api/salir', 'POST', {}, c);
  assert.equal((await pedir('/api/yo', 'GET', null, c)).d.usuario, null);
});

test('publicar, comentar con imagen, votar y buscar', async () => {
  const img = await pedir('/api/imagenes', 'POST', PNG, ana.cookie);
  assert.equal(img.s, 201);
  const { d: { id } } = await pedir('/api/temas', 'POST', { ...tema, imagenes: [img.d.id] }, ana.cookie);
  const img2 = await pedir('/api/imagenes', 'POST', PNG, beto.cookie);
  assert.equal((await pedir(`/api/temas/${id}/comentarios`, 'POST', { texto: 'Me pasa igual', imagenes: [img2.d.id] }, beto.cookie)).s, 201);
  assert.deepEqual((await pedir(`/api/temas/${id}/voto`, 'POST', null, beto.cookie)).d, { votos: 1, votado: true });
  assert.deepEqual((await pedir(`/api/temas/${id}/voto`, 'POST', null, beto.cookie)).d, { votos: 0, votado: false });
  const v = (await pedir(`/api/temas/${id}`, 'GET', null, ana.cookie)).d;
  assert.equal(v.tema.mio, true);
  assert.deepEqual(v.tema.imagenes, [img.d.id]);
  assert.deepEqual(v.comentarios[0].imagenes, [img2.d.id]);
  assert.equal(v.comentarios[0].mio, false);
  const f = await pedir(`/imagen/${img.d.id}`);
  assert.equal(f.h.get('content-type'), 'image/png');
  assert.ok(f.d.equals(PNG));
  assert.equal((await pedir('/api/temas?buscar=ortofotos&categoria=bug&orden=utiles')).d.temas.length, 1);
  assert.equal((await pedir('/api/temas?buscar=80%20%25')).d.temas.length, 1);
  assert.equal((await pedir('/api/temas?buscar=%25_%25')).d.temas.length, 0);
});

test('permisos: nadie toca lo ajeno', async () => {
  const { d: { id } } = await pedir('/api/temas', 'POST', tema, ana.cookie);
  assert.equal((await pedir('/api/temas', 'POST', tema)).s, 401);
  assert.equal((await pedir(`/api/temas/${id}`, 'PATCH', { texto: 'texto cambiado por otro' }, beto.cookie)).s, 403);
  assert.equal((await pedir(`/api/temas/${id}`, 'DELETE', null, beto.cookie)).s, 403);
  assert.equal((await pedir(`/api/temas/${id}`, 'PATCH', { fijado: true }, ana.cookie)).s, 403);
  assert.equal((await pedir('/api/temas', 'POST', { ...tema, categoria: 'novedad' }, ana.cookie)).s, 403);
  assert.equal((await pedir('/api/reportes', 'GET', null, ana.cookie)).s, 403);
  assert.equal((await pedir('/api/temas', 'POST', tema, ana.cookie, { Origin: 'https://otro.example' })).s, 403);
  const img = (await pedir('/api/imagenes', 'POST', PNG, ana.cookie)).d.id;
  assert.equal((await pedir('/api/temas', 'POST', { ...tema, imagenes: [img] }, beto.cookie)).s, 400);
  assert.equal((await pedir(`/api/temas/${id}`, 'PATCH', { estado: 'resuelto', texto: 'Se arregló al actualizar.' }, ana.cookie)).s, 200);
  assert.equal((await pedir(`/api/temas/${id}`)).d.tema.estado, 'resuelto');
});

test('imágenes: se rechaza lo que no es imagen y lo que pesa demasiado', async () => {
  assert.equal((await pedir('/api/imagenes', 'POST', Buffer.from('<svg onload=alert(1)>'), ana.cookie)).s, 415);
  assert.equal((await pedir('/api/imagenes', 'POST', Buffer.concat([PNG, Buffer.alloc(1_000_001)]), ana.cookie)).s, 413);
  assert.equal((await pedir('/api/imagenes', 'POST', PNG)).s, 401);
});

test('administración: clave, fijar, reportes y borrado en cascada', async () => {
  const jefa = await alta('jefa');
  assert.equal((await pedir('/api/admin', 'POST', { clave: 'otra' }, jefa.cookie)).s, 403);
  assert.equal((await pedir('/api/admin', 'POST', { clave: CLAVE }, jefa.cookie)).s, 200);
  const img = (await pedir('/api/imagenes', 'POST', PNG, ana.cookie)).d.id;
  const { d: { id } } = await pedir('/api/temas', 'POST', { ...tema, imagenes: [img] }, ana.cookie);
  await pedir(`/api/temas/${id}/comentarios`, 'POST', { texto: 'respuesta' }, beto.cookie);
  assert.equal((await pedir(`/api/temas/${id}`, 'PATCH', { fijado: true }, jefa.cookie)).s, 200);
  assert.equal((await pedir('/api/temas')).d.temas[0].id, id);
  assert.equal((await pedir('/api/reportes', 'POST', { tema: id, motivo: 'repetido' }, beto.cookie)).s, 201);
  assert.equal((await pedir('/api/reportes', 'GET', null, jefa.cookie)).d.reportes.length, 1);
  assert.equal((await pedir(`/api/temas/${id}`, 'DELETE', null, jefa.cookie)).s, 200);
  assert.equal((await pedir(`/api/temas/${id}`)).s, 404);
  assert.equal((await pedir(`/imagen/${img}`)).s, 404);
  assert.equal((await pedir('/api/reportes', 'GET', null, jefa.cookie)).d.reportes.length, 0);
});

test('límite de uso: corta después de 10 altas por hora', async () => {
  let ultimo;
  for (let i = 0; i < 11; i++) ultimo = await pedir('/api/usuarios', 'POST', { alias: `relleno ${i}` });
  assert.equal(ultimo.s, 429);
});
