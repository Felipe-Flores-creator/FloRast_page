CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY,
  alias TEXT NOT NULL,
  alias_norm TEXT NOT NULL UNIQUE,
  codigo_hash TEXT NOT NULL,
  admin INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL
);
CREATE TABLE sesiones (
  hash TEXT PRIMARY KEY,
  usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  vence INTEGER NOT NULL
);
CREATE TABLE temas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario INTEGER NOT NULL REFERENCES usuarios(id),
  categoria TEXT NOT NULL,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'abierto',
  fijado INTEGER NOT NULL DEFAULT 0,
  creado INTEGER NOT NULL,
  editado INTEGER,
  actividad INTEGER NOT NULL
);
CREATE INDEX temas_actividad ON temas(fijado, actividad);
CREATE TABLE comentarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tema INTEGER NOT NULL REFERENCES temas(id) ON DELETE CASCADE,
  usuario INTEGER NOT NULL REFERENCES usuarios(id),
  texto TEXT NOT NULL,
  creado INTEGER NOT NULL,
  editado INTEGER
);
CREATE INDEX comentarios_tema ON comentarios(tema);
CREATE TABLE imagenes (
  id TEXT PRIMARY KEY,
  usuario INTEGER NOT NULL REFERENCES usuarios(id),
  tema INTEGER REFERENCES temas(id) ON DELETE CASCADE,
  comentario INTEGER REFERENCES comentarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  datos BLOB NOT NULL,
  creado INTEGER NOT NULL
);
CREATE INDEX imagenes_tema ON imagenes(tema);
CREATE INDEX imagenes_comentario ON imagenes(comentario);
CREATE TABLE votos (
  tema INTEGER NOT NULL REFERENCES temas(id) ON DELETE CASCADE,
  usuario INTEGER NOT NULL REFERENCES usuarios(id),
  PRIMARY KEY (tema, usuario)
);
CREATE TABLE reportes (
  id INTEGER PRIMARY KEY,
  usuario INTEGER NOT NULL REFERENCES usuarios(id),
  tema INTEGER NOT NULL REFERENCES temas(id) ON DELETE CASCADE,
  comentario INTEGER REFERENCES comentarios(id) ON DELETE CASCADE,
  motivo TEXT NOT NULL,
  creado INTEGER NOT NULL
);
-- Límites de uso. La IP se guarda solo como hash con sal, y se borra al vencer la ventana.
CREATE TABLE limites (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, vence INTEGER NOT NULL);
CREATE TABLE ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
INSERT INTO ajustes VALUES ('sal', lower(hex(randomblob(32))));
