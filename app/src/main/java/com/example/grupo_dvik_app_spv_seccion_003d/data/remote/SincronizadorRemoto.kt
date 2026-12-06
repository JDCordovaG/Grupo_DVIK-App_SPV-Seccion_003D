package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import android.content.Context
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.AppDatabase
import java.io.File
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.asRequestBody

/** Retries local records and profile photos that were saved before the network was available. */
object SincronizadorRemoto {
    suspend fun sincronizarPendientes(
        context: Context,
        database: AppDatabase,
        idUsuario: Int
    ) {
        val token = BackendSession.token(context, idUsuario) ?: return
        val registros = database.registroDao().obtenerTodosDelUsuario(idUsuario)

        for (registro in registros) {
            if (registro.estadoSincronizacion == "Sincronizado") continue

            val detalle = when (registro.idAmbito) {
                1 -> database.detalleRegistroDao()
                    .obtenerNeurodesarrollo(registro.idRegistro)?.let {
                        DetalleRegistroRemoto(
                            rutinaTarea = it.rutinaTarea,
                            contexto = it.contexto,
                            estrategiaUtilizada = it.estrategiaUtilizada,
                            resultadoPercibido = it.resultadoPercibido
                        )
                    }
                2 -> database.detalleRegistroDao()
                    .obtenerDbt(registro.idRegistro)?.let {
                        DetalleRegistroRemoto(
                            idHabilidad = it.idHabilidad,
                            nombreHabilidad = database.detalleRegistroDao()
                                .obtenerHabilidadPorId(it.idHabilidad)?.nombreHabilidad,
                            situacionEmocion = it.situacionEmocion,
                            nivelIntensidad = it.nivelIntensidad,
                            utilidadPercibida = it.utilidadPercibida
                        )
                    }
                3 -> database.detalleRegistroDao()
                    .obtenerAnimo(registro.idRegistro)?.let {
                        DetalleRegistroRemoto(
                            categoriaAnimo = it.categoriaAnimo,
                            nivelIntensidad = it.nivelIntensidad,
                            contexto = it.contexto,
                            notaOpcional = it.notaOpcional
                        )
                    }
                4 -> database.detalleRegistroDao()
                    .obtenerAdicciones(registro.idRegistro)?.let {
                        DetalleRegistroRemoto(
                            nivelImpulsoCraving = it.nivelImpulsoCraving,
                            desencadenante = it.desencadenante,
                            accionProtectora = it.accionProtectora,
                            estadoObjetivo = it.estadoObjetivo
                        )
                    }
                else -> null
            } ?: continue

            try {
                val datos = RegistroRemoto(registro.idAmbito, registro.fechaHora, detalle)
                if (registro.idRegistroRemoto == null) {
                    val remoto = RetrofitClient.api.guardarRegistro("Bearer $token", datos)
                    database.registroDao().vincularRegistroRemoto(
                        registro.idRegistro, idUsuario, remoto.idRegistro, "Sincronizado"
                    )
                } else {
                    RetrofitClient.api.actualizarRegistroRemoto(
                        "Bearer $token", registro.idRegistroRemoto, datos
                    )
                    database.registroDao().actualizarEstadoSincronizacion(
                        registro.idRegistro, idUsuario, "Sincronizado"
                    )
                }
            } catch (_: Exception) {
                // Keep the Room row and retry at the next login.
            }
        }

        val usuario = database.usuarioDao().obtenerPorId(idUsuario)
        val foto = usuario?.fotoRuta?.let(::File)
        if (foto?.isFile == true) {
            try {
                RetrofitClient.api.guardarFotoPerfil(
                    "Bearer $token",
                    foto.asRequestBody("image/jpeg".toMediaType())
                )
            } catch (_: Exception) {
                // Keep the local photo and retry at the next login.
            }
        }
    }
}
