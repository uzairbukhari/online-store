package app.storeadmin.data

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import app.storeadmin.BuildConfig

/** Holds the server address and sign-in token. The token lives in encrypted storage. */
class SessionStore(context: Context) {
    private val prefs: SharedPreferences = try {
        val key = MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build()
        EncryptedSharedPreferences.create(
            context, "session", key,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    } catch (e: Exception) {
        // Keystore problems on a few devices: fall back to private plain storage rather than crash.
        context.getSharedPreferences("session_plain", Context.MODE_PRIVATE)
    }

    var baseUrl: String
        get() = prefs.getString("baseUrl", null) ?: BuildConfig.DEFAULT_SERVER
        set(value) = prefs.edit().putString("baseUrl", value.trim().trimEnd('/')).apply()

    var token: String?
        get() = prefs.getString("token", null)
        set(value) = prefs.edit().putString("token", value).apply()

    /** Secret kept while the browser sign-in is open (see /next/auth/app/token). */
    var pendingVerifier: String?
        get() = prefs.getString("verifier", null)
        set(value) = prefs.edit().putString("verifier", value).apply()

    var selectedStoreId: Int
        get() = prefs.getInt("storeId", 0)
        set(value) = prefs.edit().putInt("storeId", value).apply()

    var biometricLock: Boolean
        get() = prefs.getBoolean("biometric", false)
        set(value) = prefs.edit().putBoolean("biometric", value).apply()

    var notificationsOn: Boolean
        get() = prefs.getBoolean("notify", true)
        set(value) = prefs.edit().putBoolean("notify", value).apply()

    /** Highest order id the user has already been told about. */
    var lastSeenOrderId: Int
        get() = prefs.getInt("lastOrder", -1)
        set(value) = prefs.edit().putInt("lastOrder", value).apply()

    val signedIn get() = !token.isNullOrBlank()

    fun signOut() {
        prefs.edit().remove("token").remove("verifier").remove("lastOrder").apply()
    }
}
