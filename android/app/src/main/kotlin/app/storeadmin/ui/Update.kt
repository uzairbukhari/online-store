package app.storeadmin.ui

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import app.storeadmin.data.AdminApi
import app.storeadmin.data.UpdateInfo
import kotlinx.coroutines.launch
import java.io.File

/** Offers a newer version of the app: downloads it inside the app, then hands it to Android to install. */
@Composable
fun UpdatePrompt(api: AdminApi, info: UpdateInfo, onDismiss: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var progress by remember { mutableStateOf<Float?>(null) }
    var message by remember { mutableStateOf<String?>(null) }

    fun start() {
        if (!context.packageManager.canRequestPackageInstalls()) {
            message = "Allow Libaas to install apps on the next screen, then come back and tap Update again."
            context.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")))
            return
        }
        scope.launch {
            message = null
            progress = 0f
            try {
                val file = File(context.cacheDir, "update/libaas.apk").also { it.parentFile?.mkdirs() }
                api.download(info.apkUrl, file) { progress = it }
                install(context, file)
                onDismiss()
            } catch (e: Exception) {
                message = e.message ?: "The update failed."
                progress = null
            }
        }
    }

    AlertDialog(
        onDismissRequest = { if (progress == null) onDismiss() },
        title = { Text("Update available") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(if (progress == null) "A new version of Libaas is ready. It takes a few seconds to install and keeps you signed in." else "Downloading the update...")
                progress?.let { value -> LinearProgressIndicator(progress = { value }, modifier = Modifier.fillMaxWidth()) }
                message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = { TextButton(enabled = progress == null, onClick = { start() }) { Text("Update") } },
        dismissButton = { TextButton(enabled = progress == null, onClick = onDismiss) { Text("Later") } },
    )
}

private fun install(context: Context, file: File) {
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
    val intent = Intent(Intent.ACTION_VIEW)
        .setDataAndType(uri, "application/vnd.android.package-archive")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
}
