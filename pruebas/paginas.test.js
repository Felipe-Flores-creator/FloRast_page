// Levanta el sitio con wrangler y su configuración real: migraciones, rutas, archivos y cabeceras.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = 'http://localhost:8799';
const WRANGLER = join('node_modules', 'wrangler', 'bin', 'wrangler.js');
const dir = mkdtempSync(join(tmpdir(), 'florast-'));
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
let proc;

before(async () => {
  execFileSync(process.execPath, [WRANGLER, 'd1', 'migrations', 'apply', 'florast-comunidad', '--local', '--persist-to', dir], { env });
  proc = spawn(process.execPath, [WRANGLER, 'dev', '--port', '8799', '--persist-to', dir], { env, stdio: 'ignore' });
  for (let i = 0; i < 240; i++) {
    try { if ((await fetch(BASE + '/api/yo')).ok) return; } catch { /* aún no parte */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('wrangler dev no respondió en 60 s');
});
after(async () => {
  if (process.platform === 'win32') { try { execFileSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya terminó */ } } else proc.kill();
  await new Promise((r) => setTimeout(r, 500));
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* queda en la carpeta temporal */ }
});

test('páginas, API y cabeceras de seguridad', async () => {
  const nav = { headers: { 'Sec-Fetch-Mode': 'navigate' } };
  const [inicio, aprender, tema, api, js] = await Promise.all([fetch(BASE + '/'), fetch(BASE + '/aprender', nav), fetch(BASE + '/tema/1', nav), fetch(BASE + '/api/temas'), fetch(BASE + '/app.js')]);
  for (const r of [inicio, aprender, tema]) assert.equal(r.status, 200);
  assert.match(await aprender.text(), /Comunidad FloRast/);
  assert.match(inicio.headers.get('content-security-policy'), /script-src 'self'/);
  assert.deepEqual(await api.json(), { temas: [], mas: false, conteo: {} });
  assert.match(js.headers.get('content-type'), /javascript/);
});
