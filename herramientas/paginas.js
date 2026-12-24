// Prepara la carpeta sitio/ para GitHub Pages: las rutas quedan bajo /FloRast_page/.
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const BASE = '/FloRast_page/';
rmSync('sitio', { recursive: true, force: true });
cpSync('public', 'sitio', { recursive: true });
writeFileSync('sitio/estilo.css', readFileSync('sitio/estilo.css', 'utf8').replaceAll('url(/', `url(${BASE}`));

// GitHub Pages deja que el navegador guarde cada archivo 10 minutos. Con la versión en la dirección,
// una página nueva nunca carga código o estilos de la anterior.
const codigo = readdirSync('sitio').filter((f) => /\.(js|css)$/.test(f)).sort();
const huella = createHash('sha256');
for (const f of codigo) huella.update(readFileSync(`sitio/${f}`));
const V = `?v=${huella.digest('hex').slice(0, 10)}`;
for (const f of codigo.filter((x) => x.endsWith('.js'))) {
  writeFileSync(`sitio/${f}`, readFileSync(`sitio/${f}`, 'utf8').replace(/(from '\.\/[\w-]+\.js)'/g, `$1${V}'`));
}
const html = readFileSync('sitio/index.html', 'utf8')
  .replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}`)
  .replace(/(href|src)="([^":]+\.(?:js|css))"/g, `$1="$2${V}"`);
writeFileSync('sitio/index.html', html);
writeFileSync('sitio/404.html', html); // Pages la entrega en /aprender
writeFileSync('sitio/.nojekyll', '');
