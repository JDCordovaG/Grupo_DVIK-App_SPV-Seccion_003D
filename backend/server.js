// Servidor REST de Mente en Equilibrio. Requiere Node.js 22+ (node:sqlite).
// Iniciar con: node server.js
const http = require('node:http');
const crypto = require('node:crypto');
const path = require('node:path');
const ambitos = require('./ambitos.json');
const { DatabaseSync } = require('node:sqlite');

const host = process.env.MENTE_HOST || '0.0.0.0';
const port = Number(process.env.MENTE_PORT || 8000);
const filename = process.env.MENTE_DB_PATH || path.join(__dirname, 'mente_en_equilibrio.db');
const db = new DatabaseSync(filename);
const sessionSecret = process.env.SESSION_SECRET || 'local-only-change-me';
const iterations = 310000;

db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS usuarios (
    idUsuario INTEGER PRIMARY KEY AUTOINCREMENT,
    nombreUsuario TEXT NOT NULL,
    nombreNormalizado TEXT NOT NULL UNIQUE,
    contrasenaHash TEXT NOT NULL,
    contrasenaSal TEXT NOT NULL,
    creadoEn TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS registros (
    idRegistro INTEGER PRIMARY KEY AUTOINCREMENT,
    idUsuario INTEGER NOT NULL REFERENCES usuarios(idUsuario) ON DELETE CASCADE,
    idAmbito INTEGER NOT NULL CHECK(idAmbito BETWEEN 1 AND 4),
    fechaHora TEXT NOT NULL,
    estadoSincronizacion TEXT NOT NULL DEFAULT 'sincronizado',
    datos TEXT NOT NULL DEFAULT '{}',
    creadoEn TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizadoEn TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_registros_usuario_fecha
    ON registros(idUsuario, fechaHora DESC);
`);

function send(res, status, payload) {
  const body = JSON.stringify(payload);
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

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 65536) throw Object.assign(new Error('Cuerpo demasiado grande'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error();
    return body;
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

function currentUser(req) {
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

function safeRecord(row) {
  return { ...row, datos: JSON.parse(row.datos) };
}

function validateRecord(body) {
  const scope = Number(body.idAmbito);
  if (!Number.isInteger(scope) || scope < 1 || scope > 4) {
    throw Object.assign(new Error('idAmbito debe ser un número entre 1 y 4'), { status: 400 });
  }
  if (typeof body.fechaHora !== 'string' || !body.fechaHora.trim() || body.fechaHora.length > 40) {
    throw Object.assign(new Error('fechaHora es obligatoria (máximo 40 caracteres)'), { status: 400 });
  }
  if (!body.datos || Array.isArray(body.datos) || typeof body.datos !== 'object') {
    throw Object.assign(new Error('datos debe ser un objeto JSON'), { status: 400 });
  }
  const status = body.estadoSincronizacion || 'sincronizado';
  if (typeof status !== 'string' || status.length > 30) {
    throw Object.assign(new Error('estadoSincronizacion inválido'), { status: 400 });
  }
  return { scope, date: body.fechaHora.trim(), status, data: JSON.stringify(body.datos) };
}

function createSession(user) {
  const payload = Buffer.from(JSON.stringify({
    sub: user.idUsuario,
    exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  const token = `${payload}.${signature}`;
  return { token, usuario: { idUsuario: user.idUsuario, nombreUsuario: user.nombreUsuario } };
}

function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const route = url.pathname.replace(/\/$/, '') || '/';
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method === 'GET' && route === '/health') {
    return send(res, 200, { status: 'ok', service: 'mente-en-equilibrio' });
  }
  if (req.method === 'GET' && route === '/api/ambitos.json') {
    return send(res, 200, ambitos);
  }

  try {
    if (req.method === 'POST' && ['/api/auth/registro', '/api/auth/login'].includes(route)) {
      return readBody(req).then((body) => {
        const name = String(body.nombreUsuario || '').trim();
        const normalized = name.toLowerCase();
        const password = body.contrasena;
        if (route.endsWith('/registro')) {
          if (!/^[a-zA-Z0-9]{3,30}$/.test(name)) {
            return send(res, 400, { error: 'El nombre debe tener 3 a 30 caracteres alfanuméricos' });
          }
          if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
            return send(res, 400, { error: 'La contraseña debe tener entre 8 y 128 caracteres' });
          }
          const salt = crypto.randomBytes(16);
          const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
          try {
            const result = db.prepare(`INSERT INTO usuarios(nombreUsuario,nombreNormalizado,contrasenaHash,contrasenaSal)
              VALUES(?,?,?,?)`).run(name, normalized, hash.toString('hex'), salt.toString('hex'));
            return send(res, 201, createSession({ idUsuario: Number(result.lastInsertRowid), nombreUsuario: name }));
          } catch (error) {
            if (error.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') {
              return send(res, 409, { error: 'El nombre de usuario ya está registrado' });
            }
            throw error;
          }
        }
        const user = db.prepare('SELECT * FROM usuarios WHERE nombreNormalizado=?').get(normalized);
        if (!user || typeof password !== 'string') return send(res, 401, { error: 'Credenciales inválidas' });
        const actual = crypto.pbkdf2Sync(password, Buffer.from(user.contrasenaSal, 'hex'), iterations, 32, 'sha256');
        if (!crypto.timingSafeEqual(actual, Buffer.from(user.contrasenaHash, 'hex'))) {
          return send(res, 401, { error: 'Credenciales inválidas' });
        }
        return send(res, 200, createSession(user));
      }).catch((error) => send(res, error.status || 500, { error: error.status ? error.message : 'Error interno del servidor' }));
    }

    const userId = currentUser(req);
    if (!userId) return send(res, 401, { error: 'Autenticación requerida' });
    const match = route.match(/^\/api\/registros(?:\/(\d+))?$/);
    if (!match) return send(res, 404, { error: 'Endpoint no encontrado' });
    const recordId = match[1] ? Number(match[1]) : null;

    if (req.method === 'GET' && recordId === null) {
      const rows = db.prepare('SELECT * FROM registros WHERE idUsuario=? ORDER BY fechaHora DESC,idRegistro DESC').all(userId);
      return send(res, 200, rows.map(safeRecord));
    }
    if (req.method === 'GET' && recordId !== null) {
      const row = db.prepare('SELECT * FROM registros WHERE idRegistro=? AND idUsuario=?').get(recordId, userId);
      return row ? send(res, 200, safeRecord(row)) : send(res, 404, { error: 'Registro no encontrado' });
    }
    if (req.method === 'POST' && recordId === null) {
      return readBody(req).then((body) => {
        const record = validateRecord(body);
        const inserted = db.prepare(`INSERT INTO registros(idUsuario,idAmbito,fechaHora,estadoSincronizacion,datos)
          VALUES(?,?,?,?,?)`).run(userId, record.scope, record.date, record.status, record.data);
        const row = db.prepare('SELECT * FROM registros WHERE idRegistro=?').get(Number(inserted.lastInsertRowid));
        send(res, 201, safeRecord(row));
      }).catch((error) => send(res, error.status || 500, { error: error.status ? error.message : 'Error interno del servidor' }));
    }
    if (req.method === 'PUT' && recordId !== null) {
      return readBody(req).then((body) => {
        const record = validateRecord(body);
        const result = db.prepare(`UPDATE registros SET idAmbito=?,fechaHora=?,estadoSincronizacion=?,datos=?,
          actualizadoEn=CURRENT_TIMESTAMP WHERE idRegistro=? AND idUsuario=?`).run(
          record.scope, record.date, record.status, record.data, recordId, userId);
        const row = db.prepare('SELECT * FROM registros WHERE idRegistro=? AND idUsuario=?').get(recordId, userId);
        return result.changes ? send(res, 200, safeRecord(row)) : send(res, 404, { error: 'Registro no encontrado' });
      }).catch((error) => send(res, error.status || 500, { error: error.status ? error.message : 'Error interno del servidor' }));
    }
    if (req.method === 'DELETE' && recordId !== null) {
      const result = db.prepare('DELETE FROM registros WHERE idRegistro=? AND idUsuario=?').run(recordId, userId);
      return result.changes ? send(res, 200, { eliminado: true, idRegistro: recordId }) : send(res, 404, { error: 'Registro no encontrado' });
    }
    return send(res, 405, { error: 'Método no permitido' });
  } catch (error) {
    return send(res, error.status || 500, { error: error.status ? error.message : 'Error interno del servidor' });
  }
}

http.createServer((req, res) => { void handle(req, res); }).listen(port, host, () => {
  console.log(`Mente en Equilibrio API disponible en http://${host}:${port}`);
  console.log(`Base SQLite: ${filename}`);
});

process.on('SIGINT', () => { db.close(); process.exit(0); });
process.on('SIGTERM', () => { db.close(); process.exit(0); });
