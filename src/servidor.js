// API de la comunidad FloRast: Cloudflare Workers + D1. Sin dependencias.
const CATEGORIAS = ['resultado', 'duda', 'bug', 'critica', 'discusion', 'idea', 'novedad'];
const ESTADOS = ['abierto', 'revision', 'resuelto'];
const MAX_IMAGEN = 1_000_000;
const MAX_IMAGENES = 4;
const POR_PAGINA = 18;
const DIA = 86_400_000;
const HORA = 3_600_000;

class Falla extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; }
}

const json = (datos, estado = 200, cabeceras = {}) =>
  Response.json(datos, { status: estado, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cabeceras } });

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const azar = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

// Quita caracteres de control y marcas invisibles que permiten suplantar un alias.
const limpiar = (t) => t.normalize('NFKC').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim();

function campo(cuerpo, nombre, min, max, etiqueta) {
  const v = typeof cuerpo[nombre] === 'string' ? limpiar(cuerpo[nombre].replace(/\r\n?/g, '\n')) : '';
  if (v.length < min) throw new Falla(400, min === 1 ? `Falta ${etiqueta}.` : `Escribe al menos ${min} caracteres en ${etiqueta}.`);
  if (v.length > max) throw new Falla(400, `Máximo ${max} caracteres en ${etiqueta}.`);
  return v;
}

async function leerJson(req) {
  if (!(req.headers.get('Content-Type') || '').startsWith('application/json')) throw new Falla(415, 'Se esperaba JSON.');
  const t = await req.text();
  if (t.length > 60_000) throw new Falla(413, 'El mensaje es demasiado largo.');
  let c;
  try { c = JSON.parse(t); } catch { throw new Falla(400, 'JSON no válido.'); }
  if (!c || typeof c !== 'object') throw new Falla(400, 'JSON no válido.');
  return c;
}

async function usuarioDe(req, db) {
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)sesion=([0-9a-f]{64})/);
  if (!m) return null;
  return db.prepare('SELECT u.id, u.alias, u.admin FROM sesiones s JOIN usuarios u ON u.id = s.usuario WHERE s.hash = ? AND s.vence > ?')
    .bind(await sha(m[1]), Date.now()).first();
}

async function limitar(ctx, accion, max) {
  ctx.sal ??= await ctx.db.prepare("SELECT valor FROM ajustes WHERE clave = 'sal'").first('valor');
  const clave = `${accion}:${await sha(ctx.sal + ctx.ip)}`;
  const ahora = Date.now();
  const n = await ctx.db.prepare(
    `INSERT INTO limites VALUES (?1, 1, ?2) ON CONFLICT(clave) DO UPDATE SET
       n = CASE WHEN vence < ?3 THEN 1 ELSE n + 1 END,
       vence = CASE WHEN vence < ?3 THEN ?2 ELSE vence END
     RETURNING n`).bind(clave, ahora + HORA, ahora).first('n');
  if (n > max) throw new Falla(429, 'Vas muy rápido. Espera un rato y vuelve a intentarlo.');
}

const publico = (u) => u && { alias: u.alias, admin: !!u.admin };

async function abrirSesion(ctx, usuario, extra = {}, estado = 200) {
  const token = azar(32);
  await ctx.db.batch([
    ctx.db.prepare('INSERT INTO sesiones VALUES (?, ?, ?)').bind(await sha(token), usuario.id, Date.now() + 180 * DIA),
    ctx.db.prepare('DELETE FROM sesiones WHERE vence < ?').bind(Date.now()),
    ctx.db.prepare('DELETE FROM limites WHERE vence < ?').bind(Date.now()),
  ]);
  const seguro = ctx.url.protocol === 'https:' ? '; Secure' : '';
  return json({ usuario: publico(usuario), ...extra }, estado, {
    'Set-Cookie': `sesion=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${180 * 86400}${seguro}`,
  });
}

function exigir(ctx) {
  if (!ctx.yo) throw new Falla(401, 'Primero elige un alias.');
  return ctx.yo;
}
function exigirAdmin(ctx) {
  if (!exigir(ctx).admin) throw new Falla(403, 'Solo para quien administra.');
}

async function crearUsuario(ctx) {
  const c = await leerJson(ctx.req);
  if (c.web) throw new Falla(400, 'No se pudo crear el alias.'); // campo trampa para bots
  const alias = campo(c, 'alias', 3, 24, 'el alias');
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(alias)) throw new Falla(400, 'El alias solo admite letras, números, espacios, punto, guion y guion bajo.');
  const norm = alias.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ ._-]/g, '');
  if (/^(admin|administrador|moderador|florast|soporte)/.test(norm)) throw new Falla(400, 'Ese alias está reservado.');
  await limitar(ctx, 'alta', 10);
  const codigo = azar(10).match(/.{5}/g).join('-');
  let fila;
  try {
    fila = await ctx.db.prepare('INSERT INTO usuarios (alias, alias_norm, codigo_hash, creado) VALUES (?, ?, ?, ?) RETURNING id, alias, admin')
      .bind(alias, norm, await sha(codigo), Date.now()).first();
  } catch (e) {
    if (/UNIQUE/.test(e.message)) throw new Falla(409, 'Ese alias ya está ocupado. Si es tuyo, entra con tu código.');
    throw e;
  }
  return abrirSesion(ctx, fila, { codigo }, 201);
}

async function entrar(ctx) {
  await limitar(ctx, 'entrar', 20);
  const codigo = campo(await leerJson(ctx.req), 'codigo', 1, 60, 'el código').toLowerCase();
  const u = await ctx.db.prepare('SELECT id, alias, admin FROM usuarios WHERE codigo_hash = ?').bind(await sha(codigo)).first();
  if (!u) throw new Falla(401, 'Ese código no corresponde a ningún alias.');
  return abrirSesion(ctx, u);
}

async function salir(ctx) {
  const m = (ctx.req.headers.get('Cookie') || '').match(/sesion=([0-9a-f]{64})/);
  if (m) await ctx.db.prepare('DELETE FROM sesiones WHERE hash = ?').bind(await sha(m[1])).run();
  return json({ ok: true }, 200, { 'Set-Cookie': 'sesion=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });
}

async function hacerAdmin(ctx) {
  const yo = exigir(ctx);
  await limitar(ctx, 'admin', 8);
  const clave = campo(await leerJson(ctx.req), 'clave', 1, 200, 'la clave');
  // Se comparan hashes para que el tiempo de respuesta no revele la clave.
  if (!ctx.env.CLAVE_ADMIN || (await sha(clave)) !== (await sha(ctx.env.CLAVE_ADMIN))) throw new Falla(403, 'Clave incorrecta.');
  await ctx.db.prepare('UPDATE usuarios SET admin = 1 WHERE id = ?').bind(yo.id).run();
  return json({ usuario: { alias: yo.alias, admin: true } });
}

const SELECT_TEMA = `SELECT t.id, t.categoria, t.titulo, t.texto, t.version, t.estado, t.fijado, t.creado, t.editado, t.actividad,
  u.alias, u.admin, t.usuario AS autor,
  (SELECT COUNT(*) FROM comentarios c WHERE c.tema = t.id) AS comentarios,
  (SELECT COUNT(*) FROM votos v WHERE v.tema = t.id) AS votos,
  EXISTS(SELECT 1 FROM votos v WHERE v.tema = t.id AND v.usuario = ?1) AS votado,
  (SELECT group_concat(id) FROM (SELECT i.id FROM imagenes i WHERE i.tema = t.id ORDER BY i.creado, i.rowid)) AS imagenes
  FROM temas t JOIN usuarios u ON u.id = t.usuario`;

const formaTema = (yo) => ({ autor, imagenes, admin, fijado, votado, ...t }) => ({
  ...t, autorAdmin: !!admin, fijado: !!fijado, votado: !!votado,
  imagenes: imagenes ? imagenes.split(',') : [], mio: !!yo && yo.id === autor,
});

async function listar(ctx) {
  const q = ctx.url.searchParams;
  const cat = q.get('categoria');
  const buscar = (q.get('buscar') || '').trim().slice(0, 80);
  const pagina = Math.min(Math.max(parseInt(q.get('pagina')) || 0, 0), 500);
  const orden = { utiles: 'votos DESC, t.creado DESC', nuevos: 't.creado DESC' }[q.get('orden')] || 't.actividad DESC';
  const donde = [];
  const datos = [ctx.yo?.id ?? 0];
  if (CATEGORIAS.includes(cat)) { datos.push(cat); donde.push(`t.categoria = ?${datos.length}`); }
  if (buscar) {
    datos.push(`%${buscar.replace(/[\\%_]/g, '\\$&')}%`);
    const p = `?${datos.length} ESCAPE '\\'`;
    donde.push(`(t.titulo LIKE ${p} OR t.texto LIKE ${p} OR u.alias LIKE ${p})`);
  }
  const sql = `${SELECT_TEMA} ${donde.length ? 'WHERE ' + donde.join(' AND ') : ''}
    ORDER BY t.fijado DESC, ${orden}, t.id DESC LIMIT ${POR_PAGINA + 1} OFFSET ${pagina * POR_PAGINA}`;
  const [lista, conteo] = await ctx.db.batch([
    ctx.db.prepare(sql).bind(...datos),
    ctx.db.prepare('SELECT categoria, COUNT(*) AS n FROM temas GROUP BY categoria'),
  ]);
  const temas = lista.results.map(formaTema(ctx.yo));
  return json({
    temas: temas.slice(0, POR_PAGINA).map((t) => ({ ...t, texto: t.texto.slice(0, 400) })),
    mas: temas.length > POR_PAGINA,
    conteo: Object.fromEntries(conteo.results.map((r) => [r.categoria, r.n])),
  });
}

async function verTema(ctx, id) {
  const [tema, coms] = await ctx.db.batch([
    ctx.db.prepare(`${SELECT_TEMA} WHERE t.id = ?2`).bind(ctx.yo?.id ?? 0, id),
    ctx.db.prepare(`SELECT c.id, c.texto, c.creado, c.editado, c.usuario AS autor, u.alias, u.admin,
      (SELECT group_concat(id) FROM (SELECT i.id FROM imagenes i WHERE i.comentario = c.id ORDER BY i.creado, i.rowid)) AS imagenes
      FROM comentarios c JOIN usuarios u ON u.id = c.usuario WHERE c.tema = ? ORDER BY c.id LIMIT 500`).bind(id),
  ]);
  if (!tema.results[0]) throw new Falla(404, 'Esta publicación no existe o fue borrada.');
  return json({
    tema: formaTema(ctx.yo)(tema.results[0]),
    comentarios: coms.results.map(({ autor, imagenes, admin, ...c }) => ({
      ...c, autorAdmin: !!admin, mio: ctx.yo?.id === autor, imagenes: imagenes ? imagenes.split(',') : [],
    })),
  });
}

async function idsImagenes(ctx, c) {
  const ids = Array.isArray(c.imagenes) ? [...new Set(c.imagenes)] : [];
  if (!ids.length) return [];
  if (ids.length > MAX_IMAGENES) throw new Falla(400, `Máximo ${MAX_IMAGENES} imágenes.`);
  if (!ids.every((i) => typeof i === 'string' && /^[0-9a-f]{32}$/.test(i))) throw new Falla(400, 'Imagen no válida.');
  const n = await ctx.db.prepare(`SELECT COUNT(*) AS n FROM imagenes WHERE usuario = ? AND tema IS NULL AND comentario IS NULL AND id IN (${ids.map(() => '?')})`)
    .bind(ctx.yo.id, ...ids).first('n');
  if (n !== ids.length) throw new Falla(400, 'Una imagen ya no está disponible. Vuelve a subirla.');
  return ids;
}

async function crearTema(ctx) {
  const yo = exigir(ctx);
  const c = await leerJson(ctx.req);
  if (!CATEGORIAS.includes(c.categoria)) throw new Falla(400, 'Elige una categoría.');
  if (c.categoria === 'novedad') exigirAdmin(ctx);
  const titulo = campo(c, 'titulo', 5, 120, 'el título').replace(/\s+/g, ' ');
  const texto = campo(c, 'texto', 10, 10_000, 'el texto');
  const version = campo(c, 'version', 0, 40, 'la versión');
  const ids = await idsImagenes(ctx, c);
  await limitar(ctx, 'tema', 12);
  const ahora = Date.now();
  const id = await ctx.db.prepare('INSERT INTO temas (usuario, categoria, titulo, texto, version, creado, actividad) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(yo.id, c.categoria, titulo, texto, version, ahora, ahora).first('id');
  if (ids.length) await ctx.db.batch(ids.map((i) => ctx.db.prepare('UPDATE imagenes SET tema = ? WHERE id = ?').bind(id, i)));
  return json({ id }, 201);
}

async function crearComentario(ctx, tema) {
  const yo = exigir(ctx);
  const c = await leerJson(ctx.req);
  const texto = campo(c, 'texto', 2, 5000, 'el comentario');
  if (!await ctx.db.prepare('SELECT 1 AS x FROM temas WHERE id = ?').bind(tema).first()) throw new Falla(404, 'Esta publicación ya no existe.');
  const ids = await idsImagenes(ctx, c);
  await limitar(ctx, 'comentario', 40);
  const ahora = Date.now();
  const id = await ctx.db.prepare('INSERT INTO comentarios (tema, usuario, texto, creado) VALUES (?, ?, ?, ?) RETURNING id')
    .bind(tema, yo.id, texto, ahora).first('id');
  await ctx.db.batch([
    ctx.db.prepare('UPDATE temas SET actividad = ? WHERE id = ?').bind(ahora, tema),
    ...ids.map((i) => ctx.db.prepare('UPDATE imagenes SET comentario = ? WHERE id = ?').bind(id, i)),
  ]);
  return json({ id }, 201);
}

// Trae la fila si quien pide es su autor o administra; si no, corta.
async function propio(ctx, tabla, id) {
  const yo = exigir(ctx);
  const f = await ctx.db.prepare(`SELECT usuario FROM ${tabla} WHERE id = ?`).bind(id).first();
  if (!f) throw new Falla(404, 'Ya no existe.');
  if (f.usuario !== yo.id && !yo.admin) throw new Falla(403, 'Solo puedes cambiar lo que tú publicaste.');
  return f.usuario === yo.id;
}

async function editarTema(ctx, id) {
  const esMio = await propio(ctx, 'temas', id);
  const c = await leerJson(ctx.req);
  const cambios = [];
  const datos = [];
  if ('estado' in c) {
    if (!ESTADOS.includes(c.estado)) throw new Falla(400, 'Estado no válido.');
    if (c.estado === 'revision') exigirAdmin(ctx);
    cambios.push('estado = ?'); datos.push(c.estado);
  }
  if ('fijado' in c) { exigirAdmin(ctx); cambios.push('fijado = ?'); datos.push(c.fijado ? 1 : 0); }
  if ('texto' in c) {
    if (!esMio) throw new Falla(403, 'Solo su autor puede editar el texto.');
    cambios.push('texto = ?', 'editado = ?'); datos.push(campo(c, 'texto', 10, 10_000, 'el texto'), Date.now());
  }
  if (!cambios.length) throw new Falla(400, 'No hay cambios.');
  await ctx.db.prepare(`UPDATE temas SET ${cambios.join(', ')} WHERE id = ?`).bind(...datos, id).run();
  return json({ ok: true });
}

async function editarComentario(ctx, id) {
  if (!await propio(ctx, 'comentarios', id)) throw new Falla(403, 'Solo su autor puede editar el texto.');
  const texto = campo(await leerJson(ctx.req), 'texto', 2, 5000, 'el comentario');
  await ctx.db.prepare('UPDATE comentarios SET texto = ?, editado = ? WHERE id = ?').bind(texto, Date.now(), id).run();
  return json({ ok: true });
}

async function borrar(ctx, tabla, id) {
  await propio(ctx, tabla, id);
  await ctx.db.prepare(`DELETE FROM ${tabla} WHERE id = ?`).bind(id).run();
  return json({ ok: true });
}

async function votar(ctx, id) {
  const yo = exigir(ctx);
  await limitar(ctx, 'voto', 200);
  if (!await ctx.db.prepare('SELECT 1 AS x FROM temas WHERE id = ?').bind(id).first()) throw new Falla(404, 'Ya no existe.');
  const quitado = await ctx.db.prepare('DELETE FROM votos WHERE tema = ? AND usuario = ?').bind(id, yo.id).run();
  if (!quitado.meta.changes) await ctx.db.prepare('INSERT OR IGNORE INTO votos VALUES (?, ?)').bind(id, yo.id).run();
  const votos = await ctx.db.prepare('SELECT COUNT(*) AS n FROM votos WHERE tema = ?').bind(id).first('n');
  return json({ votos, votado: !quitado.meta.changes });
}

function tipoImagen(b) {
  const t = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && t(1, 'PNG\r\n\x1a\n')) return 'image/png';
  if (t(0, 'RIFF') && t(8, 'WEBP')) return 'image/webp';
  return null;
}

async function subirImagen(ctx) {
  const yo = exigir(ctx);
  if (Number(ctx.req.headers.get('Content-Length')) > MAX_IMAGEN) {
    // Se descarta sin acumularla: responder sin leerla puede cortar la conexión antes de que llegue el aviso.
    await ctx.req.body?.pipeTo(new WritableStream());
    throw new Falla(413, 'La imagen pesa demasiado.');
  }
  await limitar(ctx, 'imagen', 40);
  const b = new Uint8Array(await ctx.req.arrayBuffer());
  if (b.length > MAX_IMAGEN) throw new Falla(413, 'La imagen pesa demasiado.');
  const tipo = tipoImagen(b); // se mira el contenido, no lo que declara el navegador
  if (!tipo) throw new Falla(415, 'Solo se aceptan imágenes JPG, PNG o WebP.');
  const id = azar(16);
  await ctx.db.batch([
    ctx.db.prepare('INSERT INTO imagenes (id, usuario, tipo, datos, creado) VALUES (?, ?, ?, ?, ?)').bind(id, yo.id, tipo, b.buffer, Date.now()),
    ctx.db.prepare('DELETE FROM imagenes WHERE tema IS NULL AND comentario IS NULL AND creado < ?').bind(Date.now() - DIA),
  ]);
  return json({ id }, 201);
}

async function verImagen(ctx, id) {
  const f = await ctx.db.prepare('SELECT tipo, datos FROM imagenes WHERE id = ?').bind(id).first();
  if (!f) return new Response('No existe', { status: 404 });
  return new Response(new Uint8Array(f.datos), {
    headers: {
      'Content-Type': f.tipo, 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'public, max-age=86400',
    },
  });
}

async function reportar(ctx) {
  const yo = exigir(ctx);
  const c = await leerJson(ctx.req);
  const motivo = campo(c, 'motivo', 3, 500, 'el motivo');
  const tema = Number(c.tema);
  const com = c.comentario ? Number(c.comentario) : null;
  const existe = com
    ? await ctx.db.prepare('SELECT 1 AS x FROM comentarios WHERE id = ? AND tema = ?').bind(com, tema).first()
    : Number.isInteger(tema) && await ctx.db.prepare('SELECT 1 AS x FROM temas WHERE id = ?').bind(tema).first();
  if (!existe) throw new Falla(404, 'Ya no existe.');
  await limitar(ctx, 'reporte', 20);
  await ctx.db.prepare('INSERT INTO reportes (usuario, tema, comentario, motivo, creado) VALUES (?, ?, ?, ?, ?)').bind(yo.id, tema, com, motivo, Date.now()).run();
  return json({ ok: true }, 201);
}

async function verReportes(ctx) {
  exigirAdmin(ctx);
  const r = await ctx.db.prepare(`SELECT r.id, r.tema, r.comentario, r.motivo, r.creado, u.alias, t.titulo
    FROM reportes r JOIN usuarios u ON u.id = r.usuario JOIN temas t ON t.id = r.tema ORDER BY r.id DESC LIMIT 200`).all();
  return json({ reportes: r.results });
}

async function cerrarReporte(ctx, id) {
  exigirAdmin(ctx);
  await ctx.db.prepare('DELETE FROM reportes WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

const RUTAS = [
  ['GET', /^\/api\/yo$/, (ctx) => json({ usuario: publico(ctx.yo) })],
  ['POST', /^\/api\/usuarios$/, crearUsuario],
  ['POST', /^\/api\/entrar$/, entrar],
  ['POST', /^\/api\/salir$/, salir],
  ['POST', /^\/api\/admin$/, hacerAdmin],
  ['GET', /^\/api\/temas$/, listar],
  ['POST', /^\/api\/temas$/, crearTema],
  ['GET', /^\/api\/temas\/(\d{1,15})$/, verTema],
  ['PATCH', /^\/api\/temas\/(\d{1,15})$/, editarTema],
  ['DELETE', /^\/api\/temas\/(\d{1,15})$/, (ctx, id) => borrar(ctx, 'temas', id)],
  ['POST', /^\/api\/temas\/(\d{1,15})\/comentarios$/, crearComentario],
  ['POST', /^\/api\/temas\/(\d{1,15})\/voto$/, votar],
  ['PATCH', /^\/api\/comentarios\/(\d{1,15})$/, editarComentario],
  ['DELETE', /^\/api\/comentarios\/(\d{1,15})$/, (ctx, id) => borrar(ctx, 'comentarios', id)],
  ['POST', /^\/api\/imagenes$/, subirImagen],
  ['POST', /^\/api\/reportes$/, reportar],
  ['GET', /^\/api\/reportes$/, verReportes],
  ['DELETE', /^\/api\/reportes\/(\d{1,15})$/, cerrarReporte],
];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const ctx = { req, env, url, db: env.DB, ip: req.headers.get('CF-Connecting-IP') || 'local' };
    try {
      const img = url.pathname.match(/^\/imagen\/([0-9a-f]{32})$/);
      if (img && req.method === 'GET') return await verImagen(ctx, img[1]);
      if (req.method !== 'GET') {
        // Evita que otro sitio publique con la sesión de quien lo visita.
        const origen = req.headers.get('Origin');
        if (origen !== url.origin) throw new Falla(403, 'Origen no permitido.');
      }
      for (const [metodo, ruta, fn] of RUTAS) {
        const m = req.method === metodo && url.pathname.match(ruta);
        if (!m) continue;
        ctx.yo = await usuarioDe(req, env.DB);
        return await fn(ctx, m[1] && Number(m[1]));
      }
      throw new Falla(404, 'No existe.');
    } catch (e) {
      if (e instanceof Falla) return json({ error: e.message }, e.codigo);
      console.error(e);
      return json({ error: 'Algo falló en el servidor. Intenta de nuevo.' }, 500);
    }
  },
};
