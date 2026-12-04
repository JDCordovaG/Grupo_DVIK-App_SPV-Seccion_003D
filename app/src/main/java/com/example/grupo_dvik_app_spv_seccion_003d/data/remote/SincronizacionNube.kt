package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import androidx.room.withTransaction
import com.example.grupo_dvik_app_spv_seccion_003d.data.database.AppDatabase
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleAdiccionesEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleAnimoEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleDbtEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.DetalleNeurodesarrolloEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.HabilidadDbtEntity
import com.example.grupo_dvik_app_spv_seccion_003d.data.entity.RegistroEntity
import com.example.grupo_dvik_app_spv_seccion_003d.model.Ambito
import com.google.gson.Gson

/** Mantiene Room como caché local y recupera los registros respaldados en PostgreSQL. */
class SincronizacionNube(
    private val database: AppDatabase,
    private val api: ApiService = RetrofitClient.api
) {
    private val registros = database.registroDao()
    private val detalles = database.detalleRegistroDao()
    private val gson = Gson()

    suspend fun restaurarYSubirPendientes(idUsuarioLocal: Int, token: String) {
        val auth = "Bearer $token"
        val remotos = api.obtenerRegistros(auth)

        database.withTransaction {
            remotos.forEach { remoto ->
                val existenteRemoto = registros.obtenerPorIdRemoto(remoto.idRegistro)
                var registroLocalSinVincular: RegistroEntity? = null
                if (existenteRemoto == null) {
                    for (candidato in registros.obtenerTodosDelUsuario(idUsuarioLocal)) {
                        if (candidato.idRegistroRemoto == null &&
                            candidato.idAmbito == remoto.idAmbito &&
                            candidato.fechaHora == remoto.fechaHora &&
                            jsonCanonico(exportarDetalle(candidato.idRegistro, candidato.idAmbito)) ==
                            jsonCanonico(remoto.datos)
                        ) {
                            registroLocalSinVincular = candidato
                            break
                        }
                    }
                }
                val existente = existenteRemoto ?: registroLocalSinVincular
                val localId = if (existente == null) {
                    registros.insertarDesdeNube(
                        RegistroEntity(
                            idUsuario = idUsuarioLocal,
                            idAmbito = remoto.idAmbito,
                            fechaHora = remoto.fechaHora,
                            estadoSincronizacion = "Sincronizado",
                            idRegistroRemoto = remoto.idRegistro
                        )
                    ).toInt()
                } else {
                    val actualizado = existente.copy(
                        idAmbito = remoto.idAmbito,
                        fechaHora = remoto.fechaHora,
                        estadoSincronizacion = "Sincronizado",
                        idRegistroRemoto = remoto.idRegistro
                    )
                    registros.actualizar(actualizado)
                    existente.idRegistro
                }
                importarDetalle(localId, remoto)
            }
        }

        val locales = registros.obtenerTodosDelUsuario(idUsuarioLocal)
        val idsRemotosVinculados = locales.mapNotNull { it.idRegistroRemoto }.toMutableSet()
        for (local in locales.filter { it.idRegistroRemoto == null }) {
            val datos = exportarDetalle(local.idRegistro, local.idAmbito)
            val duplicado = remotos.firstOrNull {
                it.idRegistro !in idsRemotosVinculados &&
                    it.idAmbito == local.idAmbito &&
                    it.fechaHora == local.fechaHora &&
                    jsonCanonico(it.datos) == jsonCanonico(datos)
            }
            val remoto = duplicado ?: api.crearRegistro(
                auth,
                RegistroRemotoRequest(
                    idAmbito = local.idAmbito,
                    fechaHora = local.fechaHora,
                    datos = datos
                )
            )
            idsRemotosVinculados += remoto.idRegistro
            registros.vincularRegistroRemoto(
                local.idRegistro,
                idUsuarioLocal,
                remoto.idRegistro,
                "Sincronizado"
            )
        }
    }

    suspend fun sincronizarRegistroNuevo(
        idUsuarioLocal: Int,
        idRegistroLocal: Int,
        idAmbito: Int,
        fechaHora: String,
        datos: Map<String, Any?>,
        token: String
    ): Boolean = try {
        val remoto = api.crearRegistro(
            "Bearer $token",
            RegistroRemotoRequest(idAmbito, fechaHora, datos = datos)
        )
        registros.vincularRegistroRemoto(
            idRegistroLocal,
            idUsuarioLocal,
            remoto.idRegistro,
            "Sincronizado"
        )
        true
    } catch (_: Exception) {
        false
    }

    private suspend fun exportarDetalle(
        idRegistro: Int,
        idAmbito: Int
    ): Map<String, Any?> = when (idAmbito) {
        Ambito.NEURODESARROLLO.id -> detalles.obtenerNeurodesarrollo(idRegistro)?.let {
            mapOf(
                "rutinaTarea" to it.rutinaTarea,
                "contexto" to it.contexto,
                "estrategiaUtilizada" to it.estrategiaUtilizada,
                "resultadoPercibido" to it.resultadoPercibido
            )
        } ?: emptyMap()

        Ambito.DBT.id -> detalles.obtenerDbt(idRegistro)?.let { d ->
            val habilidad = detalles.obtenerHabilidades().firstOrNull { it.idHabilidad == d.idHabilidad }
            mapOf(
                "habilidad" to (habilidad?.nombreHabilidad ?: "Habilidad"),
                "categoriaHabilidad" to (habilidad?.categoria ?: ""),
                "situacionEmocion" to d.situacionEmocion,
                "nivelIntensidad" to d.nivelIntensidad,
                "utilidadPercibida" to d.utilidadPercibida
            )
        } ?: emptyMap()

        Ambito.ANIMO.id -> detalles.obtenerAnimo(idRegistro)?.let {
            mapOf(
                "categoriaAnimo" to it.categoriaAnimo,
                "nivelIntensidad" to it.nivelIntensidad,
                "contexto" to it.contexto,
                "notaOpcional" to it.notaOpcional
            )
        } ?: emptyMap()

        Ambito.ADICCIONES.id -> detalles.obtenerAdicciones(idRegistro)?.let {
            mapOf(
                "nivelImpulsoCraving" to it.nivelImpulsoCraving,
                "desencadenante" to it.desencadenante,
                "accionProtectora" to it.accionProtectora,
                "estadoObjetivo" to it.estadoObjetivo
            )
        } ?: emptyMap()

        else -> emptyMap()
    }

    private suspend fun importarDetalle(idLocal: Int, remoto: RegistroRemotoResponse) {
        val datos = remoto.datos
        fun texto(clave: String) = datos[clave]?.toString().orEmpty()
        fun numero(clave: String) = (datos[clave] as? Number)?.toInt()
            ?: datos[clave]?.toString()?.toIntOrNull()
            ?: 1

        when (remoto.idAmbito) {
            Ambito.NEURODESARROLLO.id -> if (datos.isNotEmpty()) {
                detalles.guardarNeurodesarrolloRemoto(
                    DetalleNeurodesarrolloEntity(
                        idLocal, texto("rutinaTarea"), texto("contexto"),
                        texto("estrategiaUtilizada"), texto("resultadoPercibido")
                    )
                )
            }

            Ambito.DBT.id -> if (datos.isNotEmpty()) {
                val nombre = texto("habilidad").ifBlank { "Habilidad" }
                var habilidad = detalles.obtenerHabilidadPorNombre(nombre)
                if (habilidad == null) {
                    detalles.insertarHabilidad(
                        HabilidadDbtEntity(
                        nombreHabilidad = nombre,
                        categoria = texto("categoriaHabilidad").ifBlank { "Sin categoría" },
                        descripcionEducativa = "Habilidad sincronizada desde la cuenta"
                        )
                    )
                    habilidad = detalles.obtenerHabilidadPorNombre(nombre)
                }
                val habilidadGuardada = habilidad ?: return
                detalles.guardarDbtRemoto(
                    DetalleDbtEntity(
                        idLocal, habilidadGuardada.idHabilidad, texto("situacionEmocion"),
                        numero("nivelIntensidad"), texto("utilidadPercibida")
                    )
                )
            }

            Ambito.ANIMO.id -> if (datos.isNotEmpty()) {
                detalles.guardarAnimoRemoto(
                    DetalleAnimoEntity(
                        idLocal, texto("categoriaAnimo"), numero("nivelIntensidad"),
                        texto("contexto"), datos["notaOpcional"]?.toString()
                    )
                )
            }

            Ambito.ADICCIONES.id -> if (datos.isNotEmpty()) {
                detalles.guardarAdiccionesRemoto(
                    DetalleAdiccionesEntity(
                        idLocal, numero("nivelImpulsoCraving"), texto("desencadenante"),
                        texto("accionProtectora"), texto("estadoObjetivo")
                    )
                )
            }
        }
    }

    private fun jsonCanonico(value: Any?): String = when (value) {
        is Map<*, *> -> value.entries
            .sortedBy { it.key.toString() }
            .joinToString(prefix = "{", postfix = "}") { "${it.key}:${jsonCanonico(it.value)}" }
        is Number -> value.toDouble().toString()
        is List<*> -> value.joinToString(prefix = "[", postfix = "]") { jsonCanonico(it) }
        else -> gson.toJson(value)
    }
}
