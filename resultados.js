// Cinta de resultados de la portada. Cada imagen es el panel de FloRast de una lámina de FloRast_pruebas.
export const PRUEBAS = 'https://github.com/Felipe-Flores-creator/FloRast_pruebas/tree/main/pruebas/';
// c: color, i: imagen, w: ancho con 480 de alto, u: prueba, n: título, d: qué se ve y qué tan bien salió
export const RESULTADOS = [
  { c: 'bug', i: '/img/resultados/penco.webp', w: 337, u: '07_area_quemada_penco', n: 'Incendio de Penco', d: 'Verde: coincide con Copernicus. Rojo: solo FloRast. IoU de 0,66.' },
  { c: 'resultado', i: '/img/resultados/ndvi_campo.webp', w: 571, u: '03_resolucion_5m', n: 'NDVI de cultivos a 5 m', d: "O'Higgins, desde Sentinel-2 de 10 m. El detalle añadido es una estimación." },
  { c: 'duda', i: '/img/resultados/entrenado_parque.webp', w: 480, u: '06_entrenar_detector', n: 'Detector entrenado con FloRast', d: 'Acierta 26 de 55 árboles (celeste) y marca 22 de más (rojo).' },
  { c: 'critica', i: '/img/resultados/ortomosaico.webp', w: 480, u: '01_florast_vs_gdal', n: 'Cuatro vuelos de dron unidos', d: 'Zona del incendio de Viña del Mar y Quilpué, febrero de 2024.' },
  { c: 'resultado', i: '/img/resultados/arboles_bosque.webp', w: 480, u: '05_deteccion_arboles', n: 'Árboles en bosque cerrado', d: 'Rojo: 67 árboles detectados. Amarillo: copas dibujadas a mano.' },
  { c: 'bug', i: '/img/resultados/infrarrojo.webp', w: 575, u: '02_indices_alta_resolucion', n: 'Zona quemada en infrarrojo', d: 'Viña del Mar, de 20 a 10 m. En rojizo, lo quemado; en verde, la vegetación.' },
  { c: 'discusion', i: '/img/lidar.webp', w: 480, u: '', n: 'Superficie desde LiDAR', d: 'Interlaken, Suiza: 2,2 millones de puntos.' },
  { c: 'idea', i: '/img/resultados/copas.webp', w: 480, u: '04_copas_arboles', n: 'Copas segmentadas', d: 'La mejor de cinco fotos: IoU de 0,77. En bosques abiertos todavía falla.' },
  { c: 'duda', i: '/img/resultados/entrenado_campo.webp', w: 480, u: '06_entrenar_detector', n: 'Antes 0 árboles, ahora 15 de 23', d: 'Tras entrenar con 160 fotos. También marca 18 de más.' },
  { c: 'resultado', i: '/img/resultados/ndvi_ciudad.webp', w: 571, u: '03_resolucion_5m', n: 'NDVI urbano a 5 m', d: 'Santiago: parques en verde, calles y techos en rojo.' },
  { c: 'critica', i: '/img/resultados/arboles_claro.webp', w: 480, u: '05_deteccion_arboles', n: 'Árboles en terreno rocoso', d: 'Rojo: 31 árboles detectados. Amarillo: copas dibujadas a mano.' },
];
