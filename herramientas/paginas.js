// Prepara la carpeta sitio/ para GitHub Pages: las rutas quedan bajo /FloRast_page/.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const BASE = '/FloRast_page/';
rmSync('sitio', { recursive: true, force: true });
cpSync('public', 'sitio', { recursive: true });
const html = readFileSync('sitio/index.html', 'utf8')
  .replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}`);
writeFileSync('sitio/index.html', html);
writeFileSync('sitio/404.html', html); // Pages la entrega en /aprender
writeFileSync('sitio/estilo.css', readFileSync('sitio/estilo.css', 'utf8').replaceAll('url(/', `url(${BASE}`));
writeFileSync('sitio/.nojekyll', '');
