package com.example.grupo_dvik_app_spv_seccion_003d.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.grupo_dvik_app_spv_seccion_003d.model.Ambito
import com.example.grupo_dvik_app_spv_seccion_003d.viewmodel.CentroInformacionViewModel

@Composable
fun CentroInformacionScreen(
    onVolver: () -> Unit,
    onRegistrarAmbito: (Ambito) -> Unit,
    centroViewModel: CentroInformacionViewModel = viewModel()
) {

    val uiState by
    centroViewModel.uiState.collectAsStateWithLifecycle()

    LaunchedEffect(Unit) {
        centroViewModel.cargarAmbitos()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {

        Text(
            text = "Centro de Información",
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary
        )

        Text(
            text = "Conoce los cuatro ámbitos de Mente en Equilibrio y aprende qué puedes registrar en cada uno."
        )

        OutlinedButton(
            onClick = onVolver
        ) {
            Text("Volver al inicio")
        }

        when {

            uiState.cargando -> {

                CircularProgressIndicator()

                Text("Cargando información...")
            }

            uiState.error != null -> {

                Text(
                    text = uiState.error ?: "Error",
                    color = MaterialTheme.colorScheme.error
                )

                Button(
                    onClick = {
                        centroViewModel.cargarAmbitos()
                    }
                ) {
                    Text("Reintentar")
                }
            }

            else -> {

                OutlinedButton(
                    onClick = {
                        centroViewModel.cargarAmbitos()
                    }
                ) {
                    Text("Recargar información")
                }

                uiState.datos.forEach { dato ->

                    val ambito = Ambito.entries.find {
                        it.id == dato.id
                    }

                    Card(
                        modifier = Modifier.fillMaxWidth()
                    ) {

                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement =
                                Arrangement.spacedBy(10.dp)
                        ) {

                            Text(
                                text = dato.nombre,
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary
                            )

                            Text(
                                text = "¿Qué es?",
                                fontWeight = FontWeight.Bold
                            )

                            Text(dato.explicacion)

                            Text(
                                text = "¿Qué puedes registrar?",
                                fontWeight = FontWeight.Bold
                            )

                            Text(dato.contenido)

                            Text(
                                text = "Ejemplo",
                                fontWeight = FontWeight.Bold
                            )

                            Text(dato.ejemplo)

                            Spacer(
                                modifier = Modifier.height(4.dp)
                            )

                            if (ambito != null) {

                                Button(
                                    onClick = {
                                        onRegistrarAmbito(ambito)
                                    },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("Registrar en ${dato.nombre}")
                                }
                            }
                        }
                    }
                }
            }
        }

        Text(
            text = "Contenido educativo y ejemplos ficticios. Esta aplicación no realiza diagnósticos ni reemplaza la atención profesional.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}