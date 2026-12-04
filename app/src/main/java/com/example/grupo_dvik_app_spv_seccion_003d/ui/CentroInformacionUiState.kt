package com.example.grupo_dvik_app_spv_seccion_003d.ui

import com.example.grupo_dvik_app_spv_seccion_003d.model.AmbitoRemoto

data class CentroInformacionUiState(
    val cargando: Boolean = false,
    val datos: List<AmbitoRemoto> = emptyList(),
    val error: String? = null
)