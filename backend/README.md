# Backend de Mente en Equilibrio

Servicio REST independiente de la aplicación Android. Requiere Node.js 22 o posterior. `server.js` es para desarrollo local con SQLite; `server-postgres.js` es para despliegue público con PostgreSQL administrado. También se conserva una versión Python local.

## Iniciar

Para desarrollo local, ejecuta `node server.js`; crea `mente_en_equilibrio.db` y escucha en el puerto 8000. La app para presentación usa el servidor público HTTPS configurado en `RetrofitClient.kt`, por lo que no depende de la conexión local del computador.

Variables opcionales: `MENTE_HOST`, `MENTE_PORT` y `MENTE_DB_PATH`. Para desarrollo local Android, habilita tráfico HTTP claro solo en el manifest/configuración de desarrollo. En despliegues reales usa HTTPS y un servidor WSGI/ASGI con TLS.

## Despliegue público (Render)

El archivo `../render.yaml` declara la API pública y la conecta a la base `buildmypc-core-db` existente en el workspace. Render ejecuta `server-postgres.js` y genera `SESSION_SECRET`. La API usa tablas con prefijo `mente_equilibrio_` para no mezclarlas con las tablas de los otros servicios de esa base. La app usa `https://mente-equilibrio-api-4mgi.onrender.com/` desde cualquier red. La API gratuita se suspende tras inactividad; la base actual también es gratuita y expira el 24 de diciembre de 2026, por lo que sus datos deberán exportarse o migrarse antes de esa fecha.

## Endpoints

| Método | Ruta | Acceso | Uso |
| --- | --- | --- | --- |
| GET | `/health` | Público | Estado del backend |
| GET | `/api/ambitos.json` | Público | Información educativa de los cuatro ámbitos |
| POST | `/api/auth/registro` | Público | Crear cuenta; JSON `{"nombreUsuario":"Ana01","contrasena":"Clave123"}` |
| POST | `/api/auth/login` | Público | Iniciar sesión con las mismas claves |
| GET | `/api/perfil/foto` | Bearer | Recuperar la foto del usuario (`fotoBase64`, o `null`) |
| PUT | `/api/perfil/foto` | Bearer | Guardar foto JPEG Base64 del usuario (máximo 1,5 MB) |
| GET | `/api/registros` | Bearer | Listar los registros del usuario autenticado |
| POST | `/api/registros` | Bearer | Crear un registro |
| GET | `/api/registros/{id}` | Bearer | Consultar un registro propio |
| PUT | `/api/registros/{id}` | Bearer | Reemplazar los campos del registro propio |
| DELETE | `/api/registros/{id}` | Bearer | Eliminar un registro propio |

Ejemplo de registro: `{"idAmbito":3,"fechaHora":"2026-12-01T10:30:00","estadoSincronizacion":"sincronizado","datos":{"categoria":"Tranquilo","intensidad":3,"nota":"Paseo"}}`. `idAmbito` acepta 1 Neurodesarrollo, 2 DBT, 3 Ánimo o 4 Adicciones e impulsos. Los detalles específicos se guardan en `datos` como JSON para soportar los cuatro formularios.

El token firmado se devuelve en registro/login. Envíalo como `Authorization: Bearer <token>` en cada ruta protegida. Expira a los 30 días y se mantiene válido tras reinicios del servicio. Las contraseñas se almacenan con PBKDF2-HMAC-SHA256 y sal aleatoria. Las fotos se guardan como JPEG Base64 en el perfil del usuario en PostgreSQL.

Prueba rápida desde PowerShell:

```powershell
Invoke-RestMethod http://localhost:8000/health
$cuenta = Invoke-RestMethod http://localhost:8000/api/auth/registro -Method Post -ContentType 'application/json' -Body '{"nombreUsuario":"Ana01","contrasena":"Clave123"}'
$cabeceras = @{ Authorization = "Bearer $($cuenta.token)" }
Invoke-RestMethod http://localhost:8000/api/registros -Method Post -Headers $cabeceras -ContentType 'application/json' -Body '{"idAmbito":3,"fechaHora":"2026-12-01T10:30:00","datos":{"categoria":"Tranquilo"}}'
Invoke-RestMethod http://localhost:8000/api/registros -Headers $cabeceras
```

La aplicación Android registra e inicia sesión contra estos endpoints. Cada registro nuevo se guarda primero en Room y después se envía al backend. Al iniciar sesión, descarga la lista remota, la restaura en Room y sube los registros locales aún no vinculados a un ID remoto. La foto se sube al guardarse y se recupera al abrir Perfil. Si no hay conexión, los registros nuevos quedan localmente pendientes; una desinstalación antes de sincronizarlos los eliminaría del teléfono. La edición y eliminación de registros desde la app aún no sincroniza sus cambios.
