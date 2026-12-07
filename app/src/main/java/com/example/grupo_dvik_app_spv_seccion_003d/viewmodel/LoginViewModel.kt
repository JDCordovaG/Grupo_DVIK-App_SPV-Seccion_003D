package com.example.grupo_dvik_app_spv_seccion_003d.viewmodel

import android.app.Application
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.room.Room
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.AppDatabase
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.MIGRACION_1_2
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.MIGRACION_2_3
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.MIGRACION_3_4
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.UsuarioEntity
import com.example.grupo_dvik_app_spv_seccion_003d.repository.UsuarioRepository
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.BackendSession
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.SincronizadorRemoto
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.CredencialesRemotas
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.RetrofitClient
import com.example.grupo_dvik_app_spv_seccion_003d.validation.Validaciones
import kotlinx.coroutines.launch

class LoginViewModel(
    application: Application
) : AndroidViewModel(application) {

    private val validaciones =
        Validaciones()

    private val database =
        Room.databaseBuilder(
            application.applicationContext,
            AppDatabase::class.java,
            "mente_en_equilibrio.db"
        )
            .addMigrations(
                MIGRACION_1_2,
                MIGRACION_2_3,
                MIGRACION_3_4
            )
            .build()

    private val repository =
        UsuarioRepository(
            database.usuarioDao()
        )

    var mensaje by mutableStateOf("")
        private set

    var ingresando by mutableStateOf(false)
        private set

    fun validarLogin(
        nombre: String,
        contrasena: String
    ): String {

        if (nombre.isBlank()) {
            return "El usuario es obligatorio"
        }

        if (nombre.any { it.isWhitespace() }) {
            return "El usuario no debe contener espacios"
        }

        if (nombre.contains(".")) {
            return "El usuario no debe contener puntos (.)"
        }

        if (nombre.contains("-")) {
            return "El usuario no debe contener guiones (-)"
        }

        if (!validaciones.validarNombre(nombre)) {
            return "El usuario solo puede contener letras y números"
        }

        if (!validaciones.validarContrasena(contrasena)) {
            return "La contraseña debe tener mínimo 8 caracteres, una mayúscula y una minúscula"
        }

        return "OK"
    }

    fun iniciarSesion(
        nombre: String,
        contrasena: String,
        onLoginCorrecto: (UsuarioEntity) -> Unit
    ) {

        if (ingresando) {
            return
        }

        val resultado = validarLogin(
            nombre,
            contrasena
        )

        if (resultado != "OK") {

            mensaje = resultado
            return
        }

        ingresando = true
        mensaje = ""

        viewModelScope.launch {

            try {

                val usuarioLocal =
                    repository.autenticarUsuario(
                        nombre,
                        contrasena
                    )

                val credenciales =
                    CredencialesRemotas(
                        nombre,
                        contrasena
                    )

                val sesionRemota = try {

                    RetrofitClient.api.iniciarSesion(
                        credenciales
                    )

                } catch (error: retrofit2.HttpException) {

                    if (
                        error.code() == 401 &&
                        usuarioLocal != null &&
                        repository.obtenerPorNombre(nombre) != null
                    ) {

                        RetrofitClient.api.registrar(
                            credenciales
                        )

                    } else {

                        throw error
                    }
                }

                var usuario = usuarioLocal

                if (
                    usuario == null &&
                    repository.obtenerPorNombre(nombre) == null
                ) {

                    repository.registrarUsuario(
                        nombre,
                        contrasena
                    )

                    usuario =
                        repository.autenticarUsuario(
                            nombre,
                            contrasena
                        )
                }

                if (usuario != null) {

                    BackendSession.save(
                        getApplication(),
                        usuario.idUsuario,
                        sesionRemota.token
                    )

                    // Enviar registros pendientes.

                    try {

                        SincronizadorRemoto.sincronizarPendientes(
                            getApplication(),
                            database,
                            usuario.idUsuario
                        )

                    } catch (e: Exception) {

                        Log.w(
                            "Sincronizacion",
                            "No se pudieron sincronizar los registros pendientes"
                        )
                    }

                    // Recuperar registros almacenados en la nube.

                    try {

                        SincronizadorRemoto.recuperarRegistros(
                            getApplication(),
                            database,
                            usuario.idUsuario
                        )

                    } catch (e: Exception) {

                        Log.w(
                            "Sincronizacion",
                            "No se pudieron recuperar los registros remotos"
                        )
                    }

                    mensaje = ""

                    onLoginCorrecto(usuario)

                } else {

                    mensaje =
                        "Usuario o contraseña incorrectos"
                }

            } catch (e: Exception) {

                mensaje =
                    "No se pudo iniciar sesión en el servidor. Revise su conexión y las credenciales"

            } finally {

                ingresando = false
            }
        }
    }

    fun limpiarMensaje() {
        mensaje = ""
    }
}
