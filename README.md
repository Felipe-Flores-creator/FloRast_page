# Página de FloRast

Presenta [FloRast](https://github.com/Felipe-Flores-creator/FloRast), muestra resultados reales y enseña a usarlo desde cero,
en español e inglés.

**Sitio:** https://felipe-flores-creator.github.io/FloRast_page/

Es una página estática: no tiene servidor ni base de datos y no consulta la API de GitHub. Los botones para colaborar,
discutir, preguntar, reportar un bug, proponer una idea o mostrar un resultado llevan al repositorio de FloRast.

## Verla en tu computador

```
npm install
npm run dev
```

Abre http://localhost:8787/FloRast_page/. Para las pruebas: `npm test`.

## Publicarla

`npm run paginas` crea la carpeta `sitio/`; su contenido se sube a la rama `gh-pages`.

## Archivos

| Archivo | Contenido |
|---|---|
| `public/index.html`, `estilo.css`, `app.js` | La página |
| `public/resultados.js` | Las imágenes que se desplazan en la portada y sus textos |
| `public/enlaces.js` | Los mensajes preparados para GitHub |
| `public/aprender.js`, `generador.js` | La sección Aprender (FloRast 0.0.6) |
| `public/idioma.js`, `en.js` | La traducción al inglés |
| `herramientas/` | Preparar y ver el sitio |

## Créditos de las imágenes

- NDVI, NBR y Penco: contienen datos modificados de Copernicus Sentinel-2, procesados con FloRast.
- LiDAR: ©swisstopo, swissSURFACE3D.
- Ortomosaico: vuelos de Ariel López en OpenAerialMap, CC BY 4.0.
- Árboles y copas: NeonTreeEvaluation (weecology) y OAM-TCD, CC BY 4.0.
- Las imágenes de `public/img/resultados/` son recortes de las láminas de
  [FloRast_pruebas](https://github.com/Felipe-Flores-creator/FloRast_pruebas).
- Tipografías Schibsted Grotesk y JetBrains Mono, con licencia SIL OFL 1.1.
