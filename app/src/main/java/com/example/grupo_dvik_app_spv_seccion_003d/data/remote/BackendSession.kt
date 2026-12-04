package com.example.grupo_dvik_app_spv_seccion_003d.data.remote

import android.content.Context

/** Keeps the backend bearer token associated with this device's local Room user. */
object BackendSession {
    private fun preferences(context: Context) =
        context.getSharedPreferences("backend_session", Context.MODE_PRIVATE)

    fun save(context: Context, localUserId: Int, token: String) {
        preferences(context).edit().putString(localUserId.toString(), token).apply()
    }

    fun token(context: Context, localUserId: Int): String? =
        preferences(context).getString(localUserId.toString(), null)

    fun clear(context: Context, localUserId: Int) {
        preferences(context).edit().remove(localUserId.toString()).apply()
    }
}
