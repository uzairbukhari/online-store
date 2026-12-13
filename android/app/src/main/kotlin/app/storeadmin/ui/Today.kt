package app.storeadmin.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Remove
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.unit.dp
import app.storeadmin.data.AdminRepository
import app.storeadmin.data.Period
import app.storeadmin.data.Product
import app.storeadmin.data.Today
import kotlinx.coroutines.launch

@Composable
fun TodayScreen(repo: AdminRepository, storeId: Int, onOpenOrder: (Int) -> Unit, onOpenProduct: (Int) -> Unit, onSeeOrders: () -> Unit, refreshKey: Int) {
    var period by rememberSaveable { mutableStateOf(Period.Week) }
    val loader = rememberLoader(storeId, refreshKey, period) { repo.today(storeId.takeIf { it > 0 }, period) }
    PullToRefreshBox(isRefreshing = loader.refreshing, onRefresh = { loader.reload() }, modifier = Modifier.fillMaxSize()) {
        LoadView(loader) { today -> TodayContent(repo, today, period, { period = it }, onOpenOrder, onOpenProduct, onSeeOrders) { loader.reload() } }
    }
}

@Composable
fun TodayContent(repo: AdminRepository, today: Today, period: Period, onPeriod: (Period) -> Unit, onOpenOrder: (Int) -> Unit, onOpenProduct: (Int) -> Unit, onSeeOrders: () -> Unit, onChanged: () -> Unit) {
    val scope = rememberCoroutineScope()
    var busyId by remember { mutableStateOf<Int?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Period.entries.forEach { entry -> FilterChip(selected = period == entry, onClick = { onPeriod(entry) }, label = { Text(entry.label) }) }
        }
        Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
            Column(Modifier.padding(16.dp).fillMaxWidth()) {
                Text("Sales, ${period.label.lowercase()}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(money(today.sales, today.currency), style = MaterialTheme.typography.headlineMedium)
                today.change?.let { change ->
                    val up = change >= 0
                    Text(
                        "${if (up) "Up" else "Down"} ${Math.round(Math.abs(change) * 100)}% on the ${if (period == Period.Today) "day" else "period"} before",
                        style = MaterialTheme.typography.bodySmall,
                        color = if (up) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error,
                    )
                }
                Spark(today.salesByDay)
                Text("Product prices only. Delivery fees and cancelled orders are left out.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Kpi("Orders", today.orderCount.toString(), Modifier.weight(1f))
            Kpi("Average order", money(today.average, today.currency), Modifier.weight(1f))
        }
        Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
            Column(Modifier.padding(16.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Orders right now", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                StageRow("To confirm", today.pendingCount, highlight = today.pendingCount > 0)
                StageRow("To ship", today.toShip)
                StageRow("On the way", today.onTheWay)
                StageRow("Delivered", today.delivered)
            }
        }
        if (error != null) Text(error!!, color = MaterialTheme.colorScheme.error)

        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Waiting for you", style = MaterialTheme.typography.titleMedium)
            TextButton(onClick = onSeeOrders) { Text("All orders") }
        }
        if (today.pending.isEmpty()) {
            Text("No orders to confirm. Nice work.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        today.pending.forEach { order ->
            Card(Modifier.fillMaxWidth().clickable { onOpenOrder(order.id) }, colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("#${order.orderNumber} · ${order.customerName}", style = MaterialTheme.typography.titleSmall)
                        Text("${money(order.total, order.currency)} · ${timeAgo(order.createdAt)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Button(
                        enabled = busyId != order.id,
                        onClick = {
                            scope.launch {
                                busyId = order.id; error = null
                                try { repo.setOrderStatus(order.id, "confirmed"); onChanged() } catch (e: Exception) { error = e.message }
                                busyId = null
                            }
                        },
                    ) { Text("Confirm") }
                }
            }
        }

        if (today.lowStock.isNotEmpty()) {
            Text("Running low", style = MaterialTheme.typography.titleMedium)
            today.lowStock.forEach { product -> LowStockRow(repo, product, onOpenProduct) }
        }
    }
}

@Composable
private fun StageRow(label: String, count: Int, highlight: Boolean = false) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodyLarge)
        Text(count.toString(), style = MaterialTheme.typography.titleMedium, color = if (highlight) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurface)
    }
}

@Composable
private fun Kpi(label: String, value: String, modifier: Modifier, highlight: Boolean = false) {
    Card(modifier, colors = CardDefaults.cardColors(containerColor = if (highlight) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow)) {
        Column(Modifier.padding(16.dp)) {
            Text(label, style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(value, style = MaterialTheme.typography.displaySmall)
        }
    }
}

@Composable
private fun Spark(values: List<Double>) {
    val bar = MaterialTheme.colorScheme.primary
    val dim = MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)
    val max = (values.maxOrNull() ?: 0.0).coerceAtLeast(1.0)
    Canvas(Modifier.fillMaxWidth().height(48.dp).padding(top = 8.dp)) {
        val gap = (if (values.size > 10) 2.dp else 8.dp).toPx()
        val width = (size.width - gap * (values.size - 1)) / values.size.coerceAtLeast(1)
        values.forEachIndexed { index, value ->
            val height = (value / max * size.height).toFloat().coerceAtLeast(if (value > 0) 4.dp.toPx() else 2.dp.toPx())
            drawRoundRect(
                color = if (index == values.lastIndex) bar else dim,
                topLeft = Offset(index * (width + gap), size.height - height),
                size = Size(width, height),
                cornerRadius = CornerRadius(4.dp.toPx()),
            )
        }
    }
}

@Composable
private fun LowStockRow(repo: AdminRepository, product: Product, onOpen: (Int) -> Unit) {
    val scope = rememberCoroutineScope()
    var stock by remember(product.id) { mutableStateOf(product.stock ?: 0) }
    var busy by remember { mutableStateOf(false) }
    fun set(value: Int) {
        val previous = stock
        stock = value
        scope.launch {
            busy = true
            try { repo.setStock(product.id, value) } catch (_: Exception) { stock = previous }
            busy = false
        }
    }
    Card(Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow)) {
        Row(Modifier.padding(start = 16.dp, top = 8.dp, bottom = 8.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f).clickable { onOpen(product.id) }) {
                Text(product.title, style = MaterialTheme.typography.titleSmall, maxLines = 1)
                Text(if (stock == 0) "Sold out" else "$stock left", color = if (stock == 0) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
            }
            IconButton(onClick = { if (stock > 0) set(stock - 1) }, enabled = !busy && stock > 0) { Icon(Icons.Outlined.Remove, "One less") }
            Text(stock.toString(), Modifier.width(28.dp), style = MaterialTheme.typography.titleMedium)
            IconButton(onClick = { set(stock + 1) }, enabled = !busy) { Icon(Icons.Outlined.Add, "One more") }
        }
    }
}
