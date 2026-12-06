
const http = require('node:http');
const crypto = require('node:crypto');
const ambitos = require('./ambitos.json');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : undefined,
  max: 5,
  idleTimeoutMillis: 30000,
});

const sessionSecret =
  process.env.SESSION_SECRET || 'local-only-change-me';

const iterations = 310000;

function json(res, status, value) {
  const body = JSON.stringify(value);

  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });

  res.end(body);
}

async function body(req, maxBytes = 65536) {
  const chunks = [];
  let length = 0;

  for await (const chunk of req) {
    length += chunk.length;

    if (length > maxBytes) {
      throw Object.assign(
        new Error('Cuerpo demasiado grande'),
        { status: 413 }
      );
    }

    chunks.push(chunk);
  }

  try {
    const parsed = JSON.parse(
      Buffer.concat(chunks).toString('utf8') || '{}'
    );

    if (!parsed || Array.isArray(parsed) ||
        typeof parsed !== 'object') {
      throw new Error();
    }

    return parsed;

  } catch {
    throw Object.assign(
      new Error('JSON inválido'),
      { status: 400 }
    );
  }
}

function session(user) {
  const payload = Buffer.from(JSON.stringify({
    sub: user.idUsuario,
    exp: Math.floor(Date.now() / 1000) +
      30 * 24 * 60 * 60,
  })).toString('base64url');

  const signature = crypto
    .createHmac('sha256', sessionSecret)
    .update(payload)
    .digest('base64url');

  const token = `${payload}.${signature}`;

  return {
    token,
    usuario: {
      idUsuario: user.idUsuario,
      nombreUsuario: user.nombreUsuario
    }
  };
}

async function handle(req, res) {

  const route = new URL(
    req.url,
    `https://${req.headers.host || 'localhost'}`
  ).pathname.replace(/\/$/, '') || '/';

  if (req.method === 'OPTIONS') {
    return json(res, 204, {});
  }

  // Comprobar el estado del servidor.

  if (req.method === 'GET' && route === '/health') {
    try {
      await pool.query('SELECT 1');

      return json(res, 200, {
        status: 'ok',
        service: 'mente-en-equilibrio',
        database: 'connected'
      });

    } catch {
      return json(res, 503, {
        status: 'error',
        database: 'unavailable'
      });
    }
  }

  // Centro de Información.

  if (req.method === 'GET' &&
      route === '/api/ambitos.json') {

    return json(res, 200, ambitos);
  }

  // Registro e inicio de sesión.

  if (req.method === 'POST' &&
      ['/api/auth/registro', '/api/auth/login'].includes(route)) {

    const input = await body(req);
    const name = String(input.nombreUsuario || '').trim();
    const normalized = name.toLowerCase();
    const password = input.contrasena;

    // Registrar un usuario nuevo.

    if (route.endsWith('/registro')) {

      if (!/^[a-zA-Z0-9]{3,30}$/.test(name)) {
        return json(res, 400, {
          error: 'El nombre debe tener 3 a 30 caracteres alfanuméricos'
        });
      }

      if (typeof password !== 'string' ||
          password.length < 8 ||
          password.length > 128) {

        return json(res, 400, {
          error: 'La contraseña debe tener entre 8 y 128 caracteres'
        });
      }

      const salt = crypto.randomBytes(16);

      const hash = crypto.pbkdf2Sync(
        password,
        salt,
        iterations,
        32,
        'sha256'
      );

      try {

        const result = await pool.query(`
          INSERT INTO mente_equilibrio_usuarios
          (
            nombre_usuario,
            nombre_normalizado,
            contrasena_hash,
            contrasena_sal
          )
          VALUES($1, $2, $3, $4)
          RETURNING
            id_usuario AS "idUsuario",
            nombre_usuario AS "nombreUsuario"
        `, [
          name,
          normalized,
          hash.toString('hex'),
          salt.toString('hex')
        ]);

        return json(res, 201, session(result.rows[0]));

      } catch (error) {

        if (error.code === '23505') {
          return json(res, 409, {
            error: 'El nombre de usuario ya está registrado'
          });
        }

        throw error;
      }
    }

    // Iniciar sesión con un usuario existente.

    const result = await pool.query(`
      SELECT
        id_usuario AS "idUsuario",
        nombre_usuario AS "nombreUsuario",
        contrasena_hash,
        contrasena_sal
      FROM mente_equilibrio_usuarios
      WHERE nombre_normalizado = $1
    `, [normalized]);

    const user = result.rows[0];

    if (!user || typeof password !== 'string') {
      return json(res, 401, {
        error: 'Credenciales inválidas'
      });
    }

    const expected = Buffer.from(
      user.contrasena_hash,
      'hex'
    );

    const actual = crypto.pbkdf2Sync(
      password,
      Buffer.from(user.contrasena_sal, 'hex'),
      iterations,
      32,
      'sha256'
    );

    if (!crypto.timingSafeEqual(actual, expected)) {
      return json(res, 401, {
        error: 'Credenciales inválidas'
      });
    }

    return json(res, 200, session(user));
  }

  return json(res, 404, {
    error: 'Endpoint no encontrado'
  });
}

async function main() {

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL no está configurada');
  }

  if (process.env.NODE_ENV === 'production' &&
      !process.env.SESSION_SECRET) {

    throw new Error('SESSION_SECRET no está configurada');
  }

  // Crear la tabla de usuarios si todavía no existe.

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mente_equilibrio_usuarios (
      id_usuario SERIAL PRIMARY KEY,
      nombre_usuario TEXT NOT NULL,
      nombre_normalizado TEXT NOT NULL UNIQUE,
      contrasena_hash TEXT NOT NULL,
      contrasena_sal TEXT NOT NULL,
      creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const server = http.createServer((req, res) => {

    handle(req, res).catch((error) => {

      if (!res.headersSent) {

        json(res, error.status || 500, {
          error: error.status
            ? error.message
            : 'Error interno del servidor'
        });

      } else {
        res.destroy();
      }
    });
  });

  const port = Number(process.env.PORT || 8000);

  server.listen(port, '0.0.0.0', () => {
    console.log(`API lista en puerto ${port}`);
  });

  const stop = () => server.close(async () => {
    await pool.end();
    process.exit(0);
  });

  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((error) => {
  console.error('No se pudo iniciar la API:', error.message);
  process.exit(1);
});
