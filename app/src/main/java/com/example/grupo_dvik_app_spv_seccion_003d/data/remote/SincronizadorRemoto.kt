
package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import android.content.Context
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.AppDatabase
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.RegistroEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleNeurodesarrolloEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleDbtEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleAnimoEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleAdiccionesEntity
import java.io.File
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.asRequestBody

object SincronizadorRemoto {

    // Enviar registros locales pendientes

    suspend fun sincronizarPendientes(
        context: Context,
        database: AppDatabase,
        idUsuario: Int
    ) {

        val token = BackendSession.token(
            context,
            idUsuario
        ) ?: return

        val registros = database.registroDao()
            .obtenerTodosDelUsuario(idUsuario)

        for (registro in registros) {

            if (registro.estadoSincronizacion == "Sincronizado") {
                continue
            }

            val detalle = when (registro.idAmbito) {

                1 -> database.detalleRegistroDao()
                    .obtenerNeurodesarrollo(registro.idRegistro)
                    ?.let {
                        DetalleRegistroRemoto(
                            rutinaTarea = it.rutinaTarea,
                            contexto = it.contexto,
                            estrategiaUtilizada = it.estrategiaUtilizada,
                            resultadoPercibido = it.resultadoPercibido
                        )
                    }

                2 -> database.detalleRegistroDao()
                    .obtenerDbt(registro.idRegistro)
                    ?.let {
                        DetalleRegistroRemoto(
                            idHabilidad = it.idHabilidad,
                            nombreHabilidad = database.detalleRegistroDao()
                                .obtenerHabilidadPorId(it.idHabilidad)
                                ?.nombreHabilidad,
                            situacionEmocion = it.situacionEmocion,
                            nivelIntensidad = it.nivelIntensidad,
                            utilidadPercibida = it.utilidadPercibida
                        )
                    }

                3 -> database.detalleRegistroDao()
                    .obtenerAnimo(registro.idRegistro)
                    ?.let {
                        DetalleRegistroRemoto(
                            categoriaAnimo = it.categoriaAnimo,
                            nivelIntensidad = it.nivelIntensidad,
                            contexto = it.contexto,
                            notaOpcional = it.notaOpcional
                        )
                    }

                4 -> database.detalleRegistroDao()
                    .obtenerAdicciones(registro.idRegistro)
                    ?.let {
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

                val datos = RegistroRemoto(
                    registro.idAmbito,
                    registro.fechaHora,
                    detalle
                )

                if (registro.idRegistroRemoto == null) {

                    val remoto = RetrofitClient.api.guardarRegistro(
                        "Bearer $token",
                        datos
                    )

                    database.registroDao().vincularRegistroRemoto(
                        registro.idRegistro,
                        idUsuario,
                        remoto.idRegistro,
                        "Sincronizado"
                    )

                } else {

                    RetrofitClient.api.actualizarRegistroRemoto(
                        "Bearer $token",
                        registro.idRegistroRemoto,
                        datos
                    )

                    database.registroDao()
                        .actualizarEstadoSincronizacion(
                            registro.idRegistro,
                            idUsuario,
                            "Sincronizado"
                        )
                }

            } catch (e: Exception) {

                // Conservar registro local para volver a sincronizar.
            }
        }

        // Sincronizar fotografia local

        val usuario = database.usuarioDao()
            .obtenerPorId(idUsuario)

        val foto = usuario?.fotoRuta?.let(::File)

        if (foto?.isFile == true) {

            try {

                RetrofitClient.api.guardarFotoPerfil(
                    "Bearer $token",
                    foto.asRequestBody(
                        "image/jpeg".toMediaType()
                    )
                )

            } catch (e: Exception) {

                // Conservar fotografia local.
            }
        }
    }

    // Recuperar registros desde la nube

    suspend fun recuperarRegistros(
        context: Context,
        database: AppDatabase,
        idUsuario: Int
    ) {

        val token = BackendSession.token(
            context,
            idUsuario
        ) ?: return

        val registrosRemotos =
            RetrofitClient.api.obtenerRegistros(
                "Bearer $token"
            )

        val registroDao = database.registroDao()

        val detalleDao = database.detalleRegistroDao()

        detalleDao.prepararCatalogoDbt()

        for (remoto in registrosRemotos) {

            val existente =
                registroDao.obtenerPorIdRemoto(
                    remoto.idRegistro
                )

            // Evitar duplicar registros existentes.

            if (existente != null) {
                continue
            }

            val detalle = remoto.detalle ?: continue

            val registro = RegistroEntity(
                idUsuario = idUsuario,
                idAmbito = remoto.idAmbito,
                fechaHora = remoto.fechaHora,
                estadoSincronizacion = "Sincronizado",
                idRegistroRemoto = remoto.idRegistro
            )

            when (remoto.idAmbito) {

                // Neurodesarrollo

                1 -> {

                    detalleDao.crearRegistroNeurodesarrollo(
                        registro,
                        DetalleNeurodesarrolloEntity(
                            idRegistro = 0,
                            rutinaTarea =
                                detalle.rutinaTarea ?: continue,
                            contexto =
                                detalle.contexto ?: continue,
                            estrategiaUtilizada =
                                detalle.estrategiaUtilizada ?: continue,
                            resultadoPercibido =
                                detalle.resultadoPercibido ?: continue
                        )
                    )
                }

                // DBT

                2 -> {

                    val nombreHabilidad =
                        detalle.nombreHabilidad ?: continue

                    val habilidad =
                        detalleDao.obtenerHabilidadPorNombre(
                            nombreHabilidad
                        ) ?: continue

                    detalleDao.crearRegistroDbt(
                        registro,
                        DetalleDbtEntity(
                            idRegistro = 0,
                            idHabilidad = habilidad.idHabilidad,
                            situacionEmocion =
                                detalle.situacionEmocion ?: continue,
                            nivelIntensidad =
                                detalle.nivelIntensidad ?: continue,
                            utilidadPercibida =
                                detalle.utilidadPercibida ?: continue
                        )
                    )
                }

                // Estado de animo

                3 -> {

                    detalleDao.crearRegistroAnimo(
                        registro,
                        DetalleAnimoEntity(
                            idRegistro = 0,
                            categoriaAnimo =
                                detalle.categoriaAnimo ?: continue,
                            nivelIntensidad =
                                detalle.nivelIntensidad ?: continue,
                            contexto =
                                detalle.contexto ?: continue,
                            notaOpcional = detalle.notaOpcional
                        )
                    )
                }

                // Adicciones e impulsos

                4 -> {

                    detalleDao.crearRegistroAdicciones(
                        registro,
                        DetalleAdiccionesEntity(
                            idRegistro = 0,
                            nivelImpulsoCraving =
                                detalle.nivelImpulsoCraving ?: continue,
                            desencadenante =
                                detalle.desencadenante ?: continue,
                            accionProtectora =
                                detalle.accionProtectora ?: continue,
                            estadoObjetivo =
                                detalle.estadoObjetivo ?: continue
                        )
                    )
                }
            }
        }
    }
}
