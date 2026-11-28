package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import com.example.grupo_dvik_app_spv_seccion_003d.model.AmbitoRemoto
import retrofit2.http.GET

interface ApiService {

    @GET("api/ambitos.json")
    suspend fun obtenerAmbitos(): List<AmbitoRemoto>
}