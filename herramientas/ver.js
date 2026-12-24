// Muestra sitio/ en tu computador tal como lo entrega GitHub Pages: misma subcarpeta y mismo 404.html.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const BASE = '/FloRast_page/';
const PUERTO = 8787;
const RAIZ = resolve('sitio');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (!pathname.startsWith(BASE)) return res.writeHead(302, { Location: BASE }).end();
  try {
    const archivo = resolve(RAIZ, decodeURIComponent(pathname.slice(BASE.length)) || 'index.html');
    if (!archivo.startsWith(RAIZ + sep)) throw new Error('fuera de sitio/');
    const datos = await readFile(archivo);
    res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] || 'application/octet-stream' }).end(datos);
  } catch {
    res.writeHead(404, { 'Content-Type': TIPOS['.html'] }).end(await readFile(resolve(RAIZ, '404.html')));
  }
}).listen(PUERTO, '127.0.0.1', () => console.log(`http://localhost:${PUERTO}${BASE}`));
