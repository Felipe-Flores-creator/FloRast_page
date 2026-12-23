// Convierte lo que escribe una persona en un script de FloRast listo para ejecutar.
export function armarGuion({ centro, ancho, inicio, fin, indice }, hoy = new Date()) {
  const m = String(centro).trim().match(/^\(?\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*[,;\s]\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*\)?$/);
  if (!m) return { error: 'Escribe dos números separados por una coma, como -34.49, -72.00. Usa punto para los decimales.' };
  const lat = Number(m[1]); const lon = Number(m[2]);
  if (Math.abs(lat) > 80 || Math.abs(lon) > 180) return { error: 'Revisa el orden: primero la latitud y después la longitud.' };
  const km = Number(ancho);
  if (!(km >= 1 && km <= 50)) return { error: 'El ancho debe estar entre 1 y 50 kilómetros.' };
  const dia = /^\d{4}-\d{2}-\d{2}$/;
  if (!dia.test(inicio) || !dia.test(fin)) return { error: 'Elige las dos fechas.' };
  if (inicio > fin) return { error: 'La fecha de inicio debe ser anterior a la de término.' };
  if (inicio < '2015-07-01') return { error: 'Sentinel-2 empezó a tomar imágenes a mediados de 2015. Elige una fecha posterior.' };
  if (new Date(`${inicio}T00:00:00Z`) > hoy) return { error: 'Esas fechas todavía no llegan.' };
  const dLat = km / 2 / 111.32; const dLon = dLat / Math.cos((lat * Math.PI) / 180);
  if (Math.abs(lon) + dLon > 180) return { error: 'La zona cruza el límite de 180 grados. Elige otra.' };
  const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat].map((x) => x.toFixed(4)).join(', ');
  return { ancho: km, guion: `import florast

job = florast.composite(
    bbox=(${bbox}),  # oeste, sur, este, norte
    datetime="${inicio}T00:00:00Z/${fin}T23:59:59Z",
    index="${indice}",
    output="${indice}_mi_mapa.tif",
)
while not job.wait(1):
    p = job.progress()
    print(f"{p['stage']}: {p['fraction']:.0%}")
print("Listo:", job.result()["path"])
` };
}
