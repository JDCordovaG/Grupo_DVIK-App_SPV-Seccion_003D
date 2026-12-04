// Public REST API for Render + managed PostgreSQL (Node 22+).
const http = require('node:http');
const crypto = require('node:crypto');
const ambitos = require('./ambitos.json');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
  max: 5,
  idleTimeoutMillis: 30000,
});
const sessionSecret = process.env.SESSION_SECRET || 'local-only-change-me';
const iterations = 310000;

function json(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(body);
}

async function body(req, maxBytes = 65536) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > maxBytes) throw Object.assign(new Error('Cuerpo demasiado grande'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error();
    return parsed;
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

function userFrom(req) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return undefined;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return undefined;
  const expected = crypto.createHmac('sha256', sessionSecret).update(payload).digest();
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return undefined;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return claims.exp > Math.floor(Date.now() / 1000) ? claims.sub : undefined;
  } catch { return undefined; }
}

function session(user) {
  const payload = Buffer.from(JSON.stringify({
    sub: user.idUsuario,
    exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  const token = `${payload}.${signature}`;
  return { token, usuario: { idUsuario: user.idUsuario, nombreUsuario: user.nombreUsuario } };
}

function validate(record) {
  const scope = Number(record.idAmbito);
  if (!Number.isInteger(scope) || scope < 1 || scope > 4) {
    throw Object.assign(new Error('idAmbito debe ser un número entre 1 y 4'), { status: 400 });
  }
  if (typeof record.fechaHora !== 'string' || !record.fechaHora.trim() || record.fechaHora.length > 40) {
    throw Object.assign(new Error('fechaHora es obligatoria (máximo 40 caracteres)'), { status: 400 });
  }
  if (!record.datos || Array.isArray(record.datos) || typeof record.datos !== 'object') {
    throw Object.assign(new Error('datos debe ser un objeto JSON'), { status: 400 });
  }
  const sync = record.estadoSincronizacion || 'sincronizado';
  if (typeof sync !== 'string' || sync.length > 30) {
    throw Object.assign(new Error('estadoSincronizacion inválido'), { status: 400 });
  }
  return { scope, date: record.fechaHora.trim(), sync, data: record.datos };
}

const recordColumns = `id_registro AS "idRegistro", id_usuario AS "idUsuario",
  id_ambito AS "idAmbito", fecha_hora AS "fechaHora",
  estado_sincronizacion AS "estadoSincronizacion", datos,
  creado_en AS "creadoEn", actualizado_en AS "actualizadoEn"`;

async function handle(req, res) {
  const route = new URL(req.url, `https://${req.headers.host || 'localhost'}`).pathname.replace(/\/$/, '') || '/';
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (req.method === 'GET' && route === '/health') {
    try {
      await pool.query('SELECT 1');
      return json(res, 200, { status: 'ok', service: 'mente-en-equilibrio', database: 'connected' });
    } catch {
      return json(res, 503, { status: 'error', database: 'unavailable' });
    }
  }
  if (req.method === 'GET' && route === '/api/ambitos.json') {
    return json(res, 200, ambitos);
  }

  if (req.method === 'POST' && ['/api/auth/registro', '/api/auth/login'].includes(route)) {
    const input = await body(req);
    const name = String(input.nombreUsuario || '').trim();
    const normalized = name.toLowerCase();
    const password = input.contrasena;
    if (route.endsWith('/registro')) {
      if (!/^[a-zA-Z0-9]{3,30}$/.test(name)) {
        return json(res, 400, { error: 'El nombre debe tener 3 a 30 caracteres alfanuméricos' });
      }
      if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        return json(res, 400, { error: 'La contraseña debe tener entre 8 y 128 caracteres' });
      }
      const salt = crypto.randomBytes(16);
      const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
      try {
        const result = await pool.query(`INSERT INTO mente_equilibrio_usuarios
          (nombre_usuario,nombre_normalizado,contrasena_hash,contrasena_sal)
          VALUES($1,$2,$3,$4) RETURNING id_usuario AS "idUsuario", nombre_usuario AS "nombreUsuario"`,
        [name, normalized, hash.toString('hex'), salt.toString('hex')]);
        return json(res, 201, session(result.rows[0]));
      } catch (error) {
        if (error.code === '23505') return json(res, 409, { error: 'El nombre de usuario ya está registrado' });
        throw error;
      }
    }
    const result = await pool.query(`SELECT id_usuario AS "idUsuario", nombre_usuario AS "nombreUsuario",
      contrasena_hash, contrasena_sal FROM mente_equilibrio_usuarios WHERE nombre_normalizado=$1`, [normalized]);
    const user = result.rows[0];
    if (!user || typeof password !== 'string') return json(res, 401, { error: 'Credenciales inválidas' });
    const expected = Buffer.from(user.contrasena_hash, 'hex');
    const actual = crypto.pbkdf2Sync(password, Buffer.from(user.contrasena_sal, 'hex'), iterations, 32, 'sha256');
    if (!crypto.timingSafeEqual(actual, expected)) return json(res, 401, { error: 'Credenciales inválidas' });
    return json(res, 200, session(user));
  }

  const uid = userFrom(req);
  if (!uid) return json(res, 401, { error: 'Autenticación requerida' });

  if (route === '/api/perfil/foto' && req.method === 'GET') {
    const result = await pool.query(
      'SELECT foto_base64 AS "fotoBase64" FROM mente_equilibrio_usuarios WHERE id_usuario=$1',
      [uid]
    );
    return json(res, 200, { fotoBase64: result.rows[0]?.fotoBase64 || null });
  }
  if (route === '/api/perfil/foto' && req.method === 'PUT') {
    const input = await body(req, 2_100_000);
    const foto = input.fotoBase64;
    if (typeof foto !== 'string' || foto.length === 0 || foto.length > 2_000_000 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(foto)) {
      return json(res, 400, { error: 'La foto debe ser una imagen JPEG Base64 de hasta 1.5 MB' });
    }
    const bytes = Buffer.from(foto, 'base64');
    if (bytes.length > 1_500_000 || bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      return json(res, 400, { error: 'La foto debe ser una imagen JPEG válida de hasta 1.5 MB' });
    }
    await pool.query('UPDATE mente_equilibrio_usuarios SET foto_base64=$1 WHERE id_usuario=$2', [foto, uid]);
    return json(res, 200, { fotoBase64: foto });
  }

  const matched = route.match(/^\/api\/registros(?:\/(\d+))?$/);
  if (!matched) return json(res, 404, { error: 'Endpoint no encontrado' });
  const id = matched[1] ? Number(matched[1]) : null;

  if (req.method === 'GET' && id === null) {
    const result = await pool.query(`SELECT ${recordColumns} FROM mente_equilibrio_registros
      WHERE id_usuario=$1 ORDER BY fecha_hora DESC,id_registro DESC`, [uid]);
    return json(res, 200, result.rows);
  }
  if (req.method === 'GET' && id !== null) {
    const result = await pool.query(`SELECT ${recordColumns} FROM mente_equilibrio_registros
      WHERE id_registro=$1 AND id_usuario=$2`, [id, uid]);
    return result.rowCount ? json(res, 200, result.rows[0]) : json(res, 404, { error: 'Registro no encontrado' });
  }
  if (req.method === 'POST' && id === null) {
    const value = validate(await body(req));
    const result = await pool.query(`INSERT INTO mente_equilibrio_registros
      (id_usuario,id_ambito,fecha_hora,estado_sincronizacion,datos) VALUES($1,$2,$3,$4,$5)
      RETURNING ${recordColumns}`, [uid, value.scope, value.date, value.sync, JSON.stringify(value.data)]);
    return json(res, 201, result.rows[0]);
  }
  if (req.method === 'PUT' && id !== null) {
    const value = validate(await body(req));
    const result = await pool.query(`UPDATE mente_equilibrio_registros SET id_ambito=$1,fecha_hora=$2,
      estado_sincronizacion=$3,datos=$4,actualizado_en=NOW()
      WHERE id_registro=$5 AND id_usuario=$6 RETURNING ${recordColumns}`,
    [value.scope, value.date, value.sync, JSON.stringify(value.data), id, uid]);
    return result.rowCount ? json(res, 200, result.rows[0]) : json(res, 404, { error: 'Registro no encontrado' });
  }
  if (req.method === 'DELETE' && id !== null) {
    const result = await pool.query('DELETE FROM mente_equilibrio_registros WHERE id_registro=$1 AND id_usuario=$2', [id, uid]);
    return result.rowCount ? json(res, 200, { eliminado: true, idRegistro: id }) : json(res, 404, { error: 'Registro no encontrado' });
  }
  return json(res, 405, { error: 'Método no permitido' });
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL no está configurada');
  if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET no está configurada');
  }
  await pool.query(`CREATE TABLE IF NOT EXISTS mente_equilibrio_usuarios (
    id_usuario SERIAL PRIMARY KEY, nombre_usuario TEXT NOT NULL,
    nombre_normalizado TEXT NOT NULL UNIQUE, contrasena_hash TEXT NOT NULL,
    contrasena_sal TEXT NOT NULL, foto_base64 TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await pool.query('ALTER TABLE mente_equilibrio_usuarios ADD COLUMN IF NOT EXISTS foto_base64 TEXT');
  await pool.query(`CREATE TABLE IF NOT EXISTS mente_equilibrio_registros (
    id_registro SERIAL PRIMARY KEY,
    id_usuario INTEGER NOT NULL REFERENCES mente_equilibrio_usuarios(id_usuario) ON DELETE CASCADE,
    id_ambito SMALLINT NOT NULL CHECK (id_ambito BETWEEN 1 AND 4),
    fecha_hora TEXT NOT NULL, estado_sincronizacion TEXT NOT NULL DEFAULT 'sincronizado',
    datos JSONB NOT NULL DEFAULT '{}'::jsonb, creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await pool.query('CREATE INDEX IF NOT EXISTS idx_me_registros_usuario_fecha ON mente_equilibrio_registros(id_usuario, fecha_hora DESC)');
  const server = http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : 'Error interno del servidor' });
      else res.destroy();
    });
  });
  const port = Number(process.env.PORT || 8000);
  server.listen(port, '0.0.0.0', () => console.log(`API lista en puerto ${port}`));
  const stop = () => server.close(async () => { await pool.end(); process.exit(0); });
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((error) => { console.error('No se pudo iniciar la API:', error.message); process.exit(1); });
