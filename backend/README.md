
# Backend de Mente en Equilibrio

Servicio REST desarrollado con Node.js y PostgreSQL,
desplegado en Render.

## Tecnologías utilizadas

- Node.js
- PostgreSQL
- Render
- API REST
- HTTPS
- Retrofit para la conexión con Android

## Funcionalidades

- Registro de usuarios.
- Inicio de sesión.
- Generación de tokens de autenticación.
- Protección de contraseñas mediante hash y sal.
- Consulta del contenido educativo de los cuatro ámbitos.

## Endpoints disponibles

| Método | Ruta | Funcionalidad |
| --- | --- | --- |
| GET | /health | Estado del servidor |
| GET | /api/ambitos.json | Centro de Información |
| POST | /api/auth/registro | Registro de usuarios |
| POST | /api/auth/login | Inicio de sesión |
| GET | /api/registros | Registros del usuario autenticado |
| POST | /api/registros | Guardar un registro y su detalle |
| PUT | /api/registros/{idRegistro} | Actualizar un registro propio |
| DELETE | /api/registros/{idRegistro} | Eliminar un registro propio |
| GET | /api/perfil/foto | Obtener la foto del usuario autenticado |
| POST | /api/perfil/foto | Guardar o reemplazar la foto de perfil |

## Almacenamiento de información

### Almacenamiento remoto

PostgreSQL almacena las cuentas de usuario y las
credenciales protegidas mediante PBKDF2-HMAC-SHA256,
los registros personales y las fotos de perfil. Las
rutas de registros y fotos requieren el token de sesión
y siempre obtienen el usuario desde ese token.

Al iniciar, el backend crea las tablas:

- `mente_equilibrio_usuarios`
- `mente_equilibrio_registros`
- `mente_equilibrio_detalle_neurodesarrollo`
- `mente_equilibrio_detalle_dbt`
- `mente_equilibrio_detalle_animo`
- `mente_equilibrio_detalle_adicciones`
- `mente_equilibrio_fotos_perfil`

Cada registro y foto referencia a su usuario con una
clave foránea. Los detalles se guardan en la tabla del
ámbito correspondiente; eliminar un usuario elimina
sus registros, detalles y foto asociados.

### Almacenamiento local

La aplicación Android utiliza Room y el almacenamiento
interno del dispositivo para conservar:

- Registros de Neurodesarrollo.
- Registros de habilidades DBT.
- Registros de Estado de ánimo.
- Registros de Adicciones.
- Historial personal.
- Fotografías de perfil.

Room conserva una copia local. Los registros y fotos se
envían al backend con la sesión del usuario. Si el envío
no está disponible, permanecen en el teléfono y se
reintentan al iniciar sesión nuevamente.

## Despliegue

URL del backend:

https://mente-equilibrio-api-4mgi.onrender.com/

Comando de instalación:

    npm install

Comando de inicio:

    npm start

Variables de entorno requeridas en producción:

- DATABASE_URL
- SESSION_SECRET
- NODE_ENV

`DATABASE_URL` debe contener la URL PostgreSQL completa de la base que
usará el backend. Para usar Supabase, copia la cadena desde **Connect**
en el Dashboard de Supabase y guárdala como `DATABASE_URL` en el servicio
de Render. Para un backend Node.js persistente en una red IPv4, usa
**Session pooler**; usa la conexión directa si confirmas que Render puede
alcanzar el endpoint IPv6 de tu proyecto. No uses Transaction pooler para
este backend persistente.

No guardes la contraseña en este repositorio. El `render.yaml` declara
`DATABASE_URL` con `sync: false`, así que Render no la sobrescribirá en
futuras sincronizaciones del Blueprint. Debes crear o actualizar su valor
manualmente en **Render → servicio → Environment**.

Al iniciar, el backend crea las tablas anteriores en el esquema PostgreSQL
predeterminado si aún no existen. Los datos que ya existan en la antigua
base de Render no se copian automáticamente al cambiar `DATABASE_URL`;
los registros que sigan en Room se subirán en el próximo inicio de sesión.
La foto se guarda en `mente_equilibrio_fotos_perfil.imagen` como JPEG.

El archivo server-postgres.js corresponde a la versión
utilizada en Render.

Los archivos server.js y server.py corresponden a
versiones anteriores de desarrollo local.

## Privacidad y persistencia

Los registros personales y las fotografías se mantienen
en el dispositivo. No se transfieren automáticamente
entre teléfonos.

La eliminación de los datos de la aplicación o su
desinstalación puede provocar la pérdida de la
información almacenada localmente.

Las cuentas remotas pueden recuperarse mediante
el inicio de sesión, mientras el servidor y su base
de datos permanezcan disponibles.
