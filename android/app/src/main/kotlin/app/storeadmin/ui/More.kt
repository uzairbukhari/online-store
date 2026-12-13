package app.storeadmin.ui

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.automirrored.outlined.OpenInNew
import androidx.compose.material.icons.outlined.Category
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Storefront
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.storeadmin.data.Account
import app.storeadmin.data.AdminRepository
import app.storeadmin.data.Store
import app.storeadmin.data.StoreSettings
import kotlinx.coroutines.launch

@Composable
fun MoreScreen(
    account: Account?,
    store: Store?,
    serverUrl: String,
    biometricAvailable: Boolean,
    biometricOn: Boolean,
    notificationsOn: Boolean,
    onBiometric: (Boolean) -> Unit,
    onNotifications: (Boolean) -> Unit,
    onOpenSettings: () -> Unit,
    onOpenProducts: () -> Unit = {},
    onOpenCategories: () -> Unit = {},
    onSignOut: () -> Unit,
) {
    val context = LocalContext.current
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        ListItem(
            headlineContent = { Text(account?.email ?: "Signed in") },
            supportingContent = { Text(if (account?.isSuperAdmin == true) "Super admin, all stores" else store?.name ?: "Store admin") },
        )
        HorizontalDivider()
        ListItem(
            headlineContent = { Text("Products") },
            supportingContent = { Text("Add products, change prices and stock") },
            leadingContent = { Icon(Icons.Outlined.Inventory2, null) },
            modifier = Modifier.clickable(onClick = onOpenProducts),
        )
        ListItem(
            headlineContent = { Text("Categories") },
            leadingContent = { Icon(Icons.Outlined.Category, null) },
            modifier = Modifier.clickable(onClick = onOpenCategories),
        )
        ListItem(
            headlineContent = { Text("Store settings") },
            supportingContent = { Text("Delivery fee, cash on delivery, order email") },
            leadingContent = { Icon(Icons.Outlined.Settings, null) },
            modifier = Modifier.clickableIf(store != null, onOpenSettings),
        )
        ListItem(
            headlineContent = { Text("Design, pages and card payments") },
            supportingContent = { Text("Open the full admin in your browser") },
            leadingContent = { Icon(Icons.Outlined.Storefront, null) },
            trailingContent = { Icon(Icons.AutoMirrored.Outlined.OpenInNew, null) },
            modifier = Modifier.clickableIf(true) { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("$serverUrl/admin"))) },
        )
        HorizontalDivider()
        ListItem(
            headlineContent = { Text("New order alerts") },
            supportingContent = { Text("Checked every 15 minutes in the background") },
            leadingContent = { Icon(Icons.Outlined.Notifications, null) },
            trailingContent = { Switch(notificationsOn, onNotifications) },
        )
        ListItem(
            headlineContent = { Text("Keep alerts on time") },
            supportingContent = { Text("Allow the app to skip battery saving, so new-order checks every 15 minutes are not held back") },
            leadingContent = { Icon(Icons.Outlined.Settings, null) },
            modifier = Modifier.clickable { open(context, Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) },
        )
        if (biometricAvailable) ListItem(
            headlineContent = { Text("Lock with fingerprint or face") },
            supportingContent = { Text("Ask when you open the app") },
            leadingContent = { Icon(Icons.Outlined.Fingerprint, null) },
            trailingContent = { Switch(biometricOn, onBiometric) },
        )
        HorizontalDivider()
        ListItem(
            headlineContent = { Text("Sign out") },
            leadingContent = { Icon(Icons.AutoMirrored.Outlined.Logout, null) },
            modifier = Modifier.clickableIf(true, onSignOut),
        )
        Text("Connected to $serverUrl", Modifier.padding(16.dp), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

private fun Modifier.clickableIf(enabled: Boolean, onClick: () -> Unit): Modifier =
    if (enabled) this.clickable(onClick = onClick) else this


@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun StoreSettingsScreen(repo: AdminRepository, store: Store, onBack: () -> Unit, onSaved: (Store) -> Unit) {
    var codEnabled by remember { mutableStateOf(store.codEnabled) }
    var codFee by remember { mutableStateOf(trimNumber(store.codFee)) }
    var shipping by remember { mutableStateOf(trimNumber(store.shippingFee)) }
    var free by remember { mutableStateOf(store.freeShippingThreshold?.let { trimNumber(it) }.orEmpty()) }
    var email by remember { mutableStateOf(store.notificationEmail.orEmpty()) }
    var saving by remember { mutableStateOf(false) }
    val snackbar = remember { SnackbarHostState() }
    var message by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(message) { message?.let { snackbar.showSnackbar(it); message = null } }
    val scope = rememberCoroutineScope()
    val number = KeyboardOptions(keyboardType = KeyboardType.Decimal)

    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = { TopAppBar(title = { Text("${store.name} settings") }, navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Back") } }) },
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                Text("Cash on delivery"); Switch(codEnabled, { codEnabled = it })
            }
            OutlinedTextField(codFee, { codFee = it }, label = { Text("Cash on delivery fee (${store.currency})") }, keyboardOptions = number, modifier = Modifier.fillMaxWidth(), singleLine = true)
            OutlinedTextField(shipping, { shipping = it }, label = { Text("Shipping fee (${store.currency})") }, keyboardOptions = number, modifier = Modifier.fillMaxWidth(), singleLine = true)
            OutlinedTextField(free, { free = it }, label = { Text("Free shipping from (${store.currency})") }, supportingText = { Text("Leave empty to turn off") }, keyboardOptions = number, modifier = Modifier.fillMaxWidth(), singleLine = true)
            OutlinedTextField(email, { email = it }, label = { Text("New order alert email") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email), modifier = Modifier.fillMaxWidth(), singleLine = true)
            Spacer(Modifier.height(4.dp))
            Button(
                enabled = !saving, modifier = Modifier.fillMaxWidth(),
                onClick = {
                    scope.launch {
                        saving = true
                        try {
                            val saved = repo.saveSettings(
                                store.id,
                                StoreSettings(codEnabled, codFee.toDoubleOrNull() ?: 0.0, shipping.toDoubleOrNull() ?: 0.0, free.toDoubleOrNull(), email.trim()),
                            )
                            onSaved(saved)
                        } catch (e: Exception) { message = e.message ?: "Couldn't save." }
                        saving = false
                    }
                },
            ) { Text(if (saving) "Saving…" else "Save settings") }
        }
    }
}

private fun trimNumber(value: Double) = if (value % 1.0 == 0.0) value.toLong().toString() else value.toString()
