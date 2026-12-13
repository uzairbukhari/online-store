package app.storeadmin.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.ArrowDropDown
import androidx.compose.material.icons.outlined.Category
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.MoreHoriz
import androidx.compose.material.icons.outlined.Today
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.AlertDialog
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import app.storeadmin.data.AdminRepository

enum class Tab(val label: String, val icon: ImageVector) {
    Today("Today", Icons.Outlined.Today),
    Orders("Orders", Icons.AutoMirrored.Outlined.ReceiptLong),
    Products("Products", Icons.Outlined.Inventory2),
    Categories("Categories", Icons.Outlined.Category),
    More("More", Icons.Outlined.MoreHoriz),
}

sealed interface Detail {
    data class OrderDetail(val id: Int) : Detail
    data class ProductEditor(val id: Int?) : Detail
    data object Settings : Detail
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminShell(
    repo: AdminRepository,
    initialStoreId: Int,
    serverUrl: String,
    biometricAvailable: Boolean,
    biometricOn: Boolean,
    notificationsOn: Boolean,
    initialTab: Tab = Tab.Today,
    openOrderId: Int? = null,
    onOrderOpened: () -> Unit = {},
    onStoreChange: (Int) -> Unit,
    onBiometric: (Boolean) -> Unit,
    onNotifications: (Boolean) -> Unit,
    onSignOut: () -> Unit,
) {
    var tab by rememberSaveable { mutableStateOf(initialTab) }
    var detail by remember { mutableStateOf<Detail?>(null) }
    var storeId by rememberSaveable { mutableIntStateOf(initialStoreId) }
    var refreshKey by remember { mutableIntStateOf(0) }
    val accountLoader = rememberLoader(repo) { repo.account() }
    val storesLoader = rememberLoader(repo, refreshKey) { repo.stores() }
    val stores = (storesLoader.state as? Load.Ready)?.value.orEmpty()
    val account = (accountLoader.state as? Load.Ready)?.value
    val currentStore = stores.firstOrNull { it.id == storeId } ?: stores.singleOrNull()
    val effectiveStoreId = currentStore?.id ?: storeId
    var storeMenu by remember { mutableStateOf(false) }
    var pickStore by remember { mutableStateOf(false) }
    val currency = currentStore?.currency ?: stores.firstOrNull()?.currency.orEmpty()
    // With several stores and "All stores" selected, new items would have no store to go into.
    val canCreate = effectiveStoreId > 0 || stores.size <= 1
    LaunchedEffect(openOrderId) { if (openOrderId != null) { detail = Detail.OrderDetail(openOrderId); onOrderOpened() } }

    BackHandler(enabled = detail != null) { detail = null }
    BackHandler(enabled = detail == null && tab != Tab.Today) { tab = if (tab == Tab.Products || tab == Tab.Categories) Tab.More else Tab.Today }

    when (val d = detail) {
        is Detail.OrderDetail -> OrderDetailScreen(repo, d.id, onBack = { detail = null }, onChanged = { refreshKey++ })
        is Detail.ProductEditor -> ProductEditorScreen(repo, d.id, effectiveStoreId, onBack = { detail = null }, onSaved = { detail = null; refreshKey++ })
        Detail.Settings -> if (currentStore != null) StoreSettingsScreen(repo, currentStore, onBack = { detail = null }, onSaved = { detail = null; refreshKey++ })
        null -> Scaffold(
            topBar = {
                TopAppBar(title = {
                    Box {
                        TextButton(onClick = { if (stores.size > 1) storeMenu = true }) {
                            Text(if (tab == Tab.Today || stores.size > 1) currentStore?.name ?: "All stores" else tab.label, style = MaterialTheme.typography.titleLarge)
                            if (stores.size > 1) Icon(Icons.Outlined.ArrowDropDown, "Switch store")
                        }
                        DropdownMenu(expanded = storeMenu, onDismissRequest = { storeMenu = false }) {
                            DropdownMenuItem(text = { Text("All stores") }, onClick = { storeId = 0; onStoreChange(0); storeMenu = false })
                            stores.forEach { s -> DropdownMenuItem(text = { Text(s.name) }, onClick = { storeId = s.id; onStoreChange(s.id); storeMenu = false }) }
                        }
                    }
                }, colors = androidx.compose.material3.TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background))
            },
            containerColor = MaterialTheme.colorScheme.background,
            bottomBar = {
                NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainerLowest) {
                    // Products and categories live behind More, so the bar stays about orders and sales.
                    listOf(Tab.Today, Tab.Orders, Tab.More).forEach { entry ->
                        val selected = tab == entry || (entry == Tab.More && (tab == Tab.Products || tab == Tab.Categories))
                        NavigationBarItem(selected = selected, onClick = { tab = entry }, icon = { Icon(entry.icon, null) }, label = { Text(entry.label) })
                    }
                }
            },
        ) { padding ->
            Box(Modifier.padding(padding).fillMaxSize()) {
                when (tab) {
                    Tab.Today -> TodayScreen(repo, effectiveStoreId, onOpenOrder = { detail = Detail.OrderDetail(it) }, onOpenProduct = { detail = Detail.ProductEditor(it) }, onSeeOrders = { tab = Tab.Orders }, refreshKey = refreshKey)
                    Tab.Orders -> OrdersScreen(repo, effectiveStoreId, onOpen = { detail = Detail.OrderDetail(it) }, refreshKey = refreshKey)
                    Tab.Products -> ProductsScreen(repo, effectiveStoreId, currency, onOpen = { id -> if (id == null && !canCreate) pickStore = true else detail = Detail.ProductEditor(id) }, refreshKey = refreshKey)
                    Tab.Categories -> CategoriesScreen(repo, effectiveStoreId, canCreate, onNeedStore = { pickStore = true })
                    Tab.More -> MoreScreen(account, currentStore, serverUrl, biometricAvailable, biometricOn, notificationsOn, onBiometric, onNotifications, onOpenSettings = { detail = Detail.Settings }, onOpenProducts = { tab = Tab.Products }, onOpenCategories = { tab = Tab.Categories }, onSignOut = onSignOut)
                }
            }
        }
    }
    if (pickStore) {
        AlertDialog(
            onDismissRequest = { pickStore = false },
            title = { Text("Choose a store first") },
            text = { Text("Tap the store name at the top and pick the store this should be added to.") },
            confirmButton = { TextButton(onClick = { pickStore = false }) { Text("OK") } },
        )
    }
}
