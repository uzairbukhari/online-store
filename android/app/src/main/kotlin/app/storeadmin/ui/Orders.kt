package app.storeadmin.ui

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Call
import androidx.compose.material.icons.outlined.Chat
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Place
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import app.storeadmin.data.AdminRepository
import app.storeadmin.data.ORDER_STATUSES
import app.storeadmin.data.Order
import app.storeadmin.data.paymentLabel
import app.storeadmin.data.nextStep
import app.storeadmin.data.stageLabel
import app.storeadmin.data.statusLabel
import kotlinx.coroutines.launch

@Composable
fun OrdersScreen(repo: AdminRepository, storeId: Int, onOpen: (Int) -> Unit, refreshKey: Int) {
    var status by rememberSaveable { mutableStateOf<String?>(null) }
    var query by rememberSaveable { mutableStateOf("") }
    var searchText by rememberSaveable { mutableStateOf("") }
    val orders = remember(status, query, storeId, refreshKey) { mutableStateListOf<Order>() }
    var page by remember(status, query, storeId, refreshKey) { mutableStateOf(0) }
    var hasMore by remember(status, query, storeId, refreshKey) { mutableStateOf(true) }
    var loading by remember(status, query, storeId, refreshKey) { mutableStateOf(false) }
    var error by remember(status, query, storeId, refreshKey) { mutableStateOf<String?>(null) }
    var refreshing by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    fun loadMore(reset: Boolean = false) {
        if (loading) return
        scope.launch {
            loading = true
            error = null
            try {
                val next = if (reset) 1 else page + 1
                val result = repo.orders(storeId.takeIf { it > 0 }, status, query, next)
                if (reset) orders.clear()
                orders.addAll(result.docs)
                page = next
                hasMore = result.hasNextPage
            } catch (e: Exception) {
                error = e.message ?: "Couldn't load orders."
            }
            loading = false
            refreshing = false
        }
    }
    LaunchedEffect(status, query, storeId, refreshKey) { loadMore(reset = true) }

    Column(Modifier.fillMaxSize()) {
        OutlinedTextField(
            value = searchText,
            onValueChange = { searchText = it; if (it.isEmpty()) query = "" },
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
            placeholder = { Text("Search order, name or phone") },
            leadingIcon = { Icon(Icons.Outlined.Search, null) },
            trailingIcon = {
                if (searchText.isNotEmpty()) IconButton(onClick = { searchText = ""; query = "" }) { Icon(Icons.Outlined.Close, "Clear search") }
            },
            singleLine = true,
            keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(imeAction = androidx.compose.ui.text.input.ImeAction.Search),
            keyboardActions = androidx.compose.foundation.text.KeyboardActions(onSearch = { query = searchText.trim() }),
        )
        androidx.compose.foundation.lazy.LazyRow(
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            item { FilterChip(selected = status == null, onClick = { status = null }, label = { Text("All") }) }
            items(ORDER_STATUSES) { value ->
                FilterChip(selected = status == value, onClick = { status = value }, label = { Text(stageLabel(value)) })
            }
        }
        PullToRefreshBox(isRefreshing = refreshing, onRefresh = { refreshing = true; loadMore(reset = true) }, modifier = Modifier.fillMaxSize()) {
            when {
                orders.isEmpty() && loading -> CenterBox { CircularProgressIndicator() }
                orders.isEmpty() && error != null -> MessageState(title = "Couldn't load orders", body = error!!, action = "Try again") { loadMore(reset = true) }
                orders.isEmpty() -> MessageState(title = "No orders here", body = if (query.isNotBlank() || status != null) "Try another filter or search." else "New orders will show up here.")
                else -> LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(orders, key = { it.id }) { order ->
                        OrderCard(order, onAdvance = { next ->
                            scope.launch {
                                try {
                                    val updated = repo.setOrderStatus(order.id, next)
                                    val index = orders.indexOfFirst { it.id == order.id }
                                    if (index >= 0) { if (status != null) orders.removeAt(index) else orders[index] = updated }
                                } catch (e: Exception) { error = e.message }
                            }
                        }) { onOpen(order.id) }
                    }
                    item {
                        when {
                            loading -> Row(Modifier.fillMaxWidth().padding(8.dp), horizontalArrangement = Arrangement.Center) { CircularProgressIndicator() }
                            error != null -> TextButton(onClick = { loadMore() }) { Text("Couldn't load more. Tap to retry") }
                            hasMore -> LaunchedEffect(orders.size) { loadMore() }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun OrderCard(order: Order, onAdvance: ((String) -> Unit)? = null, onClick: () -> Unit) {
    Card(Modifier.fillMaxWidth().clickable(onClick = onClick), shape = MaterialTheme.shapes.large, colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow), elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)) {
        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("#${order.orderNumber}", style = MaterialTheme.typography.titleMedium)
                StatusChip(order.status)
            }
            Text(order.customerName, style = MaterialTheme.typography.titleSmall)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(
                    "${order.items.sumOf { it.quantity }.let { n -> if (n == 1) "1 item" else "$n items" }} · ${order.city} · ${timeAgo(order.createdAt)}",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text(money(order.total, order.currency), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
            }
            if (order.paymentMethod == "ziina") {
                Text(paymentLabel(order), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.tertiary)
            }
            val next = nextStep(order.status)
            if (onAdvance != null && next != null) {
                Button(onClick = { onAdvance(next.first) }, modifier = Modifier.fillMaxWidth().padding(top = 4.dp)) { Text(next.second) }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
fun OrderDetailScreen(repo: AdminRepository, id: Int, onBack: () -> Unit, onChanged: () -> Unit) {
    val loader = rememberLoader(id) { repo.order(id) }
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var confirmCancel by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    val snackbar = remember { androidx.compose.material3.SnackbarHostState() }
    LaunchedEffect(message) { message?.let { snackbar.showSnackbar(it); message = null } }

    fun change(block: suspend () -> Order) {
        scope.launch {
            busy = true
            try { loader.set(block()); onChanged() } catch (e: Exception) { message = e.message ?: "Couldn't update the order." }
            busy = false
        }
    }

    Scaffold(
        snackbarHost = { androidx.compose.material3.SnackbarHost(snackbar) },
        topBar = {
            TopAppBar(
                title = { Text((loader.state as? Load.Ready)?.value?.let { "#${it.orderNumber}" } ?: "Order") },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Back") } },
                actions = {
                    val order = (loader.state as? Load.Ready)?.value
                    if (order != null) IconButton(onClick = { shareOrder(context, order) }) { Icon(Icons.Outlined.Share, "Share order") }
                },
            )
        },
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize()) {
            LoadView(loader) { order ->
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        StatusChip(order.status)
                        Text(fullDate(order.createdAt), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    NextStep(order, busy, onAdvance = { next -> change { repo.setOrderStatus(id, next) } }, onCancel = { confirmCancel = true }, onReopen = { change { repo.setOrderStatus(id, "pending") } })

                    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
                        Column(Modifier.padding(16.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(order.customerName, style = MaterialTheme.typography.titleMedium)
                            Text("${order.address}, ${order.city}, ${order.country}")
                            if (!order.notes.isNullOrBlank()) Text("Note: ${order.notes}", color = MaterialTheme.colorScheme.tertiary)
                            Spacer(Modifier.height(8.dp))
                            androidx.compose.foundation.layout.FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(onClick = { open(context, Intent(Intent.ACTION_DIAL, Uri.parse("tel:${order.phone}"))) }) {
                                    Icon(Icons.Outlined.Call, null); Spacer(Modifier.padding(2.dp)); Text("Call")
                                }
                                OutlinedButton(onClick = { open(context, Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/${order.phone.filter { it.isDigit() }}"))) }) {
                                    Icon(Icons.Outlined.Chat, null); Spacer(Modifier.padding(2.dp)); Text("WhatsApp")
                                }
                                OutlinedButton(onClick = { open(context, Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=${Uri.encode("${order.address}, ${order.city}")}"))) }) {
                                    Icon(Icons.Outlined.Place, null); Spacer(Modifier.padding(2.dp)); Text("Map")
                                }
                            }
                        }
                    }

                    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
                        Column(Modifier.padding(16.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            order.items.forEach { item ->
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Column(Modifier.weight(1f)) {
                                        Text("${item.quantity} × ${item.title}")
                                        val options = listOfNotNull(item.size, item.color).joinToString(" · ")
                                        if (options.isNotBlank()) Text(options, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                    Text(money(item.lineTotal, order.currency))
                                }
                            }
                            HorizontalDivider()
                            LabelRow("Subtotal", money(order.subtotal, order.currency))
                            LabelRow("Shipping", money(order.shippingFee, order.currency))
                            if (order.codFee > 0) LabelRow("Cash on delivery fee", money(order.codFee, order.currency))
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Total", style = MaterialTheme.typography.titleMedium)
                                Text(money(order.total, order.currency), style = MaterialTheme.typography.titleMedium)
                            }
                            Text(paymentLabel(order), color = MaterialTheme.colorScheme.onSurfaceVariant)
                            if (order.paymentStatus == "paid") {
                                TextButton(onClick = { change { repo.setPaymentStatus(id, "refunded") } }) { Text("Mark as refunded") }
                            }
                        }
                    }
                }
            }
        }
    }

    if (confirmCancel) {
        AlertDialog(
            onDismissRequest = { confirmCancel = false },
            title = { Text("Cancel this order?") },
            text = { Text("The items go back into stock. You can reopen the order later.") },
            confirmButton = { TextButton(onClick = { confirmCancel = false; change { repo.setOrderStatus(id, "cancelled") } }) { Text("Cancel order") } },
            dismissButton = { TextButton(onClick = { confirmCancel = false }) { Text("Keep order") } },
        )
    }
}

@Composable
private fun NextStep(order: Order, busy: Boolean, onAdvance: (String) -> Unit, onCancel: () -> Unit, onReopen: () -> Unit) {
    val next = when (order.status) {
        "pending" -> "confirmed" to "Confirm order"
        "confirmed" -> "shipped" to "Mark as shipped"
        "shipped" -> "delivered" to "Mark as delivered"
        else -> null
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (next != null) Button(onClick = { onAdvance(next.first) }, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text(next.second) }
        if (order.status == "cancelled") OutlinedButton(onClick = onReopen, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("Reopen order") }
        else if (order.status != "delivered") TextButton(onClick = onCancel, enabled = !busy, modifier = Modifier.fillMaxWidth()) { Text("Cancel order", color = MaterialTheme.colorScheme.error) }
    }
}

internal fun open(context: android.content.Context, intent: Intent) {
    try { context.startActivity(intent) } catch (_: Exception) { android.widget.Toast.makeText(context, "No app can open this", android.widget.Toast.LENGTH_SHORT).show() }
}

private fun shareOrder(context: android.content.Context, order: Order) {
    val text = buildString {
        appendLine("Order #${order.orderNumber} (${statusLabel(order.status)})")
        appendLine("${order.customerName}, ${order.phone}")
        appendLine("${order.address}, ${order.city}")
        order.items.forEach { appendLine("${it.quantity} × ${it.title}${listOfNotNull(it.size, it.color).joinToString(prefix = " (", postfix = ")").takeIf { s -> s != " ()" } ?: ""}") }
        append("Total ${money(order.total, order.currency)} · ${paymentLabel(order)}")
    }
    context.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, text) }, "Share order"))
}
