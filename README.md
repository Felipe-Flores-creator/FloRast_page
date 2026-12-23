# Comunidad FloRast

Sitio donde se publican resultados, dudas, bugs, críticas, discusiones e ideas sobre
[FloRast](https://github.com/Felipe-Flores-creator/FloRast), con imágenes y respuestas, y una sección para aprender a usarlo.

Corre en Cloudflare Workers con una base D1. Las imágenes también se guardan en D1, reducidas a menos de 1 MB.

## Probarlo en tu computador

```
npm install
npm run dev
```

Abre http://localhost:8787. Los datos quedan en `.wrangler/`, solo en tu equipo. Para las pruebas: `npm test`.

El archivo `.dev.vars` define la clave local de administración. Si no existe, créalo con una línea:
`CLAVE_ADMIN=la-clave-que-quieras`.

## Administrar

Crea tu alias, pulsa **Administrar** al pie de la página y escribe la clave. Desde ahí puedes publicar novedades,
fijar publicaciones, poner bugs en revisión, borrar cualquier contenido y ver los reportes.

## Publicarlo

1. `npx wrangler login`
2. `npx wrangler d1 create florast-comunidad`, y copia el `database_id` que entrega en `wrangler.jsonc`.
3. `npm run db:remota`
4. `npm run publicar`
5. `npx wrangler secret put CLAVE_ADMIN`, con una clave larga y distinta de la local.

## Archivos

| Archivo | Contenido |
|---|---|
| `public/index.html`, `estilo.css`, `app.js` | La página |
| `public/aprender.js` | Pasos, recetas y errores de la sección Aprender (FloRast 0.0.6) |
| `src/servidor.js` | La API |
| `migraciones/` | Las tablas de la base |

## Créditos de las imágenes

- NDVI, NBR y Penco: contienen datos modificados de Copernicus Sentinel-2, procesados con FloRast.
- LiDAR: ©swisstopo, swissSURFACE3D.
- Tipografías Schibsted Grotesk y JetBrains Mono, con licencia SIL OFL 1.1.
