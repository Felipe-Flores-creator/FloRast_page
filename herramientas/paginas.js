// Prepara la carpeta sitio/ para GitHub Pages: rutas bajo /FloRast_page/ y datos desde los issues.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const REPO = 'Felipe-Flores-creator/FloRast_page';
const BASE = `/${REPO.split('/')[1]}/`;
rmSync('sitio', { recursive: true, force: true });
cpSync('public', 'sitio', { recursive: true });
rmSync('sitio/_headers');
const html = readFileSync('sitio/index.html', 'utf8')
  .replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}`)
  .replace('<meta name="theme-color"', `<meta name="github-repo" content="${REPO}">\n<meta name="theme-color"`);
writeFileSync('sitio/index.html', html);
writeFileSync('sitio/404.html', html); // Pages la entrega en /aprender y /tema/N
writeFileSync('sitio/estilo.css', readFileSync('sitio/estilo.css', 'utf8').replaceAll('url(/', `url(${BASE}`));
writeFileSync('sitio/.nojekyll', '');
