// Contenido tomado de la guía de uso de FloRast 0.0.6. Si cambia la guía, se cambia aquí.
export const INSTALAR = [
  { t: 'Instala Python', d: 'Python es el programa que lee tus instrucciones. Descárgalo desde python.org y, en la primera ventana del instalador, marca la casilla «Add python.exe to PATH». Sin ella, Windows no lo encontrará.', v: 'Cuando termine, el instalador avisa que la instalación fue exitosa.' },
  { t: 'Crea una carpeta y abre PowerShell ahí', d: 'Crea una carpeta para tu proyecto, por ejemplo mapas. Ábrela en el Explorador, haz clic en la barra de direcciones, escribe powershell y presiona Enter. Se abre una ventana donde se escriben comandos.', k: 'python --version', v: 'Aparece Python 3.10 o un número mayor.' },
  { t: 'Crea un entorno para el proyecto', d: 'Es una carpeta con un Python propio, para no mezclar este proyecto con otros. Se crea una sola vez.', k: 'python -m venv florast-env', v: 'No muestra ningún mensaje, pero aparece la carpeta florast-env.' },
  { t: 'Activa el entorno', d: 'Esto se repite cada vez que abres PowerShell para trabajar.', k: '.\\florast-env\\Scripts\\Activate.ps1', v: 'La línea ahora empieza con (florast-env).' },
  { t: 'Instala FloRast', d: 'Se descarga de internet con todo lo que necesita.', k: 'python -m pip install florast\npython -c "import florast; print(florast.__version__)"', v: 'La última línea es la versión, por ejemplo 0.0.6.' },
  { t: 'Crea tu primer script', d: 'Un script es un archivo de texto con instrucciones. Este comando abre el Bloc de notas: responde que sí quieres crear el archivo, pega el código de la sección siguiente y guarda.', k: 'notepad primer_ndvi.py', v: 'El archivo primer_ndvi.py aparece en tu carpeta.' },
  { t: 'Ejecútalo', d: 'FloRast busca las imágenes en internet y calcula el mapa. Puede tardar varios minutos, según tu conexión y el tamaño de la zona.', k: 'python primer_ndvi.py', v: 'Verás el avance y, al final, el archivo ndvi_verano.tif en tu carpeta.' },
];

export const LINEAS = [
  ['import florast', 'Carga FloRast. Va siempre al principio.'],
  ['job = florast.composite(', 'Pide un mapa hecho con muchas imágenes de satélite. La respuesta es un trabajo, que aquí se guarda con el nombre job.'],
  ['    bbox=(-72.04, -34.52, -71.96, -34.46),', 'La zona: oeste, sur, este y norte, en grados. En Chile los cuatro números son negativos.'],
  ['    datetime="2025-12-01T00:00:00Z/2026-02-28T23:59:59Z",', 'Las fechas, de inicio a fin. Un período largo da más imágenes y más posibilidades de esquivar las nubes.'],
  ['    output="ndvi_verano.tif",\n)', 'El nombre del archivo que se va a crear. El paréntesis cierra el pedido.'],
  ['while not job.wait(1):', 'Mientras el trabajo no termine, espera un segundo y repite lo que sigue.'],
  ['    print(job.progress())', 'Muestra el avance. Los espacios del principio importan: indican que esta línea se repite.'],
  ['print(job.result())', 'Muestra el resultado o, si algo falló, el error.'],
];

export const INDICES = [
  ['ndvi', 'Vegetación en general', 'resultado'], ['evi', 'Vegetación muy densa, como un bosque', 'resultado'], ['savi', 'Vegetación con mucho suelo a la vista', 'resultado'],
  ['ndre', 'Vigor en cultivos densos', 'resultado'], ['gndvi', 'Clorofila', 'resultado'], ['ndwi', 'Agua', 'duda'], ['mndwi', 'Agua junto a zonas urbanas', 'duda'],
  ['ndmi', 'Humedad de la vegetación', 'duda'], ['nbr', 'Área quemada', 'bug'], ['ndbi', 'Zonas construidas', 'critica'],
];

export const MUESTRAS = [['Pasto sano', 4, 45], ['Cultivo seco', 15, 30], ['Suelo desnudo', 20, 27], ['Agua', 3, 1]];

export const NIVELES = ['Para empezar', 'Con algo de práctica', 'Avanzado'];

export const RECETAS = [
  { n: 'NDVI de un predio, sin nubes', v: 0, q: 'Un polígono en GeoJSON e internet.', o: 'Un mapa .tif que se abre en QGIS.', c: 'resultado', t: 'Busca las imágenes Sentinel-2 del período, quita las nubes, calcula la mediana del índice y recorta con tu polígono en GeoJSON. Cambia index por ndwi, nbr o evi.',
    k: `import florast

job = florast.composite(
    aoi="predio.geojson",
    datetime="2025-12-01T00:00:00Z/2026-02-28T23:59:59Z",
    output="ndvi_predio.tif",
    index="ndvi",          # ndvi, ndwi, nbr, evi
    statistic="median",    # median, mean, min, max, count, p90…
)
print(job.result())` },
  { n: 'Estadísticas por potrero', v: 0, q: 'Un mapa .tif y los potreros en GeoJSON.', o: 'Una tabla .csv con una fila por potrero.', c: 'idea', t: 'Resume un ráster dentro de cada polígono: conteo, suma, media, mínimo, máximo y desviación estándar. El CSV se abre en Excel o QGIS.',
    k: `import florast

florast.zonal_stats("ndvi_predio.tif", "potreros.geojson",
                    "ndvi_por_potrero.csv", band=1).result()

for fila in florast.read_zonal_csv("ndvi_por_potrero.csv"):
    print(fila["fid"], fila["_mean"])` },
  { n: 'Unir ortofotos de dron', v: 1, q: 'Varios GeoTIFF ya georreferenciados.', o: 'Un solo GeoTIFF.', c: 'critica', t: 'Junta los GeoTIFF aunque tengan distinto sistema de coordenadas o resolución. La memoria no crece con la cantidad de archivos. No iguala colores ni difumina las uniones.',
    k: `import glob
import florast

motor = florast.Engine(memory_mib=256)   # RAM que puede usar
tiles = sorted(glob.glob("entrega_dron/*.tif"))

job = florast.mosaic(tiles, "ortomosaico.tif", engine=motor)
print(job.result(), job.warnings())` },
  { n: 'LiDAR a superficie y terreno', v: 1, q: 'Un archivo LAS o LAZ.', o: 'Dos mapas de altura en .tif.', c: 'discusion', img: '/img/lidar.webp', alt: 'Modelo de superficie de Interlaken hecho con FloRast', pie: 'Interlaken, Suiza: 2,2 millones de puntos. Datos: ©swisstopo, swissSURFACE3D.',
    t: 'Convierte LAS o LAZ en un modelo de superficie (el punto más alto) o de terreno (solo puntos de suelo, clase 2). Los puntos deben venir clasificados.',
    k: `import florast

florast.lidar_to_raster(["nube.laz"], "dsm.tif", resolution=1.0).result()

florast.lidar_to_raster(["nube.laz"], "dtm.tif", resolution=1.0,
                        statistic="mean", classes=[2]).result()` },
  { n: 'Sentinel-2 a 5 metros', v: 1, q: 'Una zona, unas fechas e internet.', o: 'Imágenes con píxeles más finos.', c: 'duda', t: 'Lleva las bandas o un índice a 10, 5 o 2,5 m con una red que corre en CPU. El detalle añadido es una estimación, no una medición; a 2,5 m la ganancia es de 0 a 4 %.',
    k: `import florast

region = dict(bbox=(-71.10, -34.45, -70.99, -34.36),
              datetime="2026-01-01T00:00:00Z/2026-02-28T23:59:59Z")

florast.super_resolve("campo_5m.tif", resolution=5, **region).result()
florast.super_resolve("ndvi_5m.tif", index="ndvi", **region).result()` },
  { n: 'Detectar árboles y entrenar', v: 2, q: 'Una foto aérea RGB de alta resolución y los pesos de DeepForest.', o: 'Las copas en GeoJSON y un modelo propio.', c: 'resultado', t: 'FloRast propone las copas, tú las corriges en QGIS y luego entrenas con ellas. Los pesos de DeepForest se descargan aparte. Entrenar en CPU es lento, y conviene revisar siempre las cajas.',
    k: `import florast

florast.detect_trees("orto.tif", "deepforest.safetensors",
                     "copas.geojson", shape="ellipse").result()

# Corrige copas.geojson en QGIS y entrena con tus polígonos
florast.train_segmenter([("orto.tif", "copas.geojson")],
                        "copas.safetensors").result()
florast.segment("otra_orto.tif", "copas.safetensors",
                "copas_clases.tif").result()` },
  { n: 'Elegir memoria y velocidad', v: 2, q: 'Nada más que FloRast instalado.', o: 'El mismo resultado, con la memoria que tú decidas.', c: 'bug', t: 'Tú pones el techo de memoria. Con más memoria se descarga menos y se termina antes: en una medición, pasar de 512 MiB a 1 GiB bajó el tiempo de 117 a 64 segundos.',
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
  { n: 'Dibujar tu zona en QGIS', v: 0, c: 'critica', q: 'QGIS instalado.', o: 'Un archivo predio.geojson para usar en las demás recetas.', t: 'Un GeoJSON es un archivo con el contorno de tu terreno. No hace falta programar para crearlo.',
    p: ['Abre QGIS y agrega un mapa de fondo: en el panel Navegador, XYZ Tiles, OpenStreetMap.', 'Crea una capa en Capa, Crear capa, Nueva capa de archivo shape. Elige el tipo Polígono.', 'Activa la edición con el lápiz, elige Añadir polígono, dibuja el contorno con clics y termina con clic derecho. Guarda los cambios.', 'Haz clic derecho en la capa, Exportar, Guardar objetos como. Elige el formato GeoJSON y el sistema EPSG:4326.', 'Guárdalo como predio.geojson en la misma carpeta de tu script.'] },
  { n: 'Encontrar agua en invierno', v: 0, c: 'duda', q: 'Un polígono en GeoJSON e internet.', o: 'Un mapa de agua con píxeles de 20 metros.', t: 'Solo cambian cuatro opciones respecto del NDVI: el índice, el resumen, el límite de nubes y el tamaño del píxel. Prueba cambiándolas de a una.',
    k: `import florast

florast.composite(
    aoi="humedal.geojson",
    datetime="2025-06-01T00:00:00Z/2025-08-31T23:59:59Z",
    output="agua_invierno.tif",
    index="ndwi",       # agua
    statistic="p90",    # percentil 90 en vez de la mediana
    max_cloud=40,       # descarta escenas con más de 40 % de nubes
    resolution=20,      # píxeles de 20 m
).result()` },
  { n: 'Un mapa por mes', v: 1, c: 'resultado', q: 'Un polígono en GeoJSON e internet.', o: 'Tres mapas, uno por cada mes.', t: 'Con un ciclo for repites la misma tarea sin copiar el código. Agrega más meses a la lista y listo.',
    k: `import florast

meses = {
    "diciembre": ("2025-12-01", "2025-12-31"),
    "enero": ("2026-01-01", "2026-01-31"),
    "febrero": ("2026-02-01", "2026-02-28"),
}
for nombre, (inicio, fin) in meses.items():
    florast.composite(
        aoi="predio.geojson",
        datetime=f"{inicio}T00:00:00Z/{fin}T23:59:59Z",
        output=f"ndvi_{nombre}.tif",
    ).result()
    print("Listo", nombre)` },
  { n: 'Medir un incendio por predio', v: 1, c: 'bug', q: 'La zona del incendio y los predios, ambos en GeoJSON.', o: 'La diferencia de NBR de cada predio.', t: 'Compara el NBR de antes y después. Mientras mayor es la diferencia (dNBR), más cambió la vegetación. Como referencia, en la escala del USGS sobre 0,27 indica severidad moderada o alta.',
    k: `import florast

periodos = {
    "antes": "2025-12-01T00:00:00Z/2025-12-31T23:59:59Z",
    "despues": "2026-02-15T00:00:00Z/2026-03-15T23:59:59Z",
}
for nombre, fechas in periodos.items():
    florast.composite(aoi="zona_incendio.geojson", datetime=fechas,
                      index="nbr", output=f"nbr_{nombre}.tif").result()
    florast.zonal_stats(f"nbr_{nombre}.tif", "predios.geojson",
                        f"nbr_{nombre}.csv").result()

antes = florast.read_zonal_csv("nbr_antes.csv")
despues = florast.read_zonal_csv("nbr_despues.csv")
for a, d in zip(antes, despues):
    if a["_mean"] is not None and d["_mean"] is not None:
        print(a["fid"], "dNBR =", round(a["_mean"] - d["_mean"], 3))` },
  { n: 'Ver el avance y poder cancelar', v: 1, c: 'idea', q: 'Un polígono en GeoJSON e internet.', o: 'El porcentaje en pantalla y Ctrl + C para detenerlo.', t: 'Útil en trabajos largos. Si cancelas, FloRast borra el archivo a medio escribir.',
    k: `import florast

job = florast.composite(
    aoi="predio.geojson",
    datetime="2025-12-01T00:00:00Z/2026-02-28T23:59:59Z",
    output="ndvi_verano.tif",
)
try:
    while not job.wait(1):
        p = job.progress()
        print(f"{p['stage']}: {p['fraction']:.0%}")
    print(job.result())
except KeyboardInterrupt:
    job.cancel()
    print("Cancelado")` },
  { n: 'Mostrar mensajes claros si falla', v: 2, c: 'discusion', q: 'Un mapa .tif y los potreros en GeoJSON.', o: 'Un script que explica el problema en vez de cortarse.', t: 'try intenta algo y except dice qué hacer si falla. Pon primero los errores específicos y al final el general.',
    k: `import florast

try:
    florast.zonal_stats("ndvi.tif", "potreros.geojson",
                        "resultado.csv").result()
except florast.FileError as e:
    print("Revisa los archivos:", e)
except florast.NetworkError as e:
    print("Sin conexión, intenta más tarde:", e)
except florast.FloRastError as e:
    print("No se pudo:", e)` },
];

export const TROPIEZOS = [
  ['«python» no se reconoce', 'Faltó marcar «Add python.exe to PATH». Vuelve a ejecutar el instalador, marca la casilla y abre un PowerShell nuevo.'],
  ['No module named florast', 'El entorno no está activado. Repite el paso 4 y comprueba que la línea empiece con (florast-env).'],
  ['Activate.ps1 bloqueado', 'PowerShell no deja correr scripts. Ejecuta una vez: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned'],
  ['El mapa sale en otro lugar', 'Las coordenadas están al revés. Google Maps entrega latitud y longitud; FloRast pide primero la longitud (oeste, sur, este, norte).'],
  ['El mapa se ve gris en QGIS', 'Es normal: el archivo guarda números, no colores. Sigue los pasos de «Mira tu mapa en QGIS».'],
  ['Hay huecos en el mapa', 'Lo más probable es que ahí hubiera nubes en todas las fechas. Usa un período más largo.'],
  ['No encuentra mi archivo', 'Debe estar en la misma carpeta desde donde ejecutas el script. Revisa también que no se llame predio.geojson.txt.'],
  ['El promedio de un potrero sale vacío', 'Ningún píxel válido cae dentro: el potrero es muy chico para píxeles de 10 metros, está fuera del mapa o quedó tapado por nubes.'],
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

export const VER = [
  ['Arrastra el archivo', 'Abre QGIS y arrastra ndvi_verano.tif a la ventana. Aparece en tonos de gris.'],
  ['Abre la simbología', 'Haz doble clic en la capa y entra a Simbología. En Tipo de renderizador, elige Pseudocolor monobanda.'],
  ['Elige los colores', 'En la rampa de color, busca RdYlGn: rojo es poca vegetación y verde es mucha. Escribe 0 como mínimo y 0,9 como máximo.'],
  ['Lee los valores', 'Acepta y, con la herramienta Identificar objetos espaciales, haz clic en el mapa. Verás el NDVI de ese píxel.'],
  ['Exporta la imagen', 'En Proyecto, Importar/Exportar, Exportar mapa a imagen. Ese PNG es el que puedes publicar en esta comunidad.'],
];

export const GLOSARIO = [
  ['Ráster', 'Una imagen hecha de píxeles donde cada uno guarda un número, como altura o NDVI.'],
  ['Píxel', 'El cuadrado más chico de la imagen. En Sentinel-2 mide 10 metros por lado en las bandas más finas.'],
  ['Banda', 'Una capa de la imagen, con un solo tipo de luz: roja, verde, azul, infrarroja.'],
  ['Sentinel-2', 'Satélites europeos que fotografían el mismo lugar cada pocos días. Sus imágenes son gratuitas.'],
  ['Índice', 'Una cuenta entre bandas que destaca algo, como la vegetación o el agua.'],
  ['Mediana', 'El valor del medio al ordenarlos. Evita que una fecha rara, con una nube, arruine el mapa.'],
  ['GeoTIFF', 'Un archivo .tif que además de la imagen guarda en qué lugar de la Tierra está.'],
  ['GeoJSON', 'Un archivo de texto con puntos, líneas o polígonos, como el contorno de un predio.'],
  ['bbox', 'El rectángulo que encierra tu zona, escrito como oeste, sur, este, norte.'],
  ['EPSG', 'El código del sistema de coordenadas. EPSG:4326 es latitud y longitud en grados.'],
  ['Sin dato', 'Un píxel vacío, por ejemplo uno que estuvo siempre bajo nubes. No es lo mismo que cero.'],
  ['LiDAR', 'Un láser que mide alturas y entrega millones de puntos.'],
  ['Ortofoto', 'Una foto aérea corregida, sobre la que se puede medir como en un mapa.'],
  ['Trabajo (job)', 'Lo que entrega FloRast al pedirle algo: corre en segundo plano y lo puedes consultar o cancelar.'],
  ['Entorno', 'Una carpeta con un Python propio, para que tus proyectos no se mezclen.'],
];
