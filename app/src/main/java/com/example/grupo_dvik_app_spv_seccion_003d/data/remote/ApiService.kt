package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import com.example.grupo_dvik_app_spv_seccion_003d.model.AmbitoRemoto
import retrofit2.http.GET
import retrofit2.http.Body
import retrofit2.http.Header
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.PUT

interface ApiService {

    @POST("api/auth/registro")
    suspend fun registrar(@Body body: CredencialesRemotas): SesionRemota

    @POST("api/auth/login")
    suspend fun iniciarSesion(@Body body: CredencialesRemotas): SesionRemota

    @POST("api/registros")
    suspend fun crearRegistro(
        @Header("Authorization") authorization: String,
        @Body body: RegistroRemotoRequest
    ): RegistroRemotoResponse

    @GET("api/registros")
    suspend fun obtenerRegistros(
        @Header("Authorization") authorization: String
    ): List<RegistroRemotoResponse>

    @retrofit2.http.PUT("api/registros/{id}")
    suspend fun actualizarRegistro(
        @Header("Authorization") authorization: String,
        @Path("id") id: Int,
        @Body body: RegistroRemotoRequest
    ): RegistroRemotoResponse

    @retrofit2.http.DELETE("api/registros/{id}")
    suspend fun eliminarRegistro(
        @Header("Authorization") authorization: String,
        @Path("id") id: Int
    )

    @GET("api/perfil/foto")
    suspend fun obtenerFotoPerfil(
        @Header("Authorization") authorization: String
    ): FotoPerfilRemota

    @PUT("api/perfil/foto")
    suspend fun guardarFotoPerfil(
        @Header("Authorization") authorization: String,
        @Body body: FotoPerfilRemota
    ): FotoPerfilRemota

    @GET("api/ambitos.json")
    suspend fun obtenerAmbitos(): List<AmbitoRemoto>
}

data class CredencialesRemotas(val nombreUsuario: String, val contrasena: String)
data class UsuarioRemoto(val idUsuario: Int, val nombreUsuario: String)
data class SesionRemota(val token: String, val usuario: UsuarioRemoto)
data class RegistroRemotoRequest(
    val idAmbito: Int,
    val fechaHora: String,
    val estadoSincronizacion: String = "sincronizado",
    val datos: Map<String, Any?>
)
data class RegistroRemotoResponse(
    val idRegistro: Int,
    val idUsuario: Int,
    val idAmbito: Int,
    val fechaHora: String,
    val estadoSincronizacion: String,
    val datos: Map<String, Any?>
)

data class FotoPerfilRemota(val fotoBase64: String?)
