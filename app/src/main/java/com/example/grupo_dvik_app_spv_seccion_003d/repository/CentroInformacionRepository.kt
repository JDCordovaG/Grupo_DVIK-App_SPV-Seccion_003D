package com.example.grupo_dvik_app_spv_seccion_003d.repository

import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.ApiService
import com.example.grupo_dvik_app_spv_seccion_003d.model.AmbitoRemoto

class CentroInformacionRepository(
    private val api: ApiService
) {

    suspend fun obtenerAmbitos(): List<AmbitoRemoto> {

        return api.obtenerAmbitos()
    }
}