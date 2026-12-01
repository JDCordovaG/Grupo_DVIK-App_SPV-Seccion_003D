# Backend de Mente en Equilibrio

Servicio REST independiente de la aplicación Android. Requiere Node.js 22 o posterior. `server.js` es para desarrollo local con SQLite; `server-postgres.js` es para despliegue público con PostgreSQL administrado. También se conserva una versión Python local.

## Iniciar

Para desarrollo local, ejecuta `node server.js`; crea `mente_en_equilibrio.db` y escucha en el puerto 8000. La app para presentación usa el servidor público HTTPS configurado en `RetrofitClient.kt`, por lo que no depende de la conexión local del computador.

Variables opcionales: `MENTE_HOST`, `MENTE_PORT` y `MENTE_DB_PATH`. Para desarrollo local Android, habilita tráfico HTTP claro solo en el manifest/configuración de desarrollo. En despliegues reales usa HTTPS y un servidor WSGI/ASGI con TLS.

## Despliegue público (Render)

El archivo `../render.yaml` declara la API pública y PostgreSQL administrado. Render ejecuta `server-postgres.js`, enlaza la URL privada de la base y genera `SESSION_SECRET`. La aplicación Android usa `https://mente-equilibrio-api.onrender.com/`, así que puede conectarse desde distintas redes una vez que Render despliegue esa configuración. En el plan gratuito, la API se suspende tras inactividad y puede tardar aproximadamente un minuto en responder al primer acceso; el cliente Android espera hasta 120 segundos. La base PostgreSQL debe tener un plan pagado para que no expire.

## Endpoints

| Método | Ruta | Acceso | Uso |
| --- | --- | --- | --- |
| GET | `/health` | Público | Estado del backend |
| POST | `/api/auth/registro` | Público | Crear cuenta; JSON `{"nombreUsuario":"Ana01","contrasena":"Clave123"}` |
| POST | `/api/auth/login` | Público | Iniciar sesión con las mismas claves |
| GET | `/api/registros` | Bearer | Listar los registros del usuario autenticado |
| POST | `/api/registros` | Bearer | Crear un registro |
| GET | `/api/registros/{id}` | Bearer | Consultar un registro propio |
| PUT | `/api/registros/{id}` | Bearer | Reemplazar los campos del registro propio |
| DELETE | `/api/registros/{id}` | Bearer | Eliminar un registro propio |

Ejemplo de registro: `{"idAmbito":3,"fechaHora":"2026-12-01T10:30:00","estadoSincronizacion":"sincronizado","datos":{"categoria":"Tranquilo","intensidad":3,"nota":"Paseo"}}`. `idAmbito` acepta 1 Neurodesarrollo, 2 DBT, 3 Ánimo o 4 Adicciones e impulsos. Los detalles específicos se guardan en `datos` como JSON para soportar los cuatro formularios.

El token firmado se devuelve en registro/login. Envíalo como `Authorization: Bearer <token>` en cada ruta protegida. Expira a los 30 días y se mantiene válido tras reinicios del servicio. Las contraseñas se almacenan con PBKDF2-HMAC-SHA256 y sal aleatoria. La API no guarda fotografía de perfil.

Prueba rápida desde PowerShell:

```powershell
Invoke-RestMethod http://localhost:8000/health
$cuenta = Invoke-RestMethod http://localhost:8000/api/auth/registro -Method Post -ContentType 'application/json' -Body '{"nombreUsuario":"Ana01","contrasena":"Clave123"}'
$cabeceras = @{ Authorization = "Bearer $($cuenta.token)" }
Invoke-RestMethod http://localhost:8000/api/registros -Method Post -Headers $cabeceras -ContentType 'application/json' -Body '{"idAmbito":3,"fechaHora":"2026-12-01T10:30:00","datos":{"categoria":"Tranquilo"}}'
Invoke-RestMethod http://localhost:8000/api/registros -Headers $cabeceras
```

La aplicación Android registra e inicia sesión contra estos endpoints. Cada registro nuevo se guarda primero en Room y después se envía al backend; si no hay conexión, permanece en el teléfono con estado pendiente y la app avisa al usuario. Room sigue siendo la fuente del historial mostrado por las pantallas existentes. La edición y eliminación desde la app aún no replican sus cambios al servidor.
