
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const ambitos = require('./ambitos.json');
const { Pool } = require('pg');

const databaseCaCert = fs.readFileSync(
  path.join(__dirname, 'supabase-prod-ca-2021.crt'),
  'utf8'
);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production'
    ? {
      rejectUnauthorized: true,
      ca: databaseCaCert,
    }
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
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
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

async function rawBody(req, maxBytes) {
  const chunks = [];
  let length = 0;

  for await (const chunk of req) {
    length += chunk.length;

    if (length > maxBytes) {
      throw Object.assign(new Error('Archivo demasiado grande'), {
        status: 413,
      });
    }

    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

function requireUser(req) {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+([^.]+)\.([^.]+)$/);

  if (!match) {
    throw Object.assign(new Error('Autenticación requerida'), {
      status: 401,
    });
  }

  const [, payload, signature] = match;
  const expected = crypto.createHmac('sha256', sessionSecret)
    .update(payload)
    .digest();
  const actual = Buffer.from(signature, 'base64url');

  if (actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)) {
    throw Object.assign(new Error('Sesión inválida'), { status: 401 });
  }

  let claims;

  try {
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw Object.assign(new Error('Sesión inválida'), { status: 401 });
  }

  if (!Number.isInteger(claims.sub) || claims.sub <= 0 ||
      !Number.isInteger(claims.exp) || claims.exp <= Date.now() / 1000) {
    throw Object.assign(new Error('Sesión vencida'), { status: 401 });
  }

  return claims.sub;
}

function validarDetalle(idAmbito, detalle) {
  const campos = {
    1: ['rutinaTarea', 'contexto', 'estrategiaUtilizada', 'resultadoPercibido'],
    2: ['situacionEmocion', 'utilidadPercibida'],
    3: ['categoriaAnimo', 'contexto'],
    4: ['desencadenante', 'accionProtectora', 'estadoObjetivo'],
  }[idAmbito];

  if (!campos || !detalle || typeof detalle !== 'object' ||
      Array.isArray(detalle)) {
    throw Object.assign(new Error('Ámbito o detalle inválido'), { status: 400 });
  }

  for (const campo of campos) {
    if (typeof detalle[campo] !== 'string' ||
        detalle[campo].trim().length === 0 ||
        detalle[campo].length > 4000) {
      throw Object.assign(new Error(`Campo inválido: ${campo}`), { status: 400 });
    }
  }

  if ([2, 3].includes(idAmbito) &&
      (!Number.isInteger(detalle.nivelIntensidad) ||
       detalle.nivelIntensidad < 1 || detalle.nivelIntensidad > 10)) {
    throw Object.assign(new Error('Intensidad inválida'), { status: 400 });
  }

  if (idAmbito === 2 &&
      (!Number.isInteger(detalle.idHabilidad) || detalle.idHabilidad <= 0)) {
    throw Object.assign(new Error('Habilidad DBT inválida'), { status: 400 });
  }

  if (idAmbito === 2 &&
      (typeof detalle.nombreHabilidad !== 'string' ||
       detalle.nombreHabilidad.trim().length === 0 ||
       detalle.nombreHabilidad.length > 100)) {
    throw Object.assign(new Error('Nombre de habilidad DBT inválido'), { status: 400 });
  }

  if (idAmbito === 4 &&
      (!Number.isInteger(detalle.nivelImpulsoCraving) ||
       detalle.nivelImpulsoCraving < 1 || detalle.nivelImpulsoCraving > 10)) {
    throw Object.assign(new Error('Nivel de impulso inválido'), { status: 400 });
  }
}

async function guardarDetalle(client, idRegistro, idAmbito, detalle) {
  const tablas = [
    'mente_equilibrio_detalle_neurodesarrollo',
    'mente_equilibrio_detalle_dbt',
    'mente_equilibrio_detalle_animo',
    'mente_equilibrio_detalle_adicciones',
  ];

  for (const tabla of tablas) {
    await client.query(`DELETE FROM ${tabla} WHERE id_registro = $1`, [idRegistro]);
  }

  if (idAmbito === 1) {
    await client.query(`
      INSERT INTO mente_equilibrio_detalle_neurodesarrollo
        (id_registro, rutina_tarea, contexto, estrategia_utilizada, resultado_percibido)
      VALUES ($1, $2, $3, $4, $5)
    `, [idRegistro, detalle.rutinaTarea.trim(), detalle.contexto.trim(),
      detalle.estrategiaUtilizada.trim(), detalle.resultadoPercibido.trim()]);
  } else if (idAmbito === 2) {
    await client.query(`
      INSERT INTO mente_equilibrio_detalle_dbt
        (id_registro, id_habilidad, nombre_habilidad, situacion_emocion, nivel_intensidad, utilidad_percibida)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [idRegistro, detalle.idHabilidad, detalle.nombreHabilidad.trim(),
      detalle.situacionEmocion.trim(), detalle.nivelIntensidad,
      detalle.utilidadPercibida.trim()]);
  } else if (idAmbito === 3) {
    await client.query(`
      INSERT INTO mente_equilibrio_detalle_animo
        (id_registro, categoria_animo, nivel_intensidad, contexto, nota_opcional)
      VALUES ($1, $2, $3, $4, $5)
    `, [idRegistro, detalle.categoriaAnimo.trim(), detalle.nivelIntensidad,
      detalle.contexto.trim(), typeof detalle.notaOpcional === 'string'
        ? detalle.notaOpcional.trim() || null : null]);
  } else {
    await client.query(`
      INSERT INTO mente_equilibrio_detalle_adicciones
        (id_registro, nivel_impulso_craving, desencadenante, accion_protectora, estado_objetivo)
      VALUES ($1, $2, $3, $4, $5)
    `, [idRegistro, detalle.nivelImpulsoCraving, detalle.desencadenante.trim(),
      detalle.accionProtectora.trim(), detalle.estadoObjetivo.trim()]);
  }
}

function imagen(res, contentType, bytes) {
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': bytes.length,
    'Cache-Control': 'no-store',
  });
  res.end(bytes);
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

  if (req.method === 'POST' && route === '/api/registros') {
    const idUsuario = requireUser(req);
    const input = await body(req);
    const idAmbito = Number(input.idAmbito);
    const fechaHora = input.fechaHora;

    if (!Number.isInteger(idAmbito) ||
        typeof fechaHora !== 'string' ||
        fechaHora.trim().length === 0 || fechaHora.length > 40) {
      return json(res, 400, { error: 'Datos del registro inválidos' });
    }

    validarDetalle(idAmbito, input.detalle);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      const created = await client.query(`
        INSERT INTO mente_equilibrio_registros (id_usuario, id_ambito, fecha_hora)
        VALUES ($1, $2, $3)
        RETURNING id_registro::INTEGER AS "idRegistro"
      `, [idUsuario, idAmbito, fechaHora]);
      const idRegistro = created.rows[0].idRegistro;
      await guardarDetalle(client, idRegistro, idAmbito, input.detalle);
      await client.query('COMMIT');
      return json(res, 201, { idRegistro });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  const registroRoute = route.match(/^\/api\/registros\/(\d+)$/);

  if (req.method === 'PUT' && registroRoute) {
    const idUsuario = requireUser(req);
    const idRegistro = Number(registroRoute[1]);
    const input = await body(req);
    const idAmbito = Number(input.idAmbito);

    if (!Number.isInteger(idAmbito) ||
        typeof input.fechaHora !== 'string' ||
        input.fechaHora.trim().length === 0 || input.fechaHora.length > 40) {
      return json(res, 400, { error: 'Datos del registro inválidos' });
    }

    validarDetalle(idAmbito, input.detalle);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      const updated = await client.query(`
        UPDATE mente_equilibrio_registros
        SET id_ambito = $1, fecha_hora = $2
        WHERE id_registro = $3 AND id_usuario = $4
        RETURNING id_registro
      `, [idAmbito, input.fechaHora, idRegistro, idUsuario]);

      if (!updated.rowCount) {
        await client.query('ROLLBACK');
        return json(res, 404, { error: 'Registro no encontrado' });
      }

      await guardarDetalle(client, idRegistro, idAmbito, input.detalle);
      await client.query('COMMIT');
      return json(res, 200, { actualizado: true });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  if (req.method === 'DELETE' && registroRoute) {
    const idUsuario = requireUser(req);
    const deleted = await pool.query(`
      DELETE FROM mente_equilibrio_registros
      WHERE id_registro = $1 AND id_usuario = $2
      RETURNING id_registro
    `, [Number(registroRoute[1]), idUsuario]);

    if (!deleted.rowCount) {
      return json(res, 404, { error: 'Registro no encontrado' });
    }

    return json(res, 200, { eliminado: true });
  }

  if (req.method === 'GET' && route === '/api/registros') {
    const idUsuario = requireUser(req);
    const result = await pool.query(`
      SELECT r.id_registro AS "idRegistro",
        r.id_ambito AS "idAmbito", r.fecha_hora AS "fechaHora",
        CASE r.id_ambito
          WHEN 1 THEN to_jsonb(n) - 'id_registro'
          WHEN 2 THEN to_jsonb(d) - 'id_registro'
          WHEN 3 THEN to_jsonb(a) - 'id_registro'
          WHEN 4 THEN to_jsonb(i) - 'id_registro'
        END AS detalle
      FROM mente_equilibrio_registros r
      LEFT JOIN mente_equilibrio_detalle_neurodesarrollo n USING (id_registro)
      LEFT JOIN mente_equilibrio_detalle_dbt d USING (id_registro)
      LEFT JOIN mente_equilibrio_detalle_animo a USING (id_registro)
      LEFT JOIN mente_equilibrio_detalle_adicciones i USING (id_registro)
      WHERE r.id_usuario = $1
      ORDER BY r.fecha_creacion DESC, r.id_registro DESC
    `, [idUsuario]);
    return json(res, 200, result.rows);
  }

  if (req.method === 'POST' && route === '/api/perfil/foto') {
    const idUsuario = requireUser(req);
    const contentType = String(req.headers['content-type'] || '').toLowerCase();

    if (!contentType.startsWith('image/jpeg')) {
      return json(res, 415, { error: 'La foto debe estar en formato JPEG' });
    }

    const bytes = await rawBody(req, 5 * 1024 * 1024);
    if (bytes.length === 0) {
      return json(res, 400, { error: 'La foto está vacía' });
    }

    await pool.query(`
      INSERT INTO mente_equilibrio_fotos_perfil (id_usuario, imagen, tipo_contenido)
      VALUES ($1, $2, 'image/jpeg')
      ON CONFLICT (id_usuario) DO UPDATE SET
        imagen = EXCLUDED.imagen,
        tipo_contenido = EXCLUDED.tipo_contenido,
        actualizado_en = NOW()
    `, [idUsuario, bytes]);

    return json(res, 200, { guardada: true });
  }

  if (req.method === 'GET' && route === '/api/perfil/foto') {
    const idUsuario = requireUser(req);
    const result = await pool.query(`
      SELECT imagen, tipo_contenido
      FROM mente_equilibrio_fotos_perfil
      WHERE id_usuario = $1
    `, [idUsuario]);

    if (!result.rowCount) {
      return json(res, 404, { error: 'No hay foto de perfil' });
    }

    return imagen(res, result.rows[0].tipo_contenido, result.rows[0].imagen);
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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mente_equilibrio_registros (
      id_registro SERIAL PRIMARY KEY,
      id_usuario INTEGER NOT NULL REFERENCES mente_equilibrio_usuarios(id_usuario) ON DELETE CASCADE,
      id_ambito SMALLINT NOT NULL CHECK (id_ambito BETWEEN 1 AND 4),
      fecha_hora TEXT NOT NULL,
      fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_me_registros_usuario_fecha
      ON mente_equilibrio_registros (id_usuario, fecha_creacion DESC);

    CREATE TABLE IF NOT EXISTS mente_equilibrio_detalle_neurodesarrollo (
      id_registro INTEGER PRIMARY KEY REFERENCES mente_equilibrio_registros(id_registro) ON DELETE CASCADE,
      rutina_tarea TEXT NOT NULL,
      contexto TEXT NOT NULL,
      estrategia_utilizada TEXT NOT NULL,
      resultado_percibido TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mente_equilibrio_detalle_dbt (
      id_registro INTEGER PRIMARY KEY REFERENCES mente_equilibrio_registros(id_registro) ON DELETE CASCADE,
      id_habilidad INTEGER NOT NULL,
      nombre_habilidad TEXT NOT NULL DEFAULT '',
      situacion_emocion TEXT NOT NULL,
      nivel_intensidad SMALLINT NOT NULL CHECK (nivel_intensidad BETWEEN 1 AND 10),
      utilidad_percibida TEXT NOT NULL
    );

    ALTER TABLE mente_equilibrio_detalle_dbt
      ADD COLUMN IF NOT EXISTS nombre_habilidad TEXT NOT NULL DEFAULT '';

    CREATE TABLE IF NOT EXISTS mente_equilibrio_detalle_animo (
      id_registro INTEGER PRIMARY KEY REFERENCES mente_equilibrio_registros(id_registro) ON DELETE CASCADE,
      categoria_animo TEXT NOT NULL,
      nivel_intensidad SMALLINT NOT NULL CHECK (nivel_intensidad BETWEEN 1 AND 10),
      contexto TEXT NOT NULL,
      nota_opcional TEXT
    );

    CREATE TABLE IF NOT EXISTS mente_equilibrio_detalle_adicciones (
      id_registro INTEGER PRIMARY KEY REFERENCES mente_equilibrio_registros(id_registro) ON DELETE CASCADE,
      nivel_impulso_craving SMALLINT NOT NULL CHECK (nivel_impulso_craving BETWEEN 1 AND 10),
      desencadenante TEXT NOT NULL,
      accion_protectora TEXT NOT NULL,
      estado_objetivo TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mente_equilibrio_fotos_perfil (
      id_usuario INTEGER PRIMARY KEY REFERENCES mente_equilibrio_usuarios(id_usuario) ON DELETE CASCADE,
      imagen BYTEA NOT NULL,
      tipo_contenido TEXT NOT NULL DEFAULT 'image/jpeg',
      actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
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
