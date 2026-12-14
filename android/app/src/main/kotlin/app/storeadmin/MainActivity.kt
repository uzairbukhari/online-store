package app.storeadmin

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.enableEdgeToEdge
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.core.content.pm.PackageInfoCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.fragment.app.FragmentActivity
import app.storeadmin.ui.AdminShell
import app.storeadmin.ui.LoginScreen
import app.storeadmin.ui.MessageState
import app.storeadmin.data.UpdateInfo
import app.storeadmin.ui.StoreAdminTheme
import app.storeadmin.ui.UpdatePrompt
import app.storeadmin.work.NewOrderWorker
import kotlinx.coroutines.launch
import java.security.MessageDigest
import java.security.SecureRandom

class MainActivity : FragmentActivity() {
    private var signInCode by mutableStateOf<String?>(null)
    private var signInError by mutableStateOf<String?>(null)
    private var openOrderId by mutableStateOf<Int?>(null)
    private var resumes by mutableIntStateOf(0)

    override fun onResume() {
        super.onResume()
        resumes++
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleLink(intent)
        val app = application as StoreAdminApp
        setContent {
            StoreAdminTheme { Surface(Modifier.fillMaxSize()) { Root(app) } }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleLink(intent)
    }

    private fun handleLink(intent: Intent?) {
        intent?.getIntExtra(EXTRA_ORDER_ID, -1)?.takeIf { it > 0 }?.let { openOrderId = it }
        val data = intent?.data ?: return
        if (data.scheme != "storeadmin") return
        data.getQueryParameter("code")?.let { signInCode = it }
        data.getQueryParameter("error")?.let { signInError = if (it == "no-account") "This Google account isn't set up as an admin." else "Sign-in failed." }
    }

    @Composable
    private fun Root(app: StoreAdminApp) {
        val session = app.session
        val scope = rememberCoroutineScope()
        var signedIn by remember { mutableStateOf(session.signedIn) }
        var busy by remember { mutableStateOf(false) }
        var error by remember { mutableStateOf<String?>(null) }
        var locked by remember { mutableStateOf(session.biometricLock) }
        var biometricOn by remember { mutableStateOf(session.biometricLock) }
        var notificationsOn by remember { mutableStateOf(session.notificationsOn) }
        app.api.onUnauthorized = { session.signOut(); signedIn = false }

        val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
        LaunchedEffect(signedIn) {
            if (signedIn && Build.VERSION.SDK_INT >= 33) permission.launch(Manifest.permission.POST_NOTIFICATIONS)
            NewOrderWorker.schedule(app, signedIn && session.notificationsOn)
        }

        // Google sign-in finished in the browser and came back with a code.
        LaunchedEffect(signInCode) {
            val code = signInCode ?: return@LaunchedEffect
            signInCode = null
            // Clearing signInCode restarts this effect, which would cancel the work below half way.
            // So the work runs in the screen's own scope instead.
            scope.launch {
                val verifier = session.pendingVerifier
                if (verifier == null) { error = "Sign-in expired. Try again."; return@launch }
                busy = true
                try {
                    session.token = app.api.redeemAppCode(code, verifier)
                    session.pendingVerifier = null
                    signedIn = true; error = null
                } catch (e: Exception) { error = e.message }
                busy = false
            }
        }
        LaunchedEffect(signInError) { signInError?.let { error = it; signInError = null; busy = false } }

        // Look for a newer app each time the app opens or comes back to the front.
        var update by remember { mutableStateOf<UpdateInfo?>(null) }
        var skippedBuild by remember { mutableStateOf(0L) }
        LaunchedEffect(signedIn, resumes) {
            if (!signedIn) return@LaunchedEffect
            val latest = app.api.latestRelease() ?: return@LaunchedEffect
            val current = PackageInfoCompat.getLongVersionCode(packageManager.getPackageInfo(packageName, 0))
            if (latest.build > current && latest.build != skippedBuild) update = latest
        }

        val canLock = remember {
            BiometricManager.from(this).canAuthenticate(BIOMETRIC_WEAK or DEVICE_CREDENTIAL) == BiometricManager.BIOMETRIC_SUCCESS
        }

        when {
            !signedIn -> LoginScreen(
                server = session.baseUrl, busy = busy, error = error,
                onGoogle = { server ->
                    session.baseUrl = server
                    val verifier = randomSecret()
                    session.pendingVerifier = verifier
                    error = null
                    CustomTabsIntent.Builder().build().launchUrl(this@MainActivity, app.api.googleSignInUrl(sha256(verifier)))
                },
                onPassword = { server, email, password ->
                    session.baseUrl = server
                    scope.launch {
                        busy = true; error = null
                        try { session.token = app.api.passwordLogin(email, password); signedIn = true } catch (e: Exception) { error = e.message }
                        busy = false
                    }
                },
            )
            locked -> LockScreen { locked = false }
            else -> AdminShell(
                repo = app.repository,
                initialStoreId = session.selectedStoreId,
                serverUrl = session.baseUrl,
                biometricAvailable = canLock,
                biometricOn = biometricOn,
                notificationsOn = notificationsOn,
                openOrderId = openOrderId,
                onOrderOpened = { openOrderId = null },
                onStoreChange = { session.selectedStoreId = it },
                onBiometric = { session.biometricLock = it; biometricOn = it },
                onNotifications = { session.notificationsOn = it; notificationsOn = it; NewOrderWorker.schedule(app, it) },
                onSignOut = { session.signOut(); NewOrderWorker.schedule(app, false); signedIn = false },
            )
        }

        update?.let { info -> UpdatePrompt(app.api, info) { skippedBuild = info.build; update = null } }
    }


    @Composable
    private fun LockScreen(onUnlocked: () -> Unit) {
        fun prompt() {
            val executor = ContextCompat.getMainExecutor(this)
            val callback = object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onUnlocked()
            }
            BiometricPrompt(this, executor, callback).authenticate(
                BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Unlock Libaas")
                    .setAllowedAuthenticators(BIOMETRIC_WEAK or DEVICE_CREDENTIAL)
                    .build(),
            )
        }
        LaunchedEffect(Unit) { prompt() }
        MessageState(Icons.Outlined.Lock, "Libaas is locked", "Use your fingerprint, face or screen lock to continue.", "Unlock") { prompt() }
    }

    private fun randomSecret(): String =
        Base64.encodeToString(ByteArray(32).also { SecureRandom().nextBytes(it) }, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)

    private fun sha256(value: String): String =
        Base64.encodeToString(MessageDigest.getInstance("SHA-256").digest(value.toByteArray()), Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)

    companion object {
        const val EXTRA_ORDER_ID = "orderId"
    }
}
