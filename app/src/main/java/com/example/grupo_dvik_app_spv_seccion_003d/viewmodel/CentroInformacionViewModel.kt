package com.example.grupo_dvik_app_spv_seccion_003d.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.grupo_dvik_app_spv_seccion_003d.data.remote.RetrofitClient
import com.example.grupo_dvik_app_spv_seccion_003d.repository.CentroInformacionRepository
import com.example.grupo_dvik_app_spv_seccion_003d.ui.CentroInformacionUiState
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class CentroInformacionViewModel : ViewModel() {

    private val repository =
        CentroInformacionRepository(RetrofitClient.api)

    private val _uiState =
        MutableStateFlow(CentroInformacionUiState())

    val uiState = _uiState.asStateFlow()

    fun cargarAmbitos() {

        viewModelScope.launch {

            _uiState.value =
                CentroInformacionUiState(cargando = true)

            try {

                val resultado =
                    repository.obtenerAmbitos()

                _uiState.value =
                    CentroInformacionUiState(
                        datos = resultado
                    )

            } catch (e: Exception) {

                _uiState.value =
                    CentroInformacionUiState(
                        error = "No fue posible cargar la información"
                    )
            }
        }
    }
}