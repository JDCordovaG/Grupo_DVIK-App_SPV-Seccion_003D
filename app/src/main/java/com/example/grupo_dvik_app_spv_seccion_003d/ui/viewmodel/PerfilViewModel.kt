
package com.example.grupo_dvik_app_spv_seccion_003d.viewmodel

import android.app.Application
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.room.Room
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.AppDatabase
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.MIGRACION_1_2
import com.example.grupo_dvik_app_spv_seccion_003d.repository.UsuarioRepository
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.BackendSession
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.FotoPerfilRemota
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.RetrofitClient
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.MIGRACION_2_3
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.MIGRACION_3_4
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException

class PerfilViewModel(
    application: Application
) : AndroidViewModel(application) {

    private val database =
        Room.databaseBuilder(
            application.applicationContext,
            AppDatabase::class.java,
            "mente_en_equilibrio.db"
        )
            .addMigrations(MIGRACION_1_2, MIGRACION_2_3, MIGRACION_3_4)
            .build()

    private val repository =
        UsuarioRepository(
            database.usuarioDao()
        )

    private var idUsuarioActual = 0

    var fotoPerfil by mutableStateOf<Bitmap?>(null)
        private set

    var mensaje by mutableStateOf("")
        private set

    var guardando by mutableStateOf(false)
        private set

    fun cargarFoto(
        idUsuario: Int
    ) {

        if (idUsuario <= 0) {
            return
        }

        idUsuarioActual = idUsuario
        fotoPerfil = null
        mensaje = ""

        viewModelScope.launch {

            try {

                val imagenLocal = withContext(
                    Dispatchers.IO
                ) {

                    val usuario =
                        repository.obtenerPorId(
                            idUsuario
                        )

                    val ruta = usuario?.fotoRuta

                    if (ruta != null) {

                        BitmapFactory.decodeFile(
                            ruta
                        )

                    } else {
                        null
                    }
                }

                var imagen = imagenLocal
                val token = BackendSession.token(getApplication(), idUsuario)
                if (token != null) {
                    try {
                        val fotoRemota = RetrofitClient.api.obtenerFotoPerfil("Bearer $token").fotoBase64
                        if (!fotoRemota.isNullOrBlank()) {
                            val bytes = Base64.decode(fotoRemota, Base64.DEFAULT)
                            val recuperada = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                            if (recuperada != null) {
                                withContext(Dispatchers.IO) {
                                    val archivo = guardarArchivo(idUsuario, recuperada)
                                    repository.actualizarFotoRuta(idUsuario, archivo.absolutePath)
                                }
                                imagen = recuperada
                            }
                        } else if (imagenLocal != null) {
                            // Migrate a photo saved by an older app version to the cloud.
                            val fotoBase64 = withContext(Dispatchers.IO) {
                                comprimirBase64(imagenLocal)
                            }
                            RetrofitClient.api.guardarFotoPerfil(
                                "Bearer $token",
                                FotoPerfilRemota(fotoBase64)
                            )
                        }
                    } catch (_: Exception) {
                        // Keep showing the cached image if the network is unavailable.
                    }
                }

                if (idUsuarioActual == idUsuario) {
                    fotoPerfil = imagen
                }

            } catch (e: Exception) {

                if (idUsuarioActual == idUsuario) {
                    mensaje =
                        "No se pudo cargar la fotografía"
                }
            }
        }
    }

    fun guardarFoto(
        idUsuario: Int,
        bitmap: Bitmap?
    ) {

        if (bitmap == null) {

            mensaje =
                "No se pudo obtener la fotografía"

            return
        }

        if (
            idUsuario <= 0 ||
            idUsuario != idUsuarioActual
        ) {

            mensaje =
                "No se pudo identificar al usuario"

            return
        }

        if (guardando) {
            return
        }

        guardando = true
        mensaje = ""

        viewModelScope.launch {

            try {

                val resultado = withContext(
                    Dispatchers.IO
                ) {
                    val archivo = guardarArchivo(idUsuario, bitmap)
                    val guardada = repository.actualizarFotoRuta(idUsuario, archivo.absolutePath)
                    if (!guardada) throw IOException("No se pudo actualizar el perfil")
                    val token = BackendSession.token(getApplication(), idUsuario)
                    val sincronizada = if (token == null) false else try {
                        RetrofitClient.api.guardarFotoPerfil(
                            "Bearer $token",
                            FotoPerfilRemota(comprimirBase64(bitmap))
                        )
                        true
                    } catch (_: Exception) {
                        false
                    }
                    sincronizada
                }

                if (idUsuarioActual == idUsuario) {

                    if (resultado) {

                        fotoPerfil = bitmap

                        mensaje =
                            "Fotografía guardada y respaldada en la nube"

                    } else {

                        mensaje =
                            "Fotografía guardada en el teléfono; pendiente de sincronizar con la nube"
                    }
                }

            } catch (e: Exception) {

                if (idUsuarioActual == idUsuario) {

                    mensaje =
                        "No se pudo guardar la fotografía"
                }

            } finally {

                guardando = false
            }
        }
    }

    private fun guardarArchivo(idUsuario: Int, bitmap: Bitmap): File {
        val archivo = File(
            getApplication<Application>().filesDir,
            "perfil_usuario_$idUsuario.jpg"
        )
        FileOutputStream(archivo).use { salida ->
            if (!bitmap.compress(Bitmap.CompressFormat.JPEG, 85, salida)) {
                throw IOException("No se pudo guardar la imagen")
            }
        }
        return archivo
    }

    private fun comprimirBase64(bitmap: Bitmap): String {
        val maxDimension = 1024
        val scale = minOf(1f, maxDimension.toFloat() / maxOf(bitmap.width, bitmap.height))
        val reducida = if (scale < 1f) {
            Bitmap.createScaledBitmap(
                bitmap,
                (bitmap.width * scale).toInt().coerceAtLeast(1),
                (bitmap.height * scale).toInt().coerceAtLeast(1),
                true
            )
        } else bitmap

        var bytes: ByteArray
        var quality = 80
        do {
            val salida = ByteArrayOutputStream()
            reducida.compress(Bitmap.CompressFormat.JPEG, quality, salida)
            bytes = salida.toByteArray()
            quality -= 10
        } while (bytes.size > 1_400_000 && quality >= 40)

        if (bytes.size > 1_500_000) {
            throw IOException("La foto supera el tamaño permitido")
        }
        return Base64.encodeToString(bytes, Base64.NO_WRAP)
    }

    override fun onCleared() {
        database.close()
        super.onCleared()
    }
}
