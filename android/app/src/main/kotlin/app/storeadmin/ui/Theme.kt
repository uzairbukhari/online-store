package app.storeadmin.ui

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

private val Light = lightColorScheme(
    primary = Color(0xFF1F4B43), onPrimary = Color.White,
    primaryContainer = Color(0xFFBDEBDF), onPrimaryContainer = Color(0xFF00201B),
    secondary = Color(0xFF4A635E), tertiary = Color(0xFF9A5830),
)
private val Dark = darkColorScheme(
    primary = Color(0xFFA1CEC3), onPrimary = Color(0xFF00382F),
    primaryContainer = Color(0xFF1F4B43), onPrimaryContainer = Color(0xFFBDEBDF),
    secondary = Color(0xFFB1CCC5), tertiary = Color(0xFFFFB68A),
)

@Composable
fun StoreAdminTheme(dark: Boolean = isSystemInDarkTheme(), dynamic: Boolean = true, content: @Composable () -> Unit) {
    val context = LocalContext.current
    val scheme = when {
        dynamic && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
            if (dark) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        dark -> Dark
        else -> Light
    }
    MaterialTheme(colorScheme = scheme, content = content)
}
