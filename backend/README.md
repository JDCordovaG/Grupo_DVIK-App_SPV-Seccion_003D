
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

## Almacenamiento de información

### Almacenamiento remoto

PostgreSQL almacena las cuentas de usuario y las
credenciales protegidas mediante PBKDF2-HMAC-SHA256.

### Almacenamiento local

La aplicación Android utiliza Room y el almacenamiento
interno del dispositivo para conservar:

- Registros de Neurodesarrollo.
- Registros de habilidades DBT.
- Registros de Estado de ánimo.
- Registros de Adicciones.
- Historial personal.
- Fotografías de perfil.

Los registros y las fotografías nuevos no se envían
al servidor remoto.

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
