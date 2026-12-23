// Contenido tomado de la guía de uso de FloRast 0.0.6. Si cambia la guía, se cambia aquí.
export const PASOS = [
  ['Crea y activa un entorno', 'python -m venv florast-env\n.\\florast-env\\Scripts\\Activate.ps1'],
  ['Instala FloRast y comprueba la versión', 'python -m pip install florast\npython -c "import florast; print(florast.__version__)"'],
  ['Calcula tu primer NDVI sin nubes', `import florast

job = florast.composite(
    bbox=(-72.04, -34.52, -71.96, -34.46),   # oeste, sur, este, norte
    datetime="2025-12-01T00:00:00Z/2026-02-28T23:59:59Z",
    output="ndvi_verano.tif",
)
while not job.wait(1):                       # corre en segundo plano
    print(job.progress())
print(job.result())`],
];

export const RECETAS = [
  { n: 'NDVI de un predio, sin nubes', c: 'resultado', t: 'Busca las imágenes Sentinel-2 del período, quita las nubes, calcula la mediana del índice y recorta con tu polígono en GeoJSON. Cambia index por ndwi, nbr o evi.',
    k: `import florast

job = florast.composite(
    aoi="predio.geojson",
    datetime="2025-12-01T00:00:00Z/2026-02-28T23:59:59Z",
    output="ndvi_predio.tif",
    index="ndvi",          # ndvi, ndwi, nbr, evi
    statistic="median",    # median, mean, min, max, count, p90…
)
print(job.result())` },
  { n: 'Estadísticas por potrero', c: 'idea', t: 'Resume un ráster dentro de cada polígono: conteo, suma, media, mínimo, máximo y desviación estándar. El CSV se abre en Excel o QGIS.',
    k: `import florast

florast.zonal_stats("ndvi_predio.tif", "potreros.geojson",
                    "ndvi_por_potrero.csv", band=1).result()

for fila in florast.read_zonal_csv("ndvi_por_potrero.csv"):
    print(fila["fid"], fila["_mean"])` },
  { n: 'Unir ortofotos de dron', c: 'critica', t: 'Junta los GeoTIFF aunque tengan distinto sistema de coordenadas o resolución. La memoria no crece con la cantidad de archivos. No iguala colores ni difumina las uniones.',
    k: `import glob
import florast

motor = florast.Engine(memory_mib=256)   # RAM que puede usar
tiles = sorted(glob.glob("entrega_dron/*.tif"))

job = florast.mosaic(tiles, "ortomosaico.tif", engine=motor)
print(job.result(), job.warnings())` },
  { n: 'LiDAR a superficie y terreno', c: 'discusion', img: '/img/lidar.webp', alt: 'Modelo de superficie de Interlaken hecho con FloRast', pie: 'Interlaken, Suiza: 2,2 millones de puntos. Datos: ©swisstopo, swissSURFACE3D.',
    t: 'Convierte LAS o LAZ en un modelo de superficie (el punto más alto) o de terreno (solo puntos de suelo, clase 2). Los puntos deben venir clasificados.',
    k: `import florast

florast.lidar_to_raster(["nube.laz"], "dsm.tif", resolution=1.0).result()

florast.lidar_to_raster(["nube.laz"], "dtm.tif", resolution=1.0,
                        statistic="mean", classes=[2]).result()` },
  { n: 'Sentinel-2 a 5 metros', c: 'duda', t: 'Lleva las bandas o un índice a 10, 5 o 2,5 m con una red que corre en CPU. El detalle añadido es una estimación, no una medición; a 2,5 m la ganancia es de 0 a 4 %.',
    k: `import florast

region = dict(bbox=(-71.10, -34.45, -70.99, -34.36),
              datetime="2026-01-01T00:00:00Z/2026-02-28T23:59:59Z")

florast.super_resolve("campo_5m.tif", resolution=5, **region).result()
florast.super_resolve("ndvi_5m.tif", index="ndvi", **region).result()` },
  { n: 'Detectar árboles y entrenar', c: 'resultado', t: 'FloRast propone las copas, tú las corriges en QGIS y luego entrenas con ellas. Los pesos de DeepForest se descargan aparte. Entrenar en CPU es lento, y conviene revisar siempre las cajas.',
    k: `import florast

florast.detect_trees("orto.tif", "deepforest.safetensors",
                     "copas.geojson", shape="ellipse").result()

# Corrige copas.geojson en QGIS y entrena con tus polígonos
florast.train_segmenter([("orto.tif", "copas.geojson")],
                        "copas.safetensors").result()
florast.segment("otra_orto.tif", "copas.safetensors",
                "copas_clases.tif").result()` },
  { n: 'Elegir memoria y velocidad', c: 'bug', t: 'Tú pones el techo de memoria. Con más memoria se descarga menos y se termina antes: en una medición, pasar de 512 MiB a 1 GiB bajó el tiempo de 117 a 64 segundos.',
    k: `import florast

florast.Engine(profile="ahorro")        # 256 MB y 2 núcleos
florast.Engine(profile="equilibrado")   # la mitad de la RAM disponible
florast.Engine(profile="rapido")        # más caché, menos descargas

# O con números exactos
motor = florast.Engine(memory_mib=1024, threads=4)
job = florast.composite(aoi="predio.geojson",
    datetime="2026-01-01T00:00:00Z/2026-01-31T23:59:59Z",
    output="ndvi.tif", engine=motor)
job.result()
print(motor.memory_peak)` },
];

export const ERRORES = [
  ['InvalidInputError', 'Una opción no es válida. Revisa el nombre del índice, la zona y el formato de las fechas.'],
  ['FileError', 'Problema con un archivo local: no existe, no tienes permiso o el disco está lleno.'],
  ['NotFoundError', 'La dirección o el archivo no existe. Revisa la ruta.'],
  ['NetworkError', 'Falló internet o el catálogo, aun después de reintentar. Prueba más tarde.'],
  ['OutOfMemoryError', 'El trabajo no cabe en el límite. Avisa antes de empezar: sube memory_mib.'],
  ['UnsupportedError', 'Un formato que todavía no lee, como un TIFF con las bandas guardadas por separado.'],
  ['CorruptFileError', 'El archivo está dañado o no es lo que dice ser. Descárgalo de nuevo.'],
  ['InternalError', 'Es un defecto de FloRast. Publícalo aquí como bug, con el mensaje completo.'],
  ['Activate.ps1 bloqueado', 'PowerShell no deja correr scripts. Ejecuta una vez: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned'],
];

export const LIMITES = [
  'Solo funciona en Windows de 64 bits.',
  'Los polígonos deben estar en GeoJSON. Un shapefile o GeoPackage se convierte en QGIS.',
  'No hay mediana ni percentiles por polígono.',
  'No calcula pendiente, reclasificación ni álgebra entre rásters.',
  'No clasifica puntos LiDAR, no rellena huecos y no escribe LAS o LAZ.',
  'No lee JPEG2000, NetCDF ni HDF. Para eso, GDAL.',
  'La búsqueda de imágenes está probada solo con Sentinel-2 de Earth Search.',
];
