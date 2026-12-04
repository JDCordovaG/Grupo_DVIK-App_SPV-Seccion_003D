package com.example.grupo_dvik_app_spv_seccion_003d.data.entity

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "registros",
    indices = [Index(value = ["idRegistroRemoto"], unique = true)]
)
data class RegistroEntity(

    @PrimaryKey(
        autoGenerate = true
    )
    val idRegistro: Int = 0,

    val idUsuario: Int,

    val idAmbito: Int,

    val fechaHora: String,

    val estadoSincronizacion: String,

    val idRegistroRemoto: Int? = null
)
