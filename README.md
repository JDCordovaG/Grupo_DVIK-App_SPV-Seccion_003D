<div align="center">

# 🧠 Mente en Equilibrio

**Proyecto Semestral — DSY1105 Desarrollo de Aplicaciones Móviles**  
*Institución: Duoc UC • Equipo: Grupo DVIK*

![Platform](https://img.shields.io/badge/Plataforma-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![Language](https://img.shields.io/badge/Kotlin-2.2.10-7F52FF?style=for-the-badge&logo=kotlin&logoColor=white)
![UI](https://img.shields.io/badge/Jetpack_Compose-Material_3-4285F4?style=for-the-badge&logo=jetpackcompose&logoColor=white)
![Database](https://img.shields.io/badge/Room_%26_PostgreSQL-Persistente-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/Pruebas-40%2F40_Aprobadas-brightgreen?style=for-the-badge&logo=checkmarx&logoColor=white)

</div>

---

## 📋 Información general

| Dato | Detalle |
| :--- | :--- |
| **Institución** | Duoc UC |
| **Asignatura** | DSY1105 — Desarrollo de Aplicaciones Móviles |
| **Nombre del proyecto** | Mente en Equilibrio |
| **Repositorio** | [`Grupo_DVIK-App_SPV-Seccion_003D`](https://github.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D) |
| **Plataforma** | Android (API mínima 24 / Target API 37) |
| **Lenguaje** | Kotlin |

---

## 👥 1. Integrantes del equipo

* **Juan David Cordova**
* **Kevin Reyes**
* **Vicente Pizarro**
* **Ignacio Castro**

---

## 📱 2. Descripción del proyecto

**Mente en Equilibrio** es una aplicación móvil desarrollada para Android cuyo propósito es facilitar el autorregistro personal mediante una interfaz sencilla, accesible y organizada.

La aplicación permite registrar experiencias y actividades relacionadas con **cuatro ámbitos principales**:

1. 🧩 **Neurodesarrollo**
2. 🌿 **Terapia Dialéctico-Conductual (DBT)**
3. 🎭 **Estado de ánimo**
4. 🛡️ **Adicciones e impulsos**

Los usuarios pueden crear una cuenta, iniciar sesión, realizar registros, consultar su historial personal, filtrar entradas y administrar la información almacenada. La aplicación combina **persistencia local mediante Room/SQLite** con **sincronización remota mediante API REST (HTTPS/Retrofit)** y consulta información educativa en formato JSON.

> [!NOTE]
> **Aviso académico:** Este proyecto utiliza datos ficticios con fines exclusivamente académicos y educativos. No realiza diagnósticos ni reemplaza la atención de profesionales de la salud.

---

## 🎯 3. Problemática y objetivos

### Problemática
Actualmente, las personas suelen utilizar distintas aplicaciones, notas sueltas o herramientas dispersas para registrar experiencias personales, lo que dificulta su organización, seguimiento y consulta posterior. **Mente en Equilibrio** centraliza estos autorregistros en un único espacio ordenado y seguro.

### Objetivo general
Desarrollar una aplicación móvil Android que permita centralizar y administrar registros personales relacionados con neurodesarrollo, DBT, estado de ánimo y adicciones e impulsos, utilizando **Kotlin**, **Jetpack Compose**, persistencia local mediante **Room** e integración remota mediante **Retrofit**.

### Objetivos específicos
* Implementar un sistema seguro de registro e inicio de sesión.
* Desarrollar formularios específicos para cada uno de los cuatro ámbitos.
* Permitir crear, consultar, modificar y eliminar registros (CRUD completo).
* Almacenar la información localmente mediante Room manteniendo separados los registros por usuario.
* Incorporar una sección educativa consumiendo información remota vía HTTP GET con Retrofit y Gson.
* Gestionar estados de carga, datos y error de forma reactiva con `StateFlow`.
* Validar la lógica y persistencia mediante pruebas unitarias e instrumentadas automatizadas.

---

## ✅ 4. Requerimientos funcionales implementados

| ID | Requerimiento | Descripción de la implementación |
| :--- | :--- | :--- |
| **RF1** | Registro de Estado de Ánimo | Permite seleccionar categoría, intensidad, contexto y nota opcional. |
| **RF2** | Registro de Habilidades DBT | Permite seleccionar una habilidad, registrar situación o emoción, intensidad y utilidad percibida. |
| **RF3** | Registro de Neurodesarrollo | Permite registrar rutinas, tareas, estrategias utilizadas y resultados percibidos. |
| **RF4** | Registro de Adicciones e Impulsos | Permite registrar nivel de impulso, desencadenantes, acciones protectoras y estado del objetivo. |
| **RF5** | Gestión del Historial | Permite consultar, filtrar por ámbito, editar y eliminar registros personales. |
| **RF6** | Consulta de Contenidos | Permite acceder a información educativa sobre los cuatro ámbitos mediante Retrofit y consultar habilidades DBT almacenadas localmente. |
| **RF7** | Registro e Inicio de Sesión | Permite crear cuentas con usuario y contraseña, iniciar y cerrar sesión. |
| **RF8** | Gestión de Perfil | Permite consultar los datos del usuario y capturar o cambiar su fotografía de perfil. |
| **RF9** | Resumen de Registros | Muestra el total de registros del usuario y su distribución por ámbito en la pantalla de inicio. |
| **RF10** | Navegación entre Pantallas | Permite desplazarse entre Inicio, Mis registros, Centro de Información y Perfil. |

> *Nota: Esta numeración corresponde a los requerimientos implementados en la versión final de la aplicación.*

---

## ⚙️ 5. Requerimientos no funcionales y mejoras técnicas

| ID | Requerimiento | Implementación |
| :--- | :--- | :--- |
| **RNF1** | Plataforma e interfaz moderna | Aplicación nativa Android desarrollada en Kotlin y Jetpack Compose (Material 3). |
| **RNF2** | Persistencia local y funcionamiento offline | Almacenamiento local de usuarios y registros mediante Room y SQLite. |
| **RNF3** | Privacidad y seguridad | Contraseñas protegidas con hash PBKDF2 + sal individual y uso de datos ficticios. |

### Mejoras técnicas incorporadas
* Comunicación remota segura mediante **HTTPS**.
* Manejo explícito de errores de red y opción de reintento.
* Operaciones asíncronas mediante **Kotlin Coroutines**.
* Actualización reactiva de la interfaz mediante **`StateFlow`**.
* Suite de **40 pruebas automatizadas** (casos válidos, inválidos, de borde y permisos).
* Generación de paquete instalable **`app-release.apk`** con perfiles base (*Baseline Profiles*).

---

## 🛠️ 6. Stack tecnológico

| Categoría | Tecnología | Uso en el proyecto |
| :--- | :--- | :--- |
| **Lenguaje y UI** | Kotlin `2.2.10` / Jetpack Compose | Desarrollo principal e interfaces declarativas con Material Design 3. |
| **Arquitectura** | MVVM / Navigation Compose `2.10.2` | Separación de responsabilidades y navegación entre pantallas. |
| **Asincronía** | Coroutines / `StateFlow` / Lifecycle `2.11.0` | Manejo de operaciones en segundo plano y estados observables. |
| **Persistencia Local** | Room `2.8.5` / SQLite | Base de datos local versión 4 con migraciones automáticas. |
| **Red y Backend** | Retrofit `3.0.0` / Gson / Node.js / PostgreSQL | Consumo HTTP GET/REST, parseo JSON y sincronización remota. |
| **Testing** | JUnit `4.13.2` / AndroidJUnit4 | Pruebas unitarias de validación y pruebas instrumentadas de Room. |
| **Compilación** | Android Gradle Plugin `9.3.3` | SDK mínimo 24, compilación y target SDK 37. |

---

## 🏗️ 7. Arquitectura MVVM

El proyecto sigue el patrón **Model-View-ViewModel (MVVM)** separando la interfaz gráfica, la lógica de presentación y el acceso a datos:

```text
┌─────────────────────────────────────────────────────────────────┐
│                      CAPA DE PRESENTACIÓN (UI)                  │
│   Jetpack Compose Screens + StateFlow (collectAsStateWithLife)  │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                         CAPA VIEWMODEL                          │
│     LoginViewModel • NuevoRegistroViewModel • AdminViewModel    │
│    DetalleRegistroViewModel • CentroInformacionViewModel • etc. │
└────────────────┬───────────────────────────────┬────────────────┘
                 │                               │
                 ▼                               ▼
┌────────────────────────────────┐ ┌──────────────────────────────┐
│        PERSISTENCIA LOCAL      │ │      INTEGRACIÓN REMOTA      │
│   Repository ──▶ DAO ──▶ Room  │ │  Repository ──▶ ApiService   │
│            (SQLite)            │ │       ──▶ RetrofitClient     │
└────────────────────────────────┘ └──────────────────────────────┘
```
---

## 8. Estructura del proyecto

```text
Grupo_DVIK-App_SPV-Seccion_003D/
│
├── api/
│   └── ambitos.json
│
├── app/
│   ├── build.gradle.kts
│   │
│   ├── release/
│   │   ├── app-release.apk
│   │   ├── output-metadata.json
│   │   └── baselineProfiles/
│   │       ├── 0/app-release.dm
│   │       └── 1/app-release.dm
│   │
│   └── src/
│       ├── main/
│       │   ├── AndroidManifest.xml
│       │   │
│       │   ├── java/com/example/grupo_dvik_app_spv_seccion_003d/
│       │   │   │
│       │   │   ├── MainActivity.kt
│       │   │   │
│       │   │   ├── data/
│       │   │   │   ├── dao/
│       │   │   │   │   ├── RegistroDao.kt
│       │   │   │   │   ├── UsuarioDao.kt
│       │   │   │   │   └── DetalleRegistroDao.kt
│       │   │   │   │
│       │   │   │   ├── database/
│       │   │   │   │   └── AppDatabase.kt
│       │   │   │   │
│       │   │   │   ├── entity/
│       │   │   │   │   ├── UsuarioEntity.kt
│       │   │   │   │   ├── RegistroEntity.kt
│       │   │   │   │   ├── DetalleNeurodesarrolloEntity.kt
│       │   │   │   │   ├── DetalleDbtEntity.kt
│       │   │   │   │   ├── DetalleAnimoEntity.kt
│       │   │   │   │   ├── DetalleAdiccionesEntity.kt
│       │   │   │   │   └── HabilidadDbtEntity.kt
│       │   │   │   │
│       │   │   │   └── remote/
│       │   │   │       ├── ApiService.kt
│       │   │   │       ├── BackendSession.kt
│       │   │   │       ├── RetrofitClient.kt
│       │   │   │       └── SincronizadorRemoto.kt
│       │   │   │
│       │   │   ├── model/
│       │   │   │   ├── Ambito.kt
│       │   │   │   ├── AmbitoRemoto.kt
│       │   │   │   ├── Registro.kt
│       │   │   │   └── Usuario.kt
│       │   │   │
│       │   │   ├── navigation/
│       │   │   │   └── AppNavigation.kt
│       │   │   │
│       │   │   ├── repository/
│       │   │   │   ├── CentroInformacionRepository.kt
│       │   │   │   ├── RegistroRepository.kt
│       │   │   │   └── UsuarioRepository.kt
│       │   │   │
│       │   │   ├── secutity/
│       │   │   │   └── ProteccionContrasena.kt
│       │   │   │
│       │   │   ├── validation/
│       │   │   │   └── Validaciones.kt
│       │   │   │
│       │   │   ├── viewmodel/
│       │   │   │   ├── AdminViewModel.kt
│       │   │   │   ├── CentroInformacionViewModel.kt
│       │   │   │   ├── DetalleRegistroViewModel.kt
│       │   │   │   ├── InicioResumenViewModel.kt
│       │   │   │   ├── LoginViewModel.kt
│       │   │   │   ├── NuevoRegistroViewModel.kt
│       │   │   │   └── RegistroUsuarioViewModel.kt
│       │   │   │
│       │   │   └── ui/
│       │   │       ├── AdminScreen.kt
│       │   │       ├── CentroInformacionScreen.kt
│       │   │       ├── CentroInformacionUiState.kt
│       │   │       ├── DetalleRegistroScreen.kt
│       │   │       ├── HomeScreen.kt
       │   │       ├── LoginScreen.kt
       │   │       ├── NuevoRegistroScreen.kt
       │   │       ├── PerfilScreen.kt
       │   │       ├── RegistroUsuarioScreen.kt
       │   │       │
       │   │       ├── components/
       │   │       │   ├── BarraInterior.kt
       │   │       │   ├── ConfirmarEliminacionDialog.kt
       │   │       │   ├── FotoPerfilCard.kt
       │   │       │   ├── RegistroCard.kt
       │   │       │   ├── SelectorAmbito.kt
       │   │       │   └── SelectorEstado.kt
       │   │       │
       │   │       ├── screens/
       │   │       │   └── RegistroScreen.kt
       │   │       │
       │   │       ├── viewmodel/
       │   │       │   ├── PerfilViewModel.kt
       │   │       │   └── RegistroViewModel.kt
       │   │       │
       │   │       └── theme/
       │   │           ├── Color.kt
       │   │           ├── Theme.kt
       │   │           └── Type.kt
       │   │
       │   ├── res/
       │   └── keepRules/
       │
       ├── test/
       │   └── java/com/example/grupo_dvik_app_spv_seccion_003d/
       │       ├── ExampleUnitTest.kt
       │       └── ValidacionesTest.kt
       │
       └── androidTest/
           └── java/com/example/grupo_dvik_app_spv_seccion_003d/
               ├── ExampleInstrumentedTest.kt
               ├── RoomRegistrosTest.kt
               └── RoomEdicionTest.kt
│
├── backend/
│   ├── README.md
│   ├── ambitos.json
│   ├── package.json
│   ├── server-postgres.js
│   ├── server.js
│   └── server.py
│
├── gradle/
│   └── libs.versions.toml
│
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
├── gradlew
├── gradlew.bat
├── render.yaml
└── README.md
```

---

## 9. Base de datos Room

La aplicación utiliza una base de datos SQLite administrada mediante **Room**:

* **Nombre:** `mente_en_equilibrio.db`
* **Versión:** `4`

### Tablas principales

| Tabla | Utilización |
| :--- | :--- |
| **`usuarios`** | Información de cuentas, credenciales y referencia de fotografías. |
| **`registros`** | Información general de cada autorregistro (`idUsuario`, `idAmbito`, estado, fecha). |
| **`detalle_neurodesarrollo`** | Datos particulares de rutinas, tareas y estrategias. |
| **`detalle_dbt`** | Datos particulares de habilidades DBT, situación e intensidad. |
| **`detalle_animo`** | Datos particulares de categoría emocional, intensidad y contexto. |
| **`detalle_adicciones`** | Datos particulares de nivel de impulso, desencadenantes y acciones protectoras. |
| **`catalogo_habilidades_dbt`** | Catálogo de habilidades DBT disponible en la aplicación. |

### Relaciones y persistencia local

* Cada registro general contiene un identificador de usuario y un identificador de ámbito.
* Los registros de los cuatro ámbitos utilizan tablas de detalle para almacenar su información específica, relacionadas con `registros` mediante `idRegistro`.
* Migraciones implementadas para mantener compatibilidad entre versiones del esquema: **1 → 2**, **2 → 3** y **3 → 4** (agrega el identificador del registro remoto para evitar duplicados).
* Las fotografías se guardan como archivos locales y, con sesión activa, se respaldan en PostgreSQL (recuperándose al abrir Perfil si existe copia en la nube).
* Room conserva una copia local para mostrar datos y permitir trabajar temporalmente sin conexión.
---

## 🌐 10. Integración remota y Backend REST

### A. Centro de Información (HTTP GET + Retrofit + Gson)
* **Base URL:** `https://raw.githubusercontent.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D/main/`
* **Endpoint:** `GET api/ambitos.json`
* **Estados gestionados:** `Cargando`, `Datos`, `Error` y acción `Reintentar` mediante `CentroInformacionUiState`.

```kotlin
interface ApiService {
    @GET("api/ambitos.json")
    suspend fun obtenerAmbitos(): List<AmbitoRemoto>
}
### B. Backend REST independiente (Sincronización y Respaldo)
La carpeta `backend/` implementa la API REST en Node.js desplegada en Render (`https://mente-equilibrio-api-4mgi.onrender.com/`) con base de datos **PostgreSQL**:
* Registro e inicio de sesión con hash **PBKDF2**.
* Endpoints autenticados para crear, listar, consultar, editar y eliminar registros asociados al usuario.
* **Funcionamiento Offline-First:** Room guarda localmente los registros creados sin conexión y los sincroniza automáticamente con PostgreSQL al iniciar sesión. Las fotografías de perfil también se respaldan en la nube.
```

---

## 🧪 11. Pruebas automatizadas

Las pruebas instrumentadas fueron ejecutadas en un dispositivo físico **Motorola Moto G31 (Android 12)** usando bases de datos Room en memoria.

| Suite de pruebas | Archivo | Casos | Aprobados |
| :--- | :--- | :---: | :---: |
| **Pruebas unitarias de validación** | `ValidacionesTest.kt` | 25 | 25 |
| **Pruebas instrumentadas CRUD Room** | `RoomRegistrosTest.kt` | 8 | 8 |
| **Pruebas de edición y permisos** | `RoomEdicionTest.kt` | 5 | 5 |
| **Pruebas base del proyecto** | `ExampleUnitTest` / `ExampleInstrumentedTest` | 2 | 2 |
| **TOTAL GENERAL** | — | **40** | **40** |

### Ejemplo de prueba unitaria (Patrón Arrange - Act - Assert)

kotlin
```
@Test
fun contrasenaSieteCaracteres() {
    // Arrange
    val contrasena = "Clave12"

    // Act
    val resultado = validaciones.validarContrasena(contrasena)

    // Assert
    assertFalse(resultado)
}
> Durante las pruebas se realizó una demostración controlada reduciendo temporalmente el mínimo de contraseña de 8 a 7 caracteres (`BUILD FAILED` en `contrasenaSieteCaracteres`) y restaurando la regla original (`BUILD SUCCESSFUL`), verificando la efectividad de las pruebas de regresión.
```
---

## 🚀 12. Instalación y ejecución

### Opción 1: Instalación directa mediante APK
Descarga e instala el paquete compilado directamente en un dispositivo Android (Android 7.0 / API 24 o superior):

text
app/release/app-release.apk

### Opción 2: Compilación desde Android Studio / Terminal

bash
# 1. Clonar el repositorio
git clone [https://github.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D.git](https://github.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D.git)
cd Grupo_DVIK-App_SPV-Seccion_003D

# 2. Asegurar la rama principal actualizada
git checkout main

# 3. Compilar APK de depuración
.\gradlew.bat assembleDebug

# 4. Ejecutar pruebas unitarias
.\gradlew.bat testDebugUnitTest

# 5. Ejecutar pruebas instrumentadas (requiere dispositivo o emulador conectado)
.\gradlew.bat connectedDebugAndroidTest

---

## 🔀 13. Control de versiones (Git & GitHub)

| Rama | Descripción |
| :--- | :--- |
| `main` | Rama principal consolidada con todas las funcionalidades, pruebas y `app-release.apk`. |
| `Proyecto` | Rama de integración grupal. |
| `Kevin_Reyes` | Rama individual de desarrollo. |
| `Ignacio_Castro` | Rama individual de desarrollo (integrada mediante Pull Request en `main`). |

---

<div align="center">

**Duoc UC — DSY1105 Desarrollo de Aplicaciones Móviles**  
*Proyecto Semestral: Mente en Equilibrio • Equipo Grupo DVIK*
