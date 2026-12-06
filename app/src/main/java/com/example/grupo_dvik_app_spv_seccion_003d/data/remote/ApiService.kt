
package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import com.example.grupo_dvik_app_spv_seccion_003d.model.AmbitoRemoto
import retrofit2.http.GET
import retrofit2.http.Body
import retrofit2.http.POST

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
