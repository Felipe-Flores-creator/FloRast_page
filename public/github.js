// Fuente de datos para GitHub Pages: cada publicación es un issue del repositorio y cada respuesta, un comentario.
export const PREFIJOS = { resultado: 'Resultado', duda: 'Duda', bug: 'Bug', critica: 'Crítica', discusion: 'Discusión', idea: 'Idea', novedad: 'Novedad' };
const PREFIJOS_EN = { resultado: 'Result', duda: 'Question', bug: 'Bug', critica: 'Critique', discusion: 'Discussion', idea: 'Idea', novedad: 'News' };
const POR_PAGINA = 18;
const plano = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Separa las imágenes del texto. Solo se aceptan las alojadas en GitHub.
export function separar(cuerpo) {
  const imagenes = [];
  const guardar = (todo, url) => {
    if (!/^https:\/\/(github\.com\/user-attachments\/assets\/|[a-z-]+\.githubusercontent\.com\/)/.test(url)) return todo;
    imagenes.push(url); return '';
  };
  const texto = (cuerpo || '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\((https:[^)\s]+)[^)]*\)/g, guardar)
    .replace(/<img\b[^>]*?\bsrc="(https:[^"]+)"[^>]*>/gi, guardar)
    .replace(/\n{3,}/g, '\n\n').trim();
  return { texto, imagenes };
}

export function aTema(i) {
  const m = i.title.match(/^\s*\[([^\]]+)\]\s*/);
  let categoria = m && Object.keys(PREFIJOS).find((k) => [k, plano(PREFIJOS_EN[k])].includes(plano(m[1])));
  const titulo = categoria ? i.title.slice(m[0].length) || i.title : i.title;
  const equipo = i.author_association === 'OWNER';
  if (!categoria || (categoria === 'novedad' && !equipo)) categoria = 'discusion';
  const etiquetas = (i.labels || []).map((l) => plano(l.name));
  return {
    id: i.number, categoria, titulo, ...separar(i.body), version: '', url: i.html_url,
    estado: i.state === 'closed' ? 'resuelto' : etiquetas.includes('en revision') ? 'revision' : 'abierto',
    fijado: etiquetas.includes('fijado'), creado: Date.parse(i.created_at), actividad: Date.parse(i.updated_at), editado: null,
    alias: i.user?.login || 'ghost', autorAdmin: equipo, comentarios: i.comments, votos: i.reactions?.['+1'] || 0, votado: false, mio: false,
  };
}

export function filtrar(todos, q) {
  const cat = q.get('categoria'); const b = plano(q.get('buscar') || ''); const p = Number(q.get('pagina')) || 0;
  const conteo = {};
  for (const t of todos) conteo[t.categoria] = (conteo[t.categoria] || 0) + 1;
  const clave = { utiles: (t) => t.votos * 1e14 + t.creado, nuevos: (t) => t.creado }[q.get('orden')] || ((t) => t.actividad);
  const lista = todos.filter((t) => (!cat || t.categoria === cat) && (!b || plano(`${t.titulo} ${t.texto} ${t.alias}`).includes(b)))
    .sort((x, y) => y.fijado - x.fijado || clave(y) - clave(x));
  return { temas: lista.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA), mas: lista.length > (p + 1) * POR_PAGINA, conteo };
}

export function enlaceNuevo(repo, { categoria, titulo, texto, version, idioma }) {
  const en = idioma === 'en';
  const cuerpo = texto + (version ? `\n\n${en ? 'FloRast version' : 'Versión de FloRast'}: ${version}` : '');
  const url = (c) => `https://github.com/${repo}/issues/new?${new URLSearchParams({ title: `[${(en ? PREFIJOS_EN : PREFIJOS)[categoria]}] ${titulo}`, body: c })}`;
  // GitHub rechaza direcciones muy largas: en ese caso el texto se copia y se pega a mano.
  return url(cuerpo).length < 7000 ? { url: url(cuerpo) } : { url: url(en ? '(Paste your text here: it is already copied)' : '(Pega aquí tu texto: ya está copiado)'), copiar: cuerpo };
}

export function fuenteGitHub(repo) {
  const memoria = new Map();
  // GitHub permite 60 lecturas por hora sin cuenta; se guarda cada respuesta 2 minutos.
  async function leer(ruta) {
    const m = memoria.get(ruta);
    if (m && Date.now() - m.t < 120_000) return m.d;
    const r = await fetch(`https://api.github.com/repos/${repo}${ruta}`, { headers: { Accept: 'application/vnd.github+json' } });
    if (r.status === 403 || r.status === 429) throw new Error('GitHub limita las lecturas por hora. Espera unos minutos o abre las publicaciones en GitHub.');
    if (r.status === 404 || r.status === 410) throw new Error('Esta publicación no existe o fue borrada.');
    if (!r.ok) throw new Error('GitHub no respondió. Intenta de nuevo.');
    const d = await r.json();
    memoria.set(ruta, { t: Date.now(), d });
    return d;
  }
  return async (ruta) => {
    const id = ruta.match(/^\/temas\/(\d+)$/)?.[1];
    if (id) {
      const [i, c] = await Promise.all([leer(`/issues/${id}`), leer(`/issues/${id}/comments?per_page=100`)]);
      if (i.pull_request) throw new Error('Esta publicación no existe o fue borrada.');
      return { tema: aTema(i), comentarios: c.map((x) => ({ id: x.id, ...separar(x.body), creado: Date.parse(x.created_at), alias: x.user?.login || 'ghost', autorAdmin: x.author_association === 'OWNER', url: x.html_url })) };
    }
    if (ruta.startsWith('/temas')) {
      const todos = [];
      for (let p = 1; p <= 5; p++) {
        const d = await leer(`/issues?state=all&sort=updated&per_page=100&page=${p}`);
        todos.push(...d.filter((i) => !i.pull_request).map(aTema));
        if (d.length < 100) break;
      }
      return filtrar(todos, new URLSearchParams(ruta.split('?')[1]));
    }
    throw new Error('Esto no está disponible aquí.');
  };
}
