- README
Mente en Equilibrio
Proyecto Semestral — DSY1105 Desarrollo de Aplicaciones Móviles
Institución: Duoc UC
Nombre del proyecto: Mente en Equilibrio
Repositorio: Grupo_DVIK-App_SPV-Seccion_003D
Plataforma: Android
Lenguaje: Kotlin
1. Integrantes del equipo
- Juan David Cordova
- Kevin Reyes
- Vicente Pizarro
- Ignacio Castro
2. Descripción del proyecto
Mente en Equilibrio es una aplicación móvil desarrollada para Android, cuyo propósito es facilitar el autorregistro personal mediante una interfaz sencilla y organizada.
La aplicación permite registrar experiencias y actividades relacionadas con cuatro ámbitos principales:
- Neurodesarrollo.
- Terapia Dialéctico-Conductual (DBT).
- Estado de ánimo.
- Adicciones e impulsos.
Los usuarios pueden crear una cuenta, iniciar sesión, realizar registros, consultar su historial personal y administrar la información almacenada.
La aplicación incorpora una integración HTTP GET mediante Retrofit, que permite consultar información educativa desde una fuente remota en formato JSON.
El proyecto utiliza datos ficticios con fines académicos y educativos. No realiza diagnósticos ni reemplaza la atención de profesionales de la salud.
3. Problemática
Actualmente, las personas pueden utilizar diferentes aplicaciones, notas o herramientas para registrar experiencias personales.
Esta información puede quedar dispersa, dificultando su organización y consulta posterior.
Mente en Equilibrio busca ofrecer un espacio centralizado para realizar autorregistros, consultar experiencias anteriores y mantener un historial organizado.
4. Objetivo general
Desarrollar una aplicación móvil Android que permita centralizar y administrar registros personales relacionados con neurodesarrollo, DBT, estado de ánimo y adicciones e impulsos, utilizando Kotlin, Jetpack Compose, persistencia local mediante Room e integración remota mediante Retrofit.
Objetivos específicos
- Implementar un sistema de registro e inicio de sesión.
- Desarrollar formularios específicos para los cuatro ámbitos.
- Permitir crear, consultar, modificar y eliminar registros.
- Almacenar la información localmente mediante Room.
- Mantener separados los registros de cada usuario.
- Incorporar una sección educativa sobre los ámbitos.
- Consumir información remota mediante HTTP GET y Retrofit.
- Convertir respuestas JSON en objetos Kotlin.
- Gestionar estados de carga, datos y error.
- Desarrollar una interfaz sencilla, organizada y navegable.
- Validar el funcionamiento mediante pruebas automatizadas.
5. Requerimientos funcionales implementados
IDRequerimientoImplementaciónRF1Registro de Estado de ÁnimoPermite seleccionar categoría, intensidad, contexto y nota opcional.RF2Registro de Habilidades DBTPermite seleccionar una habilidad, registrar situación o emoción, intensidad y utilidad percibida.RF3Registro de NeurodesarrolloPermite registrar rutinas, tareas, estrategias utilizadas y resultados percibidos.RF4Registro de Adicciones e ImpulsosPermite registrar nivel de impulso, desencadenantes, acciones protectoras y estado del objetivo.RF5Gestión del HistorialPermite consultar, filtrar, editar y eliminar registros personales.RF6Consulta de ContenidosPermite acceder a información educativa sobre los cuatro ámbitos mediante Retrofit y consultar habilidades DBT almacenadas localmente.RF7Registro e Inicio de SesiónPermite crear cuentas mediante nombre de usuario y contraseña, además de iniciar y cerrar sesión.RF8Gestión de PerfilPermite consultar los datos del usuario y tomar o cambiar su fotografía de perfil.RF9Resumen de RegistrosMuestra la cantidad total de registros del usuario y su distribución por ámbito.RF10Navegación entre PantallasPermite navegar entre Inicio, Mis registros, Centro de Información y Perfil.
Nota: Esta numeración corresponde a los requerimientos implementados en la versión actual de la aplicación y reemplaza la numeración utilizada en el levantamiento inicial.
6. Requerimientos no funcionales
IDRequerimientoImplementaciónRNF1Plataforma Android e interfaz con Jetpack ComposeAplicación desarrollada en Kotlin y Jetpack Compose.RNF2Almacenamiento y funcionamiento localPersistencia de usuarios y registros mediante Room y SQLite.RNF3Privacidad y minimización de datosUso de alias y datos ficticios para el desarrollo y las pruebas.
Mejoras técnicas incorporadas durante EA3
- Comunicación remota mediante HTTPS.
- Manejo de errores de conexión.
- Operaciones asíncronas mediante corrutinas.
- Actualización de la interfaz mediante StateFlow.
- Pruebas automatizadas de casos válidos, inválidos y de borde.
7. Tecnologías utilizadas
TecnologíaUtilizaciónKotlinLenguaje de programación principal.Android StudioEntorno de desarrollo.Jetpack ComposeConstrucción de interfaces.Material Design 3Componentes visuales.MVVMOrganización de la aplicación.RoomPersistencia de información.SQLiteBase de datos local.Navigation ComposeNavegación entre pantallas.StateFlowManejo de estados observables.CoroutinesOperaciones asíncronas.RetrofitConsumo de información remota mediante HTTP.GsonConversión de JSON en objetos Kotlin.HTTP GETSolicitud de información remota.JSONFormato de intercambio de datos.Lifecycle Runtime ComposeObservación de estados respetando el ciclo de vida.JUnit 4Pruebas unitarias.AndroidJUnit4Pruebas instrumentadas.Git y GitHubControl de versiones y trabajo colaborativo.
Configuración del proyecto
- Android Gradle Plugin: 9.3.3.
- Kotlin: 2.2.10.
- Room: 2.8.5.
- Navigation Compose: 2.10.2.
- Retrofit: 3.0.0.
- Lifecycle Runtime Compose: 2.11.0.
- JUnit: 4.13.2.
- API mínima de Android: 24.
- API de compilación: 37.
- API objetivo: 37.
8. Arquitectura MVVM
El proyecto utiliza una organización basada en MVVM (Model-View-ViewModel).
Model
Contiene los modelos de datos, entidades Room y clases relacionadas con la información de la aplicación.
View
Corresponde a las pantallas desarrolladas mediante Jetpack Compose, encargadas de mostrar formularios, registros, botones, datos y mensajes.
ViewModel
Contiene los estados y la lógica utilizada para gestionar las operaciones entre las pantallas y las fuentes de información.
Repository
Organiza el acceso a los datos, permitiendo separar la lógica de la aplicación de las fuentes locales y remotas.
DAO
Define las consultas y operaciones realizadas sobre la base de datos Room.
ApiService
Define el endpoint HTTP utilizado para obtener información desde la fuente remota.
RetrofitClient
Configura Retrofit, la Base URL y el convertidor Gson.
Arquitectura de persistencia local
Jetpack Compose
       |
       v
   ViewModel
       |
       v
   Repository
       |
       v
      DAO
       |
       v
 Room / SQLite
Algunos ViewModels de los formularios también utilizan directamente los DAO para gestionar sus operaciones locales.
Arquitectura de integración remota
CentroInformacionScreen
           |
           v
CentroInformacionViewModel
           |
           v
CentroInformacionRepository
           |
           v
       ApiService
           |
           v
     RetrofitClient
           |
           v
       HTTP GET
           |
           v
    Fuente JSON remota
Una vez obtenida la respuesta, Gson convierte el JSON en objetos Kotlin. El ViewModel actualiza StateFlow y Compose muestra el estado correspondiente.
9. Estructura del proyecto
Grupo_DVIK-App_SPV-Seccion_003D/
│
├── api/
│   └── ambitos.json
│
├── app/
│   ├── build.gradle.kts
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
│       │   │   │       └── RetrofitClient.kt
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
│       │   │       ├── LoginScreen.kt
│       │   │       ├── NuevoRegistroScreen.kt
│       │   │       ├── PerfilScreen.kt
│       │   │       ├── RegistroUsuarioScreen.kt
│       │   │       │
│       │   │       ├── components/
│       │   │       │   ├── BarraInterior.kt
│       │   │       │   ├── ConfirmarEliminacionDialog.kt
│       │   │       │   ├── FotoPerfilCard.kt
│       │   │       │   ├── RegistroCard.kt
│       │   │       │   ├── SelectorAmbito.kt
│       │   │       │   └── SelectorEstado.kt
│       │   │       │
│       │   │       ├── screens/
│       │   │       │   └── RegistroScreen.kt
│       │   │       │
│       │   │       ├── viewmodel/
│       │   │       │   ├── PerfilViewModel.kt
│       │   │       │   └── RegistroViewModel.kt
│       │   │       │
│       │   │       └── theme/
│       │   │           ├── Color.kt
│       │   │           ├── Theme.kt
│       │   │           └── Type.kt
│       │   │
│       │   ├── res/
│       │   └── keepRules/
│       │
│       ├── test/
│       │   └── java/com/example/grupo_dvik_app_spv_seccion_003d/
│       │       ├── ExampleUnitTest.kt
│       │       └── ValidacionesTest.kt
│       │
│       └── androidTest/
│           └── java/com/example/grupo_dvik_app_spv_seccion_003d/
│               ├── ExampleInstrumentedTest.kt
│               ├── RoomRegistrosTest.kt
│               └── RoomEdicionTest.kt
│
├── gradle/
│   └── libs.versions.toml
│
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
├── gradlew
├── gradlew.bat
└── README.md
Descripción de los paquetes principales
Paquete o carpetaFunciónapi/Archivo JSON utilizado como fuente remota de información.data/daoConsultas y operaciones sobre la base de datos.data/databaseConfiguración de Room y migraciones.data/entityEntidades utilizadas para representar las tablas.data/remoteConfiguración de Retrofit y declaración del endpoint GET.modelModelos de datos locales y remotos.navigationNavegación entre pantallas.repositoryAcceso a las fuentes de información locales y remotas.secutityArchivo encargado de proteger las contraseñas.validationValidaciones de los datos ingresados.viewmodelLógica y estados de las pantallas.uiInterfaces desarrolladas mediante Jetpack Compose y estados de interfaz.ui/componentsComponentes reutilizables de interfaz.ui/themeColores, tipografía y tema visual.resRecursos gráficos y configuración de Android.testPruebas unitarias locales.androidTestPruebas instrumentadas en dispositivos o emuladores.
Pantallas principales
PantallaFunciónLoginScreenInicio de sesión.RegistroUsuarioScreenCreación de cuentas.HomeScreenMenú y resumen personalizado.NuevoRegistroScreenFormularios de los cuatro ámbitos.AdminScreenHistorial y filtros.DetalleRegistroScreenConsulta y edición de registros.CentroInformacionScreenInformación educativa obtenida mediante Retrofit.PerfilScreenDatos y fotografía del usuario.
10. Base de datos Room
La aplicación utiliza una base de datos SQLite administrada mediante Room.
Nombre: mente_en_equilibrio.db
Versión: 4
Tablas principales
TablaDescripciónusuariosInformación de cuentas y referencia de fotografías.registrosInformación general de los registros.detalle_neurodesarrolloDatos particulares de Neurodesarrollo.detalle_dbtDatos particulares de DBT.detalle_animoDatos particulares de Estado de Ánimo.detalle_adiccionesDatos particulares de Adicciones e Impulsos.catalogo_habilidades_dbtCatálogo de habilidades DBT.
Relaciones
Cada registro general contiene un identificador de usuario y un identificador de ámbito.
Los registros de los cuatro ámbitos utilizan tablas de detalle para almacenar su información específica.
Las tablas de detalle están relacionadas con la tabla registros mediante idRegistro.
Persistencia local
Los usuarios y registros se almacenan en el dispositivo mediante Room.
La aplicación utiliza migraciones de base de datos para conservar la compatibilidad entre versiones del esquema:
- Migración de versión 1 a 2.
- Migración de versión 2 a 3.
- Migración de versión 3 a 4, que agrega el identificador del registro remoto para evitar duplicados.
Las fotografías se guardan como archivos locales y, con una sesión activa, se respaldan en PostgreSQL. Al abrir Perfil se recupera la copia de la nube si existe.
Room conserva una copia local para que la app siga mostrando los datos y pueda trabajar temporalmente sin conexión.
11. Funcionalidades principales
Registro e inicio de sesión
- Crear cuentas utilizando un nombre de usuario.
- Validar contraseñas.
- Verificar las credenciales al iniciar sesión.
- Mantener historiales asociados a cada usuario.
- Cerrar sesión.
Las contraseñas se protegen mediante un hash PBKDF2 y una sal individual.
Formularios de autorregistro
La aplicación incluye formularios independientes para:
1. Neurodesarrollo.
2. DBT.
3. Estado de ánimo.
4. Adicciones e impulsos.
Cada formulario valida sus campos obligatorios antes de guardar la información.
Gestión de registros
El usuario puede:
- Crear registros.
- Consultar detalles.
- Editar información previamente guardada.
- Eliminar registros mediante confirmación.
- Filtrar el historial por ámbito.
Perfil personal
La pantalla de perfil muestra los datos del usuario y permite capturar o cambiar una fotografía mediante la cámara del dispositivo.
La fotografía se almacena localmente y queda asociada al usuario correspondiente.
Centro de Información
Incluye explicaciones educativas sobre cada ámbito, ejemplos y acceso a los formularios correspondientes.
Los contenidos educativos se obtienen mediante una solicitud HTTP GET utilizando Retrofit.
Resumen de Inicio
La pantalla principal muestra el total de registros guardados y la cantidad correspondiente a cada ámbito.
12. Integración remota — IT3
Durante la Experiencia de Aprendizaje 3 se incorporó la primera integración de servicios remotos mediante Retrofit.
La funcionalidad seleccionada fue Centro de Información, que anteriormente contenía información educativa escrita directamente en el código Kotlin.
Actualmente, esta información se obtiene mediante una solicitud HTTP GET hacia un archivo JSON público alojado en GitHub.
Fuente de información
- Método HTTP: GET.
- Formato de respuesta: JSON.
- Recurso: api/ambitos.json.
- Cliente HTTP: Retrofit.
- Convertidor: Gson.
La fuente utilizada corresponde a un servicio remoto simulado mediante un archivo JSON estático. No constituye un backend REST independiente con operaciones CRUD.
Base URL actual
https://raw.githubusercontent.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D/Kevin_Reyes/
Endpoint
GET api/ambitos.json
Ejemplo de respuesta JSON
[
  {
    "id": 1,
    "nombre": "Neurodesarrollo",
    "explicacion": "Permite organizar experiencias relacionadas con rutinas, tareas y estrategias personales.",
    "contenido": "Rutina o tarea, contexto, estrategia utilizada y resultado percibido.",
    "ejemplo": "Organicé mis tareas con una lista y logré terminar una actividad pendiente."
  }
]
La respuesta completa contiene los cuatro ámbitos de la aplicación.
Modelo de datos remoto
Archivo: AmbitoRemoto.kt
data class AmbitoRemoto(
    val id: Int,
    val nombre: String,
    val explicacion: String,
    val contenido: String,
    val ejemplo: String
)
La data class representa la estructura de cada objeto recibido desde el JSON.
ApiService
Archivo: ApiService.kt
interface ApiService {

    @GET("api/ambitos.json")
    suspend fun obtenerAmbitos(): List<AmbitoRemoto>
}
Define el endpoint GET y el tipo de información que se espera recibir.
RetrofitClient
Configura la Base URL, crea la instancia de Retrofit y utiliza Gson para convertir las respuestas JSON.
CentroInformacionRepository
Centraliza la obtención de información remota y permite que el ViewModel acceda a los datos sin realizar directamente la configuración HTTP.
CentroInformacionUiState
Representa los estados de la interfaz:
data class CentroInformacionUiState(
    val cargando: Boolean = false,
    val datos: List<AmbitoRemoto> = emptyList(),
    val error: String? = null
)
CentroInformacionViewModel
Gestiona la solicitud mediante viewModelScope.launch, utiliza el Repository y actualiza el estado mediante MutableStateFlow y StateFlow.
CentroInformacionScreen
Observa StateFlow mediante collectAsStateWithLifecycle() y presenta la información recibida.
Estados de la interfaz
EstadoComportamientoCargandoMuestra un indicador mientras se realiza la solicitud.DatosPresenta los cuatro ámbitos obtenidos desde el JSON.ErrorMuestra un mensaje cuando no se puede obtener la información.ReintentarPermite ejecutar nuevamente la solicitud cuando ocurre un error.
Flujo de funcionamiento
1. El usuario ingresa al Centro de Información.
2. Compose ejecuta LaunchedEffect.
3. El ViewModel llama a cargarAmbitos().
4. StateFlow cambia al estado Cargando.
5. El Repository solicita información mediante ApiService.
6. Retrofit realiza la solicitud HTTP GET.
7. La fuente remota responde con JSON.
8. Gson convierte el JSON en objetos Kotlin.
9. El ViewModel actualiza StateFlow.
10. Compose muestra los datos o un mensaje de error.
Pruebas funcionales de integración
PruebaResultadoSolicitud GET desde PowerShellCorrectoObtención de los cuatro ámbitosCorrectoVisualización de información en AndroidCorrectoEstado CargandoCorrectoEstado Error sin conexiónCorrectoRecuperación mediante ReintentarCorrectoNavegación hacia los formulariosCorrectoCompilación y ejecución de la aplicaciónCorrecto
Las pruebas funcionales se realizaron utilizando Android Studio y un dispositivo físico.
13. Pruebas automatizadas — IT4
Se ejecutaron pruebas unitarias e instrumentadas para comprobar las funcionalidades del proyecto.
Pruebas unitarias
Archivo: ValidacionesTest.kt
Se realizaron 25 pruebas relacionadas con:
- Nombres de usuario.
- Contraseñas.
- Campos obligatorios.
- Estados.
- Ámbitos.
- Valores numéricos.
- Fechas y horas.
- Casos válidos, inválidos y de borde.
Resultado obtenido: 25/25 pruebas aprobadas.
Pruebas Room
Archivo: RoomRegistrosTest.kt
Se realizaron 8 pruebas relacionadas con:
- Creación de registros de los cuatro ámbitos.
- Consulta de información guardada.
- Edición de registros.
- Eliminación de registros y detalles.
- Separación de registros por usuario.
- Restricción de eliminación de registros ajenos.
Resultado obtenido: 8/8 pruebas aprobadas.
Pruebas de edición
Archivo: RoomEdicionTest.kt
Se realizaron 5 pruebas relacionadas con:
- Edición de Neurodesarrollo.
- Edición de DBT.
- Edición de Adicciones.
- Actualización de estados propios.
- Restricción de actualización de estados de otros usuarios.
Resultado obtenido: 5/5 pruebas aprobadas.
Resumen de resultados
TipoPruebasAprobadasValidaciones unitarias2525Room y CRUD88Edición y permisos55Total de pruebas propias3838Pruebas predeterminadas22TOTAL GENERAL4040
Las pruebas instrumentadas de Room utilizaron una base de datos temporal en memoria.
Las pruebas instrumentadas se ejecutaron en un dispositivo Motorola Moto G31 con Android 12.
Los resultados corresponden a los casos automatizados implementados y no representan una cobertura completa de todas las interacciones visuales de la aplicación.
Estructura Arrange, Act y Assert
Las pruebas unitarias comprueban entradas conocidas y resultados esperados.
Ejemplo:
@Testfun contrasenaSieteCaracteres() {

    val contrasena = "Clave12"

    val resultado =
        validaciones.validarContrasena(contrasena)

    assertFalse(resultado)
}
- Arrange: se prepara una contraseña de siete caracteres.
- Act: se ejecuta la función de validación.
- Assert: se comprueba que el resultado sea false.
Ejemplos de casos probados
FunciónEntradaResultado esperadovalidarNombreUsuario1truevalidarNombreUsuario 1falsevalidarContrasenaClave123truevalidarContrasenaClave12falsevalidarFechaHora06/11/2026 09:30truevalidarFechaHora31/02/2026 10:00falsevalidarNumero5truevalidarNumero0false
Demostración de fallo y corrección
Durante IT4 se realizó una demostración controlada de un error en la validación de contraseñas.
La regla original exige una longitud mínima de ocho caracteres:
if (contrasena.length < 8) {
    return false
}
Temporalmente se modificó el límite a siete caracteres:
if (contrasena.length < 7) {
    return false
}
JUnit detectó el comportamiento incorrecto mediante la prueba contrasenaSieteCaracteres().
Resultado de la ejecución:
ValidacionesTest > contrasenaSieteCaracteres FAILED

26 tests completed, 1 failed

BUILD FAILED
Posteriormente se restauró la condición original de ocho caracteres y se ejecutaron nuevamente las pruebas.
Resultado final:
BUILD SUCCESSFUL
La demostración permitió comprobar que una prueba unitaria puede detectar modificaciones incorrectas en una regla de negocio.
El error fue introducido temporalmente con fines educativos y no permanece en la versión publicada del proyecto.
Mockito
Mockito corresponde a un contenido conceptual revisado durante EA3.
Permite simular dependencias para realizar pruebas aisladas sin necesidad de utilizar una conexión real a Internet o una fuente de datos externa.
Las pruebas actuales del proyecto utilizan JUnit y Room. No se han incorporado pruebas con Mockito.
14. Instalación y ejecución
Requisitos
- Android Studio.
- SDK de Android compatible.
- Git.
- Dispositivo Android o emulador.
- Conexión a Internet para consultar el Centro de Información.
Clonar el repositorio
git clone https://github.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D.git
Seleccionar la rama de desarrollo
git checkout Kevin_Reyes
Ejecutar
1. Abrir el proyecto en Android Studio.
2. Sincronizar Gradle.
3. Conectar un teléfono o iniciar un emulador.
4. Seleccionar el dispositivo.
5. Ejecutar la aplicación mediante Run.
Compilar el proyecto
.\gradlew.bat assembleDebug
Ejecutar pruebas unitarias
.\gradlew.bat testDebugUnitTest
Ejecutar pruebas instrumentadas
.\gradlew.bat connectedDebugAndroidTest
Este último comando requiere un dispositivo o emulador conectado.
Verificar dispositivos conectados
adb devices
Comprobar la respuesta HTTP GET
Invoke-RestMethod -Uri "https://raw.githubusercontent.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D/Kevin_Reyes/api/ambitos.json" -Method GET
Permiso de Internet
La aplicación declara el permiso de Internet en AndroidManifest.xml:
<uses-permission android:name="android.permission.INTERNET" />
Este permiso permite realizar solicitudes HTTP desde la aplicación.
15. Control de versiones
El proyecto utiliza Git y GitHub para mantener un registro de los avances realizados.
El equipo trabaja mediante ramas de desarrollo, permitiendo identificar cambios y aportes individuales.
Organización de ramas
RamaPropósitomainVersión estable del proyecto.ProyectoIntegración de cambios del equipo.Kevin_ReyesRama individual de desarrollo.Ignacio_CastroRama individual de desarrollo.
Commits de EA3
CommitDescripción8f524e0Agrega fuente JSON para integracion REST.0f7a707Integra API REST con Retrofit y estados en Centro de Informacion.1a1e0dbAgrega prueba de borde para validacion de contrasena.
Comandos principales
git status
git pull
git add .
git commit -m "Descripcion del cambio"
git push
La integración de las funcionalidades se realiza de manera coordinada entre los integrantes mediante Pull Requests.
Repositorio
https://github.com/JDCordovaG/Grupo_DVIK-App_SPV-Seccion_003D
16. Consideraciones del proyecto
Mente en Equilibrio es una aplicación desarrollada con fines académicos.
Toda la información utilizada durante las pruebas y demostraciones debe ser ficticia.
La aplicación permite realizar autorregistros y consultar contenidos educativos, pero no constituye un servicio de atención de salud ni una herramienta de diagnóstico.
La información personal se mantiene en Room y se sincroniza con PostgreSQL mediante la API REST. El Centro de Información consulta los ámbitos desde el endpoint público.
El backend independiente almacena cuentas, registros y fotografías de perfil en PostgreSQL.
17. Backend REST independiente
La carpeta backend/ contiene el servicio REST en Node.js para despliegue público y una variante SQLite para desarrollo local. La app usa HTTPS para registro, login y sincronización.
El desarrollo local se inicia desde backend con node server.js. El despliegue público se define en render.yaml y usa PostgreSQL existente en Render. La aplicación Android apunta a https://mente-equilibrio-api-4mgi.onrender.com/.
Incluye registro e inicio de sesión, hash de contraseñas PBKDF2 y endpoints autenticados para crear, listar, consultar, editar y eliminar registros. Los registros quedan asociados al usuario. Las rutas, despliegue y ejemplos PowerShell están en backend/README.md.
Room mantiene una copia local. Cada registro nuevo se envía al backend y conserva su ID remoto; los registros locales pendientes se reintentan al iniciar sesión. Si se crea un registro sin conexión, seguirá pendiente en el teléfono y no estará respaldado hasta que se sincronice. La edición y eliminación de registros sincronizados también se reflejan en PostgreSQL. Las fotos se guardan en el backend y se pueden recuperar al abrir el perfil si no hay una copia local. El historial remoto todavía no se descarga automáticamente a Room en otro dispositivo.
Duoc UC — DSY1105 Desarrollo de Aplicaciones Móviles
Proyecto Semestral: Mente en Equilibrio
Equipo Grupo DVIK
Experiencia de Aprendizaje 3 — Integración REST y Aseguramiento de Calidad
