package app.storeadmin.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// One look for every store: deep green with a warm gold accent, on warm off-white (light) or deep forest (dark).
private val Light = lightColorScheme(
    primary = Color(0xFF0F3D35), onPrimary = Color.White,
    primaryContainer = Color(0xFFD3EEE4), onPrimaryContainer = Color(0xFF00201A),
    secondary = Color(0xFF52665F), onSecondary = Color.White,
    secondaryContainer = Color(0xFFE2ECE7), onSecondaryContainer = Color(0xFF0E1F1A),
    tertiary = Color(0xFF9C6B12), onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFBEBC4), onTertiaryContainer = Color(0xFF2E1D00),
    background = Color(0xFFF6F4EE), onBackground = Color(0xFF1A1C1B),
    surface = Color(0xFFF6F4EE), onSurface = Color(0xFF1A1C1B),
    surfaceVariant = Color(0xFFE6E4DB), onSurfaceVariant = Color(0xFF4B524F),
    surfaceContainerLowest = Color.White, surfaceContainerLow = Color.White,
    surfaceContainer = Color(0xFFEFEDE5), surfaceContainerHigh = Color(0xFFE9E7DE), surfaceContainerHighest = Color(0xFFE3E1D8),
    outline = Color(0xFF8A918D), outlineVariant = Color(0xFFD8D5CA),
    error = Color(0xFFB3261E), errorContainer = Color(0xFFFFDAD6),
)
private val Dark = darkColorScheme(
    primary = Color(0xFF8FD6C0), onPrimary = Color(0xFF00382D),
    primaryContainer = Color(0xFF17483E), onPrimaryContainer = Color(0xFFCDEFE5),
    secondary = Color(0xFFB4CCC4), onSecondary = Color(0xFF1F352F),
    secondaryContainer = Color(0xFF2A3F39), onSecondaryContainer = Color(0xFFD0E8E0),
    tertiary = Color(0xFFEBC66A), onTertiary = Color(0xFF3F2E00),
    tertiaryContainer = Color(0xFF5A4300), onTertiaryContainer = Color(0xFFFFE9B0),
    background = Color(0xFF0D1412), onBackground = Color(0xFFE2E6E3),
    surface = Color(0xFF0D1412), onSurface = Color(0xFFE2E6E3),
    surfaceVariant = Color(0xFF27322F), onSurfaceVariant = Color(0xFFBBC5C0),
    surfaceContainerLowest = Color(0xFF09100E), surfaceContainerLow = Color(0xFF151F1C),
    surfaceContainer = Color(0xFF19231F), surfaceContainerHigh = Color(0xFF212C28), surfaceContainerHighest = Color(0xFF2A3531),
    outline = Color(0xFF86908B), outlineVariant = Color(0xFF38433F),
    error = Color(0xFFFFB4AB), errorContainer = Color(0xFF93000A),
)

private val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(32.dp),
)

private val Base = Typography()
private val AppType = Typography(
    displaySmall = Base.displaySmall.copy(fontWeight = FontWeight.Bold, letterSpacing = (-0.5).sp),
    headlineLarge = Base.headlineLarge.copy(fontWeight = FontWeight.Bold, letterSpacing = (-0.5).sp),
    headlineMedium = Base.headlineMedium.copy(fontWeight = FontWeight.Bold, letterSpacing = (-0.4).sp),
    headlineSmall = Base.headlineSmall.copy(fontWeight = FontWeight.SemiBold),
    titleLarge = Base.titleLarge.copy(fontWeight = FontWeight.SemiBold),
    titleMedium = Base.titleMedium.copy(fontWeight = FontWeight.SemiBold),
    titleSmall = Base.titleSmall.copy(fontWeight = FontWeight.SemiBold),
    labelLarge = Base.labelLarge.copy(fontWeight = FontWeight.SemiBold),
)

@Composable
fun StoreAdminTheme(dark: Boolean = isSystemInDarkTheme(), dynamic: Boolean = false, content: @Composable () -> Unit) {
    // `dynamic` is kept so callers still compile; the app uses its own colours on every phone.
    MaterialTheme(colorScheme = if (dark) Dark else Light, shapes = AppShapes, typography = AppType, content = content)
}
