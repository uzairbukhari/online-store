package app.storeadmin.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.Inbox
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.storeadmin.data.ApiException
import app.storeadmin.data.stageLabel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import java.text.NumberFormat
import java.time.Duration
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

sealed interface Load<out T> {
    data object Loading : Load<Nothing>
    data class Failed(val message: String) : Load<Nothing>
    data class Ready<T>(val value: T) : Load<T>
}

/** Loads something once, and again on [reload]. Keeps showing old content while refreshing. */
class Loader<T>(private val scope: CoroutineScope, private val fetch: suspend () -> T) {
    var state by mutableStateOf<Load<T>>(Load.Loading)
        private set
    var refreshing by mutableStateOf(false)
        private set

    fun reload() {
        scope.launch {
            refreshing = state is Load.Ready
            if (state !is Load.Ready) state = Load.Loading
            state = try {
                Load.Ready(fetch())
            } catch (e: ApiException) {
                if (state is Load.Ready) state else Load.Failed(e.message ?: "Something went wrong.")
            } catch (e: Exception) {
                if (state is Load.Ready) state else Load.Failed(e.message?.take(200) ?: "Something went wrong.")
            }
            refreshing = false
        }
    }

    fun set(value: T) { state = Load.Ready(value) }
}

@Composable
fun <T> rememberLoader(vararg keys: Any?, fetch: suspend () -> T): Loader<T> {
    val scope = rememberCoroutineScope()
    val loader = remember(*keys) { Loader(scope, fetch) }
    LaunchedEffect(loader) { loader.reload() }
    return loader
}

@Composable
fun <T> LoadView(loader: Loader<T>, content: @Composable (T) -> Unit) {
    when (val state = loader.state) {
        is Load.Loading -> CenterBox { CircularProgressIndicator() }
        is Load.Failed -> MessageState(Icons.Outlined.CloudOff, "Couldn't load", state.message, "Try again") { loader.reload() }
        is Load.Ready -> content(state.value)
    }
}

@Composable
fun CenterBox(content: @Composable () -> Unit) {
    androidx.compose.foundation.layout.Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { content() }
}

@Composable
fun MessageState(icon: ImageVector = Icons.Outlined.Inbox, title: String, body: String, action: String? = null, onAction: () -> Unit = {}) {
    Column(
        Modifier.fillMaxSize().padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(icon, null, Modifier.size(48.dp), tint = MaterialTheme.colorScheme.outline)
        Spacer(Modifier.height(12.dp))
        Text(title, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
        Spacer(Modifier.height(4.dp))
        Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
        if (action != null) {
            Spacer(Modifier.height(16.dp))
            Button(onClick = onAction) { Text(action) }
        }
    }
}

/** Colour that goes with each order status; used for chips and the stripe on order cards. */
@Composable
fun statusColors(status: String): Pair<Color, Color> {
    val dark = MaterialTheme.colorScheme.background.luminance() < 0.2f
    return when (status) {
        "pending" -> if (dark) Color(0xFF5A4300) to Color(0xFFFFE9B0) else Color(0xFFFBEBC4) to Color(0xFF5A3B00)
        "confirmed" -> if (dark) Color(0xFF1D3F63) to Color(0xFFD4E6FF) else Color(0xFFDCEBFF) to Color(0xFF0B3358)
        "shipped" -> if (dark) Color(0xFF3F2F66) to Color(0xFFE8DDFF) else Color(0xFFEBE2FF) to Color(0xFF2E1E5C)
        "delivered", "published", "paid" -> if (dark) Color(0xFF1E4A2B) to Color(0xFFCDF3D3) else Color(0xFFD5F2DA) to Color(0xFF0B3A1A)
        "cancelled", "failed" -> if (dark) Color(0xFF6B1F1A) to Color(0xFFFFDAD6) else Color(0xFFFFDDD8) to Color(0xFF5E1410)
        else -> MaterialTheme.colorScheme.surfaceVariant to MaterialTheme.colorScheme.onSurfaceVariant
    }
}

@Composable
fun StatusChip(status: String) {
    val (container, content) = statusColors(status)
    Surface(color = container, contentColor = content, shape = RoundedCornerShape(50)) {
        Text(stageLabel(status), Modifier.padding(horizontal = 12.dp, vertical = 4.dp), style = MaterialTheme.typography.labelMedium, fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold)
    }
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier) {
    Text(text, modifier.padding(horizontal = 16.dp, vertical = 8.dp), style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
}

@Composable
fun LabelRow(label: String, value: String, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth().padding(vertical = 2.dp), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value)
    }
}

val ScreenPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)

fun money(amount: Double, currency: String): String {
    val format = NumberFormat.getNumberInstance(Locale.getDefault()).apply { maximumFractionDigits = if (amount % 1.0 == 0.0) 0 else 2 }
    return (if (currency.isBlank()) "" else "$currency ") + format.format(amount)
}

fun timeAgo(iso: String, now: OffsetDateTime = OffsetDateTime.now()): String {
    val time = runCatching { OffsetDateTime.parse(iso) }.getOrNull() ?: return ""
    val minutes = Duration.between(time, now).toMinutes()
    return when {
        minutes < 1 -> "just now"
        minutes < 60 -> "$minutes min ago"
        minutes < 60 * 24 -> "${minutes / 60} h ago"
        minutes < 60 * 24 * 7 -> "${minutes / 60 / 24} d ago"
        else -> time.atZoneSameInstant(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("d MMM yyyy"))
    }
}

fun fullDate(iso: String): String {
    val time = runCatching { OffsetDateTime.parse(iso) }.getOrNull() ?: return iso
    return time.atZoneSameInstant(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("d MMM yyyy, HH:mm"))
}
