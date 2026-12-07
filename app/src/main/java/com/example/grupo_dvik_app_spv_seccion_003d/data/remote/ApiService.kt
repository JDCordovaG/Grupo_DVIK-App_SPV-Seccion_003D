
package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import com.example.grupo_dvik_app_spv_seccion_003d.model.AmbitoRemoto
import com.google.gson.annotations.SerializedName
import retrofit2.http.GET
import retrofit2.http.Body
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.DELETE
import retrofit2.http.Header
import retrofit2.http.Headers
import retrofit2.http.Path
import okhttp3.RequestBody
import okhttp3.ResponseBody
import retrofit2.Response

interface ApiService {

    @POST("api/auth/registro")
    suspend fun registrar(
        @Body body: CredencialesRemotas
    ): SesionRemota

    @POST("api/auth/login")
    suspend fun iniciarSesion(
        @Body body: CredencialesRemotas
    ): SesionRemota

    @GET("api/ambitos.json")
    suspend fun obtenerAmbitos(): List<AmbitoRemoto>

    @GET("api/registros")
    suspend fun obtenerRegistros(
        @Header("Authorization") authorization: String
    ): List<RegistroRecuperadoRemoto>

    @POST("api/registros")
    suspend fun guardarRegistro(
        @Header("Authorization") authorization: String,
        @Body registro: RegistroRemoto
    ): RegistroCreadoRemoto

    @PUT("api/registros/{idRegistro}")
    suspend fun actualizarRegistroRemoto(
        @Header("Authorization") authorization: String,
        @Path("idRegistro") idRegistro: Int,
        @Body registro: RegistroRemoto
    ): OperacionRemota

    @DELETE("api/registros/{idRegistro}")
    suspend fun eliminarRegistroRemoto(
        @Header("Authorization") authorization: String,
        @Path("idRegistro") idRegistro: Int
    ): OperacionRemota

    @Headers("Content-Type: image/jpeg")
    @POST("api/perfil/foto")
    suspend fun guardarFotoPerfil(
        @Header("Authorization") authorization: String,
        @Body imagen: RequestBody
    ): OperacionRemota

    @GET("api/perfil/foto")
    suspend fun obtenerFotoPerfil(
        @Header("Authorization") authorization: String
    ): Response<ResponseBody>
}

data class CredencialesRemotas(
    val nombreUsuario: String,
    val contrasena: String
)

data class UsuarioRemoto(
    val idUsuario: Int,
    val nombreUsuario: String
)

data class SesionRemota(
    val token: String,
    val usuario: UsuarioRemoto
)

data class RegistroRemoto(
    val idAmbito: Int,
    val fechaHora: String,
    val detalle: DetalleRegistroRemoto
)

data class RegistroRecuperadoRemoto(
    val idRegistro: Int,
    val idAmbito: Int,
    val fechaHora: String,
    val detalle: DetalleRegistroRemoto?
)

data class DetalleRegistroRemoto(

    @SerializedName(value = "rutinaTarea", alternate = ["rutina_tarea"])
    val rutinaTarea: String? = null,

    val contexto: String? = null,

    @SerializedName(value = "estrategiaUtilizada", alternate = ["estrategia_utilizada"])
    val estrategiaUtilizada: String? = null,

    @SerializedName(value = "resultadoPercibido", alternate = ["resultado_percibido"])
    val resultadoPercibido: String? = null,

    @SerializedName(value = "idHabilidad", alternate = ["id_habilidad"])
    val idHabilidad: Int? = null,

    @SerializedName(value = "nombreHabilidad", alternate = ["nombre_habilidad"])
    val nombreHabilidad: String? = null,

    @SerializedName(value = "situacionEmocion", alternate = ["situacion_emocion"])
    val situacionEmocion: String? = null,

    @SerializedName(value = "nivelIntensidad", alternate = ["nivel_intensidad"])
    val nivelIntensidad: Int? = null,

    @SerializedName(value = "utilidadPercibida", alternate = ["utilidad_percibida"])
    val utilidadPercibida: String? = null,

    @SerializedName(value = "categoriaAnimo", alternate = ["categoria_animo"])
    val categoriaAnimo: String? = null,

    @SerializedName(value = "notaOpcional", alternate = ["nota_opcional"])
    val notaOpcional: String? = null,

    @SerializedName(value = "nivelImpulsoCraving", alternate = ["nivel_impulso_craving"])
    val nivelImpulsoCraving: Int? = null,

    val desencadenante: String? = null,

    @SerializedName(value = "accionProtectora", alternate = ["accion_protectora"])
    val accionProtectora: String? = null,

    @SerializedName(value = "estadoObjetivo", alternate = ["estado_objetivo"])
    val estadoObjetivo: String? = null
)

data class RegistroCreadoRemoto(
    val idRegistro: Int
)

data class OperacionRemota(
    val actualizado: Boolean = false,
    val eliminado: Boolean = false,
    val guardada: Boolean = false
)
