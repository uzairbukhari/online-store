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
import androidx.compose.material3.Surface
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.text.style.TextAlign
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

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        PeriodPicker(period, onPeriod)
        Card(
            shape = MaterialTheme.shapes.extraLarge,
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primary, contentColor = MaterialTheme.colorScheme.onPrimary),
        ) {
            Column(Modifier.padding(22.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Sales \u00b7 ${period.label.lowercase()}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.75f))
                Text(money(today.sales, today.currency), style = MaterialTheme.typography.displaySmall)
                today.change?.let { change ->
                    val up = change >= 0
                    Surface(shape = RoundedCornerShape(50), color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.16f)) {
                        Text(
                            "${if (up) "\u2191" else "\u2193"} ${Math.round(Math.abs(change) * 100)}% on the ${if (period == Period.Today) "day" else "period"} before",
                            Modifier.padding(horizontal = 10.dp, vertical = 3.dp),
                            style = MaterialTheme.typography.labelMedium,
                        )
                    }
                }
                Spark(today.salesByDay, bar = MaterialTheme.colorScheme.onPrimary, dim = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.3f))
                Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                    HeroStat("Orders", today.orderCount.toString())
                    HeroStat("Average order", money(today.average, today.currency))
                }
                Text(
                    "Product prices only. Delivery fees and cancelled orders are left out.",
                    Modifier.padding(top = 6.dp), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.65f),
                )
            }
        }

        Text("Orders right now", style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            StageTile("pending", "To confirm", today.pendingCount, Modifier.weight(1f), onSeeOrders)
            StageTile("confirmed", "To ship", today.toShip, Modifier.weight(1f), onSeeOrders)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            StageTile("shipped", "On the way", today.onTheWay, Modifier.weight(1f), onSeeOrders)
            StageTile("delivered", "Delivered", today.delivered, Modifier.weight(1f), onSeeOrders)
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
private fun PeriodPicker(selected: Period, onSelect: (Period) -> Unit) {
    Surface(shape = RoundedCornerShape(50), color = MaterialTheme.colorScheme.surfaceContainer) {
        Row(Modifier.fillMaxWidth().padding(4.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            Period.entries.forEach { entry ->
                val on = entry == selected
                Surface(
                    onClick = { onSelect(entry) },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(50),
                    color = if (on) MaterialTheme.colorScheme.surfaceContainerLowest else androidx.compose.ui.graphics.Color.Transparent,
                    shadowElevation = if (on) 2.dp else 0.dp,
                ) {
                    Text(
                        entry.label, Modifier.padding(vertical = 10.dp).fillMaxWidth(), textAlign = TextAlign.Center,
                        style = MaterialTheme.typography.labelLarge,
                        color = if (on) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun HeroStat(label: String, value: String) {
    Column {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.75f))
        Text(value, style = MaterialTheme.typography.titleLarge)
    }
}

@Composable
private fun StageTile(status: String, label: String, count: Int, modifier: Modifier, onClick: () -> Unit) {
    val (container, content) = statusColors(status)
    Surface(onClick = onClick, modifier = modifier, shape = MaterialTheme.shapes.large, color = container, contentColor = content) {
        Column(Modifier.padding(16.dp)) {
            Text(count.toString(), style = MaterialTheme.typography.headlineMedium)
            Text(label, style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
private fun Spark(values: List<Double>, bar: androidx.compose.ui.graphics.Color, dim: androidx.compose.ui.graphics.Color) {
    val max = (values.maxOrNull() ?: 0.0).coerceAtLeast(1.0)
    Canvas(Modifier.fillMaxWidth().height(64.dp).padding(top = 12.dp)) {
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
